/* =====================================================================
   Design « Chantier » — comportements propres au design
   (panneau d'en-tête, onglets du bas, sas d'accès, bande de transition)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const pad2 = (n) => String(n).padStart(2, '0');
  const navInfo = () => {
    const A = window.App; const i = A ? A.NAV.findIndex((n) => n.id === A.nav) : -1;
    return { n: pad2(i < 0 ? 1 : i + 1), label: i < 0 ? '' : A.NAV[i].label };
  };
  const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='256' height='256'%3E%3Crect width='48' height='48' fill='%23FFC400'/%3E%3Cpath d='M0 40 L8 48 H0Z M8 48 L48 8 V16 L16 48Z M24 48 L48 24 V32 L32 48Z M40 48 L48 40 V48Z' fill='%23111'/%3E%3Cpath d='M12 10h7v17h12v6H12z' fill='%23111'/%3E%3C/svg%3E";
  const TABS = [
    { id: 'dashboard', href: '#/', label: 'Accueil', icon: 'layout-dashboard' },
    { id: 'chantiers', href: '#/chantiers', label: 'Chantiers', icon: 'hard-hat' },
    { id: 'planning', href: '#/planning', label: 'Planning', icon: 'calendar-days' },
    { id: 'devis', href: '#/devis', label: 'Devis', icon: 'mic' },
  ];

  window.THEME = {
    id: 'chantier',
    colors: {
      '#7C3AED': '#FFC400', '#0EA5E9': '#1F5FD1', '#10B981': '#0E9F5A', '#F59E0B': '#FF8A00', '#EC4899': '#C2185B',
      '#6366F1': '#3A3A38', '#14B8A6': '#00897B', '#EF4444': '#D7261E', '#8B5CF6': '#7A5C00', '#0284C7': '#0D47A1', '#64748B': '#6A6862',
    },
    confetti: ['#FFC400', '#111111', '#FF8A00', '#FFFFFF', '#FFD95C'],
    pdf: { accent: [255, 196, 0], accentText: [17, 17, 17], lotText: [17, 17, 17], totalFill: [17, 17, 17], totalText: [255, 196, 0], night: [17, 17, 17], ink: [17, 17, 17], ink2: [51, 51, 49], ink3: [106, 104, 98], line: [214, 211, 203], soft: [255, 244, 209] },
    logo: LOGO,

    /* En-tête : panneau noir, code de section, réglette et ruban rayé */
    hero(o, def) {
      const { n, label } = navInfo();
      const html = def(o);
      const code = `<div class="ch-code"><b>${n}</b><span>// ${U.esc(label)}</span></div>`;
      const corners = o.photo ? '<div class="ch-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' : '';
      return html.replace('<span class="orb2"></span>', `<span class="orb2"></span>${corners}`).replace('<div class="hero-top">', code + '<div class="hero-top">');
    },

    sidebar(el) {
      el.querySelectorAll('.nav-item').forEach((a, i) => {
        if (!a.querySelector('.nav-code')) a.insertAdjacentHTML('beforeend', `<span class="nav-code">${pad2(i + 1)}</span>`);
      });
      const l = el.querySelector('.nav-label'); if (l) l.textContent = 'Sections';
    },

    init() {
      const tb = document.querySelector('.tb-brand');
      if (tb) tb.innerHTML = '<span class="logo-mark sm"></span><span>Lemaire<em>.</em></span>';
      // Onglets du bas (téléphone)
      if (!document.querySelector('.ch-tabs')) {
        const nav = document.createElement('nav');
        nav.className = 'ch-tabs'; nav.setAttribute('aria-label', 'Raccourcis');
        nav.innerHTML = TABS.map((t) => `<a href="${t.href}" data-tab="${t.id}">${icon(t.icon, '', 22)}<span>${t.label}</span></a>`).join('') +
          `<button type="button" data-tab="menu" aria-label="Toutes les sections">${icon('menu', '', 22)}<span>Menu</span></button>`;
        document.body.appendChild(nav);
        nav.querySelector('[data-tab="menu"]').addEventListener('click', () => App.openDrawer());
        nav.addEventListener('click', (e) => { if (e.target.closest('a')) U.buzz(6); });
        const paint = (d) => {
          const id = d && d.nav; const hit = TABS.some((t) => t.id === id);
          nav.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', hit ? b.dataset.tab === id : b.dataset.tab === 'menu'));
        };
        U.bus.on('route', paint);
        if (window.App && App.nav) paint({ nav: App.nav });
      }
    },

    pin: {
      decor() {
        return `<div class="ch-pin-decor" aria-hidden="true">
          <div class="tape t1"><span>Zone réservée</span></div>
          <div class="tape t2"><span>Port du code obligatoire</span></div>
          <div class="door l"></div><div class="door r"></div>
        </div>`;
      },
      head(e) {
        const n = String(e.nom || 'Lemaire Rénovation'); const i = n.indexOf(' ');
        const a = i > 0 ? n.slice(0, i) : n, b = i > 0 ? n.slice(i + 1) : '';
        return `<div class="ch-pin-head"><div class="code">Accès chantier · ${U.esc(e.ville || 'Lyon')}</div><h1>${U.esc(a)}${b ? `<span>${U.esc(b)}</span>` : ''}</h1></div>`;
      },
      unlockMs: 1000,
    },

    /* Transition : une bande jaune balaie l'écran avec le nom de la section */
    route: {
      async out({ view, soft, anim, nav }) {
        if (soft) { anim(view, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }); await U.sleep(130); return; }
        const r = document.getElementById('main').getBoundingClientRect();
        const w = document.createElement('div'); w.className = 'ch-wipe';
        const item = App.NAV.find((x) => x.id === nav);
        w.innerHTML = `<b>${U.esc(item ? item.label : '')}</b>`;
        w.style.left = r.left + 'px'; w.style.width = r.width + 'px';
        document.body.appendChild(w);
        THEME._wipe = w;
        anim(w, [{ transform: 'translateX(-101%)' }, { transform: 'translateX(0)' }], { duration: 260, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
        const lbl = w.querySelector('b'); if (lbl) anim(lbl, [{ opacity: 0, transform: 'translate(-30%, -50%)' }, { opacity: 1, transform: 'translate(-50%, -50%)' }], { duration: 300, delay: 60, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' });
        await U.sleep(330);
      },
      in({ view, wrap, soft, anim, first }) {
        const w = THEME._wipe; THEME._wipe = null;
        if (soft) { anim(view, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); if (w) w.remove(); return; }
        if (w) {
          const a = anim(w, [{ transform: 'translateX(0)' }, { transform: 'translateX(103%)' }], { duration: 340, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
          if (a) a.finished.then(() => w.remove(), () => w.remove()); else w.remove();
        }
        const hero = wrap.querySelector('.hero');
        const d0 = first ? 80 : 150;
        if (hero) {
          const t = hero.querySelector('.hero-title');
          if (t) anim(t, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: d0, easing: 'cubic-bezier(.2,.9,.1,1)', fill: 'backwards' });
          hero.querySelectorAll('.ch-code, .hero-top, .hero-sub, .hero-actions, .hero-stats, .contact-actions, .seg, .back-link').forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: d0 + 40 + i * 45, easing: 'cubic-bezier(.2,.9,.1,1)', fill: 'backwards' }));
        }
        Array.from(wrap.children).filter((c) => c !== hero).forEach((el) => anim(el, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: d0 + 120, easing: 'cubic-bezier(.2,.9,.1,1)', fill: 'backwards' }));
      },
    },
  };
})();
