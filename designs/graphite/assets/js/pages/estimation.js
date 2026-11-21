/* =====================================================================
   2. Estimation automatique — type, surface, gamme, photos → fourchette poste par poste
   Les montants sont calculés avec la bibliothèque de prix (jamais de prix inventé)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;
  const TYPES = [
    ['Salle de bain', 'bath'], ['Cuisine', 'cooking-pot'], ['Peinture', 'paint-roller'], ['Sols', 'layers'], ['Rénovation complète', 'house'],
    ['Isolation', 'thermometer'], ['Électricité', 'plug-zap'], ['Menuiseries', 'door-open'], ['Plomberie', 'droplets'],
  ];
  const GAMMES = [['Essentielle', 'Bon rapport qualité-prix'], ['Confort', 'Le meilleur compromis'], ['Prestige', 'Matériaux haut de gamme']];
  const round10 = (n) => Math.round(n / 10) * 10;

  Pages.estimation = {
    title: 'Estimation automatique',
    render(el) {
      const st = Object.assign({ type: 'Salle de bain', surface: 6, gamme: 'Confort', notes: '' }, Settings.get('estim') || {});
      let photos = [], ctrl = null, result = null, tick = null;
      el.innerHTML = App.hero({
        kicker: `${icon('calculator', '', 15)}Chiffrage express`,
        title: 'Estimation automatique',
        sub: 'Un type de travaux, une surface, une gamme : l\'IA te donne une fourchette réaliste, poste par poste, calculée avec tes prix.',
      }) + `<div class="page-body"><div class="est-layout">
        <div class="card rise">
          <div class="card-head"><div class="card-title">${icon('ruler', '', 18)}Le chantier</div></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:20px">
            <div><div class="label" style="margin-bottom:10px">Type de travaux</div><div class="tiles" id="eTypes">${TYPES.map(([t, ic]) => `<button class="tile ${t === st.type ? 'on' : ''}" data-t="${t}"><span class="t-ico">${icon(ic, '', 19)}</span><span class="t-label">${t}</span><span class="t-check">${icon('check', '', 13)}</span></button>`).join('')}</div></div>
            <div><div class="row between"><span class="label">Surface</span><span class="surface-val num"><span id="eSurf">${st.surface}</span><small>m²</small></span></div>
              <div class="row mt-8" style="gap:12px"><button class="icon-btn" id="eMinus" style="background:var(--soft)" aria-label="Moins">${icon('minus')}</button><input type="range" class="range" id="eRange" min="2" max="150" step="1" value="${st.surface}" aria-label="Surface en m²"><button class="icon-btn" id="ePlus" style="background:var(--soft)" aria-label="Plus">${icon('plus')}</button></div></div>
            <div><div class="label" style="margin-bottom:10px">Gamme</div><div class="tiles" id="eGamme" style="grid-template-columns:repeat(3,minmax(0,1fr))">${GAMMES.map(([g, s]) => `<button class="tile ${g === st.gamme ? 'on' : ''}" data-g="${g}" style="gap:4px"><span class="t-label">${g}</span><span class="t-sub" style="margin-top:0">${s}</span><span class="t-check">${icon('check', '', 13)}</span></button>`).join('')}</div></div>
            <div><div class="label" style="margin-bottom:10px">Photos <span class="muted" style="font-weight:500">(facultatif — l'IA en tient compte)</span></div><div class="row wrap" id="ePhotos" style="gap:10px"></div></div>
            <label class="field"><span class="label">Précisions <span class="muted" style="font-weight:500">(facultatif)</span></span><textarea class="textarea" id="eNotes" rows="2" placeholder="Ex. : garder la baignoire, logement en étage sans ascenseur…">${U.esc(st.notes)}</textarea></label>
            <button class="btn btn-primary btn-lg btn-block press" id="eGo">${icon('sparkles')}Estimer le prix</button>
          </div>
        </div>
        <div id="eResult"></div>
      </div></div>`;

      const setRange = (v) => { st.surface = U.clamp(Math.round(v), 2, 150); $('#eRange', el).value = st.surface; $('#eRange', el).style.setProperty('--p', ((st.surface - 2) / 148) * 100 + '%'); $('#eSurf', el).textContent = st.surface; Settings.set('estim', st); };
      setRange(st.surface);
      $('#eRange', el).addEventListener('input', (e) => setRange(+e.target.value));
      $('#eMinus', el).addEventListener('click', () => setRange(st.surface - 1));
      $('#ePlus', el).addEventListener('click', () => setRange(st.surface + 1));
      $('#eTypes', el).addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b) return; st.type = b.dataset.t; $$('.tile', $('#eTypes', el)).forEach((x) => x.classList.toggle('on', x === b)); Settings.set('estim', st); });
      $('#eGamme', el).addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b) return; st.gamme = b.dataset.g; $$('.tile', $('#eGamme', el)).forEach((x) => x.classList.toggle('on', x === b)); Settings.set('estim', st); });
      $('#eNotes', el).addEventListener('input', (e) => { st.notes = e.target.value; Settings.set('estim', st); });

      const paintPhotos = () => {
        $('#ePhotos', el).innerHTML = photos.map((p, i) => `<div class="photo" style="width:84px;aspect-ratio:1;cursor:default"><img src="${p}" alt=""><button class="icon-btn sm" data-rm="${i}" style="position:absolute;top:4px;right:4px;background:rgba(255,255,255,.9)" aria-label="Retirer">${icon('x', '', 15)}</button></div>`).join('') + (photos.length < 3 ? `<button class="photo-add" id="eAddPh" style="width:84px;aspect-ratio:1">${icon('camera', '', 22)}<span class="xs">Photo</span></button>` : '');
      };
      paintPhotos();
      $('#ePhotos', el).addEventListener('click', async (e) => {
        const rm = e.target.closest('[data-rm]'); if (rm) { photos.splice(+rm.dataset.rm, 1); paintPhotos(); return; }
        if (!e.target.closest('#eAddPh')) return;
        const files = await U.pickFiles({ capture: true, multiple: true });
        for (const f of files.slice(0, 3 - photos.length)) { try { photos.push(await U.compressImage(f, { max: 1280, quality: 0.8 })); } catch (err) { U.toast('Photo illisible', { type: 'error' }); } }
        paintPhotos();
      });

      const res = $('#eResult', el);
      const empty = () => { res.innerHTML = `<div class="card rise"><div class="range-big"><div class="lbl">Fourchette de prix</div><div class="val muted num">— €<span class="sep">–</span>— €</div><div class="range-viz"><div class="fill" style="--a:30%;--b:70%;opacity:.25"></div></div></div><div class="empty" style="padding-top:6px"><span class="ico-tile grad">${icon('calculator', '', 24)}</span><b>La fourchette s'affichera ici</b>Choisis le type de travaux et la surface, puis « Estimer le prix ».</div></div>`; };
      empty();

      function compute(postes) {
        let min = 0, max = 0, minTTC = 0, maxTTC = 0;
        const rows = postes.map((p) => {
          let a = 0, b = 0, at = 0, bt = 0;
          (p.items || []).forEach((it) => { const l = Biz.lib(it.c); if (!l) return; const qa = Math.max(0, U.parseNum(it.min)), qb = Math.max(qa, U.parseNum(it.max)); a += l.pu * qa; b += l.pu * qb; at += l.pu * qa * (1 + l.tva / 100); bt += l.pu * qb * (1 + l.tva / 100); });
          min += a; max += b; minTTC += at; maxTTC += bt;
          return { nom: p.nom, min: a, max: b, minTTC: at, maxTTC: bt, items: (p.items || []).filter((it) => Biz.lib(it.c)) };
        });
        return { rows, min, max, minTTC, maxTTC };
      }
      function paintWorking(postes, t0) {
        const c = compute(postes);
        const top = Math.max(1, ...c.rows.map((r) => r.maxTTC));
        res.innerHTML = `<div class="card ai-box working">
          <div class="gen-head"><span class="ai-orb sm"></span><b class="ai-shimmer">L'IA chiffre ton chantier…</b><span class="grow"></span><span class="timer-pill num" id="eTimer">${icon('timer', '', 14)}${U.nf1.format((performance.now() - t0) / 1000)} s</span></div>
          <div class="range-big"><div class="lbl">${U.esc(st.type)} · ${st.surface} m² · ${U.esc(st.gamme)}</div><div class="val num">${U.eur(round10(c.minTTC))}<span class="sep">–</span>${U.eur(round10(c.maxTTC))}</div><div class="small muted">TTC, mis à jour poste par poste</div></div>
          <div id="ePostes">${c.rows.map((r, i) => posteHTML(r, top, i === c.rows.length - 1)).join('')}</div>
        </div>`;
      }
      const posteHTML = (r, top, isNew) => `<div class="poste ${isNew ? 'rise' : ''}"><div class="grow"><div class="row between"><b style="font-size:14.5px">${U.esc(r.nom)}</b><span class="amt num">${U.eur(round10(r.minTTC))} – ${U.eur(round10(r.maxTTC))}</span></div><div class="bar"><i style="--w:${(r.maxTTC / top) * 100}%"></i></div><div class="xs muted mt-8">${r.items.map((it) => U.esc(Biz.lib(it.c).designation.split(' (')[0])).slice(0, 4).join(' · ')}${r.items.length > 4 ? ' · …' : ''}</div></div></div>`;
      function paintDone(postes, duree, hyps, secs) {
        const c = compute(postes);
        result = { postes, duree, hyps, c };
        const top = Math.max(1, ...c.rows.map((r) => r.maxTTC));
        const scale = c.maxTTC * 1.25;
        res.innerHTML = `<div class="card">
          <div class="gen-head">${U.checkSVG('sm')}<b>Estimation prête en ${U.nf1.format(secs)} s</b><span class="grow"></span><span class="ai-pill">${icon('sparkles', '', 13)}Prix de ta bibliothèque</span></div>
          <div class="range-big"><div class="lbl">${U.esc(st.type)} · ${st.surface} m² · gamme ${U.esc(st.gamme)}</div>
            <div class="val num"><span data-count="${round10(c.minTTC)}" data-fmt="eur">0 €</span><span class="sep">–</span><span data-count="${round10(c.maxTTC)}" data-fmt="eur" data-delay="200">0 €</span></div>
            <div class="small muted">TTC · soit ${U.eur(round10(c.min))} à ${U.eur(round10(c.max))} HT · environ ${U.eur(round10(((c.minTTC + c.maxTTC) / 2) / st.surface))} TTC / m²</div>
            <div class="range-viz"><div class="fill" style="--a:${(c.minTTC / scale) * 100}%;--b:${(c.maxTTC / scale) * 100}%"></div></div></div>
          ${duree ? `<div style="padding:0 18px 4px"><div class="duration">${icon('timer', '', 20)}<span>Durée estimée : <b>${duree.min} à ${duree.max} jours ouvrés</b></span></div></div>` : ''}
          <div class="card-head" style="padding-top:12px"><div class="card-title">Poste par poste</div></div>
          <div>${c.rows.map((r) => posteHTML(r, top, false)).join('')}</div>
          ${hyps.length ? `<div style="padding:4px 18px 4px"><div class="missing-box" style="background:var(--violet-50);border-color:var(--violet-100)"><h4 style="color:var(--violet-700)">${icon('info', '', 17)}Hypothèses retenues</h4><ul>${hyps.map((h) => `<li style="color:var(--violet-800)">${U.esc(h)}</li>`).join('')}</ul></div></div>` : ''}
          <div class="row wrap" style="padding:16px 18px 18px;gap:10px"><button class="btn btn-primary btn-lg grow press" id="eToQuote">${icon('file-text')}Transformer en devis</button><button class="btn btn-outline btn-lg" id="eAgain">${icon('rotate-ccw')}Refaire</button></div>
        </div>`;
        U.animateNumbers(res);
        $('#eToQuote', res).addEventListener('click', toQuote);
        $('#eAgain', res).addEventListener('click', run);
      }

      async function run() {
        if (ctrl) { ctrl.abort(); return; }
        if (!AI.can('text')) { res.innerHTML = AI.lockedHTML('text'); return; }
        const btn = $('#eGo', el); btn.innerHTML = `${icon('square')}Arrêter`; btn.classList.replace('btn-primary', 'btn-dark');
        ctrl = new AbortController();
        const postes = []; const hyps = []; let duree = null;
        const t0 = performance.now();
        paintWorking(postes, t0);
        if (window.innerWidth < 1150) res.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' });
        tick = setInterval(() => { const t = $('#eTimer', res); if (t) t.innerHTML = `${icon('timer', '', 14)}${U.nf1.format((performance.now() - t0) / 1000)} s`; }, 100);
        const parser = AI.jsonLines((o) => {
          if (o.t === 'poste' && Array.isArray(o.items)) { postes.push({ nom: String(o.nom || 'Poste'), items: o.items }); paintWorking(postes, t0); U.buzz(4); }
          else if (o.t === 'duree') duree = { min: U.parseNum(o.min), max: U.parseNum(o.max) };
          else if (o.t === 'hyp' && o.v) hyps.push(String(o.v));
        });
        try {
          await AI.stream(AI.PROMPTS.estimation({ type: st.type, surface: st.surface, gamme: st.gamme, notes: st.notes, photos }), { signal: ctrl.signal, onText: (d) => parser.push(d), onReset: () => { parser.reset(); postes.length = 0; hyps.length = 0; } });
          parser.end();
          if (!postes.length) throw new AI.AIError('L\'IA n\'a renvoyé aucun poste. Réessaie en ajoutant une précision.');
          clearInterval(tick);
          paintDone(postes, duree, hyps, Math.round((performance.now() - t0) / 100) / 10);
          U.toast('Estimation prête', { type: 'success', icon: 'calculator' });
        } catch (err) {
          clearInterval(tick);
          if (err.code === 'abort') { empty(); U.toast('Estimation arrêtée', { type: 'warn' }); }
          else res.innerHTML = `<div class="notice red rise">${icon('triangle-alert', '', 18)}<span><b>Estimation impossible.</b> ${U.esc(err.message)}</span></div>` + (err.code === 'nokey' || err.code === 'auth' ? AI.lockedHTML('text') : '');
        } finally { ctrl = null; const b = $('#eGo', el); if (b) { b.innerHTML = `${icon('sparkles')}Estimer le prix`; b.classList.replace('btn-dark', 'btn-primary'); } }
      }
      $('#eGo', el).addEventListener('click', run);

      function toQuote() {
        if (!result) return;
        const lignes = [];
        result.c.rows.forEach((r) => {
          lignes.push({ id: U.uid('l'), type: 'lot', designation: r.nom });
          r.items.forEach((it) => { const l = Biz.lib(it.c); const q = Math.round(((U.parseNum(it.min) + U.parseNum(it.max)) / 2) * 2) / 2; lignes.push({ id: U.uid('l'), type: 'ligne', code: l.code, designation: l.designation, precision: '', unite: l.unite, qte: q || 1, pu: l.pu, tva: l.tva }); });
        });
        const d = { id: U.uid('d'), numero: Biz.nextNumero(), clientId: '', titre: st.type + ' — ' + st.surface + ' m² (gamme ' + st.gamme + ')', stage: 'nouveau', brouillon: true, lignes, notesIA: result.hyps.slice(), duree: result.duree ? result.duree.min + ' à ' + result.duree.max + ' jours ouvrés' : '', dateCreation: U.todayISO(), dateEnvoi: null, dateRelance: null, dateSignature: null, estimation: null, acompte: Store.data.entreprise.mentions.acomptePct || 30, archive: false, source: `Estimation : ${st.type}, ${st.surface} m², gamme ${st.gamme}.${st.notes ? ' ' + st.notes : ''}` };
        Store.add('devis', d, true);
        U.toast('Devis créé à partir de l\'estimation — choisis le client', { type: 'success', icon: 'file-text' });
        App.go('/devis/' + d.id);
      }
      return () => { ctrl && ctrl.abort(); clearInterval(tick); };
    },
  };
})();
