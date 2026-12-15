/* ParForge — target drawing + true-scale layout.
 *
 * Every target is drawn in real-world inches. To give you the same sight
 * picture you'd get on the range, a target that is W inches wide at D yards
 * must subtend the same angle at your eye as it would for real:
 *
 *     on-screen inches = real inches × (your distance to screen ÷ simulated distance)
 *     on-screen px     = on-screen inches × screen pixels-per-inch (from calibration)
 *
 * Lateral spacing uses the same factor, so a 1-yard gap at 7 yards looks like
 * a 1-yard gap at 7 yards. If the whole array can't fit, everything is shrunk
 * uniformly and we tell the shooter how close to stand to keep it true-scale.
 *
 * Target dimensions are close approximations of the official cardboard targets
 * (USPSA Metric ≈ 18"×30", A-zone ≈ 6"×11"; IDPA 18"×30", -0 body 8" circle,
 * -0 head 4" circle). Good enough for sight-picture work, not for gauging hits.
 */
window.DF = window.DF || {};

(function () {
  const poly = pts => pts.map(p => p.join(',')).join(' ');

  // Each shape: w, h in inches; ax, ay = aim anchor (placed on eye line); dy = anchor offset below eye line (in).
  function uspsa(ns, aim) {
    const fill = ns ? 'var(--ns-fill)' : 'var(--card-fill)';
    const line = ns ? 'var(--ns-line)' : 'var(--card-line)';
    const head = poly([[7, 0], [11, 0], [12, 1], [12, 6.6], [6, 6.6], [6, 1]]);
    const body = poly([[4, 6.5], [14, 6.5], [18, 10.5], [18, 25.5], [14, 29.5], [4, 29.5], [0, 25.5], [0, 10.5]]);
    const cz = poly([[5.5, 8.5], [12.5, 8.5], [14.5, 10.5], [14.5, 24.5], [12.5, 26.5], [5.5, 26.5], [3.5, 24.5], [3.5, 10.5]]);
    const headHot = aim === 'head' || aim === 'headbody';
    const bodyHot = aim !== 'head';
    return {
      w: 18, h: 29.5, ax: 9, ay: 15, dy: 0,
      svg: `
        <polygon points="${head}" fill="${fill}"/>
        <polygon points="${body}" fill="${fill}"/>
        <g fill="none" stroke="${line}" stroke-width="0.18" stroke-dasharray="0.6 0.35">
          <polygon points="${cz}"/>
          <rect x="6" y="9.5" width="6" height="11" class="${bodyHot && !ns ? 'zone-hot' : ''}"/>
          <rect x="7" y="3.2" width="4" height="2" class="${headHot && !ns ? 'zone-hot' : ''}"/>
        </g>
        ${ns ? nsMark(9, 18) : `<text x="9" y="15.6" class="zlabel">A</text>`}
        ${aim === 'fast' ? fastMarks(9, 4.2, 9, 15) : ''}`,
    };
  }

  function idpa(ns, aim) {
    const fill = ns ? 'var(--ns-fill)' : 'var(--card-fill)';
    const line = ns ? 'var(--ns-line)' : 'var(--card-line)';
    const body = poly([[3.5, 7.6], [14.5, 7.6], [18, 11], [18, 30], [0, 30], [0, 11]]);
    const headHot = aim === 'head' || aim === 'headbody';
    const bodyHot = aim !== 'head';
    return {
      w: 18, h: 30, ax: 9, ay: 13.5, dy: 0,
      svg: `
        <rect x="6" y="0" width="6" height="7.8" rx="1.4" fill="${fill}"/>
        <polygon points="${body}" fill="${fill}"/>
        <g fill="none" stroke="${line}" stroke-width="0.18" stroke-dasharray="0.6 0.35">
          <rect x="3" y="8.6" width="12" height="17.5" rx="1.5"/>
          <circle cx="9" cy="13.5" r="4" class="${bodyHot && !ns ? 'zone-hot' : ''}"/>
          <circle cx="9" cy="3.6" r="2" class="${headHot && !ns ? 'zone-hot' : ''}"/>
        </g>
        ${ns ? nsMark(9, 18) : `<text x="9" y="14.1" class="zlabel">-0</text>`}
        ${aim === 'fast' ? fastMarks(9, 3.8, 9, 13.5) : ''}`,
    };
  }

  function nsMark(cx, cy) {
    return `<g stroke="var(--ns-x)" stroke-width="0.9" stroke-linecap="round">
      <line x1="${cx - 4}" y1="${cy - 4}" x2="${cx + 4}" y2="${cy + 4}"/>
      <line x1="${cx + 4}" y1="${cy - 4}" x2="${cx - 4}" y2="${cy + 4}"/></g>`;
  }

  // FAST: 3×5" box on the head, 8" circle on the body.
  function fastMarks(hx, hy, bx, by) {
    return `<g fill="rgba(255,255,255,.85)" stroke="#111" stroke-width="0.15">
      <rect x="${hx - 2.5}" y="${hy - 1.5}" width="5" height="3"/>
      <circle cx="${bx}" cy="${by}" r="4" fill="rgba(255,255,255,.7)"/></g>`;
  }

  function popper() {
    return {
      w: 12, h: 34, ax: 6, ay: 6, dy: 4,
      svg: `
        <path d="M6 0 a6 6 0 1 1 -0.01 0 Z" fill="var(--steel-fill)"/>
        <path d="M3.2 10.8 L4 12 L4 22 L2 34 L10 34 L8 22 L8 12 L8.8 10.8 Z" fill="var(--steel-fill)"/>
        <circle cx="6" cy="6" r="3.9" fill="none" stroke="var(--steel-line)" stroke-width="0.2" stroke-dasharray="0.6 0.4"/>`,
    };
  }

  function plate() {
    return {
      w: 8, h: 18, ax: 4, ay: 4, dy: 2,
      svg: `
        <rect x="3.4" y="7" width="1.2" height="11" fill="var(--post-fill)"/>
        <circle cx="4" cy="4" r="4" fill="var(--steel-fill)"/>`,
    };
  }

  DF.shape = function (t, sport, aim) {
    if (t === 'popper') return popper();
    if (t === 'plate') return plate();
    const ns = t === 'noshoot';
    return sport === 'idpa' ? idpa(ns, aim) : uspsa(ns, aim);
  };

  /**
   * Lay targets out inside `stage` (a DOM element).
   * opts: { sport, ppi (css px / inch), viewFt, mode: 'true'|'fill', focus: [idx] }
   * returns: { k, trueScale, neededFt, minZonePx }
   */
  DF.renderTargets = function (stage, targets, opts) {
    stage.innerHTML = '';
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H || !targets?.length) return null;

    const viewIn = opts.viewFt * 12;
    const items = targets.map((tg, i) => {
      const shape = DF.shape(tg.t, opts.sport, tg.aim);
      const s = opts.ppi * viewIn / (tg.d * 36); // px per real inch at this distance
      const cx = tg.x * 36 * s;                 // anchor x (px) from center line
      const cy = shape.dy * s;                  // anchor y (px) below eye line
      return {
        i, tg, shape, s,
        left: cx - shape.ax * s, top: cy - shape.ay * s,
        w: shape.w * s, h: shape.h * s,
      };
    });

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    items.forEach(it => {
      minX = Math.min(minX, it.left); maxX = Math.max(maxX, it.left + it.w);
      minY = Math.min(minY, it.top);  maxY = Math.max(maxY, it.top + it.h);
    });
    const bw = maxX - minX, bh = maxY - minY;
    const pad = Math.min(W, H) * 0.06;
    const fit = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
    const k = opts.mode === 'fill' ? fit : Math.min(1, fit);

    // Center horizontally on the true center line when possible, otherwise on the bbox.
    const ox = (W / 2) - ((minX + maxX) / 2) * k;
    const oy = (H / 2) - ((minY + maxY) / 2) * k;

    // Far targets first so near ones overlap them; no-shoots always on top.
    const order = [...items].sort((a, b) => {
      const an = a.tg.t === 'noshoot', bn = b.tg.t === 'noshoot';
      if (an !== bn) return an ? 1 : -1;
      return b.tg.d - a.tg.d;
    });

    const focus = opts.focus;
    let scoringNo = 0;
    const numbers = new Map();
    items.forEach(it => { if (it.tg.t !== 'noshoot') numbers.set(it.i, ++scoringNo); });

    order.forEach(it => {
      const el = document.createElement('div');
      el.className = 'tgt';
      if (focus && focus.length) el.classList.add(focus.includes(it.i) ? 'is-focus' : 'is-dim');
      el.style.left = (ox + it.left * k) + 'px';
      el.style.top = (oy + it.top * k) + 'px';
      el.style.width = (it.w * k) + 'px';
      el.style.height = (it.h * k) + 'px';
      el.innerHTML = `<svg viewBox="0 0 ${it.shape.w} ${it.shape.h}" preserveAspectRatio="none">${it.shape.svg}</svg>`;
      if (numbers.has(it.i) && items.length > 1) {
        const lab = document.createElement('span');
        lab.className = 'tgt-num';
        lab.textContent = 'T' + numbers.get(it.i);
        lab.title = `${it.tg.d} yd`;
        el.appendChild(lab);
      }
      stage.appendChild(el);
    });

    // Smallest scoring zone in px (A-zone is 6" wide, plate 8", popper zone ~8").
    const minZonePx = Math.min(...items.filter(i => i.tg.t !== 'noshoot').map(i => 6 * i.s * k));
    return { k, trueScale: k > 0.995, neededFt: opts.viewFt * k, minZonePx };
  };

  /* Pixels-per-inch estimate before the user calibrates. CSS px are nominally 96/in
     on desktop; phones/tablets run denser in CSS px terms. */
  DF.estimatePPI = function () {
    const w = Math.min(screen.width, screen.height);
    if (w < 500) return 150;      // phones
    if (w < 900) return 125;      // tablets
    return 96;                    // laptops / monitors (TVs are usually ~40-60, calibrate!)
  };

  DF.suggestViewFt = function () {
    const w = Math.max(screen.width, screen.height);
    if (w < 900) return 4;
    if (w < 1400) return 6;
    return 8;
  };
})();
