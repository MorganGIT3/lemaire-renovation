/* =====================================================================
   10. Factures en photo + Réglages (entreprise, mentions, bibliothèque de prix, connexion IA, données)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;

  Pages.plus = {
    title: 'Factures & Réglages',
    render(el, [sub]) {
      let tab = sub === 'reglages' ? 'reglages' : 'factures';
      el.innerHTML = App.hero({
        kicker: `${icon('receipt', '', 15)}Gestion`,
        title: 'Factures & Réglages',
        sub: 'Photographie une facture fournisseur : l\'IA remplit les lignes et la range dans le bon chantier.',
        extra: `<div class="seg dark mt-16" id="plusSeg"><button data-v="factures" class="${tab === 'factures' ? 'on' : ''}">${icon('scan-line')}Factures en photo</button><button data-v="reglages" class="${tab === 'reglages' ? 'on' : ''}">${icon('settings')}Réglages</button></div>`,
      }) + '<div class="page-body" id="plusBody"></div>';
      let cleanup = null;
      const paint = () => { cleanup && cleanup(); const body = $('#plusBody', el); body.innerHTML = ''; cleanup = (tab === 'factures' ? factures : reglages)(body) || null; U.stagger(body); U.hydrateMedia(body); };
      paint();
      U.initSeg($('#plusSeg', el), (v) => { tab = v; history.replaceState(null, '', v === 'reglages' ? '#/plus/reglages' : '#/plus'); paint(); });
      return () => cleanup && cleanup();
    },
  };

  /* =====================================================================
     Factures en photo
     ===================================================================== */
  function factures(root) {
    let file = null, ctrl = null, tick = null, inv = null;
    root.innerHTML = `<div class="scan-layout">
      <div class="card rise"><div class="card-body" style="display:flex;flex-direction:column;gap:14px">
        <div class="card-title">${icon('camera', '', 18)}La facture</div>
        <div id="fScan"></div>
        <div class="row" style="gap:10px"><button class="btn btn-primary btn-lg grow press" id="fCam">${icon('camera')}Prendre en photo</button><button class="btn btn-outline btn-lg btn-icon" id="fImport" aria-label="Importer un fichier">${icon('upload')}</button></div>
        <div class="xs muted" style="text-align:center">Photo ou PDF · l'IA lit tout, sans rien inventer</div>
      </div></div>
      <div id="fRead"></div>
    </div>
    <div class="card rise" id="fList"></div>`;
    const scan = $('#fScan', root), read = $('#fRead', root);
    const paintScan = (working) => {
      if (!file) { scan.innerHTML = `<div class="drop-photo" id="fDrop" style="min-height:240px"><span class="ico-tile lg grad">${icon('scan-line', '', 24)}</span><b>Photographie une facture fournisseur</b><span class="small muted">Bien à plat, toute la page dans le cadre</span></div>`; return; }
      const isPdf = file.startsWith('data:application/pdf');
      scan.innerHTML = `<div class="scanner">${isPdf ? `<div style="height:300px;display:grid;place-items:center;color:#fff">${icon('file-text', '', 56)}<b>Facture PDF</b></div>` : `<img src="${file}" alt="Facture">`}${working ? '<div class="glow"></div><div class="laser"></div>' : ''}<div class="corners"><i></i><i></i><i></i><i></i></div></div>`;
    };
    paintScan();
    const idle = () => { read.innerHTML = `<div class="card rise"><div class="empty" style="padding:44px 22px"><span class="ico-tile grad" style="width:58px;height:58px;border-radius:19px">${icon('receipt', '', 26)}</span><b>Les lignes se rempliront toutes seules</b>Fournisseur, numéro, date, articles, totaux… et le chantier concerné.</div></div>`; };
    if (!AI.can('text')) read.innerHTML = AI.lockedHTML('text'); else idle();

    const chantiersText = () => Store.list('chantiers').filter((c) => Biz.statut(c) !== 'termine' || U.daysBetween(c.fin, U.todayISO()) < 30).map((c) => { const cl = Biz.client(c.clientId); return `- ${c.id} : ${cl.civ} ${cl.prenom} ${cl.nom} — ${c.titre} — ${c.adresse}, ${c.cp} ${c.ville} (${Biz.STATUTS[Biz.statut(c)].label})`; }).join('\n');

    function readHTML() {
      const f = (k, label, v, fmt) => `<div class="inv-field ${v ? 'filled' : 'empty'}" data-f="${k}"><span>${label}</span><b class="num">${v ? U.esc(fmt ? fmt(v) : v) : '…'}</b></div>`;
      const site = inv.chantierId ? Biz.chantier(inv.chantierId) : null;
      return `<div class="card ${ctrl ? 'ai-box working' : ''}" id="fCard">
        <div class="gen-head" id="fHead"></div>
        <div style="padding:16px 18px 6px"><div class="inv-head">${f('fournisseur', 'Fournisseur', inv.fournisseur)}${f('numero', 'N° facture', inv.numero)}${f('date', 'Date', inv.date, U.fmtFull)}${f('echeance', 'Échéance', inv.echeance, U.fmtFull)}</div></div>
        <div class="qhead-row"><span>Désignation</span><span>Qté</span><span>Unité</span><span>PU HT</span><span>TVA</span><span>Total HT</span></div>
        <div class="qlines inv-lines" id="fLines">${inv.lignes.map((l) => lineHTML(l)).join('')}</div>
        <div class="qtotals" id="fTot">${totHTML()}</div>
        <div style="padding:0 18px 18px;display:flex;flex-direction:column;gap:12px" id="fRoute">${routeHTML(site)}</div>
      </div>`;
    }
    const lineHTML = (l, isNew) => `<div class="qline ${isNew ? 'new' : ''}"><div><div class="d">${U.esc(l.designation)}</div></div><div class="calc"><span class="c num">${U.qty(l.qte)}</span><span class="c">${U.esc(l.unite)}</span><span class="x-sep">×</span><span class="c num">${U.eur2(l.pu)}</span><span class="c"><span class="tva ${l.tva == 5.5 ? 't55' : l.tva == 20 ? 't20' : 't10'}">${U.tvaLabel(l.tva)}</span></span></div><div class="tot num">${U.eur2(l.total != null ? l.total : l.qte * l.pu)}</div></div>`;
    const totHTML = () => {
      const sum = U.round2(inv.lignes.reduce((a, l) => a + (l.total != null ? l.total : l.qte * l.pu), 0));
      const ht = inv.ht != null ? inv.ht : sum, tva = inv.tva != null ? inv.tva : null, ttc = inv.ttc != null ? inv.ttc : null;
      const mismatch = inv.done && inv.ht != null && Math.abs(inv.ht - sum) > 0.05;
      return `<div class="kv"><span>Total HT</span><b class="num">${U.eur2(ht)}</b></div>${tva != null ? `<div class="kv"><span>TVA</span><b class="num">${U.eur2(tva)}</b></div>` : ''}<div class="ttc"><span>Total TTC</span><b class="num">${ttc != null ? U.eur2(ttc) : '…'}</b></div>${mismatch ? `<div class="notice amber mt-8">${icon('triangle-alert', '', 17)}<span>Le total HT lu (${U.eur2(inv.ht)}) diffère de la somme des lignes (${U.eur2(sum)}) : vérifie la facture.</span></div>` : ''}`;
    };
    const routeHTML = (site) => {
      if (!inv.done) return '';
      const sites = Store.list('chantiers');
      return `<div class="route-card"><span class="ico-tile grad">${icon('hard-hat', '', 20)}</span><div class="grow"><div class="xs muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em">Ranger dans le chantier</div>
          <select class="select sm mt-8" id="fSite"><option value="">— Aucun chantier —</option>${sites.map((s) => `<option value="${s.id}" ${site && site.id === s.id ? 'selected' : ''}>${U.esc(Biz.client(s.clientId).nom)} — ${U.esc(s.titre)}</option>`).join('')}</select>
          ${inv.raison ? `<div class="xs muted mt-8">${icon('sparkles', '', 12).replace('class="i"', 'class="i" style="display:inline;vertical-align:-2px"')} ${U.esc(inv.raison)}</div>` : ''}</div></div>
        <div id="fBudget"></div>
        <div class="row" style="gap:10px"><button class="btn btn-outline" id="fCancel">Annuler</button><button class="btn btn-primary grow" id="fSave">${icon('check')}Valider et ranger</button></div>`;
    };
    const paintBudget = () => {
      const host = $('#fBudget', read); if (!host) return;
      const s = inv.chantierId ? Biz.chantier(inv.chantierId) : null;
      if (!s) { host.innerHTML = ''; return; }
      const sp = Biz.spent(s), ht = inv.ht != null ? inv.ht : inv.lignes.reduce((a, l) => a + (l.total != null ? l.total : l.qte * l.pu), 0);
      host.innerHTML = `<div class="metric-row"><span>Budget du chantier après rangement</span><span><b class="num">${U.eur(sp + ht)}</b> / ${U.eur(s.budget)}</span></div><div class="progress thick ${((sp + ht) / s.budget) > 1 ? 'red' : ((sp + ht) / s.budget) > 0.9 ? 'amber' : 'green'}"><i style="--w:${Math.min(100, ((sp + ht) / (s.budget || 1)) * 100)}%"></i></div>`;
    };

    async function pick(capture) {
      const files = await U.pickFiles({ capture, accept: capture ? 'image/*' : 'image/*,application/pdf' });
      if (!files.length) return;
      const f0 = files[0];
      try {
        if (f0.type === 'application/pdf') { if (f0.size > 20e6) throw new Error('PDF trop lourd (20 Mo max)'); file = await U.fileToDataURL(f0); }
        else file = await U.compressImage(f0, { max: 2000, quality: 0.88 });
      } catch (err) { U.toast('Fichier illisible : ' + err.message, { type: 'error' }); return; }
      paintScan(); run();
    }
    $('#fCam', root).addEventListener('click', () => pick(true));
    $('#fImport', root).addEventListener('click', () => pick(false));
    scan.addEventListener('click', (e) => { if (e.target.closest('#fDrop')) pick(true); });

    async function run() {
      if (!AI.can('text')) { read.innerHTML = AI.lockedHTML('text'); return; }
      ctrl && ctrl.abort(); ctrl = new AbortController();
      inv = { fournisseur: '', numero: '', date: '', echeance: '', lignes: [], ht: null, tva: null, ttc: null, chantierId: null, raison: '', done: false };
      paintScan(true);
      read.innerHTML = readHTML();
      if (window.innerWidth < 1150) read.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' });
      const head = $('#fHead', read); const t0 = performance.now();
      head.innerHTML = `<span class="ai-orb sm"></span><b class="ai-shimmer">L'IA lit la facture…</b><span class="grow"></span><span class="timer-pill num" id="fTimer">0,0 s</span>`;
      tick = setInterval(() => { const t = $('#fTimer', read); if (t) t.textContent = U.nf1.format((performance.now() - t0) / 1000) + ' s'; }, 100);
      const setField = (k, v, fmt) => { const fe = $(`[data-f="${k}"]`, read); if (!fe) return; fe.classList.remove('empty'); fe.classList.add('filled'); $('b', fe).textContent = v ? (fmt ? fmt(v) : v) : '—'; };
      const parser = AI.jsonLines((o) => {
        if (o.t === 'entete') {
          inv.fournisseur = o.fournisseur || ''; inv.numero = o.numero || ''; inv.date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : ''; inv.echeance = /^\d{4}-\d{2}-\d{2}$/.test(o.echeance || '') ? o.echeance : '';
          setField('fournisseur', inv.fournisseur); setField('numero', inv.numero); setField('date', inv.date, U.fmtFull); setField('echeance', inv.echeance, U.fmtFull); U.buzz(5);
        } else if (o.t === 'l') {
          const l = { designation: String(o.d || 'Article'), qte: U.parseNum(o.q) || 1, unite: String(o.u || 'u'), pu: U.parseNum(o.pu), tva: [5.5, 10, 20].includes(+o.tva) ? +o.tva : (U.parseNum(o.tva) || 20), total: o.total != null ? U.parseNum(o.total) : null };
          if (l.total == null) l.total = U.round2(l.qte * l.pu);
          inv.lignes.push(l); $('#fLines', read).insertAdjacentHTML('beforeend', lineHTML(l, true)); $('#fTot', read).innerHTML = totHTML(); U.buzz(4);
        } else if (o.t === 'totaux') {
          inv.ht = o.ht != null ? U.parseNum(o.ht) : null; inv.tva = o.tva != null ? U.parseNum(o.tva) : null; inv.ttc = o.ttc != null ? U.parseNum(o.ttc) : null; $('#fTot', read).innerHTML = totHTML();
        } else if (o.t === 'chantier') { inv.chantierId = o.id && Biz.chantier(o.id) ? o.id : null; inv.raison = o.raison || ''; }
      });
      try {
        await AI.stream(AI.PROMPTS.facture({ file, chantiers: chantiersText() }), { signal: ctrl.signal, onText: (d) => parser.push(d), onReset: () => { parser.reset(); inv.lignes = []; $('#fLines', read).innerHTML = ''; } });
        parser.end();
        if (!inv.lignes.length && !inv.fournisseur) throw new AI.AIError('Aucune information lisible : reprends la photo bien à plat et éclairée.');
        if (inv.ttc == null && inv.ht != null && inv.tva != null) inv.ttc = U.round2(inv.ht + inv.tva);
        inv.done = true; inv.secs = Math.round((performance.now() - t0) / 100) / 10;
        clearInterval(tick); ctrl = null; paintScan(false);
        read.innerHTML = readHTML();
        $('#fHead', read).innerHTML = `${U.checkSVG('sm')}<b>Facture lue en ${U.nf1.format(inv.secs)} s</b><span class="muted small">· ${inv.lignes.length} ligne${inv.lignes.length > 1 ? 's' : ''}</span><span class="grow"></span><span class="ai-pill">${icon('sparkles', '', 13)}IA</span>`;
        paintBudget(); bindRoute();
        U.toast(inv.chantierId ? 'Facture lue — rangée dans le chantier ' + U.esc(Biz.client(Biz.chantier(inv.chantierId).clientId).nom) : 'Facture lue — choisis le chantier', { type: 'success', icon: 'receipt' });
      } catch (err) {
        clearInterval(tick); ctrl = null; paintScan(false);
        if (err.code === 'abort') return;
        read.innerHTML = `<div class="notice red rise">${icon('triangle-alert', '', 18)}<span><b>Lecture impossible.</b> ${U.esc(err.message)}</span></div>` + (err.code === 'nokey' || err.code === 'auth' ? AI.lockedHTML('text') : '');
      }
    }
    function bindRoute() {
      const sel = $('#fSite', read); sel && sel.addEventListener('change', () => { inv.chantierId = sel.value || null; paintBudget(); });
      $('#fCancel', read) && $('#fCancel', read).addEventListener('click', () => { file = null; inv = null; paintScan(); idle(); });
      $('#fSave', read) && $('#fSave', read).addEventListener('click', save);
    }
    async function save() {
      const ht = inv.ht != null ? inv.ht : U.round2(inv.lignes.reduce((a, l) => a + l.total, 0));
      const tva = inv.tva != null ? inv.tva : U.round2(inv.lignes.reduce((a, l) => a + (l.total * l.tva) / 100, 0));
      const f = { id: U.uid('f'), fournisseur: inv.fournisseur || 'Fournisseur', numero: inv.numero || '—', date: inv.date || U.todayISO(), echeance: inv.echeance || U.iso(U.addDays(U.TODAY(), 30)), chantierId: inv.chantierId, statut: 'a_payer', lignes: inv.lignes.map((l) => ({ designation: l.designation, qte: l.qte, unite: l.unite, pu: l.pu, tva: l.tva })), ht, tva, ttc: inv.ttc != null ? inv.ttc : U.round2(ht + tva), source: 'photo' };
      if (!file.startsWith('data:application/pdf')) f.photo = await U.Media.put(file);
      Store.add('factures', f, true);
      let msg = 'Facture enregistrée';
      if (f.chantierId) {
        const s = Biz.chantier(f.chantierId);
        s.depenses.unshift({ id: U.uid('dp'), date: f.date, fournisseur: f.fournisseur, libelle: 'Facture ' + f.numero, montant: f.ht, categorie: 'Matériaux', factureId: f.id });
        Store.touch('chantiers', s.id);
        msg = `Rangée dans le chantier ${U.esc(Biz.client(s.clientId).nom)} — budget mis à jour`;
      }
      U.toast(msg, { type: 'success', icon: 'circle-check' });
      file = null; inv = null; paintScan(); idle(); paintList(true);
    }

    const paintList = (flash) => {
      const list = Store.list('factures').slice().sort((a, b) => (a.date < b.date ? 1 : -1));
      const due = list.filter((f) => f.statut === 'a_payer');
      $('#fList', root).innerHTML = `<div class="card-head"><div><div class="card-title">${icon('receipt', '', 18)}Factures fournisseurs</div><div class="card-sub">${list.length} factures · ${due.length} à payer (${U.eur2(due.reduce((a, f) => a + f.ttc, 0))} TTC)</div></div></div>
        <div class="list mt-8">${list.map((f, i) => { const s = f.chantierId ? Biz.chantier(f.chantierId) : null; const late = f.statut === 'a_payer' && f.echeance < U.todayISO(); return `<div class="li ${flash && i === 0 ? 'flash' : ''}"><span class="ico-tile sm ${f.statut === 'payee' ? 'green' : late ? 'red' : 'amber'}">${icon(f.source === 'photo' ? 'scan-line' : 'receipt', '', 16)}</span><div class="grow"><div class="t ellip">${U.esc(f.fournisseur)} <span class="muted" style="font-weight:500">· ${U.esc(f.numero)}</span></div><div class="s ellip">${s ? U.esc(Biz.client(s.clientId).nom) + ' · ' : ''}${U.fmtDate(f.date)} · ${f.statut === 'payee' ? 'payée' : late ? 'échue le ' + U.fmtDate(f.echeance) : 'à payer avant le ' + U.fmtDate(f.echeance)}</div></div><div class="r"><div class="num b">${U.eur2(f.ttc)}</div>${f.statut === 'payee' ? '<span class="badge green sm">Payée</span>' : `<button class="btn btn-outline btn-xs" data-pay="${f.id}">Marquer payée</button>`}</div></div>`; }).join('')}</div>`;
    };
    paintList();
    $('#fList', root).addEventListener('click', (e) => { const b = e.target.closest('[data-pay]'); if (!b) return; Store.update('factures', b.dataset.pay, { statut: 'payee' }); paintList(); U.toast('Facture marquée comme payée', { type: 'success' }); });
    return () => { ctrl && ctrl.abort(); clearInterval(tick); };
  }

  /* =====================================================================
     Réglages
     ===================================================================== */
  function reglages(root) {
    const e = Store.data.entreprise;
    const m = e.mentions;
    const st = AI.status.server;
    const chip = (label, mode, ok) => `<span class="st-chip ${ok ? 'ok' : 'ko'}"><span class="dot"></span>${label} : ${mode}</span>`;
    const textMode = AI.can('text'), imgMode = AI.can('image'), smsMode = AI.can('sms');
    const keyField = (k, label, ph) => `<label class="field"><span class="label">${label}</span><div class="input-suffix"><input class="input key-input" type="password" data-key="${k}" value="${U.esc(Settings.get(k) || '')}" placeholder="${ph}" autocomplete="off" spellcheck="false"><button type="button" class="icon-btn sm" data-eye style="position:absolute;right:6px;top:50%;transform:translateY(-50%)" aria-label="Afficher">${icon('eye', '', 17)}</button></div></label>`;
    const fld = (k, label, v, attrs = '') => `<label class="field"><span class="label">${label}</span><input class="input" data-e="${k}" value="${U.esc(v == null ? '' : v)}" ${attrs}></label>`;
    root.innerHTML = `<div class="settings">
      <div class="card full rise">
        <div class="card-head"><div><div class="card-title">${icon('sparkles', '', 18)}Connexion IA</div><div class="card-sub">Les fonctions IA ne montrent jamais de faux résultat : sans clé, l'écran te le dit.</div></div></div>
        <div class="card-body" style="display:flex;flex-direction:column;gap:18px">
          <div class="status-chips">${chip('Texte (Claude)', textMode === 'server' ? 'serveur' : textMode === 'direct' ? 'cet appareil' : 'mode démo', !!textMode)}${chip('Images', imgMode === 'demo' ? 'mode démo' : (imgMode === 'server' ? 'serveur' : 'cet appareil') + ' · ' + AI.imageProviderLabel(), !!imgMode)}${chip('SMS', smsMode === 'server' ? 'serveur · ' + (st.sms === 'twilio' ? 'Twilio' : 'Brevo') : 'mode démo', !!smsMode)}${chip('Données', st && st.sync && Settings.get('sync', true) ? 'Supabase' : 'cet appareil', true)}</div>
          ${textMode === 'demo' ? `<div class="notice">${icon('sparkles', '', 18)}<span><b>Mode démo actif.</b> Sans clé, l'application affiche des résultats préparés (devis, estimations, factures, messages, visualisation) avec la même animation qu'une vraie IA. Branche ton serveur ou une clé ci-dessous pour passer aux vrais résultats.</span></div>` : ''}
          <div class="grid md-2" style="gap:18px">
            <div class="col" style="gap:12px">
              <div class="row" style="gap:10px"><span class="ico-tile sm green">${icon('shield-check', '', 16)}</span><b>Serveur sécurisé — recommandé</b></div>
              <p class="small ink2">Les clés restent dans les secrets Supabase. Toutes les demandes passent par ta fonction et sont refusées sans le bon code PIN.</p>
              <label class="field"><span class="label">Adresse de la fonction</span><input class="input" id="sUrl" value="${U.esc(AI.apiUrl())}" placeholder="https://xxxx.supabase.co/functions/v1/api" autocomplete="off" spellcheck="false"></label>
              <label class="field"><span class="label">Code PIN (défini dans les secrets : APP_PIN)</span><input class="input" id="sPin" type="password" inputmode="numeric" value="${U.esc(Settings.get('pin') || '')}" placeholder="••••••"></label>
              <div class="row wrap" style="gap:8px"><button class="btn btn-primary btn-sm" id="sTest">${icon('plug')}Connecter et tester</button>${AI.serverConfigured() ? `<button class="btn btn-ghost btn-sm" id="sOff">Déconnecter</button>` : ''}</div>
              <div id="sMsg">${st ? `<div class="notice green">${icon('circle-check', '', 18)}<span>Serveur connecté. Texte : ${st.text ? 'oui' : 'non'} · Images : ${st.image || 'non'} · SMS : ${st.sms || 'non'} · Données : ${st.sync ? 'oui' : 'non'}</span></div>` : AI.status.error ? `<div class="notice red">${icon('triangle-alert', '', 18)}<span>${U.esc(AI.status.error)}</span></div>` : ''}</div>
              ${st && st.sync ? `<div class="set-row" style="padding:0"><div class="tx"><b>Synchroniser les données avec Supabase</b><span>Chantiers, devis, clients… partagés entre tes appareils</span></div><label class="switch"><input type="checkbox" id="sSync" ${Settings.get('sync', true) ? 'checked' : ''}><i></i></label></div>` : ''}
            </div>
            <div class="col" style="gap:12px">
              <div class="row" style="gap:10px"><span class="ico-tile sm amber">${icon('smartphone', '', 16)}</span><b>Clés sur cet appareil — test rapide</b></div>
              <p class="small ink2">Pratique pour essayer tout de suite : la clé est gardée uniquement dans ce navigateur, jamais dans le code. Pour la production, préfère le serveur sécurisé.</p>
              ${keyField('kAnthropic', 'Clé Anthropic (texte : devis, estimation, factures, messages)', 'sk-ant-…')}
              ${keyField('kGemini', 'Clé Gemini (images)', 'AIza…')}
              ${keyField('kOpenAI', 'Clé OpenAI (images)', 'sk-…')}
              <div><div class="label" style="margin-bottom:8px">Fournisseur d'images préféré</div><div class="seg block" id="sImg">${[['auto', 'Auto'], ['gemini', 'Gemini'], ['openai', 'OpenAI']].map(([k, l]) => `<button data-v="${k}" class="${Settings.get('imgProvider', 'auto') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
              <div class="row wrap" style="gap:8px"><button class="btn btn-primary btn-sm" id="kSave">${icon('check')}Enregistrer les clés</button><button class="btn btn-ghost btn-sm" id="kClear">Effacer les clés</button></div>
            </div>
          </div>
          <div class="set-row" style="border-top:1px solid var(--line);padding-top:14px"><div class="tx"><b>Verrouiller l'application</b><span>Redemande le code PIN</span></div><button class="btn btn-outline btn-sm" id="sLock">${icon('lock')}Verrouiller</button></div>
        </div>
      </div>

      <div class="card rise">
        <div class="card-head"><div class="card-title">${icon('building-2', '', 18)}Entreprise</div></div>
        <div class="card-body">
          <div class="row" style="gap:16px;margin-bottom:16px"><button class="logo-drop" id="eLogo" aria-label="Changer le logo">${e.logo ? `<img alt="Logo" ${U.imgAttr(e.logo)}>` : '<span class="logo-mark" style="--s:56px"></span>'}</button><div class="grow"><b>Logo</b><div class="small muted">Utilisé dans la navigation et sur les devis PDF.</div><div class="row mt-8" style="gap:8px"><button class="btn btn-outline btn-xs" id="eLogoBtn">${icon('upload')}Changer</button>${e.logo ? `<button class="btn btn-ghost btn-xs" id="eLogoDel">Logo par défaut</button>` : ''}</div></div></div>
          <div class="form-grid two">${fld('nom', 'Nom', e.nom)}${fld('slogan', 'Slogan', e.slogan)}${fld('patron', 'Dirigeant', e.patron)}${fld('prenomPatron', 'Prénom (accueil)', e.prenomPatron)}${fld('adresse', 'Adresse', e.adresse)}${fld('cp', 'Code postal', e.cp)}${fld('ville', 'Ville', e.ville)}${fld('tel', 'Téléphone', e.tel)}${fld('email', 'E-mail', e.email)}${fld('forme', 'Forme juridique', e.forme)}${fld('siret', 'SIRET', e.siret)}${fld('rcs', 'RCS', e.rcs)}${fld('tvaIntra', 'TVA intracommunautaire', e.tvaIntra)}${fld('ape', 'Code APE', e.ape)}${fld('objectifMensuel', 'Objectif de CA mensuel (€ HT)', e.objectifMensuel, 'inputmode="numeric"')}</div>
        </div>
      </div>

      <div class="card rise">
        <div class="card-head"><div class="card-title">${icon('file-check', '', 18)}Mentions du devis</div></div>
        <div class="card-body form-grid two">
          <label class="field"><span class="label">Validité (jours)</span><input class="input" data-m="validiteJours" inputmode="numeric" value="${m.validiteJours}"></label>
          <label class="field"><span class="label">Acompte à la signature (%)</span><input class="input" data-m="acomptePct" inputmode="numeric" value="${m.acomptePct}"></label>
          ${[['conditions', 'Conditions de paiement'], ['delais', 'Délais'], ['tva', 'Mention TVA'], ['assurance', 'Assurance décennale'], ['legales', 'Mentions légales']].map(([k, l]) => `<label class="field span-2"><span class="label">${l}</span><textarea class="textarea" data-m="${k}" rows="2" style="min-height:70px">${U.esc(m[k] || '')}</textarea></label>`).join('')}
        </div>
      </div>

      <div class="card full rise">
        <div class="card-head"><div><div class="card-title">${icon('layers', '', 18)}Bibliothèque de prix</div><div class="card-sub">L'IA chiffre uniquement avec ces prix · ${Store.list('prix').length} postes main-d'œuvre et matériaux (HT)</div></div><button class="btn btn-primary btn-sm" id="libAdd">${icon('plus')}Ajouter</button></div>
        <div class="card-body" style="padding-bottom:0"><label class="input-icon">${icon('search', '', 18)}<input class="input" id="libQ" placeholder="Rechercher un poste…" autocomplete="off"></label></div>
        <div id="libList" class="mt-12" style="max-height:560px;overflow:auto;border-top:1px solid var(--line)"></div>
      </div>

      <div class="card full rise">
        <div class="card-head"><div class="card-title">${icon('sparkles', '', 18)}Affichage</div></div>
        <div class="card-body"><div class="set-row"><div class="tx"><b>Toujours animer</b><span>Par défaut, l'app suit le réglage « réduire les animations » de l'appareil (simples fondus). Active ceci pour garder toutes les animations, pratique pour filmer.</span></div><label class="switch"><input type="checkbox" id="dMotion" ${Settings.get('forceMotion') ? 'checked' : ''}><i></i></label></div></div>
      </div>

      <div class="card full rise">
        <div class="card-head"><div class="card-title">${icon('server', '', 18)}Données de démo</div></div>
        <div class="card-body">
          <div class="set-row"><div class="tx"><b>Garder les dates de démo à jour</b><span>Les dates avancent avec les semaines : la démo reste fraîche quand tu filmes.</span></div><label class="switch"><input type="checkbox" id="dFresh" ${Settings.get('keepFresh', true) ? 'checked' : ''}><i></i></label></div>
          <div class="set-row"><div class="tx"><b>Exporter les données</b><span>Fichier JSON de sauvegarde</span></div><button class="btn btn-outline btn-sm" id="dExport">${icon('download')}Exporter</button></div>
          ${st && st.sync ? `<div class="set-row"><div class="tx"><b>Envoyer la démo vers Supabase</b><span>Remplace les données du serveur par celles de cet appareil</span></div><button class="btn btn-outline btn-sm" id="dPush">${icon('cloud-upload')}Envoyer</button></div>` : ''}
          <div class="set-row"><div class="tx"><b>Remettre la démo à zéro</b><span>Recharge les 8 chantiers, 15 clients, 20 devis… avec des dates à jour</span></div><button class="btn btn-danger btn-sm" id="dReset">${icon('rotate-ccw')}Réinitialiser</button></div>
        </div>
      </div>
    </div>`;

    /* --- Connexion IA --- */
    $('#sTest', root).addEventListener('click', async (ev) => {
      const url = $('#sUrl', root).value.trim().replace(/\/+$/, ''), pin = $('#sPin', root).value.trim();
      const msg = $('#sMsg', root);
      if (!/^https?:\/\//.test(url)) { msg.innerHTML = `<div class="notice amber">${icon('triangle-alert', '', 18)}<span>Colle l'adresse de ta fonction Supabase (elle commence par https://).</span></div>`; return; }
      U.setLoading(ev.currentTarget, true);
      const prevUrl = Settings.get('apiUrl');
      Settings.set('apiUrl', url);
      try { await AI.checkServer(pin); Settings.set('pin', pin); Settings.set('pinOk', true); sessionStorage.setItem(U.ns('lemaire-unlocked'), '1'); U.toast('Serveur connecté', { type: 'success', icon: 'plug' }); if (Sync.enabled()) await Sync.pull(); App.refresh(); }
      catch (err) { Settings.set('apiUrl', prevUrl); msg.innerHTML = `<div class="notice red">${icon('triangle-alert', '', 18)}<span>${U.esc(err.code === 'pin' ? 'Code PIN refusé par le serveur.' : err.message)}</span></div>`; U.setLoading($('#sTest', root), false); }
    });
    const off = $('#sOff', root); off && off.addEventListener('click', () => { Settings.set('apiUrl', null); Settings.set('pin', null); Settings.set('pinOk', null); AI.status.server = null; U.bus.emit('ai-status'); U.toast('Serveur déconnecté'); App.refresh(); });
    const sync = $('#sSync', root); sync && sync.addEventListener('change', () => { Settings.set('sync', sync.checked); U.toast(sync.checked ? 'Synchronisation activée' : 'Synchronisation désactivée'); });
    root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-eye]'); if (!b) return; const inp = b.parentElement.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; });
    U.initSeg($('#sImg', root), (v) => { Settings.set('imgProvider', v); U.bus.emit('ai-status'); });
    $('#kSave', root).addEventListener('click', () => {
      $$('[data-key]', root).forEach((i) => Settings.set(i.dataset.key, i.value.trim() || null));
      const k = AI.keys();
      if (k.anthropic && !/^sk-ant-/.test(k.anthropic)) U.toast('La clé Anthropic commence normalement par « sk-ant- » : vérifie-la.', { type: 'warn' });
      U.bus.emit('ai-status'); AI.warmup(); U.toast('Clés enregistrées sur cet appareil', { type: 'success', icon: 'key-round' }); App.refresh();
    });
    $('#kClear', root).addEventListener('click', () => { ['kAnthropic', 'kOpenAI', 'kGemini'].forEach((k) => Settings.set(k, null)); U.bus.emit('ai-status'); U.toast('Clés effacées de cet appareil'); App.refresh(); });
    $('#sLock', root).addEventListener('click', () => App.lock());

    /* --- Entreprise & mentions (enregistrement automatique) --- */
    const saveE = U.debounce(() => { Store.setEntreprise({}); U.bus.emit('entreprise'); }, 500);
    root.addEventListener('input', (ev) => {
      const t = ev.target;
      if (t.dataset.e) { e[t.dataset.e] = t.dataset.e === 'objectifMensuel' ? U.parseNum(t.value) : t.value; saveE(); }
      if (t.dataset.m) { m[t.dataset.m] = ['validiteJours', 'acomptePct'].includes(t.dataset.m) ? U.parseNum(t.value) : t.value; saveE(); }
    });
    const changeLogo = async () => {
      const files = await U.pickFiles({ accept: 'image/*' }); if (!files.length) return;
      try { const data = await U.compressImage(files[0], { max: 512, quality: 0.92, type: 'image/png' }); e.logo = await U.Media.put(data); Store.setEntreprise({}); U.bus.emit('entreprise'); U.toast('Logo mis à jour', { type: 'success' }); App.refresh(); }
      catch (err) { U.toast('Image illisible', { type: 'error' }); }
    };
    $('#eLogo', root).addEventListener('click', changeLogo); $('#eLogoBtn', root).addEventListener('click', changeLogo);
    const ld = $('#eLogoDel', root); ld && ld.addEventListener('click', () => { e.logo = null; Store.setEntreprise({}); U.bus.emit('entreprise'); App.refresh(); });

    /* --- Bibliothèque de prix --- */
    const paintLib = (q) => {
      q = (q || '').toLowerCase();
      const items = Store.list('prix').filter((p) => !q || (p.code + ' ' + p.designation + ' ' + p.cat).toLowerCase().includes(q));
      const cats = {}; items.forEach((p) => (cats[p.cat] = cats[p.cat] || []).push(p));
      $('#libList', root).innerHTML = Object.entries(cats).map(([c, arr]) => `<div class="lib-cat"><span>${U.esc(c)}</span><span>${arr.length}</span></div>${arr.map((p) => `<div class="lib-row" data-code="${U.esc(p.code)}"><div><div class="code">${U.esc(p.code)}${p.gamme ? ` · gamme ${{ E: 'Essentielle', C: 'Confort', P: 'Prestige' }[p.gamme]}` : ''}</div><div class="ds">${U.esc(p.designation)}</div></div><div class="pr num">${U.eur2(p.pu)}<small>/ ${U.esc(p.unite)} · TVA ${U.tvaLabel(p.tva)}</small></div></div>`).join('')}`).join('') || '<div class="empty">Aucun poste.</div>';
    };
    paintLib('');
    $('#libQ', root).addEventListener('input', (ev) => paintLib(ev.target.value));
    $('#libList', root).addEventListener('click', (ev) => { const r = ev.target.closest('[data-code]'); if (r) priceSheet(Store.list('prix').find((p) => p.code === r.dataset.code), () => paintLib($('#libQ', root).value)); });
    $('#libAdd', root).addEventListener('click', () => priceSheet(null, () => paintLib($('#libQ', root).value)));

    /* --- Données --- */
    $('#dFresh', root).addEventListener('change', (ev) => { Settings.set('keepFresh', ev.target.checked); });
    $('#dMotion', root).addEventListener('change', (ev) => { Settings.set('forceMotion', ev.target.checked || null); document.documentElement.classList.toggle('force-motion', ev.target.checked); U.toast(ev.target.checked ? 'Toutes les animations sont activées' : 'L\x27app suit à nouveau le réglage de l\x27appareil', { type: 'success', icon: 'sparkles' }); });
    $('#dExport', root).addEventListener('click', () => { U.downloadBlob(new Blob([JSON.stringify(Store.data, null, 2)], { type: 'application/json' }), 'lemaire-renovation-donnees.json'); });
    const push = $('#dPush', root); push && push.addEventListener('click', async () => { U.setLoading(push, true); try { await Sync.pushAll(); U.toast('Données envoyées vers Supabase', { type: 'success', icon: 'cloud-upload' }); } catch (err) { U.toast('Envoi impossible : ' + U.esc(err.message), { type: 'error' }); } U.setLoading(push, false); });
    $('#dReset', root).addEventListener('click', async () => { if (!(await U.confirmDialog({ title: 'Remettre la démo à zéro ?', text: 'Toutes les modifications (devis générés, factures, planning…) seront remplacées par les données de démo d\'origine, avec des dates à jour. Tes réglages et tes clés sont conservés.', ok: 'Réinitialiser', danger: true }))) return; Store.reset(); U.bus.emit('entreprise'); U.toast('Démo réinitialisée', { type: 'success' }); App.go('/'); });
  }

  function priceSheet(p, done) {
    const isNew = !p;
    const cats = window.LIB_CATS;
    p = p || { code: '', cat: Object.values(cats)[0], designation: '', unite: 'u', pu: 0, tva: 10, type: 'mat', gamme: null };
    let tva = +p.tva;
    const body = U.h(`<div class="form-grid two">
      <label class="field"><span class="label">Code</span><input class="input" name="code" value="${U.esc(p.code)}" placeholder="Ex. : PLB-16" ${isNew ? '' : 'readonly'}></label>
      <label class="field"><span class="label">Catégorie</span><select class="select" name="cat">${Object.entries(cats).map(([k, c]) => `<option value="${U.esc(c)}" data-k="${k}" ${c === p.cat ? 'selected' : ''}>${U.esc(c)}</option>`).join('')}</select></label>
      <label class="field span-2"><span class="label">Désignation</span><textarea class="textarea" name="designation" rows="2" style="min-height:64px">${U.esc(p.designation)}</textarea></label>
      <label class="field"><span class="label">Unité</span><input class="input" name="unite" value="${U.esc(p.unite)}"></label>
      <label class="field"><span class="label">Prix unitaire HT</span><div class="input-suffix"><input class="input" name="pu" inputmode="decimal" value="${U.nf2.format(p.pu)}"><span class="sfx">€</span></div></label>
      <div class="field span-2"><span class="label">TVA par défaut</span><div class="seg block" id="pTva">${[5.5, 10, 20].map((r) => `<button type="button" data-v="${r}" class="${r === tva ? 'on' : ''}">${U.tvaLabel(r)}</button>`).join('')}</div></div>
    </div>`);
    const foot = U.h(`<div style="display:contents">${isNew ? '' : `<button class="btn btn-danger btn-icon" id="pDel" aria-label="Supprimer">${icon('trash-2')}</button>`}<button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="pOk">${icon('check')}Enregistrer</button></div>`);
    const s = U.openSheet({ title: isNew ? 'Nouveau poste' : U.esc(p.code), subtitle: 'Bibliothèque de prix', icon: 'layers', body, foot });
    U.initSeg($('#pTva', body), (v) => { tva = +v; });
    $('#pOk', foot).addEventListener('click', () => {
      const g = (n) => $(`[name="${n}"]`, body).value.trim();
      const code = g('code').toUpperCase();
      if (!code || !g('designation')) { U.toast('Code et désignation obligatoires', { type: 'warn' }); return; }
      if (isNew && Store.list('prix').some((x) => x.code === code)) { U.toast('Ce code existe déjà', { type: 'warn' }); return; }
      Object.assign(p, { code, cat: g('cat'), designation: g('designation'), unite: g('unite') || 'u', pu: U.parseNum(g('pu')), tva });
      if (isNew) { p.id = code; Store.data.prix.push(p); }
      Store.save({ prix: [p.code] }); s.close(); done && done(); U.toast(isNew ? 'Poste ajouté à la bibliothèque' : 'Prix mis à jour', { type: 'success' });
    });
    const del = $('#pDel', foot); del && del.addEventListener('click', async () => { if (!(await U.confirmDialog({ title: 'Supprimer ce poste ?', text: U.esc(p.code + ' — ' + p.designation), ok: 'Supprimer', danger: true }))) return; Store.data.prix = Store.data.prix.filter((x) => x !== p); Store.save(); Sync.queueDelete('prix', p.code); s.close(); done && done(); });
  }
})();
