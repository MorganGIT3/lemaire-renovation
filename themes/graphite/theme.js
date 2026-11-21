/* =====================================================================
   Design « Graphite » — comportements propres au design
   (monogramme, lumière qui suit le pointeur, cadran d'accès, fondus)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const LUX = 'cubic-bezier(.22,.61,.36,1)';
  const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='256' height='256'%3E%3Crect width='48' height='48' rx='24' fill='%230D0D0C'/%3E%3Ccircle cx='24' cy='24' r='19' fill='none' stroke='%23C9A96E' stroke-width='1.4'/%3E%3Cpath d='M19 14v20h11' fill='none' stroke='%23E9D4A8' stroke-width='2.4'/%3E%3C/svg%3E";
  const mono = (cls) => `<svg class="${cls}" viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="37" r="35" fill="none" stroke="rgba(201,169,110,.25)" stroke-width="1"/><circle class="ring2" cx="37" cy="37" r="30" fill="none" stroke="#C9A96E" stroke-width="1" stroke-dasharray="2 5"/><path d="M30 22v30h17" fill="none" stroke="#E9D4A8" stroke-width="2.2"/></svg>`;

  window.THEME = {
    id: 'graphite',
    colors: {
      '#7C3AED': '#C9A96E', '#0EA5E9': '#7FA3C7', '#10B981': '#8DB58A', '#F59E0B': '#D9A55B', '#EC4899': '#C98FA4',
      '#6366F1': '#9A93C9', '#14B8A6': '#7FB5AA', '#EF4444': '#D7735F', '#8B5CF6': '#B39565', '#0284C7': '#6E92B5', '#64748B': '#8A857C',
    },
    confetti: ['#E9D4A8', '#C9A96E', '#F3E6C9', '#8A744F', '#EDE6DA'],
    pdf: { accent: [168, 135, 79], accentText: [138, 106, 52], lotText: [120, 92, 44], totalFill: [20, 19, 17], totalText: [233, 212, 168], night: [20, 19, 17], ink: [20, 19, 17], ink2: [80, 76, 70], ink3: [133, 126, 115], line: [226, 221, 212], soft: [246, 241, 232] },
    logo: LOGO,

    hero(o, def) {
      return def(o).replace('<span class="orb2"></span>', '<span class="orb2"></span><span class="gr-line" aria-hidden="true"></span>');
    },

    sidebar(el) {
      const b = el.querySelector('.brand');
      if (b && !b.querySelector('.gr-mono')) b.insertAdjacentHTML('afterbegin', mono('gr-mono'));
      el.querySelectorAll('.nav-item').forEach((a, i) => a.style.setProperty('--i', i));
      const f = el.querySelector('.sb-foot'); if (f) f.style.setProperty('--i', 11);
      const l = el.querySelector('.nav-label'); if (l) l.textContent = 'Menu';
    },

    init() {
      const mb = document.getElementById('menuBtn');
      if (mb) mb.innerHTML = '<span class="gr-lines"><i></i><i></i></span>';
      const tb = document.querySelector('.tb-brand');
      if (tb) tb.innerHTML = '<span class="logo-mark sm"></span><span>Lemaire</span>';
      if (!document.querySelector('.gr-grain')) document.body.insertAdjacentHTML('beforeend', '<div class="gr-grain" aria-hidden="true"></div>');
      // Lumière de laiton qui suit le pointeur sur les cartes
      let raf = 0, last = null;
      document.addEventListener('pointermove', (e) => {
        last = e; if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0; const c = last.target.closest && last.target.closest('.card'); if (!c) return;
          const r = c.getBoundingClientRect();
          c.style.setProperty('--mx', (last.clientX - r.left) + 'px'); c.style.setProperty('--my', (last.clientY - r.top) + 'px');
        });
      }, { passive: true });
    },

    pin: {
      decor() { return `<div class="gr-pin-decor" aria-hidden="true"><div class="beam"></div><div class="foot">Accès privé</div></div>`; },
      head(e) {
        const n = String(e.nom || 'Lemaire Rénovation'); const i = n.indexOf(' ');
        const a = i > 0 ? n.slice(0, i) : n, b = i > 0 ? n.slice(i + 1) : '';
        return `<div class="gr-pin-head">${mono('')}<span class="w1">${U.esc(a)}</span>${b ? `<span class="w2">${U.esc(b)}</span>` : ''}</div>`;
      },
      unlockMs: 1150,
    },

    /* Transitions : fondu avec flou, le titre se resserre en apparaissant */
    route: {
      async out({ view, soft, anim }) {
        anim(view, [{ opacity: 1, filter: 'blur(0px)', transform: 'none' }, { opacity: 0, filter: soft ? 'blur(0px)' : 'blur(8px)', transform: soft ? 'none' : 'scale(.985)' }], { duration: soft ? 160 : 260, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
        await U.sleep(soft ? 150 : 240);
      },
      in({ view, wrap, soft, anim, first }) {
        if (soft) { anim(view, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); return; }
        anim(view, [{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: first ? 900 : 620, easing: LUX });
        const hero = wrap.querySelector('.hero');
        if (hero) {
          const t = hero.querySelector('.hero-title');
          if (t) anim(t, [{ letterSpacing: '.06em', opacity: 0 }, { letterSpacing: '-.01em', opacity: 1 }], { duration: 1200, delay: 80, easing: LUX, fill: 'backwards' });
          const ln = hero.querySelector('.gr-line');
          if (ln) anim(ln, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1400, delay: 200, easing: LUX, fill: 'backwards' });
          hero.querySelectorAll('.hero-top, .hero-sub, .hero-actions, .hero-stats, .contact-actions, .seg').forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 160 + i * 80, easing: LUX, fill: 'backwards' }));
        }
        Array.from(wrap.children).filter((c) => c !== hero).forEach((el) => anim(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 260, easing: LUX, fill: 'backwards' }));
      },
    },
  };
})();
