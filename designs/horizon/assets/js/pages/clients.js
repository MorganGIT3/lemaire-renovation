/* =====================================================================
   9. Clients — liste avec recherche + fiche client
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const PALETTE = ['#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#14B8A6', '#EF4444', '#8B5CF6', '#0284C7'];
  const colorOf = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return U.tint(PALETTE[h % PALETTE.length]); };
  const avatarC = (c, cls = '') => `<span class="av ${cls}" style="--c:${colorOf(c.nom)}">${U.esc((c.prenom[0] || '') + (c.nom[0] || '')).toUpperCase()}</span>`;

  function clientInfo(c) {
    const devis = Store.list('devis').filter((d) => d.clientId === c.id);
    const sites = Store.list('chantiers').filter((s) => s.clientId === c.id);
    const signed = devis.filter((d) => d.stage === 'signe');
    const ca = signed.reduce((a, d) => a + Biz.devisHT(d), 0);
    const active = sites.some((s) => ['en_cours', 'en_retard'].includes(Biz.statut(s)));
    const waiting = devis.some((d) => d.stage === 'envoye' || d.stage === 'relance');
    const prospect = !signed.length && devis.some((d) => d.stage === 'nouveau' || d.stage === 'visite');
    const tags = [];
    if (active) tags.push('<span class="badge violet sm"><span class="dot"></span>Chantier en cours</span>');
    if (waiting) tags.push('<span class="badge amber sm"><span class="dot"></span>Devis en attente</span>');
    if (prospect) tags.push('<span class="badge blue sm"><span class="dot"></span>Prospect</span>');
    if (!tags.length && signed.length) tags.push('<span class="badge green sm"><span class="dot"></span>Client</span>');
    if (!tags.length) tags.push('<span class="badge sm">Inactif</span>');
    return { devis, sites, signed, ca, active, waiting, prospect, tags };
  }

  Pages.clients = {
    title: 'Clients',
    render(el) {
      const clients = Store.list('clients');
      const infos = new Map(clients.map((c) => [c.id, clientInfo(c)]));
      const nActive = clients.filter((c) => infos.get(c.id).active).length;
      const nProspect = clients.filter((c) => infos.get(c.id).prospect).length;
      let q = '', seg = 'tous';
      el.innerHTML = App.hero({
        kicker: `${icon('contact', '', 15)}Carnet clients`,
        title: 'Clients',
        sub: `${clients.length} clients · ${nActive} chantiers en cours · ${nProspect} prospects à convertir`,
        actions: `<button class="btn btn-white press" id="newClient">${icon('user-plus')}Nouveau client</button>`,
      }) + `<div class="page-body">
        <label class="input-icon rise">${icon('search', '', 20)}<input class="input search-big" id="cSearch" placeholder="Rechercher par nom, ville, téléphone…" autocomplete="off" inputmode="search"></label>
        <div class="seg block rise" id="cSeg" style="max-width:560px"><button data-v="tous" class="on">Tous</button><button data-v="actifs">En chantier</button><button data-v="attente">Devis en attente</button><button data-v="prospects">Prospects</button></div>
        <div id="cList"></div>
      </div>`;
      const paint = () => {
        const qq = q.trim().toLowerCase();
        let list = clients.filter((c) => {
          const inf = infos.get(c.id);
          if (seg === 'actifs' && !inf.active) return false;
          if (seg === 'attente' && !inf.waiting) return false;
          if (seg === 'prospects' && !inf.prospect) return false;
          if (!qq) return true;
          return (Biz.clientName(c) + ' ' + c.ville + ' ' + c.tel.replace(/\s/g, '') + ' ' + c.tel + ' ' + c.email + ' ' + c.adresse).toLowerCase().includes(qq);
        }).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
        let html = '', last = '', i = 0;
        list.forEach((c) => {
          const L = c.nom[0].toUpperCase();
          if (L !== last) { html += `<div class="letter-head">${L}</div>`; last = L; }
          const inf = infos.get(c.id);
          html += `<a class="client-row rise" style="--i:${i++}" href="#/clients/${c.id}">${avatarC(c)}<div class="grow"><div class="t ellip">${U.esc(Biz.clientName(c))}</div><div class="s ellip">${U.esc(c.ville)} · ${U.esc(c.tel)}</div><div class="row wrap" style="gap:6px;margin-top:6px">${inf.tags.join('')}</div></div><div style="text-align:right;flex:none"><div class="num b">${inf.ca ? U.eur(inf.ca) : '—'}</div><div class="s">signé HT</div></div></a>`;
        });
        $('#cList', el).innerHTML = html || `<div class="card empty">${icon('search', '', 28)}<b>Aucun client trouvé</b>Vérifie l'orthographe ou essaie un autre filtre.</div>`;
        U.stagger($('#cList', el));
      };
      paint();
      $('#cSearch', el).addEventListener('input', U.debounce((e) => { q = e.target.value; paint(); }, 100));
      U.initSeg($('#cSeg', el), (v) => { seg = v; paint(); });
      $('#newClient', el).addEventListener('click', () => clientSheet(null, (c) => App.go('/clients/' + c.id)));
    },
  };

  function clientSheet(c, done) {
    const isNew = !c; c = c || { civ: 'Mme', prenom: '', nom: '', tel: '', email: '', adresse: '', cp: '', ville: '', source: 'Bouche-à-oreille', notes: '' };
    const body = U.h(`<form class="form-grid two" id="cForm">
      <label class="field"><span class="label">Civilité</span><select class="select" name="civ">${['Mme', 'M.', 'M. et Mme'].map((x) => `<option ${x === c.civ ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span class="label">Source</span><select class="select" name="source">${['Bouche-à-oreille', 'Site internet', 'Recommandation', 'Panneau de chantier', 'Salon de l\'habitat'].map((x) => `<option ${x === c.source ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span class="label">Prénom</span><input class="input" name="prenom" value="${U.esc(c.prenom)}" required></label>
      <label class="field"><span class="label">Nom</span><input class="input" name="nom" value="${U.esc(c.nom)}" required></label>
      <label class="field"><span class="label">Téléphone</span><input class="input" name="tel" type="tel" value="${U.esc(c.tel)}" placeholder="06 00 00 00 00"></label>
      <label class="field"><span class="label">E-mail</span><input class="input" name="email" type="email" value="${U.esc(c.email)}"></label>
      <label class="field span-2"><span class="label">Adresse</span><input class="input" name="adresse" value="${U.esc(c.adresse)}"></label>
      <label class="field"><span class="label">Code postal</span><input class="input" name="cp" value="${U.esc(c.cp)}" inputmode="numeric"></label>
      <label class="field"><span class="label">Ville</span><input class="input" name="ville" value="${U.esc(c.ville)}"></label>
      <label class="field span-2"><span class="label">Notes</span><textarea class="textarea" name="notes" rows="2">${U.esc(c.notes || '')}</textarea></label>
    </form>`);
    const foot = U.h(`<div style="display:contents"><button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="cSave">${icon('check')}${isNew ? 'Créer le client' : 'Enregistrer'}</button></div>`);
    const s = U.openSheet({ title: isNew ? 'Nouveau client' : 'Modifier le client', icon: 'user-round', body, foot });
    $('#cSave', foot).addEventListener('click', () => {
      const fd = Object.fromEntries(new FormData($('#cForm', body)).entries());
      if (!fd.nom.trim() || !fd.prenom.trim()) { U.toast('Prénom et nom obligatoires', { type: 'warn' }); return; }
      if (isNew) { const nc = Object.assign({ id: U.uid('c'), type: 'Particulier', depuis: U.todayISO(), echanges: [{ id: U.uid('e'), date: U.todayISO(), type: 'note', texte: 'Fiche client créée.' }] }, fd); Store.add('clients', nc, true); s.close(); U.toast('Client créé', { type: 'success' }); done && done(nc); }
      else { Object.assign(c, fd); Store.touch('clients', c.id); s.close(); U.toast('Fiche mise à jour', { type: 'success' }); done && done(c); }
    });
  }

  const EX_ICONS = { appel: ['phone', 'blue'], visite: ['house', 'green'], email: ['mail', ''], sms: ['message-circle', 'green'], devis: ['file-text', ''], relance: ['rotate-ccw', 'amber'], signature: ['badge-check', 'green'], note: ['sticky-note', 'amber'] };
  const EX_LABELS = { appel: 'Appel', visite: 'Visite', email: 'E-mail', sms: 'SMS', devis: 'Devis', relance: 'Relance', signature: 'Signature', note: 'Note' };

  Pages.client = {
    title: 'Fiche client',
    render(el, [id]) {
      const c = Biz.client(id);
      if (!c) { el.innerHTML = App.hero({ back: { href: '#/clients', label: 'Clients' }, title: 'Client introuvable' }); return; }
      const inf = clientInfo(c);
      let tab = 'echanges';
      const adr = Biz.clientAddress(c);
      el.innerHTML = App.hero({
        back: { href: '#/clients', label: 'Clients' },
        kicker: inf.tags.join(''),
        title: `<span class="row" style="gap:14px">${avatarC(c, 'lg')}<span>${U.esc(Biz.clientName(c))}</span></span>`,
        sub: `${U.esc(adr)} · client depuis ${U.fmtDateY(c.depuis)} · ${U.esc(c.source)}`,
        extra: `<div class="contact-actions">
          <a class="cact" href="${U.telLink(c.tel)}">${icon('phone', '', 20)}Appeler</a>
          <a class="cact" href="${U.smsLink(c.tel, 'Bonjour ' + c.civ + ' ' + c.nom + ', ')}">${icon('message-circle', '', 20)}SMS</a>
          <a class="cact" href="mailto:${U.esc(c.email)}">${icon('mail', '', 20)}E-mail</a>
          <a class="cact" href="${U.mapsLink(adr)}" target="_blank" rel="noopener">${icon('navigation', '', 20)}Itinéraire</a>
          <button class="cact" id="editClient">${icon('pencil', '', 20)}Modifier</button>
        </div>`,
      }) + `<div class="page-body">
        <div class="detail-kpis">
          <div class="card mini rise"><span class="lbl">CA signé (HT)</span><span class="val num" data-count="${Math.round(inf.ca)}" data-fmt="eur">0</span></div>
          <div class="card mini rise"><span class="lbl">Devis</span><span class="val num">${inf.devis.length} <small>dont ${inf.signed.length} signé${inf.signed.length > 1 ? 's' : ''}</small></span></div>
          <div class="card mini rise"><span class="lbl">Chantiers</span><span class="val num">${inf.sites.length}</span></div>
          <div class="card mini rise"><span class="lbl">Dernier échange</span><span class="val" style="font-size:16px">${c.echanges.length ? U.cap(U.relDay(c.echanges.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0].date)) : '—'}</span></div>
        </div>
        ${c.notes ? `<div class="notice gray rise">${icon('sticky-note', '', 18)}<span>${U.esc(c.notes)}</span></div>` : ''}
        <div class="card rise">
          <div class="card-head" style="padding-bottom:14px;border-bottom:1px solid var(--line)"><div class="seg" id="clTabs"><button data-v="echanges" class="on">${icon('history')}Échanges</button><button data-v="chantiers">${icon('hard-hat')}Chantiers <span class="muted">${inf.sites.length}</span></button><button data-v="devis">${icon('file-text')}Devis <span class="muted">${inf.devis.length}</span></button></div></div>
          <div class="card-body" id="clTab"></div>
        </div>
      </div>`;
      const tabs = {
        echanges() {
          const ex = c.echanges.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
          return `<form class="row wrap" id="addEx" style="gap:8px;margin-bottom:18px"><select class="select sm" name="type" style="width:auto">${Object.entries(EX_LABELS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><input class="input sm grow" name="texte" placeholder="Ajouter un échange (appel, visite…)" style="min-width:200px"><button class="btn btn-primary btn-sm">${icon('plus')}Ajouter</button></form>
            <div class="timeline">${ex.map((e, i) => { const [ic, tone] = EX_ICONS[e.type] || ['circle', '']; return `<div class="tl-item rise" style="--i:${i}"><span class="ico-tile ${tone}">${icon(ic, '', 17)}</span><div class="tx"><div class="row between"><b>${EX_LABELS[e.type] || 'Échange'}</b><span class="when">${U.fmtDateY(e.date)}</span></div><p>${U.esc(e.texte)}</p></div></div>`; }).join('') || '<div class="empty">Aucun échange enregistré.</div>'}</div>`;
        },
        chantiers() {
          return inf.sites.length ? `<div class="list" style="margin:-6px -18px -18px">${inf.sites.map((s) => `<a class="li" href="#/chantiers/${s.id}"><span class="tsite" style="padding:0;border:0"><span class="ph" ${U.bgAttr(s.photo)}></span></span><div class="grow"><div class="t">${U.esc(s.titre)}</div><div class="s">${U.esc(s.ville)} · ${U.fmtDate(s.debut)} → ${U.fmtDate(s.fin)}</div><div class="progress thin mt-8" style="max-width:260px"><i style="--w:${Biz.progress(s)}%"></i></div></div><div class="r">${Pages.chantiers.statusBadge(s)}</div></a>`).join('')}</div>` : `<div class="empty">${icon('hard-hat', '', 26)}<b>Pas encore de chantier</b>Il démarrera à la signature d'un devis.</div>`;
        },
        devis() {
          return inf.devis.length ? `<div class="list" style="margin:-6px -18px -18px">${inf.devis.slice().sort((a, b) => (a.dateCreation < b.dateCreation ? 1 : -1)).map((d) => { const st = Biz.stage(d.stage); return `<a class="li" href="#/devis/${d.id}"><span class="ico-tile sm" style="background:color-mix(in srgb, ${st.color} 12%, var(--surface, #fff));color:${st.color}">${icon(st.icon, '', 16)}</span><div class="grow"><div class="t">${U.esc(d.titre)}</div><div class="s">${U.esc(d.numero)} · ${U.fmtDate(d.dateCreation)}</div></div><div class="r"><div class="num b">${U.eur(Biz.devisHT(d))}</div><div class="s">${st.label}</div></div></a>`; }).join('')}</div>` : `<div class="empty">${icon('file-text', '', 26)}<b>Aucun devis</b><a class="btn btn-primary btn-sm" href="#/devis">Créer un devis</a></div>`;
        },
      };
      const paint = (anim) => { const host = $('#clTab', el); host.innerHTML = tabs[tab](); U.stagger(host); U.hydrateMedia(host); if (anim) U.animate(host, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); };
      paint();
      U.initSeg($('#clTabs', el), (v) => { tab = v; paint(true); });
      $('#editClient', el).addEventListener('click', () => clientSheet(c, () => App.refresh()));
      el.addEventListener('submit', (e) => {
        if (e.target.id !== 'addEx') return; e.preventDefault();
        const t = e.target.texte.value.trim(); if (!t) return;
        c.echanges.push({ id: U.uid('e'), date: U.todayISO(), type: e.target.type.value, texte: t }); Store.touch('clients', c.id); paint(); U.toast('Échange ajouté', { type: 'success' });
      });
    },
  };

  Pages.clients.avatar = avatarC;
  Pages.clients.sheet = clientSheet;
})();
