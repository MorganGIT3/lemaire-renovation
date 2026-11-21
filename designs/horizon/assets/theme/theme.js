/* =====================================================================
   Design « Horizon » — comportements propres au design
   (photos d'en-tête par rubrique, barre horizontale, écran d'accès
    photo + verre, transitions douces)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const OUT = 'cubic-bezier(.16,1,.3,1)';
  const pad2 = (n) => String(n).padStart(2, '0');
  // Photos Unsplash (licence Unsplash : usage libre), déjà utilisées par l'application
  const PH = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=72`;
  const PHOTOS = {
    dashboard: PH('1600566753190-17f0baa2a6c3'), estimation: PH('1503387762-592deb58ef4e'), chantiers: PH('1504307651254-35680f356dfd'),
    planning: PH('1589939705384-5185137a7f0f'), crm: PH('1618221195710-dd6b41faaea6'), devis: PH('1484154218962-a197022b5858'),
    visualisation: PH('1507652313519-d4e9174996dd'), equipe: PH('1621905251189-08b45d6a269e'), clients: PH('1502672260266-1c1ef2d93688'),
    plus: PH('1562259949-e8e7689d7828'),
  };
  const PIN_PHOTO = PH('1568605114967-8130f3a36994');
  const SHORT = { dashboard: 'Accueil', estimation: 'Estimation', chantiers: 'Chantiers', planning: 'Planning', crm: 'CRM', devis: 'Devis', visualisation: 'Visualisation', equipe: 'Équipe', clients: 'Clients', plus: 'Factures' };
  const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='256' height='256'%3E%3Crect width='48' height='48' rx='12' fill='%230B0D12'/%3E%3Cpath d='M10 31h28' stroke='%232447F5' stroke-width='3.4' stroke-linecap='round'/%3E%3Cpath d='M15 31V21.5L24 14l9 7.5V31' fill='none' stroke='%23fff' stroke-width='3.4' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E";
  // Les photos d'en-tête se chargent à l'avance : pas de flash au changement de page
  setTimeout(() => Object.values(PHOTOS).forEach((u) => { const i = new Image(); i.src = u; }), 1500);

  window.THEME = {
    id: 'horizon',
    navFree: true,
    colors: {
      '#7C3AED': '#2447F5', '#0EA5E9': '#2E90FA', '#10B981': '#12A150', '#F59E0B': '#F5A00A', '#EC4899': '#E0457B',
      '#6366F1': '#0B0D12', '#14B8A6': '#0E9F94', '#EF4444': '#F04438', '#8B5CF6': '#6B84FF', '#0284C7': '#1570CD', '#64748B': '#868C9B',
    },
    confetti: ['#2447F5', '#0B0D12', '#6B84FF', '#2E90FA', '#FFFFFF', '#F5A00A'],
    pdf: { accent: [36, 71, 245], accentText: [36, 71, 245], lotText: [11, 13, 18], totalFill: [11, 13, 18], totalText: [255, 255, 255], night: [11, 13, 18], ink: [11, 13, 18], ink2: [75, 81, 96], ink3: [134, 140, 155], line: [230, 232, 236], soft: [239, 242, 255] },
    logo: LOGO,

    /* En-tête : la photo de la rubrique (ou du chantier) en grand */
    hero(o, def) {
      const A = window.App; const id = (A && A.nav) || 'dashboard';
      const i = A ? Math.max(0, A.NAV.findIndex((n) => n.id === id)) : 0;
      const html = def(Object.assign({}, o, { photo: o.photo || PHOTOS[id] }));
      return html.replace('<span class="orb2"></span>', `<span class="orb2"></span><span class="hz-credit" aria-hidden="true"><i></i>${pad2(i + 1)} · ${U.esc(SHORT[id] || '')}</span>`);
    },

    sidebar(el) {
      el.querySelectorAll('.nav-item').forEach((a) => {
        if (!a.querySelector('.nav-short')) a.querySelector('.nav-text').insertAdjacentHTML('afterend', `<span class="nav-short">${SHORT[a.dataset.nav] || ''}</span>`);
      });
    },

    init() {
      document.getElementById('app').classList.remove('collapsed');
      const tb = document.querySelector('.tb-brand');
      if (tb) tb.innerHTML = '<span class="logo-mark sm"></span><span>Lemaire</span><small>Rénovation</small>';
      // Rangée d'onglets (téléphone)
      if (!document.querySelector('.hz-strip')) {
        const s = document.createElement('nav');
        s.className = 'hz-strip'; s.setAttribute('aria-label', 'Rubriques');
        s.innerHTML = App.NAV.map((n) => `<a href="#${n.path}" data-tab="${n.id}">${icon(n.icon, '', 15)}${SHORT[n.id] || n.label}</a>`).join('');
        document.getElementById('topbar').after(s);
        const paint = (d) => {
          let on = null;
          s.querySelectorAll('a').forEach((a) => { const v = a.dataset.tab === (d && d.nav); a.classList.toggle('on', v); if (v) on = a; });
          if (on && s.offsetParent) {
            const x = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2;
            s.scrollTo({ left: Math.max(0, x), behavior: d && d.instant ? 'auto' : 'smooth' });
          }
        };
        U.bus.on('route', paint);
        if (App.nav) paint({ nav: App.nav, instant: true });
        window.addEventListener('scroll', () => s.classList.toggle('lined', window.scrollY > 8), { passive: true });
      }
    },

    /* Écran d'accès : photo de la maison, heure, code sur verre */
    pin: {
      decor() {
        const now = new Date();
        const d = U.cap(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now));
        const t = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        setTimeout(function tick() {
          const el = document.querySelector('.hz-pin-clock .t'); if (!el) return;
          el.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
          setTimeout(tick, 5000);
        }, 5000);
        return `<div class="hz-pin-bg" style="background-image:url('${PIN_PHOTO}')" aria-hidden="true"></div>
          <div class="hz-pin-clock" aria-hidden="true"><div class="d">${U.esc(d)}</div><div class="t">${t}</div></div>`;
      },
      head(e) { return `<div class="hz-pin-head"><span class="logo-mark"></span><b>${U.esc(e.nom)}</b></div>`; },
      unlockMs: 820,
    },

    /* Transitions : fondu rapide, la photo d'en-tête se pose, le texte monte */
    route: {
      async out({ view, soft, anim }) {
        anim(view, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: soft ? 'none' : 'translateY(-6px)' }], { duration: soft ? 140 : 160, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
        await U.sleep(soft ? 130 : 150);
      },
      in({ view, wrap, soft, anim, first }) {
        anim(view, [{ opacity: 0 }, { opacity: 1 }], { duration: soft ? 220 : 260, easing: 'ease-out' });
        if (soft) return;
        const hero = wrap.querySelector('.hero');
        const d0 = first ? 80 : 0;
        if (hero) {
          const ph = hero.querySelector('.hero-photo');
          if (ph) anim(ph, [{ transform: 'scale(1.1)', filter: 'blur(6px)' }, { transform: 'scale(1)', filter: 'blur(0px)' }], { duration: 1300, delay: d0, easing: OUT, fill: 'backwards' });
          hero.querySelectorAll('.hero-top, .hero-title, .hero-sub, .hero-actions, .hero-stats, .contact-actions, .seg, .back-link, .hz-credit').forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: d0 + 120 + i * 55, easing: OUT, fill: 'backwards' }));
        }
        Array.from(wrap.children).filter((c) => c !== hero).forEach((el) => anim(el, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: d0 + 200, easing: OUT, fill: 'backwards' }));
      },
    },
  };
})();
