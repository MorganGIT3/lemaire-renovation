/* =====================================================================
   Graphiques SVG — se dessinent à l'apparition, infobulle au survol / au doigt
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;

  /** Histogramme mensuel (une seule série : pas de légende, le titre la nomme) */
  function bars(host, data, opts = {}) {
    const W = Math.max(300, Math.round(host.clientWidth || 640)), H = opts.height || (W < 480 ? 220 : 250), pl = 42, pr = 8, pt = 26, pb = 30;
    const iw = W - pl - pr, ih = H - pt - pb;
    const goal = opts.goal || 0;
    const maxV = Math.max(goal, ...data.map((d) => d.value)) * 1.12 || 1;
    const step = niceStep(maxV / 4);
    const top = Math.ceil(maxV / step) * step;
    const y = (v) => pt + ih - (v / top) * ih;
    const band = iw / data.length, bw = Math.min(54, band * (W < 480 ? 0.62 : 0.52));
    const fmtAxis = (v) => (v >= 1000 ? U.nf0.format(v / 1000) + ' k' : U.nf0.format(v));
    let grid = '';
    for (let v = 0; v <= top + 1; v += step) grid += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke-width="1" style="stroke:${v === 0 ? 'var(--chart-base, #DCD9E8)' : 'var(--chart-grid, #EEEDF4)'}"/><text x="${pl - 10}" y="${y(v) + 4}" text-anchor="end" font-size="11" style="fill:var(--chart-axis, #8B88A6)" class="num">${fmtAxis(v)}</text>`;
    const maxIdx = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
    let marks = '';
    data.forEach((d, i) => {
      const x = pl + band * i + (band - bw) / 2;
      const h = Math.max(2, y(0) - y(d.value));
      const r = Math.min(4, bw / 2, h);
      const fill = d.current ? 'url(#barCur)' : 'url(#barPast)';
      const path = `M${x},${y(0)} V${y(0) - h + r} Q${x},${y(0) - h} ${x + r},${y(0) - h} H${x + bw - r} Q${x + bw},${y(0) - h} ${x + bw},${y(0) - h + r} V${y(0)} Z`;
      marks += `<path class="bar" style="--i:${i}" d="${path}" fill="${fill}"/>`;
      if (d.current || i === maxIdx) marks += `<text class="bar-label num" style="--i:${i}" x="${x + bw / 2}" y="${y(d.value) - 8}" text-anchor="middle" font-size="12" font-weight="700" style="fill:${d.current ? 'var(--chart-label, #17142F)' : 'var(--chart-label-2, #4B4867)'}">${U.kEur(d.value)}</text>`;
      marks += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="${d.current ? 700 : 500}" style="fill:${d.current ? 'var(--chart-cur-label, #5B21B6)' : 'var(--chart-axis, #8B88A6)'}">${U.esc(d.label)}</text>`;
      marks += `<rect class="hit" data-i="${i}" x="${pl + band * i}" y="${pt}" width="${band}" height="${ih}" fill="transparent"/>`;
    });
    const goalLine = goal ? `<line x1="${pl}" x2="${W - pr}" y1="${y(goal)}" y2="${y(goal)}" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="4 5" style="stroke:var(--chart-goal, #7C3AED)"/><text x="${pl + 6}" y="${y(goal) - 7}" text-anchor="start" font-size="11" font-weight="600" style="fill:var(--chart-goal-text, #6D28D9)">Objectif ${U.kEur(goal)}</text>` : '';
    host.classList.add('chart');
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${U.esc(opts.label || 'Graphique')}">
      <defs>
        <linearGradient id="barCur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--chart-cur-1, #8B5CF6)"/><stop offset="1" style="stop-color:var(--chart-cur-2, #6D28D9)"/></linearGradient>
        <linearGradient id="barPast" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--chart-past-1, #DDD6FE)"/><stop offset="1" style="stop-color:var(--chart-past-2, #C4B5FD)"/></linearGradient>
      </defs>
      ${grid}${goalLine}${marks}
    </svg><div class="chart-tip"></div>`;
    const tip = host.querySelector('.chart-tip');
    const svg = host.querySelector('svg');
    const show = (i) => {
      const d = data[i]; if (!d) return;
      const sr = svg.getBoundingClientRect(); const k = sr.width / W;
      const x = (pl + band * i + band / 2) * k, yy = y(d.value) * k;
      tip.innerHTML = `${U.esc(d.full || d.label)} · <b class="num">${U.eur(d.value)}</b>${opts.suffix || ''}`;
      tip.style.left = x + 'px'; tip.style.top = yy + 'px'; tip.classList.add('show');
    };
    host.querySelectorAll('.hit').forEach((r) => {
      r.addEventListener('mouseenter', () => show(+r.dataset.i));
      r.addEventListener('click', () => show(+r.dataset.i));
      r.addEventListener('touchstart', () => show(+r.dataset.i), { passive: true });
    });
    host.addEventListener('mouseleave', () => tip.classList.remove('show'));
    // Données accessibles (lecteurs d'écran)
    const tbl = document.createElement('table'); tbl.className = 'sr-only';
    tbl.innerHTML = '<caption>' + U.esc(opts.label || '') + '</caption><tr><th>Mois</th><th>Montant</th></tr>' + data.map((d) => `<tr><td>${U.esc(d.label)}</td><td>${U.eur(d.value)}</td></tr>`).join('');
    host.appendChild(tbl);
  }
  function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw || 1))); const n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }

  /** Anneau de progression */
  function ring(value, { size = 58, stroke = 7, color = 'var(--ring-color, #7C3AED)', track = 'var(--ring-track, #EEECF6)', label = true } = {}) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, value)) / 100);
    return `<svg class="ring-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="--c:${c.toFixed(2)};--o:${off.toFixed(2)}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" style="stroke:${track}"/>
      <circle class="ring-val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" style="stroke:${color}" stroke-linecap="round" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      ${label ? `<text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="${Math.round(size * 0.24)}" font-weight="800" style="fill:var(--chart-label, #17142F)" class="num">${Math.round(value)}%</text>` : ''}
    </svg>`;
  }

  /** Mini-courbe décorative pour les tuiles de chiffres clés */
  function spark(values, { w = 160, h = 46, color = 'var(--spark, #7C3AED)' } = {}) {
    if (!values || values.length < 2) return '';
    const mx = Math.max(...values), mn = Math.min(...values) * 0.8;
    const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 4 - ((v - mn) / (mx - mn || 1)) * (h - 10)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const gid = 'sg' + Math.random().toString(36).slice(2, 7);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".18" style="stop-color:${color}"/><stop offset="1" stop-opacity="0" style="stop-color:${color}"/></linearGradient></defs>
      <path class="area" d="${d} L${w},${h} L0,${h} Z" fill="url(#${gid})" style="opacity:0;animation:fade .6s .6s var(--ease) forwards"/>
      <path d="${d}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="stroke:${color};stroke-dasharray:${len.toFixed(1)};stroke-dashoffset:${len.toFixed(1)};animation:draw .9s .25s var(--ease) forwards"/>
    </svg>`;
  }

  window.Charts = { bars, ring, spark };
})();
