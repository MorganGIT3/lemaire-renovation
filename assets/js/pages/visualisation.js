/* =====================================================================
   7. Visualisation IA — photo d'une pièce + style → pièce rénovée, curseur avant / après
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;

  /** Curseur avant / après, avec balayage d'introduction */
  function beforeAfter(host, before, after, { intro = true } = {}) {
    host.innerHTML = `<div class="ba" style="--x:50%"><img src="${U.esc(before)}" alt="Avant"><img class="ba-after" src="${U.esc(after)}" alt="Après"><div class="ba-line"></div><div class="ba-knob">${icon('chevrons-left-right', '', 22)}</div><span class="ba-tag l">Avant</span><span class="ba-tag r">${icon('sparkles', '', 12).replace('class="i"', 'class="i" style="display:inline;vertical-align:-1px"')} Après</span></div>`;
    const ba = $('.ba', host);
    let dragging = false, raf = 0;
    const setX = (p) => ba.style.setProperty('--x', U.clamp(p, 0, 100) + '%');
    const fromEvent = (e) => { const r = ba.getBoundingClientRect(); setX(((e.clientX - r.left) / r.width) * 100); };
    ba.addEventListener('pointerdown', (e) => { cancelAnimationFrame(raf); dragging = true; ba.classList.add('dragging'); ba.setPointerCapture(e.pointerId); fromEvent(e); });
    ba.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
    const end = () => { dragging = false; ba.classList.remove('dragging'); };
    ba.addEventListener('pointerup', end); ba.addEventListener('pointercancel', end);
    if (intro && !U.reduced()) {
      const keys = [[0, 100], [900, 8], [1500, 50]]; const t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      const step = (now) => {
        const t = now - t0; let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
        const k = U.clamp((t - ta) / (tb - ta), 0, 1); setX(va + (vb - va) * ease(k));
        if (t < keys[keys.length - 1][0]) raf = requestAnimationFrame(step); else setX(50);
      };
      setX(100); const im = $('img', ba); const go = () => { raf = requestAnimationFrame(step); };
      if (im.complete) setTimeout(go, 250); else im.addEventListener('load', () => setTimeout(go, 150), { once: true });
    }
  }

  Pages.visualisation = {
    title: 'Visualisation IA',
    render(el) {
      let photo = null, style = Settings.get('visStyle', 'moderne'), ctrl = null, tick = null, current = null;
      el.innerHTML = App.hero({
        kicker: `${icon('wand-sparkles', '', 15)}Montre le résultat avant les travaux`,
        title: 'Visualisation IA',
        sub: 'Prends la pièce en photo, choisis un style : l\'IA génère la pièce rénovée, à comparer avec le curseur avant / après.',
      }) + `<div class="page-body"><div class="vis-layout">
        <div class="card rise"><div class="card-body" style="display:flex;flex-direction:column;gap:18px">
          <div><div class="label" style="margin-bottom:10px">1 · La pièce en photo</div><div class="drop-photo" id="vPhoto"></div></div>
          <div><div class="label" style="margin-bottom:10px">2 · Le style</div><div class="style-grid" id="vStyles">${AI.STYLES.map((s) => `<button class="style ${s.id === style ? 'on' : ''}" data-s="${s.id}"><div class="sw">${s.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</div><b>${s.label}</b><span>${s.sub}</span></button>`).join('')}</div></div>
          <label class="field"><span class="label">3 · Une précision ? <span class="muted" style="font-weight:500">(facultatif)</span></span><input class="input" id="vExtra" placeholder="Ex. : garder la fenêtre, douche à l'italienne, carrelage gris clair"></label>
          <button class="btn btn-primary btn-lg btn-block press" id="vGo">${icon('wand-sparkles')}Générer la pièce rénovée</button>
          <div class="xs muted" id="vProv" style="text-align:center;margin-top:-8px"></div>
        </div></div>
        <div class="col" style="gap:16px"><div id="vResult"></div><div id="vHist"></div></div>
      </div></div>`;
      const prov = AI.imageProviderLabel();
      $('#vProv', el).textContent = prov ? 'Génération via ' + prov + ' · 10 à 40 secondes' : '';

      const paintPhoto = () => {
        const host = $('#vPhoto', el);
        host.innerHTML = photo ? `<img src="${photo}" alt="Photo de la pièce"><button class="btn btn-white btn-sm change">${icon('camera')}Changer</button>` : `<span class="ico-tile lg grad">${icon('camera', '', 24)}</span><b>Prendre la pièce en photo</b><span class="small muted">ou choisir une photo existante</span>`;
        host.style.minHeight = photo ? '260px' : '';
      };
      paintPhoto();
      $('#vPhoto', el).addEventListener('click', async () => {
        const files = await U.pickFiles({ capture: true });
        if (!files.length) return;
        try { photo = await U.compressImage(files[0], { max: 1536, quality: 0.86 }); paintPhoto(); U.buzz(8); }
        catch (err) { U.toast('Photo illisible : ' + err.message, { type: 'error' }); }
      });
      $('#vStyles', el).addEventListener('click', (e) => { const b = e.target.closest('.style'); if (!b) return; style = b.dataset.s; Settings.set('visStyle', style); $$('.style', $('#vStyles', el)).forEach((x) => x.classList.toggle('on', x === b)); });

      const res = $('#vResult', el);
      const empty = () => {
        res.innerHTML = AI.can('image') ? `<div class="card rise"><div class="empty" style="padding:48px 22px"><span class="ico-tile grad" style="width:60px;height:60px;border-radius:20px">${icon('wand-sparkles', '', 28)}</span><b>La pièce rénovée apparaîtra ici</b>Avec un curseur pour comparer avant et après.</div></div>` : AI.lockedHTML('image');
      };
      empty();

      const paintHist = () => {
        const list = Store.list('visuels').slice(0, 12);
        $('#vHist', el).innerHTML = list.length ? `<div class="card rise"><div class="card-head"><div class="card-title">${icon('history', '', 18)}Mes visualisations</div><span class="muted small">${list.length}</span></div><div class="card-body"><div class="history noscroll">${list.map((v) => `<button data-v="${v.id}" class="${current && current.id === v.id ? 'on' : ''}" aria-label="${U.esc(v.styleLabel)}"><img alt="" ${U.imgAttr(v.after)}></button>`).join('')}</div></div></div>` : '';
        U.hydrateMedia($('#vHist', el));
      };
      paintHist();
      $('#vHist', el).addEventListener('click', async (e) => { const b = e.target.closest('[data-v]'); if (!b) return; const v = Store.get('visuels', b.dataset.v); if (v) show(v, false); });

      async function show(v, intro) {
        current = v;
        const [before, after] = await Promise.all([U.Media.get(v.before), U.Media.get(v.after)]);
        res.innerHTML = `<div class="card rise" style="overflow:hidden"><div class="gen-head">${intro ? U.checkSVG('sm') : icon('image', '', 18)}<b>${U.esc(v.styleLabel)}</b><span class="muted small">· ${U.fmtDate(v.date)}${v.secs ? ' · ' + U.nf1.format(v.secs) + ' s' : ''}</span><span class="grow"></span><span class="ai-pill">${icon('sparkles', '', 13)}${U.esc(v.provider || 'IA')}</span></div>
          <div style="padding:12px" id="vBA"></div>
          <div class="row wrap" style="padding:0 12px 14px;gap:8px"><button class="btn btn-primary grow" id="vDl">${icon('download')}Télécharger</button><button class="btn btn-outline grow" id="vShare">${icon('share-2')}Partager</button><button class="btn btn-soft grow" id="vSite">${icon('hard-hat')}Ajouter au chantier</button></div></div>`;
        beforeAfter($('#vBA', res), before, after, { intro });
        $('#vDl', res).addEventListener('click', () => U.downloadBlob(U.dataURLtoBlob(after), 'renovation-' + v.style + '.jpg'));
        $('#vShare', res).addEventListener('click', async () => {
          const f = new File([U.dataURLtoBlob(after)], 'renovation-' + v.style + '.jpg', { type: 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Projet de rénovation — ' + v.styleLabel }); } catch (err) { /* annulé */ } }
          else { U.downloadBlob(f, f.name); U.toast('Image téléchargée (partage indisponible ici)'); }
        });
        $('#vSite', res).addEventListener('click', () => siteSheet(v));
        paintHist();
      }

      async function run() {
        if (ctrl) { ctrl.abort(); return; }
        if (!photo) { U.toast('Commence par prendre la pièce en photo', { type: 'warn', icon: 'camera' }); $('#vPhoto', el).classList.add('shake'); setTimeout(() => $('#vPhoto', el).classList.remove('shake'), 500); return; }
        if (!AI.can('image')) { res.innerHTML = AI.lockedHTML('image'); return; }
        const s = AI.STYLES.find((x) => x.id === style) || AI.STYLES[0];
        const btn = $('#vGo', el); btn.innerHTML = `${icon('square')}Arrêter`; btn.classList.replace('btn-primary', 'btn-dark');
        ctrl = new AbortController();
        const t0 = performance.now();
        res.innerHTML = `<div class="card ai-box working" style="overflow:hidden"><div class="vis-working"><img src="${photo}" alt=""><div class="scan"></div><div class="over"><span class="ai-orb sm"></span><div class="grow"><b class="ai-shimmer" style="display:block">Rénovation en style ${U.esc(s.label.toLowerCase())}…</b><span class="xs" style="opacity:.75">${U.esc(AI.imageProviderLabel())} génère la pièce · 10 à 40 s</span></div><span class="timer-pill num" id="vTimer" style="background:rgba(255,255,255,.14)">0,0 s</span></div></div></div>`;
        if (window.innerWidth < 1150) res.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' });
        tick = setInterval(() => { const t = $('#vTimer', res); if (t) t.textContent = U.nf1.format((performance.now() - t0) / 1000) + ' s'; }, 100);
        try {
          let out = await AI.editImage({ image: photo, prompt: AI.visualPrompt(s, $('#vExtra', el).value.trim()), signal: ctrl.signal });
          if (/^https?:/.test(out)) { const r = await fetch(out); out = await U.fileToDataURL(await r.blob()); }
          const after = await U.compressImage(out, { max: 1600, quality: 0.88 });
          const v = { id: U.uid('v'), date: U.todayISO(), style: s.id, styleLabel: 'Style ' + s.label.toLowerCase(), provider: AI.imageProviderLabel(), secs: Math.round((performance.now() - t0) / 100) / 10, before: await U.Media.put(photo), after: await U.Media.put(after) };
          Store.add('visuels', v, true);
          clearInterval(tick);
          show(v, true);
          U.toast('Pièce rénovée en ' + U.nf1.format(v.secs) + ' s — fais glisser le curseur', { type: 'success', icon: 'wand-sparkles' });
        } catch (err) {
          clearInterval(tick);
          if (err.code === 'abort' || err.name === 'AbortError') { empty(); U.toast('Génération arrêtée', { type: 'warn' }); }
          else res.innerHTML = `<div class="notice red rise">${icon('triangle-alert', '', 18)}<span><b>Génération impossible.</b> ${U.esc(err.message)}</span></div>` + (err.code === 'nokey' || err.code === 'auth' ? AI.lockedHTML('image') : '');
        } finally { ctrl = null; const b = $('#vGo', el); if (b) { b.innerHTML = `${icon('wand-sparkles')}Générer la pièce rénovée`; b.classList.replace('btn-dark', 'btn-primary'); } }
      }
      $('#vGo', el).addEventListener('click', run);
      return () => { ctrl && ctrl.abort(); clearInterval(tick); };
    },
  };

  function siteSheet(v) {
    const sites = Biz.activeSites();
    const body = U.h(`<div class="list" style="margin:0 -20px">${sites.map((s) => `<button class="li" data-s="${s.id}"><span class="tsite" style="padding:0;border:0"><span class="ph" ${U.bgAttr(s.photo)}></span></span><div class="grow"><div class="t">${U.esc(Biz.clientShort(Biz.client(s.clientId)))}</div><div class="s">${U.esc(s.titre)}</div></div>${icon('plus', '', 18)}</button>`).join('')}</div>`);
    U.hydrateMedia(body);
    const sh = U.openSheet({ title: 'Ajouter au chantier', subtitle: 'L\'image rejoint les photos « Après » du chantier', icon: 'hard-hat', body });
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; const ch = Biz.chantier(b.dataset.s); ch.photos.apres.unshift(v.after); Store.touch('chantiers', ch.id); sh.close(); U.toast('Visualisation ajoutée au chantier ' + U.esc(Biz.client(ch.clientId).nom), { type: 'success' }); });
  }

  Pages.visualisation.beforeAfter = beforeAfter;
})();
