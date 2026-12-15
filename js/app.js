/* ParForge — UI, routing and the session runner. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const S = () => DF.store.get();
  const st = DF.settings;
  const fmt = v => (v == null ? '—' : v.toFixed(2));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════════════ ROUTER ═════════════════ */
  const routes = { '': home, build: wizard, plan: planView, run: runView, done: summaryView, library, playbook, setup: setupView, history: historyView, stages: stagesView };
  let cleanup = null;
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const name = (location.hash.replace(/^#\/?/, '').split('?')[0]) || '';
    const fn = routes[name] || home;
    document.body.dataset.route = name || 'home';
    $$('.nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + name));
    app.innerHTML = '';
    window.scrollTo(0, 0);
    cleanup = fn() || null;
  }
  window.addEventListener('hashchange', route);
  const go = h => { if (location.hash === h) route(); else location.hash = h; };

  /* ═════════════════ HOME ═════════════════ */
  function home() {
    const d = S();
    const hist = d.history;
    const mins = Math.round(hist.reduce((a, h) => a + h.seconds, 0) / 60);
    const reps = hist.reduce((a, h) => a + h.reps, 0);
    const has = !!d.profile;
    app.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">USPSA · IDPA · Dry-fire coach</p>
        <h1>Dry fire with<br><span class="accent">a purpose.</span></h1>
        <p class="lede">Tell ParForge what you're chasing and how much time you have. It builds a session from proven drills,
        classic standards and classifier tests, draws true-scale targets for your screen, and runs the shot timer with par times for your level.</p>
        <div class="cta-row">
          <a class="btn btn-primary btn-lg" href="#/build">${has ? 'Build a new session' : 'Build my session'} <span>→</span></a>
          ${has && d.plan ? `<a class="btn btn-ghost btn-lg" href="#/plan">Resume today's plan</a>` : `<a class="btn btn-ghost btn-lg" href="#/library">Browse drills</a>`}
          <a class="btn btn-ghost btn-lg" href="#/stages?new=1">🎲 Random stage</a>
          <a class="btn btn-ghost btn-lg" href="#/stages?series=1">⏭ Stage series</a>
        </div>
        ${hist.length ? `
        <div class="stat-strip">
          <div><b>${DF.streak()}</b><span>day streak</span></div>
          <div><b>${hist.length}</b><span>sessions</span></div>
          <div><b>${mins}</b><span>minutes</span></div>
          <div><b>${reps}</b><span>reps</span></div>
        </div>` : ''}
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="hero-range" id="heroRange"></div>
        <div class="hero-timer">
          <div class="ht-label">PAR</div><div class="ht-val mono">1.20</div>
          <div class="ht-bar"><i></i></div>
        </div>
      </div>
    </section>

    <section class="how">
      <div class="how-step"><span class="n">01</span><h3>Set your goals</h3><p>Classification, speed, consistency, first match or carry — plus the skills you want most and how many minutes you've got. 15 is the sweet spot.</p></div>
      <div class="how-step"><span class="n">02</span><h3>Get a real plan</h3><p>Warm-up, focused blocks and a classifier or standards test to finish. Every drill has setup, start position and coaching cues.</p></div>
      <div class="how-step"><span class="n">03</span><h3>Train on the timer</h3><p>Random start beep, par beep, targets scaled to your screen. Log clean / missed reps and ParForge moves the par for you.</p></div>
    </section>

    <section class="feature-grid">
      <a class="feature" href="#/library"><span class="fi">◆</span><h4>Classifiers & standards</h4><p>El Presidente, Bill Drill, Blake, FAST, Ben Stoeger's Far Target Standards, IDPA 5×5 and classifier-style tests.</p></a>
      <a class="feature" href="#/setup"><span class="fi">⤢</span><h4>True-scale targets</h4><p>Calibrate once with a credit card. Targets are sized for your screen and where you stand, so 10 yards looks like 10 yards.</p></a>
      <a class="feature" href="#/stages?new=1"><span class="fi">🎲</span><h4>Random stage generator</h4><p>A full bay with berms, paper, no-shoots, hard cover, poppers, plate racks and a spinning Texas Star. Shoot it on the timer.</p></a>
      <a class="feature" href="#/setup"><span class="fi">◉</span><h4>Real shot-timer beeps</h4><p>Sample-accurate start and par tones, random delay, optional range commands and screen flash for ear pro.</p></a>
      <a class="feature" href="#/playbook"><span class="fi">✦</span><h4>Coach's playbook</h4><p>What top USPSA and IDPA shooters say about dry fire, distilled into rules the app follows.</p></a>
    </section>

    <section class="safety">
      <h4>⚠ Dry-fire safety, every time</h4>
      <p>No live ammunition in the room. Check the gun is unloaded, then check again. Point it only at a backstop that would stop a round. When you're done, say "I'm done dry firing," put the gun away, and don't pick it up again for "one more rep."</p>
    </section>`;

    const hr = $('#heroRange');
    const targets = [{ t: 'paper', x: -1, d: 7 }, { t: 'popper', x: 0, d: 12 }, { t: 'paper', x: 1, d: 7 }];
    const draw = () => DF.renderTargets(hr, targets, { sport: d.profile?.sport || 'uspsa', ppi: 96, viewFt: 8, mode: 'fill' });
    requestAnimationFrame(draw);
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }

  /* ═════════════════ WIZARD ═════════════════ */
  function wizard() {
    const d = S();
    const p = Object.assign({ sport: 'uspsa', level: 0, goals: [], focus: [], minutes: 15 }, d.profile || {});
    let step = 0;
    const steps = ['Sport', 'Level', 'Goals', 'Focus', 'Time', 'Screen'];

    function render() {
      app.innerHTML = `
      <section class="wizard">
        <div class="wz-progress">${steps.map((s, i) => `<button class="wz-dot ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}" data-step="${i}"><i>${i + 1}</i><span>${s}</span></button>`).join('')}</div>
        <div class="wz-body">${body()}</div>
        <div class="wz-nav">
          <button class="btn btn-ghost" id="wzBack" ${step === 0 ? 'disabled' : ''}>← Back</button>
          ${step < steps.length - 1
            ? `<button class="btn btn-primary" id="wzNext">Next →</button>`
            : `<button class="btn btn-primary btn-lg" id="wzBuild">Build my session →</button>`}
        </div>
      </section>`;
      wire();
    }

    function body() {
      switch (step) {
        case 0: return `
          <h2>What do you shoot?</h2><p class="sub">Sets target type, start positions and which drills show up.</p>
          <div class="choice-grid two">
            ${[['uspsa', 'USPSA', 'Metric target, A/C/D, surrender starts, steel, classifiers.'], ['idpa', 'IDPA', '-0 / -1 / -3, concealment, cover, slide-lock & retention reloads.']]
              .map(([id, l, t]) => `<button class="choice big ${p.sport === id ? 'sel' : ''}" data-sport="${id}"><b>${l}</b><span>${t}</span></button>`).join('')}
          </div>`;
        case 1: return `
          <h2>Where are you now?</h2><p class="sub">Pick your class, or choose "Not sure" and enter the times you know. Your starting pars come from this and adjust as you log reps.</p>
          <div class="choice-grid four">
            ${DF.LEVELS[p.sport].map(l => `<button class="choice ${!p.levelAuto && p.level === l.id ? 'sel' : ''}" data-level="${l.id}"><b>${l.label}</b><span>${l.desc}</span></button>`).join('')}
            <button class="choice ${p.levelAuto ? 'sel' : ''}" data-level="auto"><b>Not sure</b><span>No class yet? Estimate it from my times below.</span></button>
          </div>
          ${benchForm()}`;
        case 2: return `
          <h2>What are your goals for dry fire?</h2><p class="sub">Pick up to three.</p>
          <div class="choice-grid three">
            ${DF.GOALS.map(g => `<button class="choice ${p.goals.includes(g.id) ? 'sel' : ''}" data-goal="${g.id}"><b>${g.label}</b><span>${g.desc}</span></button>`).join('')}
          </div>`;
        case 3: return `
          <h2>What do you want to practice most?</h2><p class="sub">Pick up to three, in order. Your first pick gets the most time.</p>
          <div class="choice-grid three">
            ${Object.entries(DF.CATEGORIES).map(([id, c]) => {
              const i = p.focus.indexOf(id);
              return `<button class="choice ${i >= 0 ? 'sel' : ''}" data-focus="${id}">
                ${i >= 0 ? `<em class="rank">${i + 1}</em>` : ''}<b><span class="ci">${c.icon}</span> ${c.label}</b><span>${c.blurb}</span></button>`;
            }).join('')}
          </div>`;
        case 4: return `
          <h2>How much time do you have?</h2><p class="sub">Minutes, including resets. 15 minutes most days is the sweet spot.</p>
          <div class="time-grid">
            ${DF.TIMES.map(t => `<button class="time ${p.minutes === t.min ? 'sel' : ''} ${t.rec ? 'rec' : ''}" data-min="${t.min}"><b>${t.label}</b><small>min</small><span>${t.note}</span></button>`).join('')}
          </div>`;
        case 5: return `
          <h2>Set up your screen</h2><p class="sub">So targets come out at true size for where you stand. You can fine-tune this later in Setup.</p>
          ${displayControls()}`;
      }
    }

    function benchForm() {
      p.bench = p.bench || {};
      return `
      <div class="panel bench ${p.levelAuto ? 'bench-on' : ''}">
        <h3>Your numbers & goals <span class="badge">${p.levelAuto ? 'used to set your level' : 'optional'}</span></h3>
        <p class="hint">Shot-timer times, live or dry fire. Leave blank anything you don't know. Each time becomes your starting par for that drill, and the goal shows up as a progress bar on your plan.</p>
        <div class="bench-grid">
          <span></span><small>Current (s)</small><small>Goal (s)</small>
          ${Object.entries(DF.BENCHMARKS).map(([k, b]) => `
            <div class="bench-l"><b>${b.label}</b><small>${b.detail}</small></div>
            <input type="number" step="0.01" min="0.3" max="20" inputmode="decimal" placeholder="${DF.DRILLS.find(x => x.id === b.drill).strings[0].par[1].toFixed(2)}" data-bench="${k}" data-f="now" value="${p.bench[k]?.now ?? ''}">
            <input type="number" step="0.01" min="0.3" max="20" inputmode="decimal" placeholder="goal" data-bench="${k}" data-f="goal" value="${p.bench[k]?.goal ?? ''}">`).join('')}
        </div>
        <div class="bench-est" id="benchEst">${benchEst()}</div>
      </div>`;
    }
    function benchEst() {
      const est = DF.estimateLevel(p.bench);
      if (est == null) return p.levelAuto ? '<span class="warn-t">Enter at least one current time so we can estimate your level.</span>' : '';
      const lab = DF.LEVELS[p.sport][est].label;
      return p.levelAuto ? `Estimated level: <b class="accent">${lab}</b>. Pars will start from your times.`
        : `Your times look like <b>${lab}</b>. Your pars will start from your times either way.`;
    }

    function wire() {
      $$('.wz-dot').forEach(b => b.onclick = () => { step = +b.dataset.step; render(); });
      $('#wzBack').onclick = () => { step--; render(); };
      $('#wzNext') && ($('#wzNext').onclick = () => { step++; render(); });
      $('#wzBuild') && ($('#wzBuild').onclick = () => {
        if (p.levelAuto) p.level = DF.estimateLevel(p.bench) ?? 0;
        DF.applyBench(p);
        d.profile = p; d.plan = DF.buildPlan(p); DF.store.save(); go('#/plan');
      });
      $$('[data-sport]').forEach(b => b.onclick = () => { p.sport = b.dataset.sport; step++; render(); });
      $$('[data-level]').forEach(b => b.onclick = () => {
        if (b.dataset.level === 'auto') { p.levelAuto = true; p.level = DF.estimateLevel(p.bench) ?? 0; render(); $('.bench input')?.focus(); }
        else { p.levelAuto = false; p.level = +b.dataset.level; step++; render(); }
      });
      $$('[data-bench]').forEach(inp => inp.oninput = () => {
        const k = inp.dataset.bench, v = parseFloat(inp.value);
        p.bench[k] = p.bench[k] || {};
        p.bench[k][inp.dataset.f] = v > 0 ? v : null;
        if (p.levelAuto) p.level = DF.estimateLevel(p.bench) ?? 0;
        $('#benchEst').innerHTML = benchEst();
      });
      $$('[data-goal]').forEach(b => b.onclick = () => {
        const g = b.dataset.goal;
        if (p.goals.includes(g)) p.goals = p.goals.filter(x => x !== g);
        else { if (p.goals.length >= 3) p.goals.shift(); p.goals.push(g); }
        render();
      });
      $$('[data-focus]').forEach(b => b.onclick = () => {
        const f = b.dataset.focus;
        if (p.focus.includes(f)) p.focus = p.focus.filter(x => x !== f);
        else { if (p.focus.length >= 3) p.focus.shift(); p.focus.push(f); }
        render();
      });
      $$('[data-min]').forEach(b => b.onclick = () => { p.minutes = +b.dataset.min; step++; render(); });
      if (step === 5) wireDisplayControls(p.sport);
    }
    render();
  }

  /* ═════════════════ DISPLAY / CALIBRATION CONTROLS (shared) ═════════════════ */
  function displayControls() {
    const cardW = Math.round(st.ppi * 2.125); // card held upright: short edge horizontal
    return `
    <div class="setup-grid">
      <div class="panel">
        <h3>1 · Where will the targets be?</h3>
        <div class="seg" id="displaySeg">
          <button data-v="screen" class="${st.display === 'screen' ? 'on' : ''}">On this screen</button>
          <button data-v="timer" class="${st.display === 'timer' ? 'on' : ''}">Paper on my wall (timer only)</button>
        </div>
        <p class="hint">Cast this page to a TV or put a laptop on a shelf for the best results. Phones work great as a timer-only.</p>

        <h3>2 · Calibrate your screen <span class="badge ${st.ppiCalibrated ? 'ok' : 'warn'}" id="calBadge">${st.ppiCalibrated ? 'Calibrated' : 'Estimated'}</span></h3>
        <p class="hint">Hold a credit / ID card upright and flat against the screen, then drag the slider until the box matches the card's width.</p>
        <div class="card-cal"><div class="cc" id="ccBox" style="width:${cardW}px;height:${Math.round(cardW * 1.5859)}px"><span>Credit card<br><small>2.13 in wide</small></span></div></div>
        <input type="range" id="ccRange" min="60" max="900" value="${cardW}">
        <div class="row-inline">
          <span class="hint">…or enter the screen's diagonal:</span>
          <input type="number" id="diagIn" placeholder="e.g. 27" step="0.1" min="4" max="120"> <span class="hint">in</span>
          <button class="btn btn-sm" id="diagBtn">Use</button>
        </div>
      </div>

      <div class="panel">
        <h3>3 · How far will you stand from the screen?</h3>
        <div class="big-val"><span class="mono" id="vfVal">${st.viewFt.toFixed(1)}</span> ft</div>
        <input type="range" id="vfRange" min="2" max="20" step="0.5" value="${st.viewFt}">
        <p class="hint">Measure from the screen to your eyes in your shooting stance. Farther = bigger on-screen targets = more realistic.</p>
        <div class="seg" id="modeSeg">
          <button data-v="true" class="${st.mode === 'true' ? 'on' : ''}">True scale</button>
          <button data-v="fill" class="${st.mode === 'fill' ? 'on' : ''}">Fill screen</button>
        </div>
        <div class="preview-wrap">
          <div class="preview range-bg ${st.bg}" id="calPreview"></div>
          <div class="preview-note" id="calNote"></div>
        </div>
      </div>
    </div>`;
  }

  function wireDisplayControls(sport) {
    const prev = $('#calPreview'), note = $('#calNote');
    const sample = [{ t: 'paper', x: -1, d: 7 }, { t: 'paper', x: 0, d: 7 }, { t: 'paper', x: 1, d: 7 }];
    const redraw = () => {
      const opts = { sport, ppi: st.ppi, viewFt: st.viewFt, mode: st.mode };
      // Preview is a thumbnail; the note describes what the full-screen session will show.
      DF.renderTargets(prev, sample, Object.assign({}, opts, { mode: 'fill' }));
      const info = sessionInfo(sample, opts);
      if (info) note.innerHTML = scaleNote(info, 'Full-screen session, 3 targets at 7 yd, 1 yd apart.');
    };
    const setCal = (ppi, calibrated) => {
      st.ppi = ppi; st.ppiCalibrated = calibrated; DF.store.save();
      const b = $('#calBadge'); b.textContent = calibrated ? 'Calibrated' : 'Estimated'; b.className = 'badge ' + (calibrated ? 'ok' : 'warn');
      const w = Math.round(ppi * 2.125);
      $('#ccBox').style.width = w + 'px'; $('#ccBox').style.height = Math.round(w * 1.5859) + 'px';
      $('#ccRange').value = w;
      redraw();
    };
    $('#ccRange').oninput = e => setCal(+e.target.value / 2.125, true);
    $('#diagBtn').onclick = () => {
      const diag = parseFloat($('#diagIn').value);
      if (!diag) return;
      setCal(Math.hypot(screen.width, screen.height) / diag, true);
    };
    $('#vfRange').oninput = e => { st.viewFt = +e.target.value; $('#vfVal').textContent = st.viewFt.toFixed(1); DF.store.save(); redraw(); };
    seg('#modeSeg', v => { st.mode = v; redraw(); });
    seg('#displaySeg', v => { st.display = v; });
    requestAnimationFrame(redraw);
  }

  /** Lay targets out in an offscreen box the size of the session stage to get real scale info. */
  function sessionInfo(targets, opts) {
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:-99999px;top:0;width:${innerWidth}px;height:${Math.max(200, innerHeight - (innerWidth < 720 ? 300 : 210))}px`;
    document.body.appendChild(box);
    const info = DF.renderTargets(box, targets, opts);
    box.remove();
    return info;
  }

  /** Benchmark goals -> progress bars. */
  function benchStrip() {
    const rows = DF.benchProgress();
    if (!rows.length) return '';
    return `<div class="bench-strip">${rows.map(r => `
      <div class="bs">
        <div class="bs-top"><b>${r.label}</b><span class="mono">${fmt(r.current)}s${r.goal ? ` <small>→ ${fmt(r.goal)}</small>` : ''}</span></div>
        ${r.goal ? `<div class="bs-bar"><i style="width:${Math.round(r.pct * 100)}%"></i></div>
        <small class="muted">${r.current <= r.goal ? '🎯 Goal reached! Set a new one in Edit goals.' : `Started at ${fmt(r.start)}s · ${Math.round(r.pct * 100)}% of the way`}</small>`
        : `<small class="muted">Started at ${fmt(r.start)}s. Add a goal in Edit goals.</small>`}
      </div>`).join('')}</div>`;
  }

  function seg(sel, cb) {
    $$(sel + ' button').forEach(b => b.onclick = () => {
      $$(sel + ' button').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); cb(b.dataset.v); DF.store.save();
    });
  }

  function scaleNote(info, what) {
    const small = info.minZonePx < 14 ? ` <span class="warn-t">A-zone is only ${Math.round(info.minZonePx)}px — stand farther back or use a bigger screen.</span>` : '';
    if (st.mode === 'fill') return `<b class="warn-t">Fill-screen mode</b> — not true scale (${Math.round(info.k * 100)}%). Great for gun handling, less so for sight picture.${small}`;
    if (info.trueScale) return `<b class="ok-t">✓ True sight picture</b> at ${st.viewFt.toFixed(1)} ft. ${what ? `<span class="muted">${what}</span>` : ''}${small}`;
    return `<b class="warn-t">Array is wider than your screen.</b> Shrunk to ${Math.round(info.k * 100)}% — stand at <b>${info.neededFt.toFixed(1)} ft</b> for a true sight picture.${small}`;
  }

  /* ═════════════════ PLAN ═════════════════ */
  function planView() {
    const d = S();
    if (!d.plan || !d.profile) { go('#/build'); return; }
    const plan = d.plan, prof = d.profile;
    const lvl = DF.LEVELS[prof.sport][prof.level].label;
    const PH = { warmup: 'Warm-up', focus: 'Focus', test: 'Test' };

    function render() {
      const total = DF.planSeconds(plan);
      app.innerHTML = `
      <section class="plan">
        <header class="plan-head">
          <div>
            <p class="eyebrow">Today's session</p>
            <h1>${Math.round(total / 60)}-minute ${prof.sport.toUpperCase()} plan</h1>
            <div class="chips">
              <span class="chip">${lvl}</span>
              ${prof.goals.map(g => `<span class="chip">${DF.GOALS.find(x => x.id === g).label}</span>`).join('')}
              ${prof.focus.map((f, i) => `<span class="chip chip-a">${i + 1}. ${DF.CATEGORIES[f].label}</span>`).join('')}
            </div>
          </div>
          <div class="plan-actions">
            <button class="btn btn-ghost" id="regen">↻ Regenerate</button>
            <a class="btn btn-ghost" href="#/build">Edit goals</a>
            <button class="btn btn-primary btn-lg" id="startBtn">▶ Start session</button>
          </div>
        </header>

        ${benchStrip()}
        <div class="timeline">${plan.blocks.map((b, i) => {
          const sec = b.reps * DF.repSeconds(DF.drill(b.drillId), plan.level);
          return `<i class="tl-${b.phase}" style="flex:${sec}" title="${esc(DF.drill(b.drillId).name)}"></i>`;
        }).join('')}</div>
        <div class="tl-legend"><span class="tl-warmup">Warm-up</span><span class="tl-focus">Focus work</span><span class="tl-test">Test / classifier</span></div>

        <div class="blocks">
          ${plan.blocks.map((b, i) => blockCard(b, i)).join('')}
        </div>
        ${st.display === 'screen' && !st.ppiCalibrated ? `<div class="callout">Your screen isn't calibrated yet, so target sizes are estimates. <a href="#/setup">Calibrate in 20 seconds →</a></div>` : ''}
      </section>`;

      plan.blocks.forEach((b, i) => {
        const el = $(`#mini${i}`); const dr = DF.drill(b.drillId);
        DF.renderAny(el, dr, { sport: prof.sport, ppi: 96, viewFt: 8, mode: 'fill' });
      });
      $('#startBtn').onclick = () => { delete d.runPlan; DF.store.save(); DF.Audio.unlock(); go('#/run'); };
      $('#regen').onclick = () => { d.plan = DF.buildPlan(prof); DF.store.save(); go('#/plan'); };
      $$('[data-swap]').forEach(b => b.onclick = () => { if (DF.swapBlock(plan, +b.dataset.swap)) { DF.store.save(); render(); } else b.textContent = 'No alternates'; });
      $$('[data-del]').forEach(b => b.onclick = () => { if (plan.blocks.length > 1) { plan.blocks.splice(+b.dataset.del, 1); DF.store.save(); render(); } });
      $$('[data-reps]').forEach(inp => inp.onchange = () => { plan.blocks[+inp.dataset.reps].reps = Math.max(1, Math.min(30, +inp.value || 1)); DF.store.save(); render(); });
    }

    function blockCard(b, i) {
      const dr = DF.drill(b.drillId);
      const pars = dr.strings.map((s, si) => DF.parFor(dr, si, prof.level));
      const mins = (b.reps * DF.repSeconds(dr, plan.level) / 60);
      return `
      <article class="block ph-${b.phase}">
        <div class="block-mini range-bg dark" id="mini${i}"></div>
        <div class="block-body">
          <div class="block-top">
            <span class="phase">${PH[b.phase]}</span>
            <span class="cat">${DF.CATEGORIES[dr.cat].icon} ${DF.CATEGORIES[dr.cat].label}</span>
            ${dr.official ? '<span class="badge ok">Official classifier</span>' : ''}${dr.style ? '<span class="badge">Classifier-style</span>' : ''}${dr.sourced ? '<span class="badge ok">Sourced pars</span>' : ''}
          </div>
          <h3>${esc(dr.name)}</h3>
          <p class="how-t">${esc(dr.how)}</p>
          <details><summary>Setup, start & cues</summary>
            <p><b>Setup:</b> ${esc(dr.setup)}</p><p><b>Start:</b> ${esc(dr.start)}</p>
            ${dr.strings.length > 1 ? `<ol class="strings">${dr.strings.map((s, si) => `<li>${esc(s.label)} — par ${fmt(pars[si])}s</li>`).join('')}</ol>` : ''}
            <ul class="cues">${dr.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
            ${dr.style ? `<p class="muted small">${esc(dr.style)}</p>` : ''}
            ${dr.src ? `<p class="muted small">Source: ${dr.srcUrl ? `<a href="${dr.srcUrl}" target="_blank" rel="noopener">${esc(dr.src)}</a>` : esc(dr.src)}</p>` : ''}
          </details>
        </div>
        <div class="block-side">
          <div class="par-box"><small>${pars[0] == null ? 'Pace' : 'Par'}</small><b class="mono">${pars[0] == null ? (dr.strings[0].pace + 's') : (dr.strings.length > 1 ? 'Multi' : fmt(pars[0]))}</b></div>
          <label class="reps">Reps <input type="number" min="1" max="30" value="${b.reps}" data-reps="${i}"></label>
          <small class="muted">~${mins < 1 ? '<1' : mins.toFixed(1)} min</small>
          <div class="block-btns"><button class="btn btn-xs" data-swap="${i}">⇄ Swap</button><button class="btn btn-xs" data-del="${i}" title="Remove">✕</button></div>
        </div>
      </article>`;
    }
    render();
  }

  /* ═════════════════ RUNNER ═════════════════ */
  function runView() {
    const d = S();
    const plan = d.runPlan || d.plan;
    if (!plan) { go('#/build'); return; }
    const sport = plan.sport, level = plan.level;
    const results = plan.blocks.map(b => ({ drillId: b.drillId, grades: [], parStart: null, parEnd: null }));
    let bi = 0;            // block index
    let rep = 0;           // completed reps in current block
    let phase = 'idle';    // idle | standby | shooting | reset | drilldone
    let pars = [];         // current par per string for this block
    let timers = [];
    let tStart = 0, raf = 0, wake = null, curPar = null;
    const startedAt = Date.now();

    app.innerHTML = `
    <section class="runner ${st.display === 'timer' ? 'timer-only' : ''}">
      <div class="run-top">
        <button class="icon-btn" id="exitBtn" title="Exit (Esc)">✕</button>
        <div class="run-title">
          <small id="rBlock"></small>
          <h2 id="rName"></h2>
        </div>
        <div class="run-progress"><i id="rProg"></i></div>
        <button class="icon-btn" id="infoBtn" title="Drill info (I)">i</button>
        <button class="icon-btn" id="fsBtn" title="Full screen (F)">⤢</button>
      </div>

      <div class="run-stage range-bg ${st.bg}" id="stage"></div>
      <div class="scale-pill" id="scalePill"></div>
      <div class="flash" id="flash"></div>

      <aside class="run-info" id="runInfo"></aside>

      <div class="hud">
        <div class="hud-left">
          <div class="string-lab" id="rString"></div>
          <div class="rep-count"><b id="rRep" class="mono">0</b><span id="rRepOf">/ 0</span></div>
          <div class="rep-dots" id="rDots"></div>
        </div>
        <div class="hud-center">
          <div class="phase-lab" id="rPhase">READY</div>
          <div class="clock mono" id="rClock">0.00</div>
          <div class="par-ctl">
            <button class="btn btn-xs" id="parDown" title="Par −0.05 (↓)">−</button>
            <span>PAR <b class="mono" id="rPar">—</b></span>
            <button class="btn btn-xs" id="parUp" title="Par +0.05 (↑)">+</button>
          </div>
        </div>
        <div class="hud-right">
          <div class="grade" id="gradeBox">
            <button class="g-btn g-clean" id="gClean" title="Clean (C / Enter)">✓ <span>Clean</span></button>
            <button class="g-btn g-miss" id="gMiss" title="Miss / over par (X)">✕ <span>Miss</span></button>
          </div>
          <button class="btn btn-primary btn-go" id="goBtn">▶ START</button>
        </div>
      </div>

      <div class="drill-done" id="drillDone" hidden></div>
    </section>`;

    const stage = $('#stage');
    const els = { name: $('#rName'), block: $('#rBlock'), prog: $('#rProg'), str: $('#rString'), rep: $('#rRep'), repOf: $('#rRepOf'), dots: $('#rDots'), phase: $('#rPhase'), clock: $('#rClock'), par: $('#rPar'), go: $('#goBtn'), info: $('#runInfo'), pill: $('#scalePill'), flash: $('#flash'), done: $('#drillDone') };

    const block = () => plan.blocks[bi];
    const drill = () => DF.drill(block().drillId);
    const si = () => rep % drill().strings.length;

    function loadBlock() {
      const dr = drill();
      pars = dr.strings.map((_, i) => DF.parFor(dr, i, level));
      results[bi].parStart = [...pars];
      rep = 0; phase = 'idle';
      els.block.textContent = plan.series
        ? `Stage ${bi + 1} of ${plan.blocks.length} · ${block().reps} run${block().reps > 1 ? 's' : ''} each`
        : `Drill ${bi + 1} of ${plan.blocks.length} · ${DF.CATEGORIES[dr.cat].label}`;
      els.name.textContent = dr.name;
      els.info.innerHTML = `
        <h3>${esc(dr.name)}</h3>
        <p><b>Setup:</b> ${esc(dr.setup)}</p>
        <p><b>Start:</b> ${esc(dr.start)}</p>
        <p>${esc(dr.how)}</p>
        <ul class="cues">${dr.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        ${dr.style ? `<p class="muted small">${esc(dr.style)}</p>` : ''}
        <p class="muted small">Keys: <kbd>Space</kbd> start/pause · <kbd>C</kbd> clean · <kbd>X</kbd> miss · <kbd>↑↓</kbd> par · <kbd>N</kbd> next drill</p>`;
      // In a series, keep the stage clear during look-over; the brief is one tap away on "i".
      if (!(plan.series && bi > 0)) {
        els.info.classList.add('open');
        setTimeout(() => els.info.classList.remove('open'), 6000);
      } else els.info.classList.remove('open');
      els.done.hidden = true;
      updateHud(); drawStage(); setPhase('idle');
      if (plan.series?.auto && (bi > 0 || startedOnce)) lookover();
    }

    /* Series mode: count down a look-over period on the new stage, then start run 1 automatically. */
    let startedOnce = false;
    function lookover() {
      clearTimers();
      let left = plan.series.lookover;
      setPhase('lookover');
      const tick = () => {
        els.phase.textContent = `LOOK OVER · ${left}s`;
        els.clock.textContent = String(left);
        if (left === 3) DF.Audio.tick();
      };
      tick();
      DF.Audio.say(`Stage ${bi + 1}. ${drill().name}. ${drill().start}`);
      timers.push(setInterval(() => { left--; if (left <= 0) { clearTimers(); startRep(); } else tick(); }, 1000));
    }

    function drawStage() {
      if (st.display === 'timer') { els.pill.innerHTML = ''; return; }
      const dr = drill(); const s = dr.strings[si()];
      // Full stages are far wider than any screen at true scale, so they're always fit to the screen.
      const info = DF.renderAny(stage, dr, { sport, ppi: st.ppi, viewFt: st.viewFt, mode: dr.scene ? 'fill' : st.mode, focus: s.focus });
      if (info) els.pill.innerHTML = dr.scene ? `<b>Stage view</b>: fit to your screen, with every target in true proportion to the others.` : scaleNote(info);
    }

    function updateHud() {
      const dr = drill(); const b = block();
      const s = dr.strings[si()];
      curPar = pars[si()];
      els.rep.textContent = Math.min(phase === 'reset' ? rep : rep + 1, b.reps);
      els.repOf.textContent = `/ ${b.reps}`;
      els.str.textContent = s.label || (dr.scene ? 'Start: ' + dr.start : dr.kind === 'refine' ? 'Refinement — slow & perfect' : '');
      els.par.textContent = curPar == null ? `${s.pace}s pace` : fmt(curPar);
      const g = results[bi].grades;
      els.dots.innerHTML = Array.from({ length: b.reps }, (_, i) => `<i class="${g[i] === true ? 'c' : g[i] === false ? 'm' : i < rep ? 'u' : ''}"></i>`).join('');
      const doneReps = plan.blocks.slice(0, bi).reduce((a, x) => a + x.reps, 0) + rep;
      const allReps = plan.blocks.reduce((a, x) => a + x.reps, 0);
      els.prog.style.width = (doneReps / allReps * 100) + '%';
    }

    function setPhase(p) {
      phase = p;
      stage.classList.toggle('spinning', p === 'shooting' && !!drill().scene?.opts?.spin);
      document.querySelector('.runner').dataset.phase = p;
      const L = { idle: 'READY', standby: 'STANDBY', shooting: 'SHOOT', reset: 'RESET', drilldone: 'DONE', lookover: 'LOOK OVER' };
      els.phase.textContent = L[p];
      els.go.innerHTML = p === 'lookover' ? '▶ START NOW' : (p === 'idle' || p === 'drilldone') ? '▶ START' : '❚❚ PAUSE';
    }

    function clearTimers() { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; cancelAnimationFrame(raf); DF.Audio.cancelAll(); }

    function startRep() {
      if (rep >= block().reps) return finishBlock();
      clearTimers();
      updateHud(); drawStage();
      setPhase('standby');
      els.clock.textContent = '0.00';
      const s = drill().strings[si()];
      const delay = st.delayMin + Math.random() * (st.delayMax - st.delayMin);
      DF.Audio.say(rep === 0 ? 'Shooter ready. Stand by.' : 'Stand by.');
      const lead = st.voice ? 1.1 : 0; // let the voice finish
      const now = DF.Audio.now();
      tStart = now + lead + delay;
      const parLen = curPar ?? s.pace;
      DF.Audio.start(tStart);
      DF.Audio.par(tStart + parLen);
      const ms = (tStart - now) * 1000;
      timers.push(setTimeout(() => { setPhase('shooting'); flash('start'); tickClock(parLen); }, ms));
      timers.push(setTimeout(() => { flash('par'); endRep(parLen); }, ms + parLen * 1000));
    }

    function tickClock(parLen) {
      const loop = () => {
        const t = DF.Audio.now() - tStart;
        els.clock.textContent = Math.max(0, Math.min(t, parLen)).toFixed(2);
        if (phase === 'shooting') raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    function endRep(parLen) {
      cancelAnimationFrame(raf);
      els.clock.textContent = parLen.toFixed(2);
      rep++;
      results[bi].done = rep;
      setPhase('reset');
      updateHud();
      if (rep >= block().reps) { timers.push(setTimeout(finishBlock, st.reset * 1000)); return; }
      if (st.auto || plan.series?.auto) {
        let left = st.reset;
        els.phase.textContent = `RESET ${left}`;
        const iv = setInterval(() => { left--; if (phase !== 'reset') return clearInterval(iv); els.phase.textContent = left > 0 ? `RESET ${left}` : 'RESET'; }, 1000);
        timers.push(setTimeout(() => { clearInterval(iv); if (phase === 'reset') startRep(); }, st.reset * 1000));
      } else {
        timers.push(setTimeout(() => { if (phase === 'reset') setPhase('idle'); }, 400));
      }
    }

    function grade(ok) {
      // grade the most recent completed rep (or the one in progress after par)
      const idx = rep - 1;
      if (idx < 0) return;
      results[bi].grades[idx] = ok;
      updateHud();
      const b = ok ? $('#gClean') : $('#gMiss');
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    }

    function finishBlock() {
      clearTimers();
      setPhase('drilldone');
      const dr = drill(); const r = results[bi];
      const graded = r.grades.filter(g => g !== undefined && g !== null);
      const clean = graded.filter(Boolean).length;
      let verdict = '', change = 0;
      if (pars[0] != null && graded.length >= 5) {
        const ratio = clean / graded.length;
        if (ratio >= 0.9) { change = -0.1; verdict = `${clean}/${graded.length} clean — par drops 0.10s. Keep pushing.`; }
        else if (ratio < 0.8) { change = +0.1; verdict = `${clean}/${graded.length} clean — par goes up 0.10s. Get it clean, then speed up.`; }
        else verdict = `${clean}/${graded.length} clean — par holds. Right on the edge, that's where you grow.`;
        if (change) pars = pars.map(p => DF.round2(Math.max(0.3, p + change)));
      } else if (pars[0] != null) {
        verdict = graded.length ? `${clean}/${graded.length} clean. Grade at least 5 reps for automatic par changes.` : 'Tip: tap ✓ / ✕ (or press C / X) after each rep and ParForge will move your par.';
      } else verdict = 'Refinement block done. Smooth is the goal here.';
      if (dr.scene) verdict = graded.length ? `${clean}/${graded.length} clean runs.` : 'Stage done. Tap ✓ / ✕ after each run to track clean runs.';
      pars.forEach((p, i) => { if (p != null) DF.setPar(dr.id, i, p); });
      r.parEnd = [...pars];
      const last = bi >= plan.blocks.length - 1;
      const next = last ? null : DF.drill(plan.blocks[bi + 1].drillId);
      els.done.hidden = false;
      els.done.innerHTML = `
        <div class="dd-card">
          <p class="eyebrow">${dr.scene ? (plan.series ? `Stage ${bi + 1} of ${plan.blocks.length} complete` : 'Stage complete') : 'Drill complete'}</p>
          <h2>${esc(dr.name)}</h2>
          <p class="dd-verdict ${change < 0 ? 'ok-t' : change > 0 ? 'warn-t' : ''}">${verdict}</p>
          ${change ? `<div class="dd-par"><span class="mono">${fmt(r.parStart[0])}</span> → <b class="mono">${fmt(pars[0])}</b><small>new par saved</small></div>` : ''}
          ${next ? `<p class="muted">Up next: <b>${esc(next.name)}</b> — ${esc(next.start)}</p>` : ''}
          <div class="dd-btns">
            <button class="btn btn-ghost" id="ddAgain">↺ Run it again</button>
            ${dr.scene ? `<button class="btn btn-ghost" id="ddSave">${dr.scene.saved ? '★ Saved' : '☆ Save stage'}</button>` : ''}
            <button class="btn btn-primary btn-lg" id="ddNext">${last ? 'Finish session ✓' : dr.scene ? 'Next stage →' : 'Next drill →'}</button>
          </div>
        </div>`;
      $('#ddAgain').onclick = () => { clearTimers(); results[bi].grades = []; loadBlock(); };
      $('#ddNext').onclick = nextBlock;
      if ($('#ddSave')) $('#ddSave').onclick = () => {
        const sc = dr.scene;
        d.stages = d.stages || [];
        if (!d.stages.some(x => x.id === sc.id)) d.stages.unshift(sc);
        (d.stages.find(x => x.id === sc.id) || sc).saved = true; sc.saved = true;
        DF.store.save(); $('#ddSave').textContent = '★ Saved';
      };
      DF.Audio.say(last ? 'Session complete.' : dr.scene ? 'Stage complete.' : 'Drill complete.');
      // Series mode: move on to the next stage by itself after a short pause.
      if (plan.series?.auto && !last) {
        let left = 6;
        const btn = $('#ddNext');
        const tick = () => { btn.textContent = `Next stage in ${left}s →`; };
        tick();
        timers.push(setInterval(() => { left--; if (left <= 0) nextBlock(); else tick(); }, 1000));
      }
    }

    function nextBlock() {
      clearTimers();
      if (bi >= plan.blocks.length - 1) return finishSession();
      bi++; loadBlock();
    }

    function finishSession() {
      clearTimers();
      const seconds = Math.round((Date.now() - startedAt) / 1000);
      const blocks = results.filter(r => r.done);
      const entry = {
        at: Date.now(), seconds, sport,
        reps: results.reduce((a, r) => a + (r.done || 0), 0),
        clean: results.reduce((a, r) => a + r.grades.filter(g => g === true).length, 0),
        graded: results.reduce((a, r) => a + r.grades.filter(g => g === true || g === false).length, 0),
        drills: blocks.map(r => ({ id: r.drillId, name: DF.drill(r.drillId)?.name, parStart: r.parStart?.[0] ?? null, parEnd: r.parEnd?.[0] ?? null, clean: r.grades.filter(g => g === true).length, graded: r.grades.filter(g => g === true || g === false).length })),
      };
      if (entry.reps > 0) { d.history.push(entry); }
      d.lastSession = entry;
      delete d.runPlan;
      DF.store.save();
      go('#/done');
    }

    function togglePlay() {
      DF.Audio.unlock();
      startedOnce = true;
      if (phase === 'idle' || phase === 'lookover') { clearTimers(); startRep(); }
      else if (phase === 'drilldone') nextBlock();
      else { clearTimers(); setPhase('idle'); updateHud(); }
    }

    function flash(kind) {
      if (!st.flash) return;
      els.flash.className = 'flash ' + kind;
      void els.flash.offsetWidth;
      els.flash.classList.add('go');
    }

    function nudgePar(dv) {
      const i = si(); if (pars[i] == null) return;
      pars[i] = DF.round2(Math.max(0.3, pars[i] + dv));
      DF.setPar(drill().id, i, pars[i]);
      updateHud();
    }

    els.go.onclick = togglePlay;
    $('#gClean').onclick = () => grade(true);
    $('#gMiss').onclick = () => grade(false);
    $('#parUp').onclick = () => nudgePar(0.05);
    $('#parDown').onclick = () => nudgePar(-0.05);
    $('#exitBtn').onclick = () => { if (rep > 0 || bi > 0) finishSession(); else { clearTimers(); delete d.runPlan; go(plan.back || (d.plan ? '#/plan' : '#/library')); } };
    $('#infoBtn').onclick = () => els.info.classList.toggle('open');
    $('#fsBtn').onclick = toggleFs;
    stage.onclick = () => els.info.classList.remove('open');

    const onKey = e => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); togglePlay(); }
      else if (k === 'c' || k === 'enter') { e.preventDefault(); if (phase === 'drilldone') nextBlock(); else grade(true); }
      else if (k === 'x' || k === 'm' || k === 'backspace') grade(false);
      else if (k === 'arrowup') { e.preventDefault(); nudgePar(0.05); }
      else if (k === 'arrowdown') { e.preventDefault(); nudgePar(-0.05); }
      else if (k === 'n') finishBlock();
      else if (k === 'i') els.info.classList.toggle('open');
      else if (k === 'f') toggleFs();
      else if (k === 'escape' && !document.fullscreenElement) $('#exitBtn').click();
    };
    const onResize = () => drawStage();
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    const reqWake = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch (e) {} };
    reqWake();
    const onVis = () => { if (document.visibilityState === 'visible') reqWake(); };
    document.addEventListener('visibilitychange', onVis);

    requestAnimationFrame(loadBlock);

    return () => {
      clearTimers();
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      try { wake?.release(); } catch (e) {}
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }

  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  /* ═════════════════ SUMMARY ═════════════════ */
  function summaryView() {
    const d = S(); const s = d.lastSession;
    if (!s) { go('#/'); return; }
    const pct = s.graded ? Math.round(s.clean / s.graded * 100) : null;
    app.innerHTML = `
    <section class="summary">
      <p class="eyebrow">Session complete</p>
      <h1>Nice work. <span class="accent">${DF.streak()}-day streak.</span></h1>
      <div class="stat-strip big">
        <div><b>${Math.round(s.seconds / 60)}</b><span>minutes</span></div>
        <div><b>${s.reps}</b><span>reps</span></div>
        <div><b>${pct == null ? '—' : pct + '%'}</b><span>clean (graded)</span></div>
        <div><b>${s.drills.length}</b><span>drills</span></div>
      </div>
      <div class="sum-list">
        ${s.drills.map(x => {
          const dr = DF.drill(x.id) || { cat: 'stage', name: x.name || 'Random stage' }; const delta = x.parStart != null && x.parEnd != null ? x.parEnd - x.parStart : 0;
          return `<div class="sum-row"><span class="cat">${DF.CATEGORIES[dr.cat].icon}</span><b>${esc(dr.name)}</b>
            <span class="muted">${x.graded ? `${x.clean}/${x.graded} clean` : 'ungraded'}</span>
            <span class="mono ${delta < 0 ? 'ok-t' : delta > 0 ? 'warn-t' : ''}">${x.parEnd != null ? `${fmt(x.parStart)} → ${fmt(x.parEnd)}` : 'pace'}</span></div>`;
        }).join('')}
      </div>
      <div class="safety slim"><b>Done dry firing?</b> Say it out loud, put the gun away, and don't pick it back up for "one more rep."</div>
      <div class="cta-row"><a class="btn btn-primary btn-lg" href="#/build">Plan tomorrow →</a><a class="btn btn-ghost btn-lg" href="#/history">View history</a></div>
    </section>`;
  }

  /* ═════════════════ STAGE GENERATOR ═════════════════ */
  function stagesView() {
    const d = S();
    d.stageOpts = Object.assign({}, DF.STAGE_DEFAULTS, d.stageOpts || {});
    d.stages = d.stages || [];
    const o = d.stageOpts;
    d.seriesOpts = Object.assign({ runs: 3, count: 10, lookover: 20, source: 'random' }, d.seriesOpts || {});
    const so = d.seriesOpts;
    d.playlist = (d.playlist || []).filter(id => d.stages.some(x => x.id === id));
    const findStage = id => d.stages.find(x => x.id === id);
    const fromHash = /series=1/.test(location.hash);
    let sport = d.stageSport || d.profile?.sport || 'uspsa';
    const level = d.profile?.level ?? 0;
    let showOrder = false;
    const fresh = /new=1/.test(location.hash);
    if (fresh || fromHash) history.replaceState(null, '', '#/stages');
    let cur = !fresh && d.stages.find(x => x.id === d.currentStage);
    if (!cur) cur = make();

    function make() {
      const stg = DF.generateStage(o, sport);
      d.stages = [stg, ...d.stages].filter((x, i) => x.saved || i < 12);
      d.currentStage = stg.id;
      DF.store.save();
      return stg;
    }

    const SIZE_L = { short: 'Short course', medium: 'Medium course', long: 'Field course' };
    const TOGGLES = [['star', 'Texas Star'], ['poppers', 'Poppers'], ['plates', 'Plates & racks'], ['ns', 'No-shoots'], ['hc', 'Hard cover'], ['props', 'Barrels & walls'], ['spin', 'Star spins on the beep']];

    function stepper(label, key, val, min, max, unit, step = 1) {
      return `<div class="stepper"><small>${label}</small>
        <div class="stp"><button class="btn btn-xs" data-stp="${key}" data-d="${-step}" data-min="${min}" data-max="${max}">−</button>
        <b class="mono">${val}${unit}</b>
        <button class="btn btn-xs" data-stp="${key}" data-d="${step}" data-min="${min}" data-max="${max}">+</button></div></div>`;
    }
    function seriesList() {
      return so.source === 'playlist' ? d.playlist.map(findStage).filter(Boolean) : null;
    }
    function seriesMinutes() {
      const list = seriesList() || Array(so.count).fill(cur);
      const sec = list.reduce((a, x) => a + so.lookover + 8 + so.runs * ((st.delayMin + st.delayMax) / 2 + DF.stagePar(x)[level] + st.reset + 1), 0);
      return Math.round(sec / 60);
    }
    function playlistPanel() {
      const list = seriesList();
      const inList = d.playlist.includes(cur.id);
      return `
        <div class="pl">
          <div class="pl-head">
            <b>Your playlist</b><span class="muted small">${list.length} stage${list.length === 1 ? '' : 's'}. Runs top to bottom.</span>
            <button class="btn btn-sm ${inList ? '' : 'btn-primary'}" id="plAdd" ${inList ? 'disabled' : ''}>${inList ? '✓ This stage is in the playlist' : '+ Add this stage (' + esc(cur.name) + ')'}</button>
          </div>
          ${list.length ? `<ol class="pl-list">${list.map((x, i) => `
            <li class="${x.id === cur.id ? 'on' : ''}">
              <span class="pl-n mono">${i + 1}</span>
              <button class="pl-name" data-stg="${x.id}"><b>${esc(x.name)}</b><small>${x.sport.toUpperCase()} · ${SIZE_L[x.size]} · ${x.rounds} rds</small></button>
              <span class="pl-btns">
                <button class="btn btn-xs" data-pl="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="Move up">↑</button>
                <button class="btn btn-xs" data-pl="down" data-i="${i}" ${i === list.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
                <button class="btn btn-xs" data-pl="del" data-i="${i}" title="Remove">✕</button>
              </span>
            </li>`).join('')}</ol>`
          : `<p class="hint pl-empty">Empty. Use <b>🎲 New stage</b> or pick one from "Recent & saved stages" below, then press <b>+ Add this stage</b>. Repeat to build the order you want.</p>`}
        </div>`;
    }

    function render() {
      const dr = DF.stageDrill(cur.id);
      const par = DF.parFor(dr, 0, level);
      const c = cur.counts;
      const usp = cur.sport === 'uspsa';
      app.innerHTML = `
      <section class="stg">
        <header class="plan-head">
          <div>
            <p class="eyebrow">Stage generator · ${cur.sport.toUpperCase()}</p>
            <h1>${esc(cur.name)}</h1>
            <div class="chips">
              <span class="chip">${SIZE_L[cur.size]}</span>
              <span class="chip chip-a">${cur.rounds} rounds</span>
              ${c.paper ? `<span class="chip">${c.paper} paper</span>` : ''}${c.noshoot ? `<span class="chip">${c.noshoot} no-shoot</span>` : ''}
              ${c.popper ? `<span class="chip">${c.popper} popper</span>` : ''}${c.plate ? `<span class="chip">${c.plate} plate</span>` : ''}
              ${c.rack ? `<span class="chip">plate rack</span>` : ''}${c.star ? `<span class="chip chip-a">Texas Star</span>` : ''}
            </div>
          </div>
          <div class="plan-actions">
            <button class="btn btn-ghost btn-lg" id="stgNew">🎲 New stage</button>
            <button class="btn btn-ghost btn-lg" id="stgToSeries">⏭ Stage series</button>
            <button class="btn btn-primary btn-lg" id="stgShoot">▶ Shoot this stage ×${so.runs}</button>
          </div>
        </header>

        <div class="stg-main">
          <div class="stg-view-wrap">
            <div class="stg-view" id="stgView"></div>
            <div class="stg-tools">
              <button class="btn btn-xs" id="stgOrder">${showOrder ? 'Hide' : 'Show'} suggested order</button>
              <button class="btn btn-xs" id="stgSave">${cur.saved ? '★ Saved' : '☆ Save stage'}</button>
            </div>
          </div>
          <aside class="panel stg-brief">
            <h3>Stage brief</h3>
            <dl>
              <dt>Start</dt><dd>${esc(cur.start)}</dd>
              <dt>Course</dt><dd>${esc(dr.setup)}</dd>
              <dt>Procedure</dt><dd>${esc(dr.how)}</dd>
              <dt>Your par</dt><dd><b class="mono accent big-num">${fmt(par)}s</b></dd>
              ${usp ? `<dt>Hit factor at par, all A's</dt><dd><b class="mono">${(cur.rounds * 5 / par).toFixed(2)}</b> <small class="muted">(${cur.rounds * 5} pts)</small></dd>` : ''}
            </dl>
            <p class="muted small">The par is an estimate built from draw, split, transition, steel and reload times for your level (one reload every 15 rounds). It adjusts as you grade runs. There's no movement: you shoot the whole stage from one spot.</p>
          </aside>
        </div>

        <div class="panel stg-series" id="seriesPanel">
          <div class="stg-series-head">
            <div>
              <h3>Stage series <span class="badge ok">hands-free</span></h3>
              <p class="hint">Shoots a list of stages one after another. Each new stage gets a look-over countdown and then starts on its own, so you never have to walk back to the screen.</p>
              <div class="seg" id="seriesSrc">
                <button data-v="random" class="${so.source === 'random' ? 'on' : ''}">🎲 Random stages</button>
                <button data-v="playlist" class="${so.source === 'playlist' ? 'on' : ''}">📋 My playlist (pick & order)</button>
              </div>
            </div>
            ${so.source === 'playlist'
              ? `<button class="btn btn-primary btn-lg" id="seriesGo" ${seriesList().length ? '' : 'disabled'}>▶ Start playlist (${seriesList().length})</button>`
              : `<button class="btn btn-primary btn-lg" id="seriesGo">▶ Start ${so.count}-stage series</button>`}
          </div>
          ${so.source === 'playlist' ? playlistPanel() : `<p class="hint">Starts with the stage shown above, then ${so.count - 1} brand-new random stages using your generator options.</p>`}
          <div class="series-grid">
            ${stepper('Runs per stage', 'runs', so.runs, 1, 10, '')}
            ${so.source === 'playlist' ? `<div class="series-est"><small>Stages</small><b class="mono">${seriesList().length}</b></div>` : stepper('Stages in series', 'count', so.count, 2, 25, '')}
            ${stepper('Look-over time', 'lookover', so.lookover, 5, 90, 's', 5)}
            <div class="series-est"><small>Estimated time</small><b class="mono">~${seriesMinutes()} min</b></div>
          </div>
        </div>

        <div class="panel stg-opts">
          <h3>Generator options <small class="muted">(changing one rolls a new stage)</small></h3>
          <div class="stg-opt-row">
            <div class="seg" id="stgSport"><button data-v="uspsa" class="${sport === 'uspsa' ? 'on' : ''}">USPSA</button><button data-v="idpa" class="${sport === 'idpa' ? 'on' : ''}">IDPA</button></div>
            <div class="seg" id="stgSize">${['short', 'medium', 'long'].map(z => `<button data-v="${z}" class="${o.size === z ? 'on' : ''}">${SIZE_L[z]}</button>`).join('')}</div>
          </div>
          <div class="filter-row">${TOGGLES.map(([k, l]) => `<button class="fchip ${o[k] ? 'on' : ''}" data-opt="${k}">${o[k] ? '✓' : '+'} ${l}</button>`).join('')}</div>
          ${sport === 'idpa' && o.star ? '<p class="hint">Texas Stars are rare in IDPA, so IDPA stages don\'t include one.</p>' : ''}
        </div>

        ${d.stages.length > 1 ? `<h2>Recent & saved stages</h2>
        <div class="stg-recent">${d.stages.map(x => `<button class="stg-rc ${x.id === cur.id ? 'on' : ''}" data-stg="${x.id}">
          <b>${x.saved ? '★ ' : ''}${esc(x.name)}</b><span>${x.sport.toUpperCase()} · ${SIZE_L[x.size]} · ${x.rounds} rds${d.playlist.includes(x.id) ? ` · <em class="accent">#${d.playlist.indexOf(x.id) + 1} in playlist</em>` : ''}</span></button>`).join('')}</div>` : ''}
      </section>`;

      const view = $('#stgView');
      const draw = () => DF.renderStage(view, cur, { ppi: 96, viewFt: 8, mode: 'fill', order: showOrder });
      requestAnimationFrame(draw);
      onResize = draw;

      $('#stgNew').onclick = () => { cur = make(); render(); };
      $('#stgShoot').onclick = () => {
        d.runPlan = { blocks: [{ phase: 'test', drillId: 'stage:' + cur.id, reps: so.runs }], sport: cur.sport, level, minutes: 0, back: '#/stages' };
        DF.store.save(); DF.Audio.unlock(); go('#/run');
      };
      $('#seriesGo').onclick = () => {
        let list;
        if (so.source === 'playlist') {
          list = seriesList();
          if (!list.length) return;
        } else {
          // Current stage first, then fresh random stages with the same options.
          list = [cur];
          for (let i = 1; i < so.count; i++) list.push(DF.generateStage(o, sport));
          d.seriesStages = list.slice(1);
        }
        d.runPlan = {
          blocks: list.map(x => ({ phase: 'test', drillId: 'stage:' + x.id, reps: so.runs })),
          sport: list[0].sport, level, minutes: 0, back: '#/stages',
          series: { auto: true, lookover: so.lookover },
        };
        DF.store.save(); DF.Audio.unlock(); go('#/run');
      };
      $$('[data-stp]').forEach(b => b.onclick = () => {
        const k = b.dataset.stp;
        so[k] = Math.max(+b.dataset.min, Math.min(+b.dataset.max, so[k] + +b.dataset.d));
        DF.store.save(); render();
      });
      $('#stgToSeries').onclick = jumpToSeries;
      seg('#seriesSrc', v => { so.source = v; render(); jumpToSeries(); });
      if ($('#plAdd')) $('#plAdd').onclick = () => {
        cur.saved = true; // playlist stages are kept permanently
        if (!d.playlist.includes(cur.id)) d.playlist.push(cur.id);
        DF.store.save(); render(); jumpToSeries();
      };
      $$('[data-pl]').forEach(b => b.onclick = () => {
        const i = +b.dataset.i, a = d.playlist;
        if (b.dataset.pl === 'up') [a[i - 1], a[i]] = [a[i], a[i - 1]];
        if (b.dataset.pl === 'down') [a[i + 1], a[i]] = [a[i], a[i + 1]];
        if (b.dataset.pl === 'del') a.splice(i, 1);
        DF.store.save(); render(); jumpToSeries(false);
      });
      $('#stgOrder').onclick = () => { showOrder = !showOrder; render(); };
      $('#stgSave').onclick = () => { cur.saved = !cur.saved || d.playlist.includes(cur.id); DF.store.save(); render(); };
      seg('#stgSport', v => { sport = d.stageSport = v; cur = make(); render(); });
      seg('#stgSize', v => { o.size = v; cur = make(); render(); });
      $$('[data-opt]').forEach(b => b.onclick = () => { const k = b.dataset.opt; o[k] = !o[k]; if (k === 'spin') { cur.opts.spin = o.spin; DF.store.save(); } else cur = make(); render(); });
      $$('[data-stg]').forEach(b => b.onclick = () => { cur = d.stages.find(x => x.id === b.dataset.stg); d.currentStage = cur.id; DF.store.save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }

    function jumpToSeries(flash = true) {
      const el = $('#seriesPanel'); if (!el) return;
      el.scrollIntoView({ behavior: flash ? 'smooth' : 'auto', block: 'start' });
      if (flash) { el.classList.remove('hl'); void el.offsetWidth; el.classList.add('hl'); }
    }

    let onResize = () => {};
    const resize = () => onResize();
    window.addEventListener('resize', resize);
    render();
    if (fromHash) requestAnimationFrame(() => jumpToSeries());
    return () => window.removeEventListener('resize', resize);
  }

  /* ═════════════════ LIBRARY ═════════════════ */
  function library() {
    const d = S();
    let sport = d.profile?.sport || 'uspsa';
    let cat = 'all';
    let level = d.profile?.level ?? 0;
    function render() {
      const list = DF.DRILLS.filter(x => x.sports.includes(sport) && (cat === 'all' || x.cat === cat));
      app.innerHTML = `
      <section class="lib">
        <header class="lib-head">
          <div><p class="eyebrow">Drill library</p><h1>${list.length} drills, standards & classifiers</h1></div>
          <div class="seg" id="libSport"><button data-v="uspsa" class="${sport === 'uspsa' ? 'on' : ''}">USPSA</button><button data-v="idpa" class="${sport === 'idpa' ? 'on' : ''}">IDPA</button></div>
        </header>
        <div class="filter-row">
          <button class="fchip ${cat === 'all' ? 'on' : ''}" data-cat="all">All</button>
          ${Object.entries(DF.CATEGORIES).map(([k, c]) => `<button class="fchip ${cat === k ? 'on' : ''}" data-cat="${k}">${c.icon} ${c.label}</button>`).join('')}
        </div>
        <div class="lib-grid">
          ${list.map(dr => {
            const p = dr.strings[0].par;
            return `<article class="lcard">
              <div class="lcard-mini range-bg dark" data-mini="${dr.id}"></div>
              <div class="lcard-body">
                <div class="block-top"><span class="cat">${DF.CATEGORIES[dr.cat].icon} ${DF.CATEGORIES[dr.cat].label}</span>
                ${dr.official ? '<span class="badge ok">Official</span>' : ''}${dr.style ? '<span class="badge">Classifier-style</span>' : ''}${dr.sourced ? '<span class="badge ok">Sourced pars</span>' : ''}</div>
                <h3>${esc(dr.name)}</h3>
                <p class="how-t">${esc(dr.how)}</p>
                <p class="muted small"><b>Start:</b> ${esc(dr.start)}</p>
                ${dr.src ? `<p class="muted small">Source: ${dr.srcUrl ? `<a href="${dr.srcUrl}" target="_blank" rel="noopener">${esc(dr.src)}</a>` : esc(dr.src)}</p>` : ''}
                <div class="lcard-foot">
                  <div class="par-tiers">${p ? p.map((v, i) => `<span class="${i === level ? 'on' : ''}" title="${DF.LEVELS[sport][i].label}">${v.toFixed(2)}</span>`).join('') : `<span class="on">${dr.strings[0].pace}s pace</span>`}${dr.strings.length > 1 ? `<small>${dr.strings.length} strings</small>` : ''}</div>
                  <div class="lcard-btns">
                    ${d.plan ? `<button class="btn btn-xs" data-add="${dr.id}">+ Plan</button>` : ''}
                    <button class="btn btn-xs btn-primary" data-run="${dr.id}">▶ Run</button>
                  </div>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>`;
      $$('[data-mini]').forEach(el => DF.renderTargets(el, DF.drill(el.dataset.mini).targets, { sport, ppi: 96, viewFt: 8, mode: 'fill' }));
      seg('#libSport', v => { sport = v; render(); });
      $$('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; render(); });
      $$('[data-run]').forEach(b => b.onclick = () => {
        const dr = DF.drill(b.dataset.run);
        d.runPlan = { blocks: [{ phase: 'focus', drillId: dr.id, reps: dr.reps }], sport, level, minutes: 0 };
        DF.store.save(); DF.Audio.unlock(); go('#/run');
      });
      $$('[data-add]').forEach(b => b.onclick = () => {
        const dr = DF.drill(b.dataset.add);
        d.plan.blocks.push({ phase: 'focus', drillId: dr.id, reps: dr.reps }); DF.store.save();
        b.textContent = '✓ Added'; b.disabled = true;
      });
    }
    render();
  }

  /* ═════════════════ PLAYBOOK ═════════════════ */
  function playbook() {
    app.innerHTML = `
    <section class="pb">
      <p class="eyebrow">Coach's playbook</p>
      <h1>What the best shooters say about dry fire</h1>
      <p class="lede">ParForge is built on these rules. Each one links to where it came from.</p>
      <div class="pb-grid">
        ${DF.PLAYBOOK.map((x, i) => `<article class="pb-card"><span class="n mono">${String(i + 1).padStart(2, '0')}</span><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p><a href="${x.url}" target="_blank" rel="noopener">${esc(x.src)} ↗</a></article>`).join('')}
      </div>

      <h2>A good 15-minute session looks like this</h2>
      <div class="pb-split">
        <div class="pb-bar"><i style="flex:2" class="tl-warmup"><span>Warm-up · 2 min</span></i><i style="flex:5" class="tl-focus"><span>Priority skill · 5 min</span></i><i style="flex:3.5" class="tl-focus alt"><span>Skill 2 · 3.5 min</span></i><i style="flex:1.5" class="tl-focus"><span>Skill 3</span></i><i style="flex:3" class="tl-test"><span>Test · 3 min</span></i></div>
        <ul class="cues">
          <li><b>Warm-up:</b> slow, perfect reps. No par, just the beep as a pacer.</li>
          <li><b>Focus blocks:</b> work on par. Most reps should be just barely makeable.</li>
          <li><b>Test:</b> a classifier or standard, run "cold" at your par. This tells you if the work carried over.</li>
        </ul>
      </div>

      <h2>How the par progression works</h2>
      <div class="pb-rules">
        <div><b class="ok-t">9–10 / 10 clean</b><span>Par drops 0.10s</span></div>
        <div><b>8 / 10 clean</b><span>Par holds</span></div>
        <div><b class="warn-t">Under 8 / 10</b><span>Par goes up 0.10s</span></div>
      </div>
      <p class="muted">"Clean" means you called every shot as a good hit <em>and</em> finished before the par beep. If you're unsure, it's a miss.</p>

      <h2>Already have a timer app?</h2>
      <p>Phone apps like Dry Fire Pro, PlinkPal, IPSC Tracker and Par Timer Pro are good timers, and some can even hear the trigger click. ParForge is different: it <b>plans</b> the session from your goals, <b>draws</b> true-scale targets, and <b>moves your par</b> as you improve. It's free, runs in the browser, and keeps everything on your device.</p>

      <div class="safety">
        <h4>⚠ Safety rules</h4>
        <p>1. No ammunition in the dry-fire room — none. 2. Check unloaded, then check again. 3. Use a backstop that would stop a round. 4. Only dry fire at targets you'd be OK shooting. 5. When you're done, say "I'm done," put the gun away, and walk away.</p>
      </div>
    </section>`;
  }

  /* ═════════════════ SETUP ═════════════════ */
  function setupView() {
    const sport = S().profile?.sport || 'uspsa';
    app.innerHTML = `
    <section class="setup">
      <p class="eyebrow">Setup</p>
      <h1>Screen, timer & sound</h1>
      ${displayControls()}
      <div class="setup-grid">
        <div class="panel">
          <h3>Timer</h3>
          <label class="field">Random start delay <span class="mono" id="dlyVal">${st.delayMin.toFixed(1)}–${st.delayMax.toFixed(1)}s</span></label>
          <div class="dual"><input type="range" id="dlyMin" min="0.5" max="5" step="0.1" value="${st.delayMin}"><input type="range" id="dlyMax" min="1" max="8" step="0.1" value="${st.delayMax}"></div>
          <label class="field">Reset time between reps <span class="mono" id="rstVal">${st.reset}s</span></label>
          <input type="range" id="rst" min="2" max="15" step="1" value="${st.reset}">
          <label class="toggle"><input type="checkbox" id="auto" ${st.auto ? 'checked' : ''}><span></span> Auto-cycle reps (hands-free)</label>
          <label class="toggle"><input type="checkbox" id="voice" ${st.voice ? 'checked' : ''}><span></span> Spoken range commands ("Shooter ready. Stand by.")</label>
          <label class="toggle"><input type="checkbox" id="flashT" ${st.flash ? 'checked' : ''}><span></span> Flash the screen on beeps (for ear pro)</label>
        </div>
        <div class="panel">
          <h3>Sound & look</h3>
          <label class="field">Volume <span class="mono" id="volVal">${Math.round(st.volume * 100)}%</span></label>
          <input type="range" id="vol" min="0" max="1" step="0.05" value="${st.volume}">
          <label class="field">Beep pitch</label>
          <div class="seg" id="pitchSeg">${['low', 'mid', 'high'].map(p => `<button data-v="${p}" class="${st.pitch === p ? 'on' : ''}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('')}</div>
          <div class="row-inline"><button class="btn" id="testStart">▶ Test start beep</button><button class="btn" id="testPar">▶ Test par beep</button></div>
          <label class="field">Range background</label>
          <div class="seg" id="bgSeg">${[['dark', 'Dark'], ['berm', 'Berm'], ['light', 'Light']].map(([v, l]) => `<button data-v="${v}" class="${st.bg === v ? 'on' : ''}">${l}</button>`).join('')}</div>
          <hr>
          <button class="btn btn-danger btn-sm" id="resetAll">Reset all data (goals, pars, history)</button>
        </div>
      </div>
    </section>`;
    wireDisplayControls(sport);
    const dl = () => { $('#dlyVal').textContent = `${st.delayMin.toFixed(1)}–${st.delayMax.toFixed(1)}s`; DF.store.save(); };
    $('#dlyMin').oninput = e => { st.delayMin = +e.target.value; if (st.delayMax < st.delayMin + 0.5) { st.delayMax = st.delayMin + 0.5; $('#dlyMax').value = st.delayMax; } dl(); };
    $('#dlyMax').oninput = e => { st.delayMax = Math.max(+e.target.value, st.delayMin + 0.5); dl(); };
    $('#rst').oninput = e => { st.reset = +e.target.value; $('#rstVal').textContent = st.reset + 's'; DF.store.save(); };
    $('#vol').oninput = e => { st.volume = +e.target.value; $('#volVal').textContent = Math.round(st.volume * 100) + '%'; DF.store.save(); };
    [['auto', 'auto'], ['voice', 'voice'], ['flashT', 'flash']].forEach(([id, key]) => $('#' + id).onchange = e => { st[key] = e.target.checked; DF.store.save(); });
    seg('#pitchSeg', v => { st.pitch = v; DF.Audio.start(); });
    seg('#bgSeg', v => { st.bg = v; $('#calPreview').className = 'preview range-bg ' + v; });
    $('#testStart').onclick = () => DF.Audio.start();
    $('#testPar').onclick = () => DF.Audio.par();
    $('#resetAll').onclick = () => { if (confirm('Erase your goals, personal pars and session history?')) DF.store.reset(); };
  }

  /* ═════════════════ HISTORY ═════════════════ */
  function historyView() {
    const d = S(); const h = [...d.history].reverse();
    const pars = Object.entries(d.pars).filter(([id]) => DF.drill(id));
    app.innerHTML = `
    <section class="hist">
      <p class="eyebrow">Progress</p>
      <h1>Your dry-fire log</h1>
      ${h.length ? `
      <div class="stat-strip">
        <div><b>${DF.streak()}</b><span>day streak</span></div>
        <div><b>${h.length}</b><span>sessions</span></div>
        <div><b>${Math.round(h.reduce((a, x) => a + x.seconds, 0) / 60)}</b><span>minutes</span></div>
        <div><b>${h.reduce((a, x) => a + x.reps, 0)}</b><span>reps</span></div>
      </div>
      <div class="cal-heat">${heat(d.history)}</div>` : `<p class="lede">No sessions yet. <a href="#/build">Build your first one →</a></p>`}
      ${DF.benchProgress().length ? `<h2>Benchmark goals</h2>${benchStrip()}` : ''}
      ${pars.length ? `<h2>Your current par times</h2>
      <div class="par-table">${pars.map(([id, v]) => { const dr = DF.drill(id); return Object.entries(v).map(([si, p]) => `<div><span>${DF.CATEGORIES[dr.cat].icon} ${esc(dr.name)}${dr.strings.length > 1 ? ` <small class="muted">${esc(dr.strings[si].label)}</small>` : ''}</span><b class="mono">${fmt(p)}</b></div>`).join(''); }).join('')}</div>` : ''}
      ${h.length ? `<h2>Sessions</h2><div class="sum-list">${h.slice(0, 40).map(x => `
        <div class="sum-row"><span class="cat">${x.sport.toUpperCase()}</span><b>${new Date(x.at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</b>
        <span class="muted">${Math.round(x.seconds / 60)} min · ${x.reps} reps · ${x.drills.length} drills</span>
        <span class="mono">${x.graded ? Math.round(x.clean / x.graded * 100) + '% clean' : ''}</span></div>`).join('')}</div>` : ''}
    </section>`;
  }

  function heat(hist) {
    const byDay = {};
    hist.forEach(x => { const k = new Date(x.at).toDateString(); byDay[k] = (byDay[k] || 0) + x.seconds; });
    const cells = [];
    const d = new Date(); d.setDate(d.getDate() - 83);
    for (let i = 0; i < 84; i++) {
      const s = byDay[d.toDateString()] || 0;
      const lv = s === 0 ? 0 : s < 420 ? 1 : s < 900 ? 2 : 3;
      cells.push(`<i class="h${lv}" title="${d.toLocaleDateString()} · ${Math.round(s / 60)} min"></i>`);
      d.setDate(d.getDate() + 1);
    }
    return cells.join('');
  }

  /* ═════════════════ BOOT ═════════════════ */
  $('#menuBtn')?.addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $$('.nav a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  route();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
