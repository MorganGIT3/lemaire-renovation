/* =====================================================================
   Design « Atelier » — comportements propres au design
   (en-tête éditorial, sommaire numéroté, écran d'accès, transitions)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const pad2 = (n) => String(n).padStart(2, '0');
  const EXPO = 'cubic-bezier(.19,1,.22,1)';
  const navInfo = () => {
    const A = window.App; const i = A ? A.NAV.findIndex((n) => n.id === A.nav) : -1;
    return { n: pad2(i < 0 ? 1 : i + 1), label: i < 0 ? '' : A.NAV[i].label };
  };
  const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='256' height='256'%3E%3Crect width='48' height='48' rx='6' fill='%231B1915'/%3E%3Cpath d='M15 37V22.5a9 9 0 0 1 18 0V37' fill='none' stroke='%23F2EDE4' stroke-width='3.4'/%3E%3Ccircle cx='24' cy='30' r='2.6' fill='%23C8673E'/%3E%3C/svg%3E";

  window.THEME = {
    id: 'atelier',
    // Palette des personnes, chantiers et étapes : des teintes de terre et d'encre
    colors: {
      '#7C3AED': '#B5512B', '#0EA5E9': '#3D5A73', '#10B981': '#5E7A4E', '#F59E0B': '#C4892B', '#EC4899': '#9C4F6B',
      '#6366F1': '#55608C', '#14B8A6': '#3F7A70', '#EF4444': '#A83A2A', '#8B5CF6': '#8A5A3B', '#0284C7': '#2F5C7A', '#64748B': '#857D70',
    },
    confetti: ['#B5512B', '#1B1915', '#C4892B', '#5E7A4E', '#DDA98C', '#3D5A73'],
    pdf: { accent: [181, 81, 43], night: [27, 25, 21], ink: [27, 25, 21], ink2: [74, 69, 61], ink3: [132, 124, 112], line: [221, 214, 201], soft: [244, 233, 223] },
    logo: LOGO,

    /* En-tête de page : numéro de chapitre, grand titre serif, filet, chapeau */
    hero(o) {
      const { n, label } = navInfo();
      const ph = o.photo ? `<figure class="ed-photo"><div class="hero-photo" ${U.bgAttr(o.photo)}></div><figcaption><span>Sur le chantier</span><span>Pl. ${n}</span></figcaption></figure>` : '';
      return `<section class="hero ed-hero ${o.photo ? 'has-photo' : ''}">
        ${o.back ? `<a class="back-link" href="${o.back.href}">${icon('arrow-left', '', 15)}${U.esc(o.back.label)}</a>` : ''}
        <div class="ed-grid ${o.photo ? 'has-ph' : ''}">
          <div class="ed-text">
            <div class="ed-top"><span><span class="ed-num">N° ${n}</span><span class="ed-sec">${U.esc(label)}</span></span><div class="hero-top"><div class="kicker">${o.kicker || ''}</div>${o.right || ''}</div></div>
            <h1 class="hero-title"><span class="ed-mask"><span>${o.title}</span></span></h1>
            <div class="ed-rule"></div>
            ${o.sub ? `<p class="hero-sub">${o.sub}</p>` : ''}
            ${o.actions ? `<div class="hero-actions">${o.actions}</div>` : ''}
          </div>
          ${ph}
        </div>
        ${o.stats ? `<div class="hero-stats noscroll">${o.stats}</div>` : ''}
        ${o.extra || ''}
      </section>`;
    },

    /* Sommaire : chaque rubrique reçoit son numéro */
    sidebar(el) {
      document.getElementById('app').classList.remove('collapsed');
      el.querySelectorAll('.nav-item').forEach((a, i) => {
        a.style.setProperty('--i', i);
        if (!a.querySelector('.nav-num')) a.insertAdjacentHTML('afterbegin', `<span class="nav-num">${pad2(i + 1)}</span>`);
      });
      const f = el.querySelector('.sb-foot'); if (f) f.style.setProperty('--i', 11);
      const l = el.querySelector('.nav-label'); if (l) l.textContent = 'Sommaire';
    },

    init() {
      const mb = document.getElementById('menuBtn');
      if (mb) mb.innerHTML = '<span class="mb-txt">Menu</span><span class="mb-lines"><i></i><i></i></span>';
      const tb = document.querySelector('.tb-brand');
      if (tb) tb.innerHTML = '<span>Lemaire</span><small>Rénovation</small>';
      if (!document.querySelector('.at-grain')) document.body.insertAdjacentHTML('beforeend', '<div class="at-grain" aria-hidden="true"></div>');
    },

    /* Écran d'accès : une page de garde */
    pin: {
      decor(e) {
        const y = new Date().getFullYear();
        return `<div class="at-pin-decor" aria-hidden="true">
          <div class="meta-top"><span>${U.esc(e.ville || 'Lyon')}</span><span>Carnet de chantiers · ${y}</span></div>
          <div class="big">L</div>
          <div class="meta"><span>Accès réservé</span><span>${U.esc(e.patron || '')}</span></div>
        </div>`;
      },
      head(e) {
        const n = String(e.nom || 'Lemaire Rénovation'); const i = n.indexOf(' ');
        const a = i > 0 ? n.slice(0, i) : n, b = i > 0 ? n.slice(i + 1) : '';
        return `<div class="at-pin-head"><span class="w1">${U.esc(a)}</span>${b ? `<span class="w2">${U.esc(b)}</span>` : ''}<div class="rule"></div></div>`;
      },
      unlockMs: 960,
    },

    /* Transitions : la page s'efface, le titre monte derrière un cache, le filet se trace */
    route: {
      async out({ view, soft, anim }) {
        anim(view, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: soft ? 'none' : 'translateY(-6px)' }], { duration: soft ? 140 : 190, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
        await U.sleep(soft ? 130 : 180);
      },
      in({ view, wrap, soft, anim, first }) {
        anim(view, [{ opacity: 0 }, { opacity: 1 }], { duration: soft ? 220 : 260, easing: 'ease-out' });
        if (soft) return;
        const hero = wrap.querySelector('.ed-hero');
        const d0 = first ? 120 : 0;
        if (hero) {
          const t = hero.querySelector('.ed-mask > span');
          if (t) anim(t, [{ transform: 'translateY(108%)' }, { transform: 'none' }], { duration: 900, delay: d0 + 40, easing: EXPO, fill: 'backwards' });
          const r = hero.querySelector('.ed-rule');
          if (r) anim(r, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1100, delay: d0 + 120, easing: EXPO, fill: 'backwards' });
          hero.querySelectorAll('.ed-top, .back-link, .hero-sub, .hero-actions, .hero-stats, .contact-actions, .seg').forEach((el, i) => {
            anim(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: d0 + 90 + i * 60, easing: EXPO, fill: 'backwards' });
          });
          const ph = hero.querySelector('.ed-photo .hero-photo');
          if (ph) {
            anim(ph, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 1100, delay: d0 + 80, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'backwards' });
            anim(ph, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 1600, delay: d0 + 80, easing: EXPO, fill: 'backwards' });
          }
        }
        Array.from(wrap.children).filter((c) => c !== hero).forEach((el) => anim(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: d0 + 160, easing: EXPO, fill: 'backwards' }));
      },
    },
  };
})();
