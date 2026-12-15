/* ParForge — random stage generator + bay renderer.
 *
 * A stage is a single shooting position (no movement) looking into a bay:
 * back berm, side berms, gravel, props, and a randomized mix of paper,
 * no-shoots, hard cover, poppers, plates, a plate rack and a Texas Star.
 *
 * Rendering uses the same angle-based math as the drill targets: an object
 * W inches wide at D inches away is drawn W × f / D pixels wide, where
 * f = screen px-per-inch × viewing distance (inches). If the array doesn't
 * fit, f is reduced and the shooter is told how close to stand.
 */
window.DF = window.DF || {};

(function () {
  const EYE = 62;          // eye height, inches
  const PAPER_BOTTOM = 30; // bottom edge of a paper target on its stand, inches

  /* ───────────── generator ───────────── */
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  const ADJ = ['Dusty', 'Rattlesnake', 'Copper', 'Iron', 'Mesa', 'Blackjack', 'High Noon', 'Bad Day', 'Twisted', 'Lone Star', 'Gravel', 'Hot Brass', 'Short Fuse', 'Red Line', 'Box Canyon', 'Dead Man\'s', 'Steel City', 'Prairie', 'Sidewinder', 'Thunder'];
  const NOUN = ['Ridge', 'Run', 'Alley', 'Standoff', 'Express', 'Gauntlet', 'Junction', 'Shuffle', 'Showdown', 'Crossing', 'Corral', 'Mayhem', 'Revenge', 'Rodeo', 'Ambush', 'Hustle', 'Stampede', 'Detour', 'Holdout', 'Payday'];
  const STARTS = [
    'Wrists above shoulders, facing downrange.',
    'Hands relaxed at sides, facing downrange.',
    'Facing uprange, hands relaxed at sides.',
    'Hands on hips (or touching marks), facing downrange.',
    'Unloaded gun on a table, hands at sides.',
    'Seated in a chair, hands on knees.',
  ];
  const SIZES = {
    short:  { max: 12, paper: [2, 4],  steel: [1, 3], star: 0.3, rack: 0,   spread: 0.42, label: 'Short course' },
    medium: { max: 24, paper: [4, 7],  steel: [2, 4], star: 0.7, rack: 0.2, spread: 0.6,  label: 'Medium course' },
    long:   { max: 32, paper: [7, 10], steel: [3, 6], star: 0.8, rack: 0.5, spread: 0.72, label: 'Field course' },
  };

  DF.STAGE_DEFAULTS = { size: 'medium', star: true, poppers: true, plates: true, ns: true, hc: true, props: true, spin: true };

  DF.generateStage = function (opts, sport, seed) {
    const o = Object.assign({}, DF.STAGE_DEFAULTS, opts);
    seed = seed || Math.floor(Math.random() * 2147483000) + 1;
    const r = rng(seed);
    const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    const rf = (a, b) => a + r() * (b - a);
    const pickOne = arr => arr[Math.floor(r() * arr.length)];
    const S = SIZES[o.size] || SIZES.medium;
    const idpa = sport === 'idpa';

    // Pieces to place across the arc, each with an angular "weight".
    const pieces = [];
    const nPaper = ri(S.paper[0], S.paper[1]);
    for (let i = 0; i < nPaper; i++) pieces.push({ t: 'paper', w: 1 });
    const steelTypes = [o.poppers && 'popper', o.plates && 'plate'].filter(Boolean);
    if (steelTypes.length) {
      const nSteel = ri(S.steel[0], S.steel[1]);
      for (let i = 0; i < nSteel; i++) { const t = pickOne(steelTypes); pieces.push({ t, w: t === 'popper' ? 0.8 : 0.6 }); }
    }
    if (o.star && !idpa && r() < S.star) pieces.push({ t: 'star', w: 1.7 });
    if (o.plates && r() < S.rack) pieces.push({ t: 'rack', w: 1.9 });
    if (!pieces.length) pieces.push({ t: 'paper', w: 1 });
    // USPSA round limits: short 12, medium 24, long 32. Trim paper (then steel) until it fits.
    const RDS = { paper: 2, popper: 1, plate: 1, star: 5, rack: 6 };
    const rds = () => pieces.reduce((a, p) => a + RDS[p.t], 0);
    while (rds() > S.max) {
      const i = pieces.findIndex(p => p.t === 'paper') >= 0 ? pieces.findIndex(p => p.t === 'paper') : pieces.findIndex(p => p.t === 'popper' || p.t === 'plate');
      if (i < 0) break;
      pieces.splice(i, 1);
    }

    // Shuffle, then spread across the arc with jitter.
    for (let i = pieces.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pieces[i], pieces[j]] = [pieces[j], pieces[i]]; }
    const totalW = pieces.reduce((a, p) => a + p.w, 0);
    const A = S.spread;
    let cum = 0;
    const items = [];
    pieces.forEach(p => {
      const slot = (2 * A) * p.w / totalW;
      const ang = -A + ((cum + p.w / 2) / totalW) * 2 * A + rf(-0.18, 0.18) * slot;
      cum += p.w;
      const d = p.t === 'paper' ? rf(5, o.size === 'long' ? 20 : 15)
        : p.t === 'popper' ? rf(9, 22)
        : p.t === 'plate' ? rf(7, 15)
        : p.t === 'star' ? rf(12, 17)
        : rf(10, 14);
      const it = { t: p.t, d: +d.toFixed(1), x: +(Math.tan(ang) * d).toFixed(2) };
      if (p.t === 'paper') {
        if (o.ns && r() < 0.35) {
          const side = r() < 0.5 ? -1 : 1;
          it.ns = true;
          items.push({ t: 'noshoot', d: +(d - 0.3).toFixed(1), x: +(it.x + side * rf(0.25, 0.38)).toFixed(2) });
        } else if (o.hc && r() < 0.3) {
          it.hc = pickOne(['left', 'right', 'top', 'bottom']);
        }
      }
      items.push(it);
    });

    // Props: barrels in front of the array, walls framing the shooting area.
    if (o.props) {
      const nb = ri(1, 3);
      for (let i = 0; i < nb; i++) {
        const d = rf(3.2, 6);
        items.push({ t: 'barrel', d: +d.toFixed(1), x: +(Math.tan(rf(-A, A)) * d).toFixed(2), c: ri(0, 2) });
      }
      const wd = rf(2.6, 3.4);
      const wa = A + 0.16;
      items.push({ t: 'wall', d: +wd.toFixed(1), x: +(-Math.tan(wa) * wd - 0.7).toFixed(2) });
      items.push({ t: 'wall', d: +wd.toFixed(1), x: +(Math.tan(wa) * wd + 0.7).toFixed(2) });
    }

    const count = t => items.filter(i => i.t === t).length;
    const counts = { paper: count('paper'), noshoot: count('noshoot'), popper: count('popper'), plate: count('plate'), star: count('star'), rack: count('rack') };
    const rounds = counts.paper * 2 + counts.popper + counts.plate + counts.star * 5 + counts.rack * 6;

    return {
      id: seed.toString(36), seed, sport, size: o.size, opts: o, created: Date.now(),
      name: `${pickOne(ADJ)} ${pickOne(NOUN)}`,
      start: pickOne(STARTS),
      items, counts, rounds,
    };
  };

  /* ───────────── par time estimate ───────────── */
  const T = {
    draw:   [1.6, 1.2, 0.95],
    split:  [0.36, 0.26, 0.2],
    trans:  [0.5, 0.36, 0.28],
    steel:  [0.55, 0.4, 0.31],
    plate:  [0.45, 0.33, 0.26],
    star:   [3.2, 2.3, 1.75],
    reload: [1.8, 1.3, 1.0],
    hard:   [0.25, 0.17, 0.12],
    far:    [0.035, 0.025, 0.018],
    turn:   [0.6, 0.4, 0.3],
    table:  [0.9, 0.7, 0.55],
  };
  DF.stagePar = function (st) {
    return [0, 1, 2].map(L => {
      let t = T.draw[L];
      st.items.forEach(it => {
        const far = Math.max(0, it.d - 10) * T.far[L];
        if (it.t === 'paper') t += T.trans[L] + T.split[L] + far + (it.ns || it.hc ? T.hard[L] : 0);
        if (it.t === 'popper') t += T.steel[L] + far;
        if (it.t === 'plate') t += T.steel[L] + far;
        if (it.t === 'rack') t += T.trans[L] + 6 * T.plate[L];
        if (it.t === 'star') t += T.trans[L] + T.star[L];
      });
      t -= T.trans[L]; // first target has no transition
      t += Math.floor((st.rounds - 1) / 15) * T.reload[L];
      if (/uprange/i.test(st.start)) t += T.turn[L];
      if (/table/i.test(st.start)) t += T.table[L];
      return Math.round(t * 10) / 10;
    });
  };

  /** Build a runnable drill object from a stored stage. */
  DF.stageDrill = function (id) {
    const d = DF.store.get();
    const st = [...(d.stages || []), ...(d.seriesStages || [])].find(s => s.id === id);
    if (!st) return undefined;
    const c = st.counts;
    const parts = [
      c.paper && `${c.paper} paper (2 hits each)`,
      c.noshoot && `${c.noshoot} no-shoot${c.noshoot > 1 ? 's' : ''}`,
      c.popper && `${c.popper} popper${c.popper > 1 ? 's' : ''}`,
      c.plate && `${c.plate} plate${c.plate > 1 ? 's' : ''}`,
      c.rack && `6-plate rack`,
      c.star && `Texas Star (5 plates)`,
    ].filter(Boolean);
    const cues = [
      'Plan your target order before the beep and commit to it.',
      'Paper: two well-called hits. Steel: one called shot, then move.',
      st.items.some(i => i.ns || i.hc) && 'Slow down only for the partials. Know which part of the target is open.',
      c.star && 'Texas Star: pick a spot and let the plates come to it. Don\'t chase them around.',
      c.rack && 'Plate rack: steady rhythm, one plate per sight lift.',
      st.rounds > 15 && 'Plan where your reload happens, e.g. after the steel or before the far targets, so you never run dry mid-array.',
    ].filter(Boolean);
    return {
      id: 'stage:' + st.id, cat: 'stage', name: st.name, sports: [st.sport],
      start: st.start,
      setup: `${SIZES[st.size].label}, ${st.rounds} rounds minimum: ${parts.join(', ')}.`,
      how: `On the beep, engage all targets from the shooting position. ${st.sport === 'idpa' ? 'Engage in tactical priority (near to far), unless you plan around it. Limited Vickers scoring.' : 'Comstock scoring, freestyle.'}`,
      cues, targets: [], scene: st,
      strings: [{ par: DF.stagePar(st) }], reps: 5, kind: 'test',
    };
  };

  /* ───────────── renderer ───────────── */
  const BARREL_COLORS = [['#2f5f8f', '#24496e'], ['#8f3b26', '#6d2c1c'], ['#3b3f45', '#2a2d31']];

  /** Vertical extent (inches above ground) of each item's scoring face, used for fitting. */
  function faceBox(it, sport) {
    switch (it.t) {
      case 'paper': case 'noshoot': return { w: 18, top: PAPER_BOTTOM + (sport === 'idpa' ? 30 : 29.5), bot: PAPER_BOTTOM };
      case 'popper': return { w: 12, top: 34, bot: 0 };
      case 'plate': return { w: 8, top: 44, bot: 36 };
      case 'rack': return { w: 78, top: 42, bot: 28 };
      case 'star': return { w: 62, top: 62 + 31, bot: 62 - 31 };
      default: return null; // props don't drive the fit
    }
  }

  DF.renderStage = function (container, st, opts) {
    container.innerHTML = '';
    const W = container.clientWidth, H = container.clientHeight;
    if (!W || !H) return null;
    const sport = st.sport;
    const f0 = opts.ppi * opts.viewFt * 12;

    // Fit scoring faces (angles) into the container.
    let minA = Infinity, maxA = -Infinity, minV = Infinity, maxV = -Infinity;
    st.items.forEach(it => {
      const b = faceBox(it, sport); if (!b) return;
      const D = it.d * 36, X = it.x * 36;
      minA = Math.min(minA, (X - b.w / 2) / D); maxA = Math.max(maxA, (X + b.w / 2) / D);
      minV = Math.min(minV, -(b.top - EYE) / D); maxV = Math.max(maxV, -(b.bot - EYE) / D);
    });
    const fit = Math.min((W * 0.94) / ((maxA - minA) * f0), (H * 0.78) / ((maxV - minV) * f0));
    const k = opts.mode === 'fill' ? fit : Math.min(1, fit);
    const f = f0 * k;
    const cx = W / 2 - ((minA + maxA) / 2) * f;
    const hY = H * 0.47 - ((minV + maxV) / 2) * f;

    const sx = (X, D) => cx + X * f / D;          // X, D in inches
    const sy = (h, D) => hY - (h - EYE) * f / D;  // h = height above ground (in)

    const maxD = Math.max(...st.items.map(i => i.d)) * 36;
    const Db = maxD + 7 * 36;
    const bermH = 150;
    const halfBay = (Math.max(...st.items.map(i => Math.abs(i.x))) + 5) * 36;
    const nearD = 40;

    // ── backdrop ──
    const r = rng(st.seed + 7);
    const bermTop = sy(bermH, Db), bermBase = sy(0, Db);
    let ridge = `M0 ${H} L0 ${bermTop + 6}`;
    for (let x = 0; x <= W + 40; x += 40) ridge += ` L${x} ${bermTop + (r() - 0.5) * 10 * (f / f0 + 0.4)}`;
    ridge += ` L${W} ${H} Z`;
    const tufts = Array.from({ length: Math.round(W / 22) }, (_, i) => {
      const x = i * 22 + r() * 18;
      return `<ellipse cx="${x}" cy="${bermTop + 4 + r() * 6}" rx="${6 + r() * 10}" ry="${2 + r() * 3}" fill="#5d6b3a" opacity="${0.5 + r() * 0.4}"/>`;
    }).join('');
    const side = s => {
      const X = s * halfBay;
      return `<polygon points="${sx(X, nearD)},${sy(bermH, nearD)} ${sx(X, Db)},${sy(bermH, Db)} ${sx(X, Db)},${sy(0, Db)} ${sx(X, nearD)},${sy(0, nearD)} ${s < 0 ? -W : 2 * W},${sy(0, nearD)} ${s < 0 ? -W : 2 * W},${sy(bermH, nearD)}" fill="url(#sideBerm)"/>`;
    };
    // fault line / shooting area edge
    const faultY = sy(0, 3 * 36);

    let svg = `
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d86ad"/><stop offset="1" stop-color="#c8d7e2"/></linearGradient>
        <linearGradient id="berm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b7a53"/><stop offset="1" stop-color="#6f5236"/></linearGradient>
        <linearGradient id="sideBerm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86683f"/><stop offset="1" stop-color="#5a4229"/></linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c8664"/><stop offset="1" stop-color="#7a664a"/></linearGradient>
        <pattern id="gravel" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="4" r="1" fill="rgba(0,0,0,.12)"/><circle cx="10" cy="9" r="1.3" fill="rgba(255,255,255,.08)"/><circle cx="7" cy="12" r=".8" fill="rgba(0,0,0,.1)"/>
        </pattern>
        <radialGradient id="sun" cx=".8" cy="0" r=".9"><stop offset="0" stop-color="rgba(255,236,200,.45)"/><stop offset="1" stop-color="rgba(255,236,200,0)"/></radialGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      <rect width="${W}" height="${H}" fill="url(#sun)"/>
      <path d="${ridge}" fill="url(#berm)"/>
      ${tufts}
      <rect x="0" y="${bermBase}" width="${W}" height="${Math.max(0, H - bermBase)}" fill="url(#ground)"/>
      <rect x="0" y="${bermBase}" width="${W}" height="${Math.max(0, H - bermBase)}" fill="url(#gravel)"/>
      ${side(-1)}${side(1)}
      ${faultY < H ? `<line x1="0" y1="${faultY}" x2="${W}" y2="${faultY}" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-dasharray="14 10"/>` : ''}`;

    // ── items, far to near (no-shoots drawn right after their paper) ──
    const sorted = [...st.items].sort((a, b) => b.d - a.d);
    const labels = [];
    sorted.forEach((it, idx) => {
      const D = it.d * 36, X = it.x * 36, s = f / D;
      const x0 = sx(X, D);
      switch (it.t) {
        case 'paper': case 'noshoot': {
          const shape = DF.shape(it.t, sport);
          const top = sy(PAPER_BOTTOM + shape.h, D), w = shape.w * s, h = shape.h * s;
          // stand sticks
          svg += `<rect x="${x0 - 7 * s}" y="${sy(PAPER_BOTTOM + 6, D)}" width="${1.5 * s}" height="${(PAPER_BOTTOM + 6) * s}" fill="#a88456"/>
                  <rect x="${x0 + 5.5 * s}" y="${sy(PAPER_BOTTOM + 6, D)}" width="${1.5 * s}" height="${(PAPER_BOTTOM + 6) * s}" fill="#a88456"/>
                  <rect x="${x0 - 10 * s}" y="${sy(0, D) - 3 * s}" width="${20 * s}" height="${3 * s}" fill="#5b4a37"/>`;
          let hc = '';
          if (it.hc) {
            const R = { left: [-2, -2, 9, shape.h + 4], right: [9, -2, 11, shape.h + 4], top: [-2, -2, 22, shape.h * 0.42], bottom: [-2, shape.h * 0.55, 22, shape.h * 0.5] }[it.hc];
            hc = `<rect x="${R[0]}" y="${R[1]}" width="${R[2]}" height="${R[3]}" fill="#141414"/>`;
          }
          svg += `<svg x="${x0 - shape.ax * s}" y="${top}" width="${w}" height="${h}" viewBox="0 0 ${shape.w} ${shape.h}" overflow="visible" class="tgt-face">${shape.svg}${hc}</svg>`;
          if (it.t === 'paper') labels.push({ it, x: x0, y: sy(PAPER_BOTTOM, D) + 14, kind: 'T' });
          break;
        }
        case 'popper': {
          const shape = DF.shape('popper');
          svg += `<rect x="${x0 - 8 * s}" y="${sy(0, D) - 2 * s}" width="${16 * s}" height="${2 * s}" fill="#444"/>`;
          svg += `<svg x="${x0 - shape.ax * s}" y="${sy(shape.h, D)}" width="${shape.w * s}" height="${shape.h * s}" viewBox="0 0 ${shape.w} ${shape.h}" class="tgt-face">${shape.svg}</svg>`;
          labels.push({ it, x: x0, y: sy(0, D) + 14, kind: 'S' });
          break;
        }
        case 'plate': {
          svg += `<rect x="${x0 - 0.8 * s}" y="${sy(36, D)}" width="${1.6 * s}" height="${36 * s}" fill="#5a5f66"/>
                  <circle cx="${x0}" cy="${sy(40, D)}" r="${4 * s}" fill="var(--steel-fill)"/>`;
          labels.push({ it, x: x0, y: sy(0, D) + 14, kind: 'S' });
          break;
        }
        case 'rack': {
          const y = sy(30, D);
          svg += `<rect x="${x0 - 39 * s}" y="${y}" width="${78 * s}" height="${3 * s}" fill="#4a4f56"/>
                  <rect x="${x0 - 37 * s}" y="${y}" width="${2 * s}" height="${30 * s}" fill="#4a4f56"/>
                  <rect x="${x0 + 35 * s}" y="${y}" width="${2 * s}" height="${30 * s}" fill="#4a4f56"/>`;
          for (let i = 0; i < 6; i++) svg += `<circle cx="${x0 + (-31.25 + i * 12.5) * s}" cy="${sy(37, D)}" r="${4 * s}" fill="var(--steel-fill)"/>`;
          labels.push({ it, x: x0, y: sy(0, D) + 14, kind: 'Rack' });
          break;
        }
        case 'star': {
          const hy = sy(62, D);
          svg += `<rect x="${x0 - 1.2 * s}" y="${hy}" width="${2.4 * s}" height="${62 * s}" fill="#4a4f56"/>
                  <rect x="${x0 - 12 * s}" y="${sy(0, D) - 2 * s}" width="${24 * s}" height="${2 * s}" fill="#4a4f56"/>`;
          let arms = '';
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
            const ex = x0 + Math.cos(a) * 26 * s, ey = hy + Math.sin(a) * 26 * s;
            arms += `<line x1="${x0}" y1="${hy}" x2="${ex}" y2="${ey}" stroke="#3a3e44" stroke-width="${2.2 * s}" stroke-linecap="round"/>
                     <circle cx="${ex}" cy="${ey}" r="${4 * s}" fill="var(--steel-fill)"/>`;
          }
          svg += `<g class="star-rot" style="transform-origin:${x0}px ${hy}px">${arms}</g>
                  <circle cx="${x0}" cy="${hy}" r="${3 * s}" fill="#2a2d31"/>`;
          labels.push({ it, x: x0, y: sy(0, D) + 14, kind: 'Star' });
          break;
        }
        case 'barrel': {
          const [c1, c2] = BARREL_COLORS[it.c || 0];
          const bw = 23 * s, bh = 35 * s, y = sy(35, D);
          svg += `<g><rect x="${x0 - bw / 2}" y="${y}" width="${bw}" height="${bh}" rx="${2 * s}" fill="${c1}"/>
                  <rect x="${x0 - bw / 2}" y="${y + bh * 0.3}" width="${bw}" height="${1.4 * s}" fill="${c2}"/>
                  <rect x="${x0 - bw / 2}" y="${y + bh * 0.66}" width="${bw}" height="${1.4 * s}" fill="${c2}"/>
                  <ellipse cx="${x0}" cy="${y}" rx="${bw / 2}" ry="${2.5 * s}" fill="${c2}"/></g>`;
          break;
        }
        case 'wall': {
          const ww = 48 * s, wh = 72 * s, y = sy(72, D);
          let slats = '';
          for (let i = 1; i < 4; i++) slats += `<line x1="${x0 - ww / 2 + i * ww / 4}" y1="${y}" x2="${x0 - ww / 2 + i * ww / 4}" y2="${y + wh}" stroke="rgba(60,35,10,.35)" stroke-width="${0.6 * s}"/>`;
          svg += `<g><rect x="${x0 - ww / 2}" y="${y}" width="${ww}" height="${wh}" fill="#b8915e"/>${slats}
                  <rect x="${x0 - ww / 2}" y="${y}" width="${ww}" height="${wh}" fill="none" stroke="#7a5a33" stroke-width="${2 * s}"/>
                  <line x1="${x0 - ww / 2}" y1="${y + wh}" x2="${x0 + ww / 2}" y2="${y}" stroke="#7a5a33" stroke-width="${1.6 * s}"/></g>`;
          break;
        }
      }
    });

    // Labels: T1..Tn / S1..Sn, numbered left to right. Optional suggested order.
    const ordered = [...labels].sort((a, b) => a.x - b.x);
    let nT = 0, nS = 0;
    ordered.forEach((l, i) => {
      const name = l.kind === 'T' ? 'T' + (++nT) : l.kind === 'S' ? 'S' + (++nS) : l.kind;
      const y = Math.min(l.y, H - 8);
      svg += `<text x="${l.x}" y="${y}" class="stg-lab">${name}</text>`;
      if (opts.order) svg += `<g class="stg-order"><circle cx="${l.x}" cy="${y - 30}" r="11"/><text x="${l.x}" y="${y - 26}">${i + 1}</text></g>`;
    });

    container.innerHTML = `<svg class="stage-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`;
    const minZonePx = Math.min(...st.items.filter(i => faceBox(i, sport) && i.t !== 'noshoot').map(i => 6 * f / (i.d * 36)));
    return { k, trueScale: k > 0.995, neededFt: opts.viewFt * k, minZonePx };
  };

  /** Render either a drill's targets or a stage scene. */
  DF.renderAny = function (el, drill, opts) {
    if (drill.scene) return DF.renderStage(el, drill.scene, opts);
    return DF.renderTargets(el, drill.targets, opts);
  };
})();
