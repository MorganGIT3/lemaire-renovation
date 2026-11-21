/* =====================================================================
   Application : navigation, routeur, écran PIN, démarrage
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const Pages = (window.Pages = window.Pages || {});

  const NAV = [
    { id: 'dashboard', path: '/', label: 'Vue d\'ensemble', icon: 'layout-dashboard' },
    { id: 'estimation', path: '/estimation', label: 'Estimation automatique', icon: 'calculator', ai: true },
    { id: 'chantiers', path: '/chantiers', label: 'Mes Chantiers', icon: 'hard-hat' },
    { id: 'planning', path: '/planning', label: 'Planning', icon: 'calendar-days' },
    { id: 'crm', path: '/crm', label: 'CRM Pipeline', icon: 'kanban' },
    { id: 'devis', path: '/devis', label: 'Générateur de Devis', icon: 'file-text', ai: true },
    { id: 'visualisation', path: '/visualisation', label: 'Visualisation IA', icon: 'wand-sparkles', ai: true },
    { id: 'equipe', path: '/equipe', label: 'Équipe', icon: 'users' },
    { id: 'clients', path: '/clients', label: 'Clients', icon: 'contact' },
    { id: 'plus', path: '/plus', label: 'Factures & Réglages', icon: 'receipt' },
  ];
  const ROUTES = [
    [/^\/?$/, 'dashboard', 'dashboard'], [/^\/estimation$/, 'estimation', 'estimation'],
    [/^\/chantiers$/, 'chantiers', 'chantiers'], [/^\/chantiers\/([\w-]+)$/, 'chantier', 'chantiers'],
    [/^\/planning$/, 'planning', 'planning'], [/^\/crm$/, 'crm', 'crm'],
    [/^\/devis$/, 'devis', 'devis'], [/^\/devis\/([\w-]+)$/, 'devis', 'devis'],
    [/^\/visualisation$/, 'visualisation', 'visualisation'], [/^\/equipe$/, 'equipe', 'equipe'],
    [/^\/clients$/, 'clients', 'clients'], [/^\/clients\/([\w-]+)$/, 'client', 'clients'],
    [/^\/plus$/, 'plus', 'plus'], [/^\/plus\/(\w+)$/, 'plus', 'plus'],
  ];

  // Design alternatif éventuel (assets/theme/theme.js) : il peut redessiner l'en-tête, la navigation,
  // l'écran PIN et les transitions. Sans lui, l'application garde son design d'origine.
  const TH = () => window.THEME || {};
  function defaultHero(o) {
    return `<section class="hero ${o.photo ? 'has-photo' : ''}">
        ${o.photo ? `<div class="hero-photo" ${U.bgAttr(o.photo)}></div>` : ''}<span class="orb2"></span>
        ${o.back ? `<a class="back-link" href="${o.back.href}">${icon('arrow-left', '', 17)}${U.esc(o.back.label)}</a>` : ''}
        <div class="hero-top"><div class="kicker">${o.kicker || ''}</div>${o.right || ''}</div>
        <h1 class="hero-title">${o.title}</h1>
        ${o.sub ? `<p class="hero-sub">${o.sub}</p>` : ''}
        ${o.actions ? `<div class="hero-actions">${o.actions}</div>` : ''}
        ${o.stats ? `<div class="hero-stats noscroll">${o.stats}</div>` : ''}
        ${o.extra || ''}
      </section>`;
  }

  const App = (window.App = {
    NAV, cleanup: null, token: 0, nav: null, page: null,
    go(path) { if (location.hash === '#' + path) route(); else location.hash = '#' + path; },
    hero(o) { return TH().hero ? TH().hero(o, defaultHero) : defaultHero(o); },
    refresh() { route(true); },
  });

  /* ---------------- Barre latérale ---------------- */
  function brandName() {
    const n = (Store.data && Store.data.entreprise.nom) || 'Lemaire Rénovation';
    const i = n.indexOf(' ');
    return i > 0 ? `<span>${U.esc(n.slice(0, i))}</span><span>${U.esc(n.slice(i + 1))}</span>` : `<span>${U.esc(n)}</span>`;
  }
  function renderSidebar() {
    const e = Store.data.entreprise;
    $('#sidebar').innerHTML = `
      <button class="collapse-btn" id="collapseBtn" aria-label="Replier la barre de navigation" title="Replier / déplier">${icon('chevrons-left', '', 16)}</button>
      <button class="icon-btn sb-close" id="drawerClose" aria-label="Fermer le menu">${icon('x')}</button>
      <div class="brand">
        <span class="logo-mark brand-mark-only ${e.logo ? 'custom' : ''}" ${e.logo ? U.bgAttr(e.logo) : ''}></span>
        <div class="brand-full">
          <div class="brand-name">${brandName()}</div>
          <div class="brand-slogan">${U.esc(e.slogan)}</div>
          <div class="brand-bar"></div>
        </div>
      </div>
      <div class="nav-label">NAVIGATION</div>
      <nav class="nav" id="nav"><span class="nav-ind" id="navInd"></span>
        ${NAV.map((n) => `<a class="nav-item" href="#${n.path}" data-nav="${n.id}" title="${U.esc(n.label)}"><span class="nav-tile">${icon(n.icon, '', 18)}</span><span class="nav-text">${n.label}</span>${n.ai ? '<span class="nav-ai">IA</span>' : ''}</a>`).join('')}
      </nav>
      <div class="sb-foot">
        <a class="ai-status" href="#/plus/reglages" id="aiStatus"><span class="dot"></span><span>Connexion IA…</span></a>
        <div class="sb-user"><span class="av" style="--c:#1E1B4B">${U.esc(U.initials({ prenom: e.prenomPatron || 'T', nom: (e.patron || 'L L').split(' ').slice(-1)[0] }))}</span><div class="who"><b>${U.esc(e.patron)}</b><span>Gérant</span></div></div>
      </div>`;
    U.hydrateMedia($('#sidebar'));
    const on = (sel, ev, fn) => { const x = $(sel); if (x) x.addEventListener(ev, fn); };
    on('#collapseBtn', 'click', () => {
      const v = !$('#app').classList.contains('collapsed');
      $('#app').classList.toggle('collapsed', v); Settings.set('sbCollapsed', v);
      setTimeout(placeIndicator, 320);
    });
    on('#drawerClose', 'click', closeDrawer);
    on('#nav', 'click', (e) => { if (e.target.closest('.nav-item')) closeDrawer(); });
    on('#aiStatus', 'click', closeDrawer);
    if (TH().sidebar) TH().sidebar($('#sidebar'), { closeDrawer, openDrawer });
    if (App.nav) setActive(App.nav, true);
    updateAIStatus();
  }
  function placeIndicator(instant) {
    const ind = $('#navInd'); const a = $('.nav-item.active');
    if (!ind) return;
    if (!a) { ind.style.opacity = 0; return; }
    if (instant) ind.style.transition = 'none';
    if (TH().navFree) {
      // Indicateur libre (navigation horizontale ou en grille) : il suit position et taille de l'élément actif
      ind.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
      ind.style.width = a.offsetWidth + 'px';
    } else ind.style.transform = `translateY(${a.offsetTop}px)`;
    ind.style.height = a.offsetHeight + 'px';
    ind.style.opacity = 1;
    if (instant) { ind.offsetWidth; ind.style.transition = ''; }
  }
  function setActive(id, instant) {
    App.nav = id;
    $$('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.nav === id));
    placeIndicator(instant);
    U.bus.emit('route', { nav: id, instant: !!instant });
  }
  App.openDrawer = () => openDrawer();
  App.closeDrawer = () => closeDrawer();
  function openDrawer() { $('#app').classList.add('drawer-open'); requestAnimationFrame(() => placeIndicator(true)); }
  function closeDrawer() { $('#app').classList.remove('drawer-open'); }
  function updateAIStatus() {
    const el = $('#aiStatus'); if (!el) return;
    const t = AI.can('text');
    const txt = t === 'server' ? 'IA connectée · serveur' : t === 'direct' ? 'IA connectée · cet appareil' : t === 'demo' ? 'IA active' : 'IA à brancher';
    el.innerHTML = `<span class="dot ${t ? 'on' : 'warn'}"></span><span>${txt}</span>`;
    const tb = $('#tbRight');
    if (tb) tb.innerHTML = `<a class="tb-btn" href="#/plus/reglages" aria-label="${txt}" title="${txt}"><span class="dot ${t ? 'on' : 'warn'}"></span></a>`;
  }

  /* ---------------- Routeur + transitions de page ----------------
     Sobre et fluide :
     - l'en-tête violet reste en place : seul son texte change, sa hauteur s'ajuste en douceur ;
     - le contenu sort vite et entre avec un léger glissement, dans le sens de la navigation
       (vers une fiche : de la droite · retour : de la gauche · menu : du bas) ;
     - au retour en arrière, on retrouve la position dans la liste. */
  const EASE = 'cubic-bezier(.2,.8,.2,1)', EASE_IN = 'cubic-bezier(.4,0,1,1)';
  const depthOf = (p) => p.split('/').filter(Boolean).length;
  const scrollMem = {};
  let lastPath = null;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const heroKids = (hero) => Array.from(hero.children).filter((c) => !c.classList.contains('orb2') && !c.classList.contains('hero-photo') && !c.classList.contains('hero-ghost'));
  const anim = (el, frames, opts) => { try { return el.animate(frames, opts); } catch (e) { return null; } };

  async function route(keepScroll) {
    const path = (location.hash || '#/').slice(1).split('?')[0] || '/';
    let page = 'dashboard', nav = 'dashboard', params = [];
    for (const [re, p, n] of ROUTES) { const m = path.match(re); if (m) { page = p; nav = n; params = m.slice(1); break; } }
    const tok = ++App.token;
    const view = $('#view');
    const keep = keepScroll === true;
    const oldPage = view.firstElementChild;
    const prev = lastPath; lastPath = path;
    if (prev != null && prev !== path) scrollMem[prev] = window.scrollY;
    const dir = !prev || prev === path ? 'swap' : depthOf(path) > depthOf(prev) ? 'forward' : depthOf(path) < depthOf(prev) ? 'back' : 'swap';
    const dx = dir === 'forward' ? 1 : dir === 'back' ? -1 : 0;
    const restoreY = dir === 'back' ? scrollMem[path] || 0 : 0;
    const y0 = window.scrollY;
    // Réglage « réduire les animations » : fondus seulement, aucun mouvement
    const soft = U.reduced();
    const animated = !!oldPage && !keep;
    const TR = TH().route;
    // L'en-tête est visible à l'écran (et le restera) : on le garde en place pendant la transition
    const heroMode = !TR && animated && y0 < 90 && restoreY < 90;

    /* 1. Sortie rapide de l'ancienne page */
    let oldHero = null, H1 = 0, ghost = null;
    if (animated && TR && TR.out) {
      // Transition propre au design actif
      try { await TR.out({ view, oldPage, dir, dx, soft, anim, y0, tok, path, nav }); } catch (e) { console.error(e); }
      if (tok !== App.token) return;
    } else if (animated) {
      oldHero = oldPage.querySelector('.hero');
      if (heroMode && oldHero) {
        H1 = oldHero.getBoundingClientRect().height;
        if (oldHero.classList.contains('has-photo')) {
          ghost = oldHero.cloneNode(false); ghost.className = oldHero.className + ' hero-ghost';
          const ph = oldHero.querySelector('.hero-photo');
          if (ph) { const c = ph.cloneNode(true); c.style.animation = 'none'; c.style.transform = getComputedStyle(ph).transform; ghost.appendChild(c); }
        }
        const outT = soft ? 'none' : dx ? `translateX(${-10 * dx}px)` : 'translateY(-5px)';
        heroKids(oldHero).concat(Array.from(oldPage.children).filter((c) => c !== oldHero))
          .forEach((el) => anim(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: outT }], { duration: 140, easing: EASE_IN, fill: 'forwards' }));
        // Page à peine défilée : on remonte en douceur pendant la sortie (pas de saut)
        if (y0 > 0 && !soft) { const t0 = performance.now(); const step = (now) => { const t = Math.min(1, (now - t0) / 140); window.scrollTo(0, Math.round(y0 * Math.pow(1 - t, 3))); if (t < 1 && tok === App.token) requestAnimationFrame(step); }; requestAnimationFrame(step); }
      } else {
        anim(view, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: soft ? 'none' : dx ? `translateX(${-10 * dx}px)` : 'translateY(-6px)' }], { duration: 150, easing: EASE_IN, fill: 'forwards' });
      }
      await U.sleep(145);
      if (tok !== App.token) return;
    }

    /* 2. Nouvelle page */
    if (App.cleanup) { try { App.cleanup(); } catch (e) { console.error(e); } App.cleanup = null; }
    const P = Pages[page] || Pages.dashboard;
    const wrap = document.createElement('div'); wrap.className = 'page';
    view.getAnimations().forEach((a) => a.cancel());
    view.innerHTML = ''; view.appendChild(wrap);
    setActive(nav);
    try { App.cleanup = P.render(wrap, params) || null; }
    catch (e) { console.error(e); wrap.innerHTML = App.hero({ kicker: 'Oups', title: 'Cette page n\'a pas pu s\'afficher', sub: U.esc(e.message) }); }
    window.scrollTo(0, keep ? y0 : restoreY);
    U.stagger(wrap);
    U.animateNumbers(wrap);
    U.hydrateMedia(wrap);
    document.title = (P.title ? P.title + ' · ' : '') + (Store.data.entreprise.nom || 'Lemaire Rénovation');
    view.focus({ preventScroll: true });
    App.page = page;
    U.bus.emit('page', { page, nav, path, wrap, keep, dir });
    if (keep) return;

    /* 3. Entrée */
    if (TR && TR.in) { try { TR.in({ view, wrap, oldPage, dir, dx, soft, anim, first: !oldPage, path, nav, page }); } catch (e) { console.error(e); } return; }
    const newHero = wrap.querySelector('.hero');
    if (!heroMode || !oldHero || !newHero) {
      // Première ouverture, ou page défilée : simple fondu avec un léger glissement
      anim(view, [{ opacity: 0, transform: soft ? 'none' : dx ? `translateX(${14 * dx}px)` : 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: oldPage ? (soft ? 240 : 320) : 420, easing: EASE });
      return;
    }
    // L'en-tête ajuste sa hauteur en douceur, son texte entre en léger décalé
    const H2 = newHero.getBoundingClientRect().height;
    if (!soft && Math.abs(H2 - H1) > 1) anim(newHero, [{ height: H1 + 'px' }, { height: H2 + 'px' }], { duration: 340, easing: EASE });
    const inT = soft ? 'none' : dx ? `translateX(${16 * dx}px)` : 'translateY(9px)';
    heroKids(newHero).forEach((el, i) => anim(el, [{ opacity: 0, transform: inT }, { opacity: 1, transform: 'none' }], { duration: soft ? 260 : 340, delay: soft ? 20 : 30 + i * 32, easing: EASE, fill: 'backwards' }));
    // Fond photo : il apparaît (ou l'ancien s'efface) en fondu, sans à-coup
    const photo = newHero.querySelector('.hero-photo');
    if (photo && !ghost) anim(photo, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: EASE });
    if (ghost) {
      ghost.style.cssText = 'position:absolute;inset:0;margin:0;padding:0;border-radius:inherit;z-index:-1;pointer-events:none;';
      newHero.prepend(ghost);
      const a = anim(ghost, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: EASE, fill: 'forwards' });
      if (a) a.finished.then(() => ghost.remove(), () => ghost.remove()); else ghost.remove();
    }
    // Le contenu sous l'en-tête apparaît en fondu ; les cartes gardent leur petite cascade
    Array.from(wrap.children).filter((c) => c !== newHero).forEach((el) => anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 70, easing: EASE, fill: 'backwards' }));
  }

  /* =====================================================================
     Écran PIN
     ===================================================================== */
  async function sha256(s) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'x' + h.toString(16); }
  }
  function lockScreen() {
    return new Promise((resolve) => {
      const server = AI.serverConfigured();
      const localHash = Settings.get('localPinHash');
      let mode = server ? 'server' : localHash ? 'local' : 'create';
      let code = '', first = '';
      const el = $('#pin');
      const e = Store.data.entreprise;
      const prompts = { server: 'Entre ton code PIN', local: 'Entre ton code PIN', create: 'Choisis un code PIN (4 à 8 chiffres)', confirm: 'Confirme ton code PIN' };
      const TP = TH().pin || {};
      el.hidden = false;
      el.innerHTML = `${TP.decor ? TP.decor(e) : ''}<div class="pin-card">
        ${TP.head ? TP.head(e) : `<span class="logo-mark ${e.logo ? 'custom' : ''}" ${e.logo ? U.bgAttr(e.logo) : ''}></span>
        <h1>${U.esc(e.nom)}</h1><div class="slogan">${U.esc(e.slogan)}</div>`}
        <div class="prompt" id="pinPrompt"></div>
        <div class="pin-dots" id="pinDots"></div>
        <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="pin-key" data-k="${n}">${n}</button>`).join('')}
          <button class="pin-key fn" data-k="del" aria-label="Effacer">${icon('delete', '', 24)}</button><button class="pin-key" data-k="0">0</button><button class="pin-key ok" data-k="ok" aria-label="Valider">${icon('check', '', 26)}</button></div>
        <div class="pin-msg" id="pinMsg"></div>
        <div class="pin-foot" id="pinFoot"></div>
      </div>`;
      U.hydrateMedia(el);
      const dots = $('#pinDots', el), msg = $('#pinMsg', el), prompt = $('#pinPrompt', el), foot = $('#pinFoot', el);
      const paint = () => {
        prompt.textContent = prompts[mode];
        const n = Math.max(4, code.length);
        dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < code.length ? 'on' : ''}"></i>`).join('');
        foot.innerHTML = mode === 'local' ? '<button data-f="forgot">Code oublié ?</button>' : mode === 'server' ? '<button data-f="offline">Continuer sans le serveur</button>' : '';
      };
      const fail = (t) => { msg.textContent = t; dots.classList.add('err'); const c = $('.pin-card', el); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); U.buzz([30, 40, 30]); setTimeout(() => { dots.classList.remove('err'); code = ''; paint(); }, 450); };
      const unlock = () => {
        sessionStorage.setItem(U.ns('lemaire-unlocked'), '1'); U.buzz(18);
        el.classList.add('unlock');
        if (TP.unlock) { try { TP.unlock(el); } catch (err) { console.error(err); } }
        setTimeout(() => { el.hidden = true; el.classList.remove('unlock'); el.innerHTML = ''; document.removeEventListener('keydown', onKey); resolve(); }, TP.unlockMs || 640);
      };
      const submit = async () => {
        if (code.length < 4) return fail('Au moins 4 chiffres');
        msg.textContent = '';
        if (mode === 'create') { first = code; code = ''; mode = 'confirm'; paint(); return; }
        if (mode === 'confirm') { if (code !== first) { mode = 'create'; first = ''; return fail('Les deux codes ne correspondent pas'); } Settings.set('localPinHash', await sha256('lemaire:' + code)); return unlock(); }
        if (mode === 'local') { if ((await sha256('lemaire:' + code)) === Settings.get('localPinHash')) return unlock(); return fail('Code incorrect'); }
        if (mode === 'server') {
          const okBtn = $('[data-k="ok"]', el); okBtn.innerHTML = '<span class="ai-orb sm"></span>';
          try { await AI.checkServer(code); Settings.set('pin', code); Settings.set('pinOk', true); okBtn.innerHTML = icon('check', '', 26); unlock(); }
          catch (err) { okBtn.innerHTML = icon('check', '', 26); if (err.code === 'pin' || err.status === 401) fail('Code incorrect'); else { msg.textContent = 'Serveur injoignable : ' + err.message; code = ''; paint(); } }
        }
      };
      const press = (k) => {
        if (k === 'del') { code = code.slice(0, -1); msg.textContent = ''; paint(); return; }
        if (k === 'ok') { submit(); return; }
        if (code.length >= 8) return;
        code += k; U.buzz(6); paint();
      };
      el.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-k]');
        if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120); press(b.dataset.k); return; }
        const f = ev.target.closest('[data-f]'); if (!f) return;
        if (f.dataset.f === 'offline') { unlock(); U.toast('Mode hors serveur : les fonctions IA du serveur sont désactivées.', { type: 'warn' }); }
        if (f.dataset.f === 'forgot') {
          if (confirm('Réinitialiser le code PIN de cet appareil ? Les clés enregistrées sur cet appareil seront effacées par sécurité.')) {
            ['localPinHash', 'kAnthropic', 'kOpenAI', 'kGemini'].forEach((k) => Settings.set(k, null)); mode = 'create'; code = ''; first = ''; paint();
          }
        }
      });
      const onKey = (ev) => { if (/^\d$/.test(ev.key)) press(ev.key); else if (ev.key === 'Backspace') press('del'); else if (ev.key === 'Enter') press('ok'); };
      document.addEventListener('keydown', onKey);
      paint();
    });
  }
  App.lock = async () => { sessionStorage.removeItem(U.ns('lemaire-unlocked')); await lockScreen(); route(); };

  /* =====================================================================
     Démarrage
     ===================================================================== */
  async function boot() {
    Settings.load();
    if (Settings.get('forceMotion')) document.documentElement.classList.add('force-motion');
    Store.load();
    $('#menuBtn').innerHTML = icon('menu', '', 22);
    $('#menuBtn').addEventListener('click', openDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    if (Settings.get('sbCollapsed')) $('#app').classList.add('collapsed');
    renderSidebar();
    if (TH().init) { try { TH().init(); } catch (e) { console.error(e); } }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
    window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', window.scrollY > 8), { passive: true });
    window.addEventListener('resize', U.debounce(() => placeIndicator(true), 120));
    U.bus.on('ai-status', updateAIStatus);
    U.bus.on('entreprise', () => { renderSidebar(); });

    const unlocked = sessionStorage.getItem(U.ns('lemaire-unlocked')) === '1' && (!AI.serverConfigured() || Settings.get('pinOk'));
    if (!unlocked) await lockScreen();
    else if (AI.serverConfigured()) await AI.refresh();
    updateAIStatus();
    AI.warmup();
    window.addEventListener('hashchange', () => route());
    route();
    if (TH().ready) { try { TH().ready(); } catch (e) { console.error(e); } }
    if (Sync.enabled()) Sync.pull().then((changed) => { if (changed) { renderSidebar(); route(true); U.toast('Données synchronisées avec Supabase', { type: 'success', icon: 'cloud-upload' }); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeIndicator(true));
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
