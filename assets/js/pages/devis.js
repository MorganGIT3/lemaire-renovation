/* =====================================================================
   6. Générateur de Devis — dictée, IA ligne par ligne, édition, export PDF
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const EXAMPLES = [
    'Salle de bain de 6 m² chez Mme Fontaine à Sainte-Foy. On enlève la baignoire pour une douche à l\'italienne de 90 par 140, faïence jusqu\'au plafond, WC suspendu, meuble vasque de 80, sèche-serviettes. Gamme confort.',
    'Cuisine de 12 m² à refaire entièrement : dépose de l\'ancienne cuisine, 5 mètres linéaires de meubles milieu de gamme, plan de travail en quartz, îlot central, crédence carrelée, trois lignes électriques et le sol en vinyle.',
    'Séjour de 30 m² : on décolle le papier peint, enduit complet, peinture velours sur les murs et le plafond, et pose d\'un parquet chêne contrecollé avec plinthes. Deux portes à repeindre.',
  ];

  /* ---------------- Dictée (Web Speech API) ---------------- */
  function createDictation(onText, onState) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    let rec = null, listening = false, base = '', session = '', interim = '';
    const join = (a, b) => (a && b ? a.replace(/\s+$/, '') + ' ' + b.replace(/^\s+/, '') : a || b || '');
    const dedupe = (arr) => arr.reduce((out, s) => { const last = out[out.length - 1]; if (last && s.toLowerCase().startsWith(last.toLowerCase())) out[out.length - 1] = s; else out.push(s); return out; }, []);
    function spawn() {
      rec = new SR(); rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = !/iPhone|iPad|iPod/i.test(navigator.userAgent); rec.maxAlternatives = 1;
      session = ''; interim = '';
      rec.onresult = (e) => {
        const finals = []; let it = '';
        for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finals.push(r[0].transcript.trim()); else it += r[0].transcript; }
        session = dedupe(finals).join(' '); interim = it.trim();
        onText(join(base, session), interim);
      };
      rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { listening = false; onState('denied'); } else if (e.error === 'network') { listening = false; onState('error'); } };
      rec.onend = () => { base = join(base, join(session, interim)); session = ''; interim = ''; if (listening) { try { spawn(); } catch (err) { listening = false; onState('off', base); } } else { onText(base, ''); onState('off', base); } };
      try { rec.start(); } catch (err) { /* déjà démarré */ }
    }
    return {
      get on() { return listening; },
      start(text) { base = text || ''; listening = true; spawn(); onState('on'); },
      stop() { listening = false; try { rec && rec.stop(); } catch (err) { /* ignore */ } },
    };
  }

  /* ---------------- Rendu d'une ligne ---------------- */
  function lineHTML(l, isNew) {
    if (l.type === 'lot') return `<div class="qlot ${isNew ? 'fade' : ''}" data-id="${l.id}" style="cursor:pointer">${U.esc(l.designation)}</div>`;
    const t = U.round2((+l.qte || 0) * (+l.pu || 0));
    const tcls = l.tva == 5.5 ? 't55' : l.tva == 20 ? 't20' : 't10';
    return `<div class="qline ${l.manquant ? 'missing' : ''} ${isNew ? 'new' : ''}" data-id="${l.id}">
      <div><div class="d">${U.esc(l.designation)}</div>${l.precision || l.code ? `<div class="p">${U.esc(l.precision || '')}${l.precision && l.code ? ' · ' : ''}${l.code ? `<span style="color:var(--violet-500);font-weight:600">${U.esc(l.code)}</span>` : ''}</div>` : ''}</div>
      <div class="calc"><span class="c num">${U.qty(l.qte)}</span><span class="c">${U.esc(l.unite)}</span><span class="x-sep">×</span><span class="c num">${l.manquant ? '—' : U.eur2(l.pu)}</span><span class="c"><span class="tva ${tcls}">${U.tvaLabel(l.tva)}</span></span></div>
      <div class="tot num">${l.manquant ? 'Prix à compléter' : U.eur2(t)}</div>
    </div>`;
  }

  /* ---------------- Page ---------------- */
  Pages.devis = {
    title: 'Générateur de Devis',
    render(el, [id]) {
      const e = Store.data.entreprise;
      let d = id ? Biz.devis(id) : null;
      const isNew = !d;
      if (!d) d = { id: U.uid('d'), numero: Biz.nextNumero(), clientId: Settings.get('devisClient') || '', titre: '', stage: 'nouveau', brouillon: true, lignes: [], notesIA: [], duree: '', dateCreation: U.todayISO(), dateEnvoi: null, dateRelance: null, dateSignature: null, estimation: null, acompte: e.mentions.acomptePct || 30, archive: false, source: '' };
      let saved = !isNew;
      let gamme = 'auto', generating = false, ctrl = null, tick = null;
      const clients = Store.list('clients').slice().sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
      const save = () => { if (!saved) { Store.add('devis', d, true); saved = true; history.replaceState(null, '', '#/devis/' + d.id); } else Store.touch('devis', d.id); };

      el.innerHTML = App.hero({
        kicker: `<span class="ai-pill" style="background:rgba(255,255,255,.12);color:#fff">${icon('sparkles', '', 14)}La fonction star</span>`,
        title: isNew ? 'Générateur de Devis' : U.esc(d.numero),
        sub: isNew ? 'Dicte ton chantier comme tu le racontes. L\'IA écrit le devis ligne par ligne, avec tes prix.' : U.esc(d.titre || 'Devis'),
        actions: `<button class="btn btn-white press" id="myQuotes">${icon('folder-open')}Mes devis</button>${!isNew ? `<a class="btn btn-glass press" href="#/devis" id="newQuote">${icon('plus')}Nouveau devis</a>` : ''}`,
      }) + `<div class="page-body"><div class="devis-layout">
        <div class="sticky-col">
          <div class="card rise">
            <div class="card-head"><div><div class="card-title">${icon('mic', '', 18)}Décris le chantier</div><div class="card-sub">Parle naturellement, comme à un collègue.</div></div></div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
              <label class="field"><span class="label">Client</span><select class="select" id="dClient"><option value="">Choisir un client…</option>${clients.map((c) => `<option value="${c.id}" ${c.id === d.clientId ? 'selected' : ''}>${U.esc(Biz.clientName(c))} — ${U.esc(c.ville)}</option>`).join('')}<option value="__new">+ Nouveau client…</option></select></label>
              <div class="dictate" style="padding:6px 0 0">
                <button class="mic" id="micBtn" aria-label="Dicter">${icon('mic')}</button>
                <div class="wave" id="wave">${Array.from({ length: 9 }, (_, i) => `<span style="--d:${(i * 0.09).toFixed(2)}s"></span>`).join('')}</div>
                <div class="mic-label" id="micLabel">Appuie et parle</div>
                <div class="mic-sub" id="micSub">Le texte s'écrit pendant que tu parles</div>
              </div>
              <div class="transcript" id="transcript" contenteditable="true" spellcheck="false" data-placeholder="Ou écris ici : « Salle de bain de 6 m², on remplace la baignoire par une douche à l'italienne… »">${U.esc(d.source || '')}</div>
              <div><div class="label" style="margin-bottom:8px">Gamme</div><div class="seg block" id="gammeSeg"><button data-v="auto" class="on">Auto</button><button data-v="Essentielle">Essentielle</button><button data-v="Confort">Confort</button><button data-v="Prestige">Prestige</button></div></div>
              <button class="btn btn-primary btn-lg btn-block press" id="genBtn">${icon('sparkles')}Générer le devis</button>
              <details><summary class="small muted" style="cursor:pointer;font-weight:600">Exemples à essayer</summary><div class="examples mt-8">${EXAMPLES.map((x, i) => `<button class="example" data-ex="${i}">${U.esc(x)}</button>`).join('')}</div></details>
            </div>
          </div>
        </div>
        <div id="quoteCol"></div>
      </div></div>`;

      const transcript = $('#transcript', el);
      const getText = () => transcript.innerText.replace(/\s+\n/g, '\n').trim();
      U.initSeg($('#gammeSeg', el), (v) => { gamme = v; });

      /* ----- Dictée ----- */
      let t0rec = 0, recTimer = null;
      const dict = createDictation((finalText, interim) => {
        transcript.innerHTML = U.esc(finalText) + (interim ? ' <span class="interim">' + U.esc(interim) + '</span>' : '');
        transcript.scrollTop = transcript.scrollHeight;
      }, (state, text) => {
        const mic = $('#micBtn', el);
        if (state === 'on') {
          mic.classList.add('rec'); mic.innerHTML = icon('square'); $('#wave', el).classList.add('on'); U.buzz(15);
          $('#micLabel', el).innerHTML = '<span class="ai-shimmer">Je t\'écoute…</span>';
          t0rec = Date.now(); clearInterval(recTimer);
          recTimer = setInterval(() => { const s = Math.floor((Date.now() - t0rec) / 1000); $('#micSub', el).textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' · appuie pour arrêter'; }, 250);
        } else {
          clearInterval(recTimer); mic.classList.remove('rec'); mic.innerHTML = icon('mic'); $('#wave', el).classList.remove('on');
          if (state === 'denied') { $('#micLabel', el).textContent = 'Micro refusé'; $('#micSub', el).textContent = 'Autorise le micro dans le navigateur (https obligatoire), ou écris le texte.'; return; }
          if (state === 'error') { $('#micLabel', el).textContent = 'Dictée indisponible'; $('#micSub', el).textContent = 'Vérifie la connexion internet, ou écris le texte.'; return; }
          if (typeof text === 'string') transcript.textContent = text;
          $('#micLabel', el).textContent = getText() ? 'Dictée terminée' : 'Appuie et parle';
          $('#micSub', el).textContent = getText() ? 'Tu peux corriger le texte, puis générer le devis' : 'Le texte s\'écrit pendant que tu parles';
        }
      });
      if (!dict) { $('#micSub', el).textContent = 'Dictée non disponible dans ce navigateur : utilise Chrome ou Safari, ou le micro de ton clavier.'; }
      $('#micBtn', el).addEventListener('click', () => {
        if (!dict) { transcript.focus(); U.toast('Dictée non disponible ici : utilise le micro du clavier de ton téléphone.', { type: 'warn', icon: 'mic-off' }); return; }
        if (dict.on) dict.stop(); else dict.start(getText());
      });
      $('#dClient', el).addEventListener('change', (ev) => {
        if (ev.target.value === '__new') { ev.target.value = d.clientId || ''; Pages.clients.sheet(null, (c) => { const o = document.createElement('option'); o.value = c.id; o.textContent = Biz.clientName(c) + ' — ' + c.ville; ev.target.insertBefore(o, ev.target.lastElementChild); ev.target.value = c.id; d.clientId = c.id; paintQuote(); }); return; }
        d.clientId = ev.target.value; Settings.set('devisClient', d.clientId); if (saved) save(); paintQuote();
      });
      el.addEventListener('click', (ev) => { const x = ev.target.closest('[data-ex]'); if (x) { transcript.textContent = EXAMPLES[+x.dataset.ex]; x.closest('details').open = false; U.toast('Exemple chargé : appuie sur « Générer le devis »', { icon: 'sparkles', type: 'ai' }); } });
      $('#genBtn', el).addEventListener('click', generate);
      $('#myQuotes', el).addEventListener('click', quotesSheet);

      /* ----- Colonne devis ----- */
      const col = $('#quoteCol', el);
      function quoteHeader() {
        const c = Biz.client(d.clientId);
        return `<div class="quote-head">
          <div><div class="brandline"><span class="logo-mark ${e.logo ? 'custom' : ''}" style="--s:38px" ${e.logo ? U.bgAttr(e.logo) : ''}></span><div><b>${U.esc(e.nom)}</b><div class="xs muted">${U.esc(e.adresse)}, ${U.esc(e.cp)} ${U.esc(e.ville)}</div></div></div>
            <div class="quote-title mt-16" id="qTitle" style="cursor:pointer" title="Modifier l'objet">${U.esc(d.titre || 'Objet du devis')}</div>
            <div class="small muted mt-8">${c ? `${U.esc(Biz.clientName(c))} · ${U.esc(Biz.clientAddress(c))}` : '<span style="color:var(--amber-700);font-weight:600">Client à choisir</span>'}</div></div>
          <div class="quote-num"><div class="n">DEVIS ${U.esc(d.numero)}</div><div class="xs muted">${U.fmtFull(d.dateCreation)} · valable ${e.mentions.validiteJours} jours</div><div class="mt-8">${Biz.stage(d.stage) ? `<span class="badge ${d.stage === 'signe' ? 'green' : d.stage === 'envoye' || d.stage === 'relance' ? 'violet' : ''} sm">${d.brouillon ? 'Brouillon' : Biz.stage(d.stage).label}</span>` : ''}</div></div>
        </div>`;
      }
      function totalsHTML() {
        const t = Biz.totals(d.lignes);
        const ac = U.round2((t.ttc * (d.acompte || 30)) / 100);
        return `<div class="kv"><span>Total HT</span><b class="num" id="tHT">${U.eur2(t.ht)}</b></div>
          ${Object.keys(t.tvaBy).map((r) => `<div class="kv"><span>TVA ${U.tvaLabel(+r)} <span class="xs">sur ${U.eur2(t.byRate[r])}</span></span><b class="num">${U.eur2(t.tvaBy[r])}</b></div>`).join('')}
          <div class="ttc"><span>Total TTC</span><b class="num" id="tTTC">${U.eur2(t.ttc)}</b></div>
          <div class="kv" style="margin-top:6px"><span>Acompte ${d.acompte || 30} % à la signature</span><b class="num">${U.eur2(ac)}</b></div>`;
      }
      function missingHTML() {
        const miss = d.lignes.filter((l) => l.manquant);
        if (!miss.length && !(d.notesIA || []).length) return '';
        return `<div class="missing-box" id="missBox"><h4>${icon('triangle-alert', '', 17)}À vérifier avant d'envoyer</h4><ul>
          ${miss.length ? `<li><b>${miss.length} poste${miss.length > 1 ? 's' : ''} absent${miss.length > 1 ? 's' : ''} de ta bibliothèque</b> : ${miss.map((l) => U.esc(l.designation)).join(', ')} — touche la ligne pour saisir le prix.</li>` : ''}
          ${(d.notesIA || []).map((n) => `<li>${U.esc(n)}</li>`).join('')}</ul></div>`;
      }
      function emptyHTML() {
        return `<div class="card quote rise" style="padding:0">
          ${quoteHeader()}
          <div style="padding:26px 20px 30px;display:flex;flex-direction:column;gap:12px">
            ${[78, 64, 88, 52, 70].map((w, i) => `<div class="row" style="gap:12px;opacity:${1 - i * 0.16}"><div class="skeleton" style="height:14px;width:${w}%"></div><div class="skeleton" style="height:14px;width:70px;margin-left:auto"></div></div>`).join('')}
            <div class="empty" style="padding:18px 10px 4px"><span class="ico-tile grad">${icon('sparkles', '', 24)}</span><b>Ton devis va s'écrire ici, ligne par ligne</b>Dicte ou écris le chantier, puis « Générer le devis ». Les prix viennent de ta bibliothèque.</div>
          </div></div>`;
      }
      function paintQuote(mode) {
        if (!d.lignes.length && !generating && mode !== 'locked' && mode !== 'error') { col.innerHTML = emptyHTML(); U.hydrateMedia(col); bindQuote(); return; }
        col.innerHTML = `<div class="card quote ai-box ${generating ? 'working' : ''}" id="quoteCard">
          <div class="gen-head" id="genHead" ${generating || d.genTime ? '' : 'hidden'}></div>
          ${quoteHeader()}
          <div class="qhead-row"><span>Désignation</span><span>Qté</span><span>Unité</span><span>PU HT</span><span>TVA</span><span>Total HT</span></div>
          <div class="qlines" id="qLines">${d.lignes.map((l) => lineHTML(l)).join('')}</div>
          <div style="padding:10px 20px 0" ${generating ? 'hidden' : ''} id="addLineRow"><button class="btn btn-ghost btn-sm" id="addLine">${icon('plus')}Ajouter une ligne</button></div>
          <div class="qtotals" id="qTotals">${totalsHTML()}</div>
          <div style="padding:0 20px 20px;display:flex;flex-direction:column;gap:12px" id="qExtra">${d.duree ? `<div class="duration">${icon('timer', '', 20)}<span>Durée estimée des travaux : <b>${U.esc(d.duree)}</b></span></div>` : ''}${missingHTML()}</div>
        </div>
        ${!generating ? `<div class="quote-actions mt-12" id="qActions"><button class="btn btn-outline" id="qPdf">${icon('download')}PDF</button><button class="btn btn-primary" id="qSend">${icon('send')}Envoyer</button></div>` : ''}`;
        U.hydrateMedia(col);
        if (d.genTime && !generating) $('#genHead', col).innerHTML = `${U.checkSVG('sm')}<b>Devis prêt en ${U.nf1.format(d.genTime)} s</b><span class="muted small">· ${d.lignes.filter((l) => l.type !== 'lot').length} lignes</span><span class="grow"></span><span class="ai-pill">${icon('sparkles', '', 13)}IA</span>`;
        bindQuote();
      }
      function bindQuote() {
        const q = $('#qLines', col);
        q && q.addEventListener('click', (ev) => { if (generating) return; const row = ev.target.closest('[data-id]'); if (!row) return; const l = d.lignes.find((x) => x.id === row.dataset.id); if (l) (l.type === 'lot' ? lotSheet : lineSheet)(l); });
        const tt = $('#qTitle', col); tt && tt.addEventListener('click', () => { if (generating) return; titleSheet(); });
        const al = $('#addLine', col); al && al.addEventListener('click', () => libraryPicker((item) => addFromLib(item)));
        const pdf = $('#qPdf', col); pdf && pdf.addEventListener('click', () => exportPDF(pdf));
        const snd = $('#qSend', col); snd && snd.addEventListener('click', () => sendQuote(snd));
      }
      paintQuote();

      /* ----- Génération IA ----- */
      async function generate() {
        if (generating) { ctrl && ctrl.abort(); return; }
        if (dict && dict.on) dict.stop();
        const text = getText();
        if (text.length < 12) { U.toast('Décris le chantier en une phrase ou deux (ou utilise le micro).', { type: 'warn', icon: 'mic' }); transcript.focus(); return; }
        if (!AI.can('text')) { col.innerHTML = AI.lockedHTML('text'); return; }
        if (!d.clientId) { // le client est cité dans la dictée : on le sélectionne tout seul
          const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
          const nt = ' ' + plain(text).replace(/[^a-z0-9]+/g, ' ') + ' ';
          const found = Store.list('clients').find((x) => nt.includes(' ' + plain(x.nom) + ' '));
          if (found) { d.clientId = found.id; const sel = $('#dClient', el); if (sel) sel.value = found.id; }
        }
        const c = Biz.client(d.clientId);
        d.source = text; d.lignes = []; d.notesIA = []; d.duree = ''; d.genTime = null;
        if (!d.titre || d.brouillon) d.titre = '';
        generating = true; ctrl = new AbortController();
        const btn = $('#genBtn', el); btn.innerHTML = `${icon('square')}Arrêter`; btn.classList.replace('btn-primary', 'btn-dark');
        paintQuote();
        col.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' });
        const head = $('#genHead', col);
        const t0 = performance.now();
        const paintHead = () => { head.innerHTML = `<span class="ai-orb sm"></span><b class="ai-shimmer">L'IA rédige ton devis…</b><span class="grow"></span><span class="timer-pill num">${icon('timer', '', 14)}${U.nf1.format((performance.now() - t0) / 1000)} s</span>`; };
        paintHead(); tick = setInterval(() => { const tp = $('.timer-pill', head); if (tp) tp.innerHTML = `${icon('timer', '', 14)}${U.nf1.format((performance.now() - t0) / 1000)} s`; }, 100);
        let prevTTC = 0, userScrolled = false, lastFollow = 0;
        const lines = $('#qLines', col);
        const onUser = () => { userScrolled = true; };
        window.addEventListener('wheel', onUser, { passive: true }); window.addEventListener('touchmove', onUser, { passive: true });
        const follow = (node) => { if (userScrolled || !node || performance.now() - lastFollow < 140) return; lastFollow = performance.now(); const r = node.getBoundingClientRect(); if (r.bottom > window.innerHeight - 30) node.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'end' }); };
        const refreshTotals = () => {
          const t = Biz.totals(d.lignes);
          $('#qTotals', col).innerHTML = totalsHTML();
          const tEl = $('#tTTC', col); tEl.dataset.from = prevTTC; U.countUp(tEl, t.ttc, 'eur2', 380); prevTTC = t.ttc;
        };
        const ensureLot = () => { if (!d.lignes.some((l) => l.type === 'lot')) { const lot = { id: U.uid('l'), type: 'lot', designation: 'Travaux' }; d.lignes.push(lot); lines.insertAdjacentHTML('beforeend', lineHTML(lot, true)); } };
        const parser = AI.jsonLines((o) => {
          if (o.t === 'titre' && o.v) { d.titre = String(o.v); const tt = $('#qTitle', col); if (tt) { tt.textContent = d.titre; U.animate(tt, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); } }
          else if (o.t === 'lot' && o.v) { const lot = { id: U.uid('l'), type: 'lot', designation: String(o.v) }; d.lignes.push(lot); lines.insertAdjacentHTML('beforeend', lineHTML(lot, true)); }
          else if (o.t === 'l') {
            ensureLot();
            const lib = o.c ? Biz.lib(String(o.c)) : null;
            const tva = [5.5, 10, 20].includes(+o.tva) ? +o.tva : (lib ? lib.tva : 10);
            const q = Math.max(0, U.parseNum(o.q)) || 1;
            const line = lib
              ? { id: U.uid('l'), type: 'ligne', code: lib.code, designation: lib.designation, precision: o.p ? String(o.p) : '', unite: lib.unite, qte: q, pu: lib.pu, tva }
              : { id: U.uid('l'), type: 'ligne', code: null, designation: String(o.d || o.c || 'Poste à préciser'), precision: o.p ? String(o.p) : '', unite: String(o.u || 'u'), qte: q, pu: 0, tva, manquant: true };
            d.lignes.push(line); lines.insertAdjacentHTML('beforeend', lineHTML(line, true)); U.buzz(4);
            refreshTotals(); follow(lines.lastElementChild);
          }
          else if (o.t === 'note' && o.v) d.notesIA.push(String(o.v));
          else if (o.t === 'duree' && o.v) d.duree = String(o.v);
        });
        try {
          await AI.stream(AI.PROMPTS.devis({ client: c ? Biz.clientName(c) + (c.civ ? ' (' + c.civ + ')' : '') : 'non précisé', adresse: c ? Biz.clientAddress(c) : '', texte: text + (gamme !== 'auto' ? '\nGamme demandée : ' + gamme + '.' : '') }), {
            signal: ctrl.signal,
            onText: (delta) => parser.push(delta),
            onReset: () => { parser.reset(); d.lignes = []; d.notesIA = []; lines.innerHTML = ''; refreshTotals(); },
          });
          parser.end();
          if (!d.lignes.some((l) => l.type !== 'lot')) throw new AI.AIError('L\'IA n\'a renvoyé aucune ligne. Décris le chantier un peu plus précisément.');
          d.genTime = Math.round((performance.now() - t0) / 100) / 10;
          if (!d.titre) d.titre = 'Travaux de rénovation';
          generating = false; clearInterval(tick);
          save();
          paintQuote();
          U.toast(`Devis prêt en ${U.nf1.format(d.genTime)} s — ${d.lignes.filter((l) => l.type !== 'lot').length} lignes`, { type: 'success', icon: 'sparkles' });
        } catch (err) {
          generating = false; clearInterval(tick); parser.end();
          if (err.code === 'abort') { if (d.lignes.length) { save(); paintQuote(); } else paintQuote(); U.toast('Génération arrêtée', { type: 'warn' }); }
          else {
            paintQuote();
            col.insertAdjacentHTML('afterbegin', `<div class="notice red rise" style="margin-bottom:12px">${icon('triangle-alert', '', 18)}<span><b>Le devis n'a pas pu être généré.</b> ${U.esc(err.message)}</span></div>`);
            if (err.code === 'nokey' || err.code === 'auth') col.insertAdjacentHTML('afterbegin', AI.lockedHTML('text'));
          }
        } finally {
          window.removeEventListener('wheel', onUser); window.removeEventListener('touchmove', onUser);
          const b = $('#genBtn', el); if (b) { b.innerHTML = `${icon('sparkles')}${d.lignes.length ? 'Regénérer le devis' : 'Générer le devis'}`; b.classList.replace('btn-dark', 'btn-primary'); }
        }
      }

      /* ----- Édition ----- */
      function titleSheet() {
        const body = U.h(`<label class="field"><span class="label">Objet du devis</span><input class="input" id="tIn" value="${U.esc(d.titre)}" autofocus></label>`);
        const foot = U.h(`<div style="display:contents"><button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="tOk">Enregistrer</button></div>`);
        const s = U.openSheet({ title: 'Objet du devis', icon: 'pencil', body, foot });
        $('#tOk', foot).addEventListener('click', () => { d.titre = $('#tIn', body).value.trim() || d.titre; save(); s.close(); paintQuote(); });
      }
      function lotSheet(lot) {
        const body = U.h(`<label class="field"><span class="label">Nom du lot</span><input class="input" id="lIn" value="${U.esc(lot.designation)}"></label>`);
        const foot = U.h(`<div style="display:contents"><button class="btn btn-danger" id="lDel">${icon('trash-2')}Supprimer le lot</button><button class="btn btn-primary" id="lOk">Enregistrer</button></div>`);
        const s = U.openSheet({ title: 'Lot de travaux', icon: 'layers', body, foot });
        $('#lOk', foot).addEventListener('click', () => { lot.designation = $('#lIn', body).value.trim() || lot.designation; save(); s.close(); paintQuote(); });
        $('#lDel', foot).addEventListener('click', async () => {
          const i = d.lignes.indexOf(lot); let j = i + 1; while (j < d.lignes.length && d.lignes[j].type !== 'lot') j++;
          if (!(await U.confirmDialog({ title: 'Supprimer ce lot ?', text: `Le lot « ${U.esc(lot.designation)} » et ses ${j - i - 1} ligne(s) seront supprimés.`, ok: 'Supprimer', danger: true }))) return;
          d.lignes.splice(i, j - i); save(); s.close(); paintQuote();
        });
      }
      function lineSheet(l) {
        const body = U.h(`<div class="form-grid two">
          ${l.manquant ? `<div class="notice amber span-2">${icon('triangle-alert', '', 18)}<span>Ce poste n'existe pas dans ta bibliothèque de prix : saisis son prix unitaire HT.</span></div>` : ''}
          <label class="field span-2"><span class="label">Désignation</span><textarea class="textarea" name="designation" rows="2" style="min-height:64px">${U.esc(l.designation)}</textarea></label>
          <label class="field span-2"><span class="label">Précision (facultatif)</span><input class="input" name="precision" value="${U.esc(l.precision || '')}"></label>
          <label class="field"><span class="label">Quantité</span><input class="input" name="qte" inputmode="decimal" value="${U.qty(l.qte)}"></label>
          <label class="field"><span class="label">Unité</span><input class="input" name="unite" value="${U.esc(l.unite)}"></label>
          <label class="field"><span class="label">Prix unitaire HT</span><div class="input-suffix"><input class="input" name="pu" inputmode="decimal" value="${l.manquant ? '' : U.nf2.format(l.pu)}" placeholder="0,00"><span class="sfx">€</span></div>${l.code ? `<span class="hint">Bibliothèque : ${U.esc(l.code)} · ${U.eur2((Biz.lib(l.code) || {}).pu || 0)}</span>` : ''}</label>
          <div class="field"><span class="label">TVA</span><div class="seg block" id="tvaSeg">${[5.5, 10, 20].map((r) => `<button type="button" data-v="${r}" class="${+l.tva === r ? 'on' : ''}">${U.tvaLabel(r)}</button>`).join('')}</div></div>
        </div>`);
        let tva = +l.tva;
        const foot = U.h(`<div style="display:contents"><button class="btn btn-danger btn-icon" id="lnDel" aria-label="Supprimer la ligne">${icon('trash-2')}</button><button class="btn btn-outline" data-close>Annuler</button><button class="btn btn-primary" id="lnOk">${icon('check')}Valider</button></div>`);
        const s = U.openSheet({ title: 'Modifier la ligne', icon: 'pencil', body, foot });
        U.initSeg($('#tvaSeg', body), (v) => { tva = +v; });
        $('#lnOk', foot).addEventListener('click', () => {
          const g = (n) => $(`[name="${n}"]`, body).value;
          l.designation = g('designation').trim() || l.designation; l.precision = g('precision').trim(); l.qte = U.parseNum(g('qte')); l.unite = g('unite').trim() || l.unite; l.tva = tva;
          const pu = g('pu').trim(); if (pu) { l.pu = U.parseNum(pu); l.manquant = false; }
          save(); s.close(); paintQuote(); flashLine(l.id);
        });
        $('#lnDel', foot).addEventListener('click', () => { d.lignes = d.lignes.filter((x) => x !== l); save(); s.close(); paintQuote(); U.toast('Ligne supprimée'); });
      }
      function flashLine(lid) { const r = $(`.qline[data-id="${lid}"]`, col); if (r) { r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 1200); } }
      function addFromLib(item) {
        if (!d.lignes.some((l) => l.type === 'lot')) d.lignes.push({ id: U.uid('l'), type: 'lot', designation: item.cat });
        const line = { id: U.uid('l'), type: 'ligne', code: item.code, designation: item.designation, precision: '', unite: item.unite, qte: 1, pu: item.pu, tva: item.tva };
        d.lignes.push(line); save(); paintQuote(); flashLine(line.id); lineSheet(line);
      }

      /* ----- PDF & envoi ----- */
      async function exportPDF(btn) {
        if (!d.lignes.length) return;
        U.setLoading(btn, true);
        try { const r = await PDF.devis(d); save(); U.toast('PDF prêt : ' + r.name, { type: 'success', icon: 'download' }); }
        catch (err) { U.toast('Export impossible : ' + err.message, { type: 'error' }); }
        finally { U.setLoading(btn, false); }
      }
      async function sendQuote(btn) {
        const c = Biz.client(d.clientId);
        if (!c) { U.toast('Choisis d\'abord le client du devis.', { type: 'warn', icon: 'user-round' }); $('#dClient', el).focus(); return; }
        if (d.lignes.some((l) => l.manquant)) { if (!(await U.confirmDialog({ title: 'Des prix sont à compléter', text: 'Certaines lignes n\'ont pas encore de prix. Envoyer quand même ?', ok: 'Envoyer quand même' }))) return; }
        U.setLoading(btn, true);
        try {
          const r = await PDF.devis(d, { download: false });
          const t = Biz.totals(d.lignes);
          const text = `Bonjour ${c.civ} ${c.nom},\n\nVous trouverez ci-joint notre devis ${d.numero} pour « ${d.titre} », d'un montant de ${U.eur2(t.ttc)} TTC.\nJe reste à votre disposition pour en discuter.\n\nBien cordialement,\n${e.patron} — ${e.nom}\n${e.tel}`;
          let shared = false;
          if (navigator.canShare && navigator.canShare({ files: [r.file] })) { try { await navigator.share({ files: [r.file], title: 'Devis ' + d.numero, text }); shared = true; } catch (err) { if (err.name === 'AbortError') { U.setLoading(btn, false); return; } } }
          if (!shared) { U.downloadBlob(r.blob, r.name); window.location.href = 'mailto:' + encodeURIComponent(c.email) + '?subject=' + encodeURIComponent('Devis ' + d.numero + ' — ' + d.titre) + '&body=' + encodeURIComponent(text + '\n\n(PDF joint)'); }
          d.stage = 'envoye'; d.brouillon = false; d.dateEnvoi = U.todayISO(); save();
          c.echanges.push({ id: U.uid('e'), date: U.todayISO(), type: 'devis', texte: 'Devis ' + d.numero + ' envoyé (' + U.eur(t.ht) + ' HT).' }); Store.touch('clients', c.id);
          paintQuote(); U.toast('Devis envoyé — il est dans le pipeline « Devis envoyé »', { type: 'success', icon: 'send' });
        } catch (err) { U.toast('Envoi impossible : ' + err.message, { type: 'error' }); }
        finally { const b = $('#qSend', col); b && U.setLoading(b, false); }
      }

      return () => { if (dict && dict.on) dict.stop(); ctrl && ctrl.abort(); clearInterval(tick); clearInterval(recTimer); };
    },
  };

  /* ---------------- Bibliothèque : sélecteur ---------------- */
  function libraryPicker(onPick) {
    const body = U.h(`<div><label class="input-icon">${icon('search', '', 18)}<input class="input" id="lpQ" placeholder="Rechercher un poste (ex. : faïence, prise, parquet…)" autocomplete="off"></label><div class="card mt-12" style="overflow:hidden" id="lpList"></div></div>`);
    const s = U.openSheet({ title: 'Ajouter depuis la bibliothèque', icon: 'layers', body, wide: true });
    const paint = (q) => {
      q = (q || '').toLowerCase();
      const items = Store.list('prix').filter((p) => !q || (p.code + ' ' + p.designation + ' ' + p.cat).toLowerCase().includes(q));
      const cats = {}; items.forEach((p) => (cats[p.cat] = cats[p.cat] || []).push(p));
      $('#lpList', body).innerHTML = Object.entries(cats).map(([c, arr]) => `<div class="lib-cat"><span>${U.esc(c)}</span><span>${arr.length}</span></div>${arr.map((p) => `<div class="lib-row" data-code="${p.code}"><div><div class="code">${p.code}</div><div class="ds">${U.esc(p.designation)}</div></div><div class="pr num">${U.eur2(p.pu)}<small>/ ${U.esc(p.unite)} · TVA ${U.tvaLabel(p.tva)}</small></div></div>`).join('')}`).join('') || '<div class="empty">Aucun poste trouvé.</div>';
    };
    paint('');
    $('#lpQ', body).addEventListener('input', (e) => paint(e.target.value));
    $('#lpList', body).addEventListener('click', (e) => { const r = e.target.closest('[data-code]'); if (!r) return; s.close(); setTimeout(() => onPick(Biz.lib(r.dataset.code)), 200); });
  }

  /* ---------------- Mes devis ---------------- */
  function quotesSheet() {
    const all = Store.list('devis').filter((d) => Biz.hasLines(d)).slice().sort((a, b) => (a.dateCreation < b.dateCreation ? 1 : -1));
    const body = U.h(`<div><label class="input-icon">${icon('search', '', 18)}<input class="input" id="qsQ" placeholder="Client, numéro, objet…" autocomplete="off"></label><div class="list mt-12" id="qsList" style="margin-left:-20px;margin-right:-20px"></div></div>`);
    const s = U.openSheet({ title: 'Mes devis', subtitle: all.length + ' devis', icon: 'folder-open', body, wide: true });
    const paint = (q) => {
      q = (q || '').toLowerCase();
      $('#qsList', body).innerHTML = all.filter((d) => !q || (d.numero + ' ' + d.titre + ' ' + Biz.clientName(Biz.client(d.clientId))).toLowerCase().includes(q)).map((d) => { const st = Biz.stage(d.stage); return `<a class="li" href="#/devis/${d.id}"><span class="ico-tile sm" style="background:color-mix(in srgb, ${st.color} 12%, #fff);color:${st.color}">${icon(st.icon, '', 16)}</span><div class="grow"><div class="t ellip">${U.esc(d.titre)}</div><div class="s">${U.esc(d.numero)} · ${U.esc(Biz.clientName(Biz.client(d.clientId)))}</div></div><div class="r"><div class="num b">${U.eur(Biz.devisHT(d))}</div><div class="s">${d.brouillon ? 'Brouillon' : st.label}</div></div></a>`; }).join('') || '<div class="empty">Aucun devis.</div>';
    };
    paint('');
    $('#qsQ', body).addEventListener('input', (e) => paint(e.target.value));
    $('#qsList', body).addEventListener('click', (e) => { if (e.target.closest('a')) s.close(); });
  }

  Pages.devis.lineHTML = lineHTML;
})();
