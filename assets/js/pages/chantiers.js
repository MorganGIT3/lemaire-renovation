/* =====================================================================
   3. Mes Chantiers — liste + fiche chantier
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const FILTERS = [['tous', 'Tous'], ['en_cours', 'En cours'], ['a_venir', 'À venir'], ['en_retard', 'En retard'], ['termine', 'Terminés']];

  function statusBadge(ch, cls = '') { const s = Biz.STATUTS[Biz.statut(ch)]; return `<span class="badge ${s.cls} ${cls}"><span class="dot"></span>${s.label}</span>`; }

  function siteCard(ch, i) {
    const c = Biz.client(ch.clientId);
    const p = Biz.progress(ch), sp = Biz.spent(ch), bs = Biz.budgetState(ch);
    const st = Biz.statut(ch);
    const team = (ch.equipe || []).map(Biz.ouvrier).filter(Boolean);
    const days = U.daysBetween(U.todayISO(), ch.fin);
    const endTxt = st === 'termine' ? 'Terminé le ' + U.fmtDate(ch.fin) : st === 'a_venir' ? 'Démarre ' + U.relDay(ch.debut) : days < 0 ? 'Fin dépassée de ' + -days + ' j' : 'Fin prévue ' + U.fmtDate(ch.fin);
    return `<a class="card site-card lift rise" style="--i:${i}" href="#/chantiers/${ch.id}">
      <div class="site-photo"><img alt="" loading="lazy" ${U.imgAttr(ch.photo)} onerror="this.style.opacity=0">${statusBadge(ch, 'solid')}<span class="site-type">${icon(Biz.TYPE_ICONS[ch.type] || 'hammer', '', 15)}${U.esc(ch.type)}</span></div>
      <div class="site-body">
        <div><div class="site-title">${U.esc(ch.titre)}</div></div>
        <div class="site-meta"><span class="row">${icon('user-round')}${U.esc(Biz.clientName(c))}</span><span class="row">${icon('map-pin')}<span class="ellip">${U.esc(ch.adresse + ', ' + ch.ville)}</span></span></div>
        <div><div class="metric-row"><span>Avancement</span><b class="num">${p} %</b></div><div class="progress"><i style="--w:${p}%"></i></div></div>
        <div><div class="metric-row"><span>Budget</span><span><b class="num">${U.eur(sp)}</b> / ${U.eur(ch.budget)}</span></div><div class="progress thin ${bs || 'green'}"><i style="--w:${Math.min(100, (sp / (ch.budget || 1)) * 100)}%"></i></div></div>
        <div class="site-foot"><span class="av-stack">${team.slice(0, 4).map((w) => U.avatar(w, 'sm')).join('')}</span><span class="small ${st === 'en_retard' ? '' : 'muted'}" style="${st === 'en_retard' ? 'color:var(--red-700);font-weight:600' : ''}">${endTxt}</span></div>
      </div>
    </a>`;
  }

  /* ---------------- Liste ---------------- */
  Pages.chantiers = {
    title: 'Mes Chantiers',
    render(el) {
      const all = Store.list('chantiers');
      const count = (f) => (f === 'tous' ? all.length : all.filter((c) => Biz.statut(c) === f).length);
      const engaged = all.filter((c) => Biz.statut(c) !== 'termine').reduce((a, c) => a + c.budget, 0);
      const spent = all.filter((c) => Biz.statut(c) !== 'termine').reduce((a, c) => a + Biz.spent(c), 0);
      let filter = Settings.get('siteFilter', 'tous'), q = '';
      el.innerHTML = App.hero({
        kicker: `${icon('hard-hat', '', 15)}Suivi des travaux`,
        title: 'Mes Chantiers',
        sub: `${count('en_cours') + count('en_retard')} en cours · ${count('a_venir')} à venir · ${count('termine')} terminé${count('termine') > 1 ? 's' : ''}`,
        actions: `<button class="btn btn-white press" id="newSite">${icon('plus')}Nouveau chantier</button>`,
        stats: `<div class="hstat"><b class="num" data-count="${Math.round(engaged)}" data-fmt="eur">0</b><span>budget des chantiers actifs</span></div><div class="hstat"><b class="num" data-count="${Math.round(spent)}" data-fmt="eur">0</b><span>déjà dépensé</span></div><div class="hstat"><b class="num">${count('en_retard')}</b><span>en retard</span></div>`,
      }) + `<div class="page-body">
        <div class="card pad toolbar rise">
          <div class="chips" id="siteFilters">${FILTERS.map(([k, l]) => `<button class="chip ${k === filter ? 'on' : ''}" data-f="${k}">${l}<span class="cnt">${count(k)}</span></button>`).join('')}</div>
          <label class="input-icon">${icon('search', '', 18)}<input class="input" id="siteSearch" placeholder="Rechercher un chantier, un client, une ville…" autocomplete="off"></label>
        </div>
        <div class="site-grid" id="siteGrid"></div>
      </div>`;
      const paint = () => {
        const qq = q.trim().toLowerCase();
        const list = all.filter((c) => (filter === 'tous' || Biz.statut(c) === filter) && (!qq || (c.titre + ' ' + c.ville + ' ' + c.adresse + ' ' + Biz.clientName(Biz.client(c.clientId)) + ' ' + c.type).toLowerCase().includes(qq)));
        const order = { en_retard: 0, en_cours: 1, a_venir: 2, termine: 3 };
        list.sort((a, b) => order[Biz.statut(a)] - order[Biz.statut(b)] || (a.fin < b.fin ? -1 : 1));
        $('#siteGrid', el).innerHTML = list.length ? list.map(siteCard).join('') : `<div class="card empty" style="grid-column:1/-1">${icon('search', '', 28)}<b>Aucun chantier trouvé</b>Essaie un autre filtre ou une autre recherche.</div>`;
        U.hydrateMedia($('#siteGrid', el));
      };
      paint();
      $('#siteFilters', el).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; Settings.set('siteFilter', filter); $$('.chip', $('#siteFilters', el)).forEach((x) => x.classList.toggle('on', x === b)); paint(); });
      $('#siteSearch', el).addEventListener('input', U.debounce((e) => { q = e.target.value; paint(); }, 120));
      $('#newSite', el).addEventListener('click', () => newSiteSheet());
    },
  };

  function newSiteSheet() {
    const clients = Store.list('clients').slice().sort((a, b) => a.nom.localeCompare(b.nom));
    const types = Object.keys(Biz.TYPE_ICONS);
    const body = U.h(`<form class="form-grid two" id="nsForm">
      <label class="field span-2"><span class="label">Client</span><select class="select" name="client">${clients.map((c) => `<option value="${c.id}">${U.esc(Biz.clientName(c))} — ${U.esc(c.ville)}</option>`).join('')}</select></label>
      <label class="field span-2"><span class="label">Intitulé du chantier</span><input class="input" name="titre" required placeholder="Ex. : Rénovation de la salle de bain"></label>
      <label class="field"><span class="label">Type de travaux</span><select class="select" name="type">${types.map((t) => `<option>${t}</option>`).join('')}</select></label>
      <label class="field"><span class="label">Budget prévu (HT)</span><div class="input-suffix"><input class="input" name="budget" inputmode="decimal" placeholder="10 000"><span class="sfx">€</span></div></label>
      <label class="field"><span class="label">Début</span><input class="input" type="date" name="debut" value="${U.iso(U.nextWorkday(U.TODAY(), 5))}"></label>
      <label class="field"><span class="label">Fin prévue</span><input class="input" type="date" name="fin" value="${U.iso(U.nextWorkday(U.TODAY(), 20))}"></label>
      <div class="field span-2"><span class="label">Équipe</span><div class="chips wrap" id="nsTeam">${Store.list('ouvriers').map((o) => `<button type="button" class="chip" data-o="${o.id}">${U.avatar(o, 'xs')}${U.esc(o.prenom)}</button>`).join('')}</div></div>
    </form>`);
    const foot = U.h(`<div style="display:contents"><button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="nsSave">${icon('check')}Créer le chantier</button></div>`);
    const s = U.openSheet({ title: 'Nouveau chantier', icon: 'hard-hat', body, foot });
    $('#nsTeam', body).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) b.classList.toggle('on'); });
    $('#nsSave', foot).addEventListener('click', () => {
      const f = $('#nsForm', body); const fd = new FormData(f);
      if (!String(fd.get('titre')).trim()) { f.titre.focus(); f.titre.classList.add('shake'); return; }
      const c = Biz.client(fd.get('client'));
      const type = fd.get('type');
      const photos = { 'Salle de bain': '1552321554-5fefe8c9ef14', 'Cuisine': '1556911220-bff31c812dba', 'Rénovation complète': '1502672260266-1c1ef2d93688', 'Rénovation énergétique': '1570129477492-45c003edd2be', 'Peinture & sols': '1586023492125-27b2c045efd7', 'Gros œuvre': '1504307651254-35680f356dfd', 'Électricité & plâtrerie': '1568605114967-8130f3a36994' };
      const ch = { id: U.uid('ch'), clientId: c.id, devisId: null, titre: String(fd.get('titre')).trim(), type, adresse: c.adresse, cp: c.cp, ville: c.ville, statut: fd.get('debut') <= U.todayISO() ? 'en_cours' : 'a_venir', debut: fd.get('debut'), fin: fd.get('fin'), budget: U.parseNum(fd.get('budget')), couleur: ['#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#14B8A6'][Store.list('chantiers').length % 7], photo: 'https://images.unsplash.com/photo-' + (photos[type] || photos['Rénovation complète']) + '?auto=format&fit=crop&w=1200&q=72', equipe: $$('.chip.on', body).map((b) => b.dataset.o), acces: '', etapes: [], photos: { avant: [], pendant: [], apres: [] }, depenses: [], notes: [] };
      Store.add('chantiers', ch, true);
      s.close(); U.toast('Chantier créé', { type: 'success' }); App.go('/chantiers/' + ch.id);
    });
  }

  /* ---------------- Fiche chantier ---------------- */
  Pages.chantier = {
    title: 'Chantier',
    render(el, [id]) {
      const ch = Biz.chantier(id);
      if (!ch) { el.innerHTML = App.hero({ back: { href: '#/chantiers', label: 'Mes Chantiers' }, title: 'Chantier introuvable' }); return; }
      const c = Biz.client(ch.clientId);
      const adr = Biz.siteAddress(ch);
      let tab = Settings.get('siteTab', 'etapes'), phTab = 'pendant';
      el.innerHTML = App.hero({
        photo: ch.photo,
        back: { href: '#/chantiers', label: 'Mes Chantiers' },
        kicker: `${statusBadge(ch, 'glass')}<span class="badge glass">${icon(Biz.TYPE_ICONS[ch.type] || 'hammer', '', 14)}${U.esc(ch.type)}</span>`,
        title: U.esc(ch.titre),
        sub: `<a href="#/clients/${c.id}" style="color:#fff;font-weight:600;text-decoration:none">${U.esc(Biz.clientName(c))}</a> · ${U.esc(adr)}`,
        actions: `<a class="btn btn-white press" href="${U.mapsLink(adr)}" target="_blank" rel="noopener">${icon('navigation')}Itinéraire</a><a class="btn btn-glass press" href="${U.telLink(c.tel)}">${icon('phone')}Appeler</a><a class="btn btn-glass press" href="#/planning">${icon('calendar-days')}Planifier</a>`,
      }) + `<div class="page-body">
        <div class="detail-kpis" id="dkpis"></div>
        <div class="card rise">
          <div class="card-head" style="padding-bottom:14px;border-bottom:1px solid var(--line)"><div class="seg icons-m" id="siteTabs">
            <button data-v="etapes" class="${tab === 'etapes' ? 'on' : ''}">${icon('list-checks')}<span class="lbl">Étapes</span></button>
            <button data-v="photos" class="${tab === 'photos' ? 'on' : ''}">${icon('camera')}<span class="lbl">Photos</span></button>
            <button data-v="depenses" class="${tab === 'depenses' ? 'on' : ''}">${icon('wallet')}<span class="lbl">Dépenses</span></button>
            <button data-v="equipe" class="${tab === 'equipe' ? 'on' : ''}">${icon('users')}<span class="lbl">Équipe</span></button>
            <button data-v="notes" class="${tab === 'notes' ? 'on' : ''}">${icon('notebook-pen')}<span class="lbl">Notes</span></button>
          </div></div>
          <div class="card-body" id="siteTab"></div>
        </div>
      </div>`;

      const paintKpis = () => {
        const p = Biz.progress(ch), sp = Biz.spent(ch), st = Biz.statut(ch);
        const days = U.daysBetween(U.todayISO(), ch.fin);
        const team = (ch.equipe || []).map(Biz.ouvrier).filter(Boolean);
        $('#dkpis', el).innerHTML = `
          <div class="card mini rise"><span class="lbl">Avancement</span><div class="row between"><span class="val num" id="kProg">${p} %</span>${Charts.ring(p, { size: 46, stroke: 6, label: false })}</div></div>
          <div class="card mini rise"><span class="lbl">Budget dépensé</span><span class="val num">${U.eur(sp)} <small>/ ${U.eur(ch.budget)}</small></span><div class="progress thin ${Biz.budgetState(ch) || 'green'}"><i style="--w:${Math.min(100, (sp / (ch.budget || 1)) * 100)}%"></i></div></div>
          <div class="card mini rise"><span class="lbl">Calendrier</span><span class="val" style="font-size:16px">${U.fmtDate(ch.debut)} → ${U.fmtDate(ch.fin)}</span><span class="small" style="color:${st === 'en_retard' ? 'var(--red-700)' : 'var(--ink-3)'};font-weight:600">${st === 'termine' ? 'Chantier réceptionné' : st === 'a_venir' ? 'Démarrage ' + U.relDay(ch.debut) : days < 0 ? 'En retard de ' + -days + ' jour' + (-days > 1 ? 's' : '') : days + ' jour' + (days > 1 ? 's' : '') + ' restant' + (days > 1 ? 's' : '')}</span></div>
          <div class="card mini rise"><span class="lbl">Équipe</span><span class="av-stack" style="margin-top:4px">${team.map((w) => U.avatar(w)).join('') || '<span class="muted small">Personne pour l\'instant</span>'}</span></div>`;
      };
      paintKpis();

      const tabs = {
        etapes() {
          const e = ch.etapes || [];
          return `<div class="steps" id="steps">${e.map((s, i) => `<div class="step ${s.done ? 'done' : ''}" data-i="${i}"><span class="bx">${icon('check', '', 15)}</span><span class="lbl">${U.esc(s.label)}${s.materiel ? `<span class="who" style="display:block">${icon('wrench', '', 12).replace('class="i"', 'class="i" style="display:inline;vertical-align:-2px;margin-right:4px"')}${U.esc(s.materiel)}</span>` : ''}</span><button class="icon-btn sm" data-del="${i}" aria-label="Supprimer l'étape">${icon('x', '', 16)}</button></div>`).join('') || '<div class="empty">Aucune étape pour l\'instant.</div>'}</div>
            <form class="row mt-12" id="addStep"><input class="input" name="label" placeholder="Ajouter une étape…" autocomplete="off"><button class="btn btn-soft btn-icon" aria-label="Ajouter">${icon('plus')}</button></form>`;
        },
        photos() {
          const list = (ch.photos && ch.photos[phTab]) || [];
          return `<div class="row between wrap" style="margin-bottom:14px"><div class="seg" id="phTabs">${[['avant', 'Avant'], ['pendant', 'Pendant'], ['apres', 'Après']].map(([k, l]) => `<button data-v="${k}" class="${k === phTab ? 'on' : ''}">${l} <span class="muted">${(ch.photos[k] || []).length}</span></button>`).join('')}</div></div>
            <div class="photo-grid">${list.map((src, i) => `<div class="photo rise" style="--i:${i}" data-src-i="${i}"><img alt="" loading="lazy" ${U.imgAttr(src)}><span class="cap badge solid sm">${{ avant: 'Avant', pendant: 'Pendant', apres: 'Après' }[phTab]}</span></div>`).join('')}
            <button class="photo-add" id="addPhoto">${icon('camera', '', 26)}Prendre une photo</button></div>`;
        },
        depenses() {
          const sp = Biz.spent(ch);
          const deps = ch.depenses || [];
          const cats = {}; deps.forEach((d) => { cats[d.categorie] = (cats[d.categorie] || 0) + d.montant; });
          return `<div class="row between wrap" style="gap:14px;margin-bottom:12px"><div><div class="muted small">Dépensé sur ce chantier</div><div class="num" style="font-size:26px;font-weight:800;letter-spacing:-.03em">${U.eur(sp)} <span class="muted" style="font-size:15px;font-weight:600">/ ${U.eur(ch.budget)} prévus</span></div></div>
              <div class="row"><a class="btn btn-soft btn-sm" href="#/plus">${icon('scan-line')}Facture en photo</a><button class="btn btn-outline btn-sm" id="addDep">${icon('plus')}Dépense</button></div></div>
            <div class="progress thick ${Biz.budgetState(ch) || 'green'}"><i style="--w:${Math.min(100, (sp / (ch.budget || 1)) * 100)}%"></i></div>
            <div class="row wrap mt-12" style="gap:8px">${Object.entries(cats).map(([k, v]) => `<span class="tag">${U.esc(k)} · <b class="num" style="margin-left:4px">${U.eur(v)}</b></span>`).join('')}</div>
            <div class="list mt-16" style="margin:16px -18px -18px">${deps.map((d) => `<div class="li"><span class="ico-tile sm ${d.categorie === 'Matériaux' ? '' : d.categorie === 'Main-d\'œuvre' ? 'green' : 'amber'}">${icon(d.categorie === 'Matériaux' ? 'package' : d.categorie === 'Main-d\'œuvre' ? 'hard-hat' : 'truck', '', 16)}</span><div class="grow"><div class="t ellip">${U.esc(d.libelle)}</div><div class="s">${U.esc(d.fournisseur)} · ${U.fmtDate(d.date)}${d.factureId ? ' · facture rangée' : ''}</div></div><div class="r num b">${U.eur2(d.montant)}</div></div>`).join('') || '<div class="empty">Aucune dépense enregistrée.</div>'}</div>`;
        },
        equipe() {
          const team = (ch.equipe || []).map(Biz.ouvrier).filter(Boolean);
          const upcoming = Store.list('planning').filter((p) => p.chantierId === ch.id && p.date >= U.todayISO()).sort((a, b) => (a.date < b.date ? -1 : 1));
          return `<div class="list" style="margin:-6px -18px 0">${team.map((w) => { const next = upcoming.filter((p) => p.ouvrierId === w.id).slice(0, 3); return `<div class="li">${U.avatar(w, 'lg')}<div class="grow"><div class="t">${U.esc(w.prenom + ' ' + w.nom)}</div><div class="s">${U.esc(w.metier)}</div><div class="s">${next.length ? 'Prévu ' + next.map((p) => U.relDay(p.date)).join(', ') : 'Pas encore planifié ici'}</div></div><a class="icon-btn" href="${U.telLink(w.tel)}" aria-label="Appeler">${icon('phone', '', 18)}</a><a class="icon-btn" href="${U.waLink(w.tel, 'Salut ' + w.prenom + ', ')}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('message-circle', '', 18)}</a></div>`; }).join('') || '<div class="empty">Personne n\'est affecté.</div>'}</div>
            <div class="label mt-16" style="margin-bottom:8px">Composer l'équipe</div>
            <div class="chips wrap" id="teamPick">${Store.list('ouvriers').map((o) => `<button class="chip ${ch.equipe.includes(o.id) ? 'on' : ''}" data-o="${o.id}">${U.avatar(o, 'xs')}${U.esc(o.prenom)}</button>`).join('')}</div>
            ${ch.acces ? `<div class="notice gray mt-16">${icon('key-round', '', 18)}<span><b>Accès :</b> ${U.esc(ch.acces)}</span></div>` : ''}`;
        },
        notes() {
          return `<form id="addNote"><textarea class="textarea" name="t" rows="3" placeholder="Une info pour l'équipe, un point à vérifier…"></textarea><div class="row mt-8" style="justify-content:flex-end"><button class="btn btn-primary btn-sm">${icon('plus')}Ajouter la note</button></div></form>
            <div class="mt-16">${(ch.notes || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((n) => `<div class="note"><div class="meta">${U.esc(n.auteur)} · ${U.fmtDate(n.date)}</div>${U.esc(n.texte)}</div>`).join('') || '<div class="empty">Aucune note.</div>'}</div>`;
        },
      };
      const paintTab = (anim) => {
        const host = $('#siteTab', el);
        host.innerHTML = tabs[tab]();
        if (anim) U.animate(host, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
        U.hydrateMedia(host);
        if (tab === 'photos') U.initSeg($('#phTabs', host), (v) => { phTab = v; paintTab(true); });
      };
      paintTab();
      U.initSeg($('#siteTabs', el), (v) => { tab = v; Settings.set('siteTab', v); paintTab(true); });

      el.addEventListener('click', async (e) => {
        const step = e.target.closest('.step');
        const del = e.target.closest('[data-del]');
        if (del) { e.stopPropagation(); ch.etapes.splice(+del.dataset.del, 1); Store.touch('chantiers', ch.id); paintTab(); paintKpis(); return; }
        if (step) {
          const s = ch.etapes[+step.dataset.i]; s.done = !s.done; Store.touch('chantiers', ch.id);
          step.classList.toggle('done', s.done); U.buzz(8);
          const p = Biz.progress(ch);
          if (p === 100 && ch.statut !== 'termine') { ch.statut = 'termine'; Store.touch('chantiers', ch.id); U.confetti(innerWidth / 2, innerHeight / 3); U.toast('Chantier terminé ! Toutes les étapes sont cochées.', { type: 'success', icon: 'party-popper' }); }
          else if (p < 100 && ch.statut === 'termine') { ch.statut = 'en_cours'; Store.touch('chantiers', ch.id); }
          paintKpis(); U.stagger($('#dkpis', el));
          return;
        }
        if (e.target.closest('#addPhoto')) {
          const files = await U.pickFiles({ capture: true });
          if (!files.length) return;
          try { const data = await U.compressImage(files[0], { max: 1600, quality: 0.82 }); const ref = await U.Media.put(data); ch.photos[phTab].push(ref); Store.touch('chantiers', ch.id); paintTab(); U.toast('Photo ajoutée au chantier', { type: 'success', icon: 'camera' }); }
          catch (err) { U.toast('Photo illisible : ' + err.message, { type: 'error' }); }
          return;
        }
        const ph = e.target.closest('.photo');
        if (ph) { const src = await U.Media.get(ch.photos[phTab][+ph.dataset.srcI]); if (src) U.lightbox(src); return; }
        const tp = e.target.closest('#teamPick .chip');
        if (tp) { const o = tp.dataset.o; ch.equipe = ch.equipe.includes(o) ? ch.equipe.filter((x) => x !== o) : ch.equipe.concat(o); Store.touch('chantiers', ch.id); paintTab(); paintKpis(); return; }
        if (e.target.closest('#addDep')) depenseSheet(ch, () => { paintTab(); paintKpis(); });
      });
      el.addEventListener('submit', (e) => {
        e.preventDefault();
        if (e.target.id === 'addStep') { const v = e.target.label.value.trim(); if (!v) return; ch.etapes.push({ id: U.uid('e'), label: v, done: false, materiel: '' }); Store.touch('chantiers', ch.id); paintTab(); paintKpis(); setTimeout(() => $('#addStep input', el) && $('#addStep input', el).focus(), 50); }
        if (e.target.id === 'addNote') { const v = e.target.t.value.trim(); if (!v) return; ch.notes.push({ id: U.uid('n'), date: U.todayISO(), auteur: Store.data.entreprise.prenomPatron || 'Thomas', texte: v }); Store.touch('chantiers', ch.id); paintTab(); U.toast('Note ajoutée', { type: 'success' }); }
      });
    },
  };

  function depenseSheet(ch, done) {
    const body = U.h(`<form class="form-grid two" id="depForm">
      <label class="field span-2"><span class="label">Libellé</span><input class="input" name="libelle" required placeholder="Ex. : Location mini-pelle"></label>
      <label class="field"><span class="label">Fournisseur</span><input class="input" name="fournisseur" placeholder="Nom du fournisseur"></label>
      <label class="field"><span class="label">Montant HT</span><div class="input-suffix"><input class="input" name="montant" inputmode="decimal" required placeholder="0,00"><span class="sfx">€</span></div></label>
      <label class="field"><span class="label">Catégorie</span><select class="select" name="categorie"><option>Matériaux</option><option>Location</option><option>Sous-traitance</option><option>Main-d'œuvre</option><option>Divers</option></select></label>
      <label class="field"><span class="label">Date</span><input class="input" type="date" name="date" value="${U.todayISO()}"></label>
    </form>`);
    const foot = U.h(`<div style="display:contents"><button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="depSave">${icon('check')}Enregistrer</button></div>`);
    const s = U.openSheet({ title: 'Nouvelle dépense', subtitle: U.esc(ch.titre), icon: 'wallet', body, foot });
    $('#depSave', foot).addEventListener('click', () => {
      const fd = new FormData($('#depForm', body));
      const m = U.parseNum(fd.get('montant'));
      if (!String(fd.get('libelle')).trim() || !m) { U.toast('Indique au moins un libellé et un montant', { type: 'warn' }); return; }
      ch.depenses.unshift({ id: U.uid('dp'), date: fd.get('date'), fournisseur: String(fd.get('fournisseur') || '—'), libelle: String(fd.get('libelle')), montant: m, categorie: fd.get('categorie'), factureId: null });
      Store.touch('chantiers', ch.id); s.close(); U.toast('Dépense ajoutée', { type: 'success' }); done && done();
    });
  }

  Pages.chantiers.statusBadge = statusBadge;
})();
