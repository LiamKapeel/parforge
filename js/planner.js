/* ParForge — session planner + persistence. */
window.DF = window.DF || {};

(function () {
  const KEY = 'parforge.v1';

  const DEFAULT_SETTINGS = {
    ppi: null, ppiCalibrated: false, viewFt: null,
    mode: 'true',          // 'true' = true sight picture, 'fill' = fill screen
    display: 'screen',     // 'screen' = targets on screen, 'timer' = timer only (paper targets on the wall)
    bg: 'dark',
    delayMin: 1.5, delayMax: 4.0,
    reset: 4, auto: true, voice: false, flash: true,
    volume: 0.8, pitch: 'mid',
  };

  DF.store = (function () {
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
    data.settings = Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
    data.pars = data.pars || {};
    data.history = data.history || [];
    return {
      get: () => data,
      save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
      reset() { localStorage.removeItem(KEY); location.hash = '#/'; location.reload(); },
    };
  })();
  DF.settings = DF.store.get().settings;
  if (!DF.settings.ppi) DF.settings.ppi = DF.estimatePPI();
  if (!DF.settings.viewFt) DF.settings.viewFt = DF.suggestViewFt();

  DF.drill = id => (id && id.startsWith('stage:')) ? DF.stageDrill?.(id.slice(6)) : DF.DRILLS.find(d => d.id === id);

  /* ── Benchmarks: "I don't know my class — here are my times" ── */
  DF.BENCHMARKS = {
    draw:   { drill: 'draw-7',     label: 'Draw to first shot', detail: '7 yd, A-zone / -0, hands at sides', cut: [1.45, 1.05] },
    bill:   { drill: 'bill',       label: 'Bill Drill',         detail: '7 yd, draw + 6 shots',              cut: [3.0, 2.2] },
    reload: { drill: 'reload-1r1', label: 'Reload',             detail: 'shot – reload – shot, 7 yd',        cut: [1.6, 1.15] },
  };

  /** Rough class tier (0/1/2) from whatever times the shooter knows. null if none given. */
  DF.estimateLevel = function (bench) {
    const tiers = Object.entries(DF.BENCHMARKS)
      .filter(([k]) => bench?.[k]?.now > 0)
      .map(([k, b]) => bench[k].now <= b.cut[1] ? 2 : bench[k].now <= b.cut[0] ? 1 : 0);
    if (!tiers.length) return null;
    return Math.round(tiers.reduce((a, b) => a + b, 0) / tiers.length);
  };

  /** Seed personal pars from entered times and work out how fast this shooter is vs. their tier. */
  DF.applyBench = function (profile) {
    const bench = profile.bench || {};
    const applied = profile.benchApplied = profile.benchApplied || {};
    const ratios = [];
    Object.entries(DF.BENCHMARKS).forEach(([k, b]) => {
      const now = bench[k]?.now;
      if (!(now > 0)) return;
      const d = DF.DRILLS.find(x => x.id === b.drill);
      ratios.push(now / d.strings[0].par[profile.level]);
      // Only overwrite the personal par when the entered time actually changed,
      // so editing goals later doesn't wipe out progress made in training.
      if (applied[k] !== now) { DF.setPar(b.drill, 0, now); applied[k] = now; }
    });
    profile.speedFactor = ratios.length
      ? Math.max(0.7, Math.min(1.6, ratios.reduce((a, b) => a + b, 0) / ratios.length)) : 1;
  };

  /** Progress toward benchmark goals: [{ key, label, start, current, goal, pct }] */
  DF.benchProgress = function () {
    const prof = DF.store.get().profile;
    if (!prof?.bench) return [];
    return Object.entries(DF.BENCHMARKS).filter(([k]) => prof.bench[k]?.now > 0).map(([k, b]) => {
      const start = prof.bench[k].now, goal = prof.bench[k].goal > 0 ? prof.bench[k].goal : null;
      const current = DF.store.get().pars[b.drill]?.[0] ?? start;
      const pct = goal && start > goal ? Math.max(0, Math.min(1, (start - current) / (start - goal))) : null;
      return { key: k, label: b.label, detail: b.detail, start, current, goal, pct };
    });
  };

  /** Current par for drill string, for this shooter (personal par overrides the tier default). */
  DF.parFor = function (drill, si, level) {
    const s = drill.strings[si];
    if (!s.par) return null;
    const personal = DF.store.get().pars[drill.id]?.[si];
    if (personal) return personal;
    const factor = DF.store.get().profile?.goals?.includes('speed') ? 0.95
      : DF.store.get().profile?.goals?.includes('consistency') ? 1.08 : 1;
    const speed = DF.store.get().profile?.speedFactor || 1;
    return round2(s.par[level] * factor * speed);
  };
  DF.setPar = function (drillId, si, val) {
    const p = DF.store.get().pars;
    p[drillId] = p[drillId] || {};
    p[drillId][si] = round2(val);
    DF.store.save();
  };
  const round2 = v => Math.round(v * 100) / 100;
  DF.round2 = round2;

  /** Estimated seconds per rep, including random start delay and reset. */
  DF.repSeconds = function (drill, level) {
    const st = DF.settings;
    const avgDelay = (st.delayMin + st.delayMax) / 2;
    const avgPar = drill.strings.reduce((a, s) => a + (s.par ? s.par[level] : s.pace || 4), 0) / drill.strings.length;
    return avgDelay + avgPar + st.reset + 1.2;
  };

  /* Seeded shuffle so a plan is varied day to day but stable while you look at it. */
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function shuffle(arr, r) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function pool(cat, sport, kinds) {
    return DF.DRILLS.filter(d => d.cat === cat && d.sports.includes(sport) && (!kinds || kinds.includes(d.kind)));
  }

  /**
   * profile: { sport, level, goals:[], focus:[cats in priority order], minutes }
   * returns: { blocks:[{ phase, drillId, reps }], minutes, createdAt }
   */
  DF.buildPlan = function (profile, seed) {
    const r = rng(seed || (Date.now() % 2147483646) + 1);
    const { sport, level, goals = [], minutes } = profile;
    let focus = [...(profile.focus || [])];
    if (!focus.length) focus = ['draw', 'reload', 'transition'];

    // Goals pull in extra skill areas (behind the shooter's own picks).
    const extra = [];
    if (goals.includes('firstmatch')) extra.push('draw', 'reload');
    if (goals.includes('stages')) extra.push('movement', 'transition');
    if (goals.includes('carry')) extra.push('draw', 'reload');
    extra.forEach(c => { if (!focus.includes(c) && focus.length < 4) focus.push(c); });

    const budget = minutes * 60;
    const blocks = [];
    const used = new Set();
    // Pick an unused drill from the list (null if all used).
    const pick = (list) => { const f = shuffle(list, r).find(d => !used.has(d.id)); if (f) used.add(f.id); return f || null; };
    const repsFor = (d, sec) => Math.max(3, Math.min(15, Math.round(sec / DF.repSeconds(d, level))));

    // 1) Warm-up: slow, perfect reps.
    const warmSec = Math.max(60, budget * 0.12);
    const warmCat = focus[0] === 'transition' ? 'transition' : (goals.includes('consistency') || focus[0] === 'accuracy') ? 'accuracy' : 'draw';
    const warm = pick(pool(warmCat, sport, ['refine'])) || pick(pool('draw', sport, ['refine']));
    if (warm) blocks.push({ phase: 'warmup', drillId: warm.id, reps: repsFor(warm, warmSec) });

    // 2) Finisher test (classifier / stage / standard) — "cold" reps at par.
    let testSec = 0, test = null;
    const wantsTest = minutes >= 10 || goals.includes('classup') || focus.some(c => ['classifier', 'stage', 'standards'].includes(c));
    if (wantsTest) {
      testSec = budget * (minutes <= 10 ? 0.22 : 0.2);
      const testCat = focus.includes('classifier') || goals.includes('classup') ? 'classifier'
        : focus.includes('stage') || goals.includes('stages') ? 'stage' : 'standards';
      test = pick(pool(testCat, sport)) || pick(pool('standards', sport));
    }

    // 3) Focus blocks, weighted by priority. Unspent time carries to the next skill.
    const workSec = budget - warmSec - testSec;
    const cats = focus.filter(c => pool(c, sport).length);
    const weights = cats.map((_, i) => [3, 2, 1.5, 1][i] || 1);
    const wsum = weights.reduce((a, b) => a + b, 0);
    const kinds = goals.includes('consistency') ? ['push', 'refine', 'test'] : ['push', 'test'];
    const FALLBACK = ['standards', 'draw', 'transition', 'reload', 'accuracy'];
    const focusBlocks = [];
    let carry = 0;
    cats.forEach((cat, i) => {
      const sec = workSec * weights[i] / wsum + carry;
      let remaining = sec;
      const n = Math.max(1, Math.round(sec / 200));     // ~2-4 minute blocks
      let mine = [];
      for (let guard = 0; remaining > 45 && guard < 8; guard++) {
        const list = pool(cat, sport, kinds);
        // Same skill first; if it's exhausted, fall back to related standards / fundamentals.
        const d = pick(list.length ? list : pool(cat, sport)) || pick(pool(cat, sport))
          || FALLBACK.reduce((f, c) => f || pick(pool(c, sport, ['push', 'test'])), null);
        if (!d) break;
        const rs = DF.repSeconds(d, level);
        const reps = Math.max(3, Math.min(14, Math.round(Math.min(Math.max(120, sec / n), remaining) / rs)));
        const blk = { phase: 'focus', drillId: d.id, reps };
        mine.push(blk);
        remaining -= reps * rs;
      }
      // Out of fresh drills in this category: give leftover reps to its blocks.
      mine.forEach(blk => {
        if (remaining < 30) return;
        const rs = DF.repSeconds(DF.drill(blk.drillId), level);
        const add = Math.min(20 - blk.reps, Math.round(remaining / rs));
        if (add > 0) { blk.reps += add; remaining -= add * rs; }
      });
      carry = Math.max(0, remaining);
      focusBlocks.push(...mine);
    });
    blocks.push(...focusBlocks);

    if (!test && carry > 60) { test = pick(pool('standards', sport)); testSec = 0; }
    if (test) {
      const rs = DF.repSeconds(test, level);
      blocks.push({ phase: 'test', drillId: test.id, reps: Math.max(3, Math.min(12, Math.round((testSec + carry) / rs))) });
    }

    return { blocks, minutes, createdAt: Date.now(), sport, level };
  };

  /** Swap a block for another drill in the same category. */
  DF.swapBlock = function (plan, idx) {
    const b = plan.blocks[idx];
    const d = DF.drill(b.drillId);
    const others = DF.DRILLS.filter(x => x.cat === d.cat && x.sports.includes(plan.sport) && x.id !== d.id
      && !plan.blocks.some(pb => pb.drillId === x.id));
    if (!others.length) return false;
    const n = others[Math.floor(Math.random() * others.length)];
    const sec = b.reps * DF.repSeconds(d, plan.level);
    b.drillId = n.id;
    b.reps = Math.max(3, Math.min(15, Math.round(sec / DF.repSeconds(n, plan.level))));
    return true;
  };

  DF.planSeconds = plan => plan.blocks.reduce((a, b) => a + b.reps * DF.repSeconds(DF.drill(b.drillId), plan.level), 0);

  DF.streak = function () {
    const days = new Set(DF.store.get().history.map(h => new Date(h.at).toDateString()));
    let n = 0; const d = new Date();
    if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1); // today not done yet doesn't break it
    while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
})();
