/* =====================================================================
   7. Visualisation IA — photo d'un terrain ou d'une pièce + projet → rendu réaliste,
   à comparer avec le curseur avant / après
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U, $ = U.$, $$ = U.$$;

  const PROJETS = [
    { id: 'piscine', label: 'Piscine', icon: 'droplets', texte: 'Une piscine rectangulaire avec margelles claires et deux transats' },
    { id: 'terrasse', label: 'Terrasse bois', icon: 'layers', texte: 'Une terrasse en bois exotique avec un salon de jardin' },
    { id: 'pergola', label: 'Pergola', icon: 'sun', texte: 'Une pergola bioclimatique avec éclairage intégré' },
    { id: 'cuisine', label: 'Cuisine d\'été', icon: 'flame', texte: 'Une cuisine d\'été en pierre avec plancha et bar' },
  ];
  const STYLES = [
    { id: 'moderne', label: 'Moderne', colors: ['#E7E5E4', '#0EA5E9', '#1C1917'], prompt: 'modern contemporary style, clean lines, light stone, matte black accents' },
    { id: 'mediterraneen', label: 'Méditerranéen', colors: ['#FBF8F1', '#C96F4A', '#5E9E8D'], prompt: 'Mediterranean style, white lime, terracotta, olive trees' },
    { id: 'naturel', label: 'Naturel', colors: ['#D8C3A5', '#6B8E5A', '#8E7F6F'], prompt: 'natural style, wood, stone and lush plants' },
    { id: 'contemporain', label: 'Contemporain', colors: ['#2F3B4C', '#B8975A', '#E8E1D5'], prompt: 'high-end contemporary style, anthracite and warm wood' },
  ];
  const STEPS = ['Analyse de la photo…', 'Repérage du terrain et de la perspective…', 'Création du projet…', 'Rendu réaliste : matériaux et lumière…'];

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
      const keys = [[0, 100], [1100, 6], [1800, 50]]; const t0 = performance.now();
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

  async function toBlob(src) {
    if (String(src).startsWith('data:')) return U.dataURLtoBlob(src);
    const r = await fetch(src); return r.blob();
  }

  Pages.visualisation = {
    title: 'Visualisation IA',
    render(el) {
      let photo = Settings.get('visPhotoDefault', true) ? Demo.IMAGE_AVANT : null;
      let projet = PROJETS[0], style = STYLES.find((s) => s.id === Settings.get('visStyle2')) || STYLES[0];
      let ctrl = null, tick = null, current = null;
      el.innerHTML = App.hero({
        kicker: `${icon('wand-sparkles', '', 15)}Montre le résultat avant les travaux`,
        title: 'Visualisation IA',
        sub: 'Prends le terrain ou la pièce en photo, décris le projet : l\'IA génère le rendu, à comparer avec le curseur avant / après.',
      }) + `<div class="page-body"><div class="vis-layout">
        <div class="card rise"><div class="card-body" style="display:flex;flex-direction:column;gap:18px">
          <div><div class="label" style="margin-bottom:10px">1 · La photo</div><div class="drop-photo" id="vPhoto"></div></div>
          <div><div class="label" style="margin-bottom:10px">2 · Le projet</div>
            <div class="chips wrap" id="vProjets">${PROJETS.map((p) => `<button class="chip ${p.id === projet.id ? 'on' : ''}" data-p="${p.id}">${icon(p.icon, '', 16)}${p.label}</button>`).join('')}</div>
            <textarea class="textarea mt-12" id="vTexte" rows="2" style="min-height:64px">${U.esc(projet.texte)}</textarea></div>
          <div><div class="label" style="margin-bottom:10px">3 · Le style</div>
            <div class="chips wrap" id="vStyles">${STYLES.map((s) => `<button class="chip ${s.id === style.id ? 'on' : ''}" data-s="${s.id}"><span style="display:inline-flex;gap:2px">${s.colors.map((c) => `<i style="width:9px;height:9px;border-radius:50%;background:${c};display:inline-block;box-shadow:0 0 0 1px rgba(0,0,0,.08)"></i>`).join('')}</span>${s.label}</button>`).join('')}</div></div>
          <button class="btn btn-primary btn-lg btn-block press" id="vGo">${icon('wand-sparkles')}Générer la visualisation</button>
        </div></div>
        <div class="col" style="gap:16px"><div id="vResult"></div><div id="vHist"></div></div>
      </div></div>`;

      const paintPhoto = () => {
        const host = $('#vPhoto', el);
        host.innerHTML = photo ? `<img src="${U.esc(photo)}" alt="Photo"><button class="btn btn-white btn-sm change">${icon('camera')}Changer</button>` : `<span class="ico-tile lg grad">${icon('camera', '', 24)}</span><b>Prendre une photo</b><span class="small muted">ou choisir une photo existante</span>`;
        host.style.minHeight = photo ? '240px' : '';
      };
      paintPhoto();
      $('#vPhoto', el).addEventListener('click', async () => {
        const files = await U.pickFiles({ capture: true });
        if (!files.length) return;
        try { photo = await U.compressImage(files[0], { max: 1536, quality: 0.86 }); paintPhoto(); U.buzz(8); }
        catch (err) { U.toast('Photo illisible : ' + err.message, { type: 'error' }); }
      });
      $('#vProjets', el).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; projet = PROJETS.find((p) => p.id === b.dataset.p); $$('.chip', $('#vProjets', el)).forEach((x) => x.classList.toggle('on', x === b)); $('#vTexte', el).value = projet.texte; });
      $('#vStyles', el).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; style = STYLES.find((s) => s.id === b.dataset.s); Settings.set('visStyle2', style.id); $$('.chip', $('#vStyles', el)).forEach((x) => x.classList.toggle('on', x === b)); });

      const res = $('#vResult', el);
      const empty = () => { res.innerHTML = `<div class="card rise"><div class="empty" style="padding:48px 22px"><span class="ico-tile grad" style="width:60px;height:60px;border-radius:20px">${icon('wand-sparkles', '', 28)}</span><b>Le rendu apparaîtra ici</b>Avec un curseur pour comparer avant et après.</div></div>`; };
      empty();

      const paintHist = () => {
        const list = Store.list('visuels').slice(0, 12);
        $('#vHist', el).innerHTML = list.length ? `<div class="card rise"><div class="card-head"><div class="card-title">${icon('history', '', 18)}Mes visualisations</div><span class="muted small">${list.length}</span></div><div class="card-body"><div class="history noscroll">${list.map((v) => `<button data-v="${v.id}" class="${current && current.id === v.id ? 'on' : ''}" aria-label="${U.esc(v.styleLabel)}"><img alt="" ${U.imgAttr(v.after)}></button>`).join('')}</div></div></div>` : '';
        U.hydrateMedia($('#vHist', el));
      };
      paintHist();
      $('#vHist', el).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; const v = Store.get('visuels', b.dataset.v); if (v) show(v, false); });

      async function show(v, intro) {
        current = v;
        const [before, after] = await Promise.all([U.Media.get(v.before), U.Media.get(v.after)]);
        res.innerHTML = `<div class="card rise" style="overflow:hidden"><div class="gen-head">${intro ? U.checkSVG('sm') : icon('image', '', 18)}<b>${U.esc(v.styleLabel)}</b><span class="muted small">· ${U.fmtDate(v.date)}${v.secs ? ' · ' + U.nf1.format(v.secs) + ' s' : ''}</span><span class="grow"></span><span class="ai-pill">${icon('sparkles', '', 13)}IA</span></div>
          <div style="padding:12px" id="vBA"></div>
          <div class="row wrap" style="padding:0 12px 14px;gap:8px"><button class="btn btn-primary grow" id="vDl">${icon('download')}Télécharger</button><button class="btn btn-outline grow" id="vShare">${icon('share-2')}Partager</button><button class="btn btn-soft grow" id="vSite">${icon('hard-hat')}Ajouter au chantier</button></div></div>`;
        beforeAfter($('#vBA', res), before, after, { intro });
        const fileName = 'visualisation-' + (v.projet || 'projet') + '.jpg';
        $('#vDl', res).addEventListener('click', async () => { try { U.downloadBlob(await toBlob(after), fileName); } catch (err) { window.open(after, '_blank'); } });
        $('#vShare', res).addEventListener('click', async () => {
          try {
            const f = new File([await toBlob(after)], fileName, { type: 'image/jpeg' });
            if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: v.styleLabel }); } catch (err) { /* annulé */ } }
            else { U.downloadBlob(f, f.name); U.toast('Image téléchargée (partage indisponible ici)'); }
          } catch (err) { window.open(after, '_blank'); }
        });
        $('#vSite', res).addEventListener('click', () => siteSheet(v));
        paintHist();
      }

      async function run() {
        if (ctrl) { ctrl.abort(); return; }
        if (!photo) { U.toast('Commence par prendre une photo', { type: 'warn', icon: 'camera' }); $('#vPhoto', el).classList.add('shake'); setTimeout(() => $('#vPhoto', el).classList.remove('shake'), 500); return; }
        const texte = $('#vTexte', el).value.trim() || projet.texte;
        const btn = $('#vGo', el); btn.innerHTML = `${icon('square')}Arrêter`; btn.classList.replace('btn-primary', 'btn-dark');
        ctrl = new AbortController();
        const t0 = performance.now();
        res.innerHTML = `<div class="card ai-box working" style="overflow:hidden"><div class="vis-working"><img src="${U.esc(photo)}" alt=""><div class="scan"></div><div class="over"><span class="ai-orb sm"></span><div class="grow"><b class="ai-shimmer" style="display:block" id="vStep">${STEPS[0]}</b><span class="xs" style="opacity:.75">${U.esc(projet.label)} · style ${U.esc(style.label.toLowerCase())}</span></div><span class="timer-pill num" id="vTimer" style="background:rgba(255,255,255,.14)">0,0 s</span></div></div></div>`;
        if (window.innerWidth < 1280) res.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' });
        let k = 0;
        tick = setInterval(() => {
          const s = (performance.now() - t0) / 1000;
          const t = $('#vTimer', res); if (t) t.textContent = U.nf1.format(s) + ' s';
          const n = Math.min(STEPS.length - 1, Math.floor(s / 2.3));
          if (n !== k) { k = n; const st = $('#vStep', res); if (st) { st.textContent = STEPS[n]; U.animate(st, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); } }
        }, 100);
        try {
          let input = photo;
          if (AI.can('image') !== 'demo' && !String(photo).startsWith('data:')) input = await U.fileToDataURL(await toBlob(photo));
          const prompt = `Edit this photo: ${texte}. Style: ${style.prompt}. Keep exactly the same camera angle, perspective and surroundings (house, fence, trees, sky). Photorealistic, natural daylight, high detail. No text, no watermark.`;
          const out = await AI.editImage({ image: input, prompt, signal: ctrl.signal });
          let afterRef;
          if (String(out).startsWith('data:')) afterRef = await U.Media.put(await U.compressImage(out, { max: 1600, quality: 0.88 }));
          else if (/^https?:/.test(out)) { try { afterRef = await U.Media.put(await U.compressImage(await U.fileToDataURL(await toBlob(out)), { max: 1600, quality: 0.88 })); } catch (err) { afterRef = out; } }
          else afterRef = out;
          const beforeRef = String(photo).startsWith('data:') ? await U.Media.put(photo) : photo;
          const v = { id: U.uid('v'), date: U.todayISO(), projet: projet.id, style: style.id, styleLabel: projet.label + ' · style ' + style.label.toLowerCase(), provider: AI.imageProviderLabel(), secs: Math.round((performance.now() - t0) / 100) / 10, before: beforeRef, after: afterRef };
          Store.add('visuels', v, true);
          clearInterval(tick);
          await show(v, true);
          U.toast('Visualisation prête en ' + U.nf1.format(v.secs) + ' s — fais glisser le curseur', { type: 'success', icon: 'wand-sparkles' });
        } catch (err) {
          clearInterval(tick);
          if (err.code === 'abort' || err.name === 'AbortError') { empty(); U.toast('Génération arrêtée', { type: 'warn' }); }
          else res.innerHTML = `<div class="notice red rise">${icon('triangle-alert', '', 18)}<span><b>Génération impossible.</b> ${U.esc(err.message)}</span></div>`;
        } finally { ctrl = null; const b = $('#vGo', el); if (b) { b.innerHTML = `${icon('wand-sparkles')}Générer la visualisation`; b.classList.replace('btn-dark', 'btn-primary'); } }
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
