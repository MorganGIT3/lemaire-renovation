/* =====================================================================
   Lemaire Rénovation — socle : utilitaires, formatage, animations, UI
   ===================================================================== */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  /* ---------- DOM ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const html = (strings, ...vals) => strings.reduce((a, s, i) => a + s + (i < vals.length ? vals[i] : ''), '');
  function h(markup) { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild; }

  /* ---------- Formatage ---------- */
  const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nfq = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const round2 = (n) => Math.round((+n || 0) * 100) / 100;
  const eur = (n, d = 0) => (d ? nf2 : nf0).format(+n || 0) + ' €';
  const eur2 = (n) => eur(n, 2);
  const kEur = (n) => (Math.abs(n) >= 1000 ? nf1.format(n / 1000) + ' k€' : eur(n));
  const qty = (n) => nfq.format(+n || 0);
  const pct = (n) => nf0.format(n) + ' %';
  const tvaLabel = (t) => (t == 5.5 ? '5,5 %' : nf0.format(t) + ' %');
  const plural = (n, one, many) => (n > 1 ? many : one);
  const initials = (p) => ((p.prenom || p.nom || '?')[0] + (p.nom && p.prenom ? p.nom[0] : '')).toUpperCase();
  const parseNum = (s) => { if (typeof s === 'number') return s; const v = parseFloat(String(s || '').replace(/\s| | /g, '').replace(',', '.')); return isNaN(v) ? 0 : v; };

  /* ---------- Dates ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const TODAY = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseISO = (s) => { if (s instanceof Date) return new Date(s); const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addDays = (d, n) => { const x = parseISO(d); x.setDate(x.getDate() + n); return x; };
  const todayISO = () => iso(TODAY());
  const startOfWeek = (d) => { const x = parseISO(d); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x; };
  const isWeekend = (d) => { const wd = parseISO(d).getDay(); return wd === 0 || wd === 6; };
  const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
  const nextWorkday = (d, n = 1) => { let x = parseISO(d); let k = 0; while (k < n) { x.setDate(x.getDate() + 1); if (!isWeekend(x)) k++; } return x; };
  const workdayOrNext = (d) => { let x = parseISO(d); while (isWeekend(x)) x.setDate(x.getDate() + 1); return x; };
  const DF = (o) => new Intl.DateTimeFormat('fr-FR', o);
  const fmtDate = (s) => DF({ day: 'numeric', month: 'short' }).format(parseISO(s));
  const fmtDateY = (s) => DF({ day: 'numeric', month: 'short', year: 'numeric' }).format(parseISO(s));
  const fmtFull = (s) => DF({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(parseISO(s));
  const fmtLong = (s) => DF({ weekday: 'long', day: 'numeric', month: 'long' }).format(parseISO(s));
  const fmtDay = (s) => DF({ weekday: 'short', day: 'numeric' }).format(parseISO(s)).replace('.', '');
  const fmtWeekday = (s) => DF({ weekday: 'long' }).format(parseISO(s));
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const monthLabel = (offset, long) => { const d = TODAY(); d.setDate(1); d.setMonth(d.getMonth() + offset); return DF({ month: long ? 'long' : 'short' }).format(d).replace('.', ''); };
  const monthKey = (s) => String(s).slice(0, 7);
  function relDay(s) {
    const n = daysBetween(todayISO(), s);
    if (n === 0) return "aujourd'hui";
    if (n === 1) return 'demain';
    if (n === -1) return 'hier';
    if (n > 1 && n < 7) return fmtWeekday(s);
    if (n < 0) return 'il y a ' + -n + ' j';
    return 'dans ' + n + ' j';
  }
  function dayWord(s) {
    const n = daysBetween(todayISO(), s);
    if (n === 0) return "aujourd'hui";
    if (n === 1) return 'demain';
    return fmtWeekday(s) + ' ' + parseISO(s).getDate();
  }

  /* ---------- Mouvement ---------- */
  const reduced = () => !document.documentElement.classList.contains('force-motion') && !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function springCurve(k = 260, c = 21, m = 1) {
    let x = 0, v = 0, t = 0; const dt = 1 / 240; const pts = [0];
    while (t < 1.4) { const a = (-k * (x - 1) - c * v) / m; v += a * dt; x += v * dt; t += dt; pts.push(x); if (t > 0.2 && Math.abs(x - 1) < 0.0015 && Math.abs(v) < 0.02) break; }
    const n = 36, out = [];
    for (let i = 0; i <= n; i++) out.push(+pts[Math.round((i * (pts.length - 1)) / n)].toFixed(4));
    out[out.length - 1] = 1;
    return { easing: 'linear(' + out.join(', ') + ')', duration: Math.round(t * 1000) };
  }
  const SPRING = { easing: 'cubic-bezier(.34,1.42,.64,1)', duration: 420 };
  const SPRING_SOFT = { easing: 'cubic-bezier(.32,1.18,.6,1)', duration: 420 };
  try {
    if (window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')) {
      const s = springCurve(260, 21); const s2 = springCurve(220, 24);
      Object.assign(SPRING, s); Object.assign(SPRING_SOFT, s2);
      document.documentElement.style.setProperty('--spring', s.easing);
      document.documentElement.style.setProperty('--spring-soft', s2.easing);
    }
  } catch (e) { /* ignore */ }

  function animate(el, frames, opts) {
    if (!el || !el.animate) return { finished: Promise.resolve() };
    if (reduced()) opts = Object.assign({}, opts, { duration: 1 });
    return el.animate(frames, opts);
  }

  /** FLIP : anime les éléments de leur ancienne position vers la nouvelle */
  function flip(getEls, mutate, opts = {}) {
    const before = new Map();
    getEls().forEach((el) => before.set(el, el.getBoundingClientRect()));
    mutate();
    if (reduced()) return;
    getEls().forEach((el) => {
      const a = before.get(el); if (!a) return;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: opts.duration || SPRING.duration, easing: opts.easing || SPRING.easing });
    });
  }

  /** Chiffres qui montent jusqu'à leur valeur */
  const FORMATS = { eur: (n) => eur(n), eur2: (n) => eur2(n), int: (n) => nf0.format(n), pct: (n) => pct(n), k: (n) => kEur(n), dec1: (n) => nf1.format(n) };
  function countUp(el, to, fmt = 'int', dur = 760) {
    const f = FORMATS[fmt] || FORMATS.int;
    const from = parseFloat(el.dataset.from || '0') || 0;
    if (reduced() || dur <= 0) { el.textContent = f(to); el.dataset.from = to; return; }
    const t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const v = from + (to - from) * ease(t);
      el.textContent = f(fmt === 'int' || fmt === 'eur' || fmt === 'pct' ? Math.round(v) : v);
      if (t < 1) requestAnimationFrame(tick); else { el.textContent = f(to); el.dataset.from = to; }
    };
    requestAnimationFrame(tick);
  }
  let countObserver = null;
  function runCount(el) {
    if (el.dataset.counted) return; el.dataset.counted = '1';
    if (countObserver) countObserver.unobserve(el);
    setTimeout(() => countUp(el, +el.dataset.count, el.dataset.fmt, +(el.dataset.dur || 760)), +(el.dataset.delay || 120));
  }
  function animateNumbers(root = document) {
    const els = $$('[data-count]', root);
    if (!('IntersectionObserver' in window)) { els.forEach(runCount); return; }
    if (!countObserver) countObserver = new IntersectionObserver((entries) => { entries.forEach((en) => { if (en.isIntersecting) runCount(en.target); }); }, { threshold: 0.2 });
    els.forEach((el) => {
      const f = FORMATS[el.dataset.fmt] || FORMATS.int; el.textContent = f(0); delete el.dataset.counted;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) runCount(el); // déjà visible : on lance tout de suite
      else { countObserver.observe(el); setTimeout(() => runCount(el), 4000); } // filet de sécurité
    });
  }
  function stagger(root, sel = '.rise', start = 0) { $$(sel, root).forEach((el, i) => el.style.setProperty('--i', start + i)); }

  /* ---------- Haptique ---------- */
  const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ } };

  /* ---------- Toasts ---------- */
  function toast(msg, opts = {}) {
    const type = opts.type || 'info';
    const ic = opts.icon || { success: 'check', error: 'triangle-alert', warn: 'triangle-alert', ai: 'sparkles', info: 'info' }[type] || 'info';
    const host = $('#toasts');
    const el = h(`<div class="toast ${type}" role="status"><span class="t-ico">${icon(ic)}</span><span>${msg}</span></div>`);
    host.appendChild(el);
    while (host.children.length > 3) host.firstElementChild.remove();
    const close = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => el.remove(), 260); };
    el.addEventListener('click', close);
    setTimeout(close, opts.duration || 3400);
    if (type === 'success') buzz(12);
    return close;
  }

  /* ---------- Tiroirs (sheets) ---------- */
  const openSheets = [];
  function openSheet(o = {}) {
    const layer = $('#layer');
    const bd = h('<div class="backdrop"></div>');
    const sh = h(`<div class="sheet ${o.wide ? 'wide' : ''} ${o.className || ''}" role="dialog" aria-modal="true" tabindex="-1">
      <div class="sheet-grab"></div>
      <div class="sheet-head">${o.icon ? `<span class="ico-tile ${o.iconClass || ''}">${icon(o.icon)}</span>` : ''}<div class="titles"><div class="sheet-title">${o.title || ''}</div>${o.subtitle ? `<div class="sheet-sub">${o.subtitle}</div>` : ''}</div><button class="icon-btn" data-close aria-label="Fermer">${icon('x')}</button></div>
      <div class="sheet-body"></div>
      ${o.foot ? '<div class="sheet-foot"></div>' : ''}
    </div>`);
    const body = $('.sheet-body', sh);
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    const foot = $('.sheet-foot', sh);
    if (foot && o.foot) { if (typeof o.foot === 'string') foot.innerHTML = o.foot; else foot.appendChild(o.foot); }
    layer.append(bd, sh);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('open'); sh.classList.add('open'); }));
    let closed = false;
    const api = {
      el: sh, body, foot,
      close(v) {
        if (closed) return; closed = true;
        bd.classList.remove('open'); sh.classList.remove('open');
        const i = openSheets.indexOf(api); if (i >= 0) openSheets.splice(i, 1);
        if (!openSheets.length) document.body.style.overflow = '';
        setTimeout(() => { bd.remove(); sh.remove(); }, 420);
        o.onClose && o.onClose(v);
      },
      setTitle(t, s) { $('.sheet-title', sh).innerHTML = t; if (s != null) { let st = $('.sheet-sub', sh); if (!st) { st = h('<div class="sheet-sub"></div>'); $('.titles', sh).appendChild(st); } st.innerHTML = s; } },
    };
    openSheets.push(api);
    bd.addEventListener('click', () => { if (!o.persistent) api.close(); });
    sh.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) api.close(); });
    // Glisser vers le bas pour fermer (téléphone)
    const head = $('.sheet-head', sh), grab = $('.sheet-grab', sh);
    let sy = null, dy = 0;
    const onDown = (e) => { if (window.innerWidth >= 768 || e.target.closest('button')) return; sy = e.clientY; dy = 0; sh.classList.add('dragging'); (e.currentTarget).setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); };
    const onMove = (e) => { if (sy == null) return; dy = Math.max(0, e.clientY - sy); sh.style.transform = `translate3d(0, ${dy}px, 0)`; };
    const onUp = () => { if (sy == null) return; sh.classList.remove('dragging'); sh.style.transform = ''; if (dy > 110) api.close(); sy = null; };
    [head, grab].forEach((t) => { t.addEventListener('pointerdown', onDown); t.addEventListener('pointermove', onMove); t.addEventListener('pointerup', onUp); t.addEventListener('pointercancel', onUp); });
    setTimeout(() => { const f = sh.querySelector('[autofocus]'); if (f && window.innerWidth >= 768) f.focus(); else sh.focus({ preventScroll: true }); }, 60);
    return api;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openSheets.length) openSheets[openSheets.length - 1].close(); });

  function confirmDialog(o = {}) {
    return new Promise((resolve) => {
      let answered = false;
      const foot = h(`<div style="display:contents"><button class="btn btn-outline" data-v="0">${o.cancel || 'Annuler'}</button><button class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}" data-v="1">${o.ok || 'Confirmer'}</button></div>`);
      const s = openSheet({ title: o.title || 'Confirmer', icon: o.icon || (o.danger ? 'triangle-alert' : 'circle-check'), iconClass: o.danger ? 'red' : '', body: `<p class="ink2" style="font-size:15px">${o.text || ''}</p>`, foot, onClose: () => { if (!answered) resolve(false); } });
      foot.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; answered = true; resolve(b.dataset.v === '1'); s.close(); });
    });
  }

  function lightbox(src) {
    const el = h(`<div class="lightbox"><img alt="" src="${esc(src)}"></div>`);
    el.addEventListener('click', () => el.remove());
    document.body.appendChild(el);
  }

  function setLoading(btn, on) { if (!btn) return; btn.classList.toggle('loading', !!on); btn.disabled = !!on; }

  /* ---------- Confettis (signature !) ---------- */
  function confetti(x, y) {
    if (reduced()) return;
    const c = document.createElement('canvas'); c.className = 'confetti';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
    document.body.appendChild(c);
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    const cols = (window.THEME && window.THEME.confetti) || ['#7C3AED', '#A78BFA', '#C026D3', '#F59E0B', '#10B981', '#60A5FA', '#F472B6'];
    const P = Array.from({ length: 90 }, () => ({ x, y, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 13 - 4, r: Math.random() * 6 + 4, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.4, s: Math.random() > 0.5 }));
    const t0 = performance.now();
    (function frame(now) {
      const t = now - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      P.forEach((p) => { p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / 1500); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; if (p.s) ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 2.6, 0, 6.28); ctx.fill(); } ctx.restore(); });
      if (t < 1500) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  /* ---------- Contrôle segmenté à indicateur glissant ---------- */
  function initSeg(seg, onChange) {
    if (!seg) return;
    let ind = $('.seg-ind', seg);
    if (!ind) { ind = h('<span class="seg-ind"></span>'); seg.prepend(ind); }
    const place = (instant) => {
      const on = $('button.on', seg); if (!on) return;
      if (instant) ind.style.transition = 'none';
      ind.style.width = on.offsetWidth + 'px';
      ind.style.transform = `translateX(${on.offsetLeft}px)`;
      if (instant) { ind.offsetWidth; ind.style.transition = ''; }
    };
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.classList.contains('on')) return;
      $$('button', seg).forEach((x) => x.classList.toggle('on', x === b));
      place(); onChange && onChange(b.dataset.v, b);
    });
    requestAnimationFrame(() => place(true));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(true));
    const ro = window.ResizeObserver ? new ResizeObserver(() => place(true)) : null; ro && ro.observe(seg);
    return { place, set(v) { $$('button', seg).forEach((x) => x.classList.toggle('on', x.dataset.v === v)); place(); } };
  }

  /* ---------- Médias (photos) : IndexedDB ---------- */
  const Media = {
    _db: null,
    open() {
      if (this._db) return Promise.resolve(this._db);
      return new Promise((res, rej) => {
        if (!window.indexedDB) return rej(new Error('IndexedDB indisponible'));
        const r = indexedDB.open(ns('lemaire-media'), 1);
        r.onupgradeneeded = () => r.result.createObjectStore('files');
        r.onsuccess = () => { this._db = r.result; res(this._db); };
        r.onerror = () => rej(r.error);
      });
    },
    async put(dataURL, id) {
      id = id || uid('m');
      try { const db = await this.open(); await new Promise((res, rej) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(dataURL, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
      catch (e) { this._mem[id] = dataURL; }
      this._cache[id] = dataURL;
      return 'idb:' + id;
    },
    async get(ref) {
      if (!ref) return null;
      if (!String(ref).startsWith('idb:')) return ref;
      const id = ref.slice(4);
      if (this._cache[id]) return this._cache[id];
      if (this._mem[id]) return this._mem[id];
      try { const db = await this.open(); const v = await new Promise((res, rej) => { const r = db.transaction('files').objectStore('files').get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); if (v) this._cache[id] = v; return v || null; }
      catch (e) { return null; }
    },
    async del(ref) { if (!ref || !String(ref).startsWith('idb:')) return; const id = ref.slice(4); delete this._cache[id]; try { const db = await this.open(); db.transaction('files', 'readwrite').objectStore('files').delete(id); } catch (e) { /* ignore */ } },
    _cache: {}, _mem: {},
  };
  /** Remplit les <img data-media="idb:..."> après rendu */
  function hydrateMedia(root = document) {
    $$('[data-media]', root).forEach(async (el) => {
      const ref = el.dataset.media; const src = await Media.get(ref);
      if (!src) return;
      if (el.tagName === 'IMG') el.src = src; else el.style.backgroundImage = `url("${src}")`;
    });
  }
  const isIdb = (s) => String(s || '').startsWith('idb:');
  /** Attribut src ou data-media selon la référence */
  const imgAttr = (ref) => (isIdb(ref) ? `data-media="${esc(ref)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="` : `src="${esc(ref)}"`);
  const bgAttr = (ref) => (isIdb(ref) ? `data-media="${esc(ref)}"` : `style="background-image:url('${esc(ref)}')"`);

  /* ---------- Images & fichiers ---------- */
  function pickFiles({ accept = 'image/*', capture = false, multiple = false } = {}) {
    return new Promise((resolve) => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = accept; if (multiple) inp.multiple = true; if (capture) inp.setAttribute('capture', 'environment');
      inp.style.position = 'fixed'; inp.style.left = '-9999px';
      document.body.appendChild(inp);
      inp.addEventListener('change', () => { resolve(Array.from(inp.files || [])); inp.remove(); }, { once: true });
      inp.click();
      setTimeout(() => { if (!inp.files || !inp.files.length) { /* l'utilisateur a peut-être annulé */ } }, 0);
    });
  }
  const fileToDataURL = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
  function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Image illisible')); im.src = src; }); }
  /** Redimensionne / compresse une photo (gère l'orientation EXIF via le navigateur) */
  async function compressImage(input, { max = 1600, quality = 0.85, type = 'image/jpeg' } = {}) {
    let src = input;
    if (input instanceof Blob) {
      if (window.createImageBitmap) {
        try {
          const bmp = await createImageBitmap(input, { imageOrientation: 'from-image' });
          const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
          const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
          const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
          bmp.close && bmp.close();
          return c.toDataURL(type, quality);
        } catch (e) { /* repli ci-dessous */ }
      }
      src = await fileToDataURL(input);
    }
    const im = await loadImage(src);
    const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL(type, quality);
  }
  function dataURLtoBlob(d) { const [head, b64] = d.split(','); const mime = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream'; const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); }
  const dataURLparts = (d) => { const m = /^data:([^;]+);base64,(.*)$/.exec(d || ''); return m ? { mime: m[1], data: m[2] } : null; };
  function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }

  /* ---------- Téléphone ---------- */
  function phoneE164(tel) {
    let d = String(tel || '').replace(/[^\d+]/g, '');
    if (d.startsWith('+')) return d;
    if (d.startsWith('00')) return '+' + d.slice(2);
    if (d.startsWith('0') && d.length === 10) return '+33' + d.slice(1);
    return d ? '+' + d : '';
  }
  const waLink = (tel, text) => 'https://wa.me/' + phoneE164(tel).replace('+', '') + '?text=' + encodeURIComponent(text || '');
  const smsLink = (tel, text) => 'sms:' + phoneE164(tel) + (/(iPhone|iPad|iPod)/i.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(text || '');
  const telLink = (tel) => 'tel:' + phoneE164(tel);
  const mapsLink = (adr) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(adr);

  /* ---------- Petits composants ---------- */
  function avatar(p, cls = '', status) {
    if (!p) return '';
    const c = tint(p.couleur || '#7C3AED');
    return `<span class="av ${cls}" style="--c:${c}" title="${esc((p.prenom || '') + ' ' + (p.nom || ''))}">${esc(initials(p))}${status ? `<i class="st ${status}"></i>` : ''}</span>`;
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { /* ignore */ } ta.remove(); return Promise.resolve();
  }
  function checkSVG(cls = '') { return `<svg class="check-anim ${cls}" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15.5 27.5l7 7 14-15"/></svg>`; }

  /* ---------- Thèmes (designs alternatifs) ----------
     tint : une couleur du design d'origine → sa variante dans le design actif (THEME.colors)
     ns   : clé de stockage propre à chaque design (PIN et données séparés) */
  const tint = (c) => { const m = window.THEME && window.THEME.colors; if (!m || !c || typeof c !== 'string') return c; return m[c.toUpperCase()] || c; };
  const ns = (k) => (window.APP_NS ? k + '-' + window.APP_NS : k);

  /* ---------- Bus d'événements ---------- */
  const listeners = {};
  const bus = {
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return () => bus.off(ev, fn); },
    off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter((f) => f !== fn); },
    emit(ev, d) { (listeners[ev] || []).slice().forEach((f) => { try { f(d); } catch (e) { console.error(e); } }); },
  };

  /* ---------- Chargement de scripts (jsPDF à la demande) ---------- */
  const loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('Chargement impossible : ' + src)); }; document.head.appendChild(s); });
    return loaded[src];
  }

  window.U = {
    $, $$, esc, uid, clamp, debounce, sleep, html, h, round2,
    eur, eur2, kEur, qty, pct, tvaLabel, plural, initials, parseNum, nf0, nf1, nf2,
    pad, TODAY, iso, parseISO, addDays, todayISO, startOfWeek, isWeekend, daysBetween, nextWorkday, workdayOrNext,
    fmtDate, fmtDateY, fmtFull, fmtLong, fmtDay, fmtWeekday, cap, monthLabel, monthKey, relDay, dayWord,
    reduced, springCurve, SPRING, SPRING_SOFT, animate, flip, countUp, animateNumbers, stagger, buzz,
    toast, openSheet, confirmDialog, lightbox, setLoading, confetti, initSeg,
    Media, hydrateMedia, isIdb, imgAttr, bgAttr, pickFiles, fileToDataURL, loadImage, compressImage, dataURLtoBlob, dataURLparts, downloadBlob,
    phoneE164, waLink, smsLink, telLink, mapsLink, avatar, copyText, checkSVG, bus, loadScript, tint, ns,
  };
})();
