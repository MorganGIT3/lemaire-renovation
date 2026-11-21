/* =====================================================================
   Design « Nordique » — comportements propres au design
   (cartes pastel animées, dock flottant, menu en feuille, ressorts)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const SPR = 'cubic-bezier(.34,1.56,.64,1)';
  const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='256' height='256'%3E%3Crect width='48' height='48' rx='16' fill='%232F6B5A'/%3E%3Cpath d='M13 25.5 24 15l11 10.5' fill='none' stroke='%23F8E3A1' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M17 24v10h14V24' fill='none' stroke='%23fff' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";
  const BLOBS = '<svg class="nq-blobs" viewBox="0 0 400 300" aria-hidden="true"><path class="b2" d="M318 74c34 40 30 104-6 146s-104 56-156 36-84-72-70-122S150 34 210 28s74 6 108 46Z"/><path class="b1" d="M290 50c40 26 58 80 38 126s-76 82-132 74-96-52-94-104S146 32 196 24s54 0 94 26Z"/></svg>';
  const DOCK = [
    { id: 'dashboard', href: '#/', label: 'Accueil', icon: 'house' },
    { id: 'chantiers', href: '#/chantiers', label: 'Chantiers', icon: 'hard-hat' },
    { id: 'devis', href: '#/devis', label: 'Devis', icon: 'mic', mic: true },
    { id: 'planning', href: '#/planning', label: 'Planning', icon: 'calendar-days' },
  ];

  window.THEME = {
    id: 'nordique',
    colors: {
      '#7C3AED': '#2F6B5A', '#0EA5E9': '#4E8FC9', '#10B981': '#3E9B6E', '#F59E0B': '#E9A23B', '#EC4899': '#D77FA0',
      '#6366F1': '#8C7BD6', '#14B8A6': '#3FA5A0', '#EF4444': '#E0674F', '#8B5CF6': '#9C88D9', '#0284C7': '#3C7FB8', '#64748B': '#7C8A85',
    },
    confetti: ['#2F6B5A', '#F5C451', '#F7CDB8', '#8EC3E6', '#DED6F5', '#86BBA6'],
    pdf: { accent: [47, 107, 90], accentText: [47, 107, 90], lotText: [37, 87, 74], totalFill: [47, 107, 90], totalText: [255, 255, 255], night: [29, 43, 39], ink: [29, 43, 39], ink2: [74, 90, 85], ink3: [124, 138, 133], line: [228, 233, 229], soft: [234, 243, 239] },
    logo: LOGO,
    navFree: false,

    hero(o, def) {
      const id = (window.App && App.nav) || 'dashboard';
      return def(o).replace('<section class="hero ', `<section class="hero nq-${id} `).replace('<span class="orb2"></span>', '<span class="orb2"></span>' + (o.photo ? '' : BLOBS));
    },

    sidebar(el) {
      el.querySelectorAll('.nav-item').forEach((a, i) => { a.style.setProperty('--i', i); if (a.querySelector('.nav-ai')) a.dataset.ai = '1'; });
    },

    init() {
      document.getElementById('app').classList.remove('collapsed');
      const tb = document.querySelector('.tb-brand');
      const e = Store.data.entreprise;
      if (tb) tb.innerHTML = `<span class="logo-mark sm"></span><span><span class="nq-hello">Bonjour ${U.esc(e.prenomPatron || 'Thomas')}</span>Lemaire</span>`;
      if (!document.querySelector('.nq-dock')) {
        const d = document.createElement('nav');
        d.className = 'nq-dock'; d.setAttribute('aria-label', 'Raccourcis');
        d.innerHTML = '<span class="pillbg"></span>' + DOCK.map((t) => t.mic
          ? `<a class="mic-btn" href="${t.href}" data-tab="${t.id}"><span class="orb">${icon(t.icon, '', 24)}</span><span>${t.label}</span></a>`
          : `<a href="${t.href}" data-tab="${t.id}">${icon(t.icon, '', 22)}<span>${t.label}</span></a>`).join('') +
          `<button type="button" data-tab="menu">${icon('grid-2x2', '', 22)}<span>Menu</span></button>`;
        // L'icône au milieu (Devis) reste à sa place : Planning passe à droite, Menu en dernier
        document.body.appendChild(d);
        d.querySelector('[data-tab="menu"]').addEventListener('click', () => App.openDrawer());
        d.addEventListener('click', (ev) => { if (ev.target.closest('a,button')) U.buzz(8); });
        const pill = d.querySelector('.pillbg');
        const paint = (info) => {
          const id = info && info.nav; const hit = DOCK.some((t) => t.id === id);
          let on = null;
          d.querySelectorAll('[data-tab]').forEach((b) => { const v = hit ? b.dataset.tab === id : b.dataset.tab === 'menu'; b.classList.toggle('on', v); if (v) on = b; });
          if (on && !on.classList.contains('mic-btn')) {
            const w = Math.min(64, on.offsetWidth - 4);
            pill.style.width = w + 'px'; pill.style.transform = `translateX(${on.offsetLeft + (on.offsetWidth - w) / 2}px)`; pill.style.opacity = 1;
          } else pill.style.opacity = 0;
        };
        U.bus.on('route', paint);
        window.addEventListener('resize', U.debounce(() => paint({ nav: App.nav }), 150));
        requestAnimationFrame(() => paint({ nav: App.nav }));
      }
    },

    pin: {
      decor() { return '<div class="nq-pin-decor" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i></div>'; },
      head(e) {
        const h = new Date().getHours();
        const hello = h < 6 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir';
        return `<div class="nq-pin-head"><span class="logo-mark"></span><h1>${hello} ${U.esc(e.prenomPatron || 'Thomas')}</h1><p>${U.esc(e.nom)}</p></div>`;
      },
      unlockMs: 900,
    },

    /* Transitions : la carte d'en-tête rebondit, le contenu glisse vers le haut */
    route: {
      async out({ view, soft, anim }) {
        anim(view, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: soft ? 'none' : 'scale(.985) translateY(6px)' }], { duration: soft ? 140 : 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
        await U.sleep(soft ? 130 : 160);
      },
      in({ view, wrap, soft, anim, first }) {
        anim(view, [{ opacity: 0 }, { opacity: 1 }], { duration: soft ? 220 : 200, easing: 'ease-out' });
        if (soft) return;
        const hero = wrap.querySelector('.hero');
        const sp = (U.SPRING && U.SPRING.easing) || SPR;
        if (hero) {
          anim(hero, [{ transform: 'translateY(18px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: first ? 60 : 0, easing: sp, fill: 'backwards' });
          hero.querySelectorAll('.kicker, .hero-title, .hero-sub, .hero-actions, .hero-stats, .contact-actions, .seg, .back-link').forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 80 + i * 55, easing: sp, fill: 'backwards' }));
        }
        Array.from(wrap.children).filter((c) => c !== hero).forEach((el) => anim(el, [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 140, easing: sp, fill: 'backwards' }));
      },
    },
  };
})();
