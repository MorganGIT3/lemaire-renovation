/* =====================================================================
   Connecteur IA — jamais de faux résultat
   - Mode « serveur » : Edge Function Supabase (clés dans les secrets, PIN obligatoire)
   - Mode « appareil » : clé saisie dans les Réglages, gardée dans ce navigateur uniquement
   Claude : claude-sonnet-5-5 (devis, estimation, factures) · claude-haiku-5-5 (messages courts)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const MODELS = { smart: 'claude-sonnet-5-5', fast: 'claude-haiku-5-5' };
  const SDK_URLS = ['https://esm.sh/@anthropic-ai/sdk@1.4.0', 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.4.0/+esm'];
  const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

  class AIError extends Error { constructor(msg, status, code) { super(msg); this.status = status; this.code = code; } }

  let sdkPromise = null;
  async function loadSDK() {
    if (!sdkPromise) sdkPromise = (async () => {
      let lastErr;
      for (const url of SDK_URLS) { try { const m = await import(url); return m.default || m.Anthropic; } catch (e) { lastErr = e; } }
      sdkPromise = null;
      throw new AIError('Impossible de charger le kit Anthropic (connexion internet ?)', 0, 'sdk');
    })();
    return sdkPromise;
  }

  function friendly(err, provider = 'Anthropic') {
    if (err instanceof AIError) return err;
    if (err && err.name === 'AbortError') return new AIError('Opération annulée', 0, 'abort');
    const st = err && (err.status || (err.error && err.error.status));
    if (st === 401 || st === 403) return new AIError('Clé ' + provider + ' refusée : vérifie-la dans les Réglages.', st, 'auth');
    if (st === 429) return new AIError('Trop de demandes en même temps. Réessaie dans quelques secondes.', st, 'rate');
    if (st === 529 || st === 503) return new AIError('Le service IA est surchargé. Réessaie dans un instant.', st, 'overloaded');
    if (st === 400) return new AIError('Demande refusée par ' + provider + ' : ' + ((err && err.message) || '').slice(0, 180), st, 'bad');
    if (!st && err && /fetch|network|Failed/i.test(String(err.message))) return new AIError('Connexion impossible. Vérifie ta connexion internet.', 0, 'network');
    return new AIError((err && err.message) || 'Erreur inattendue', st || 0);
  }

  /* ---------- Lecture d'un flux SSE (mode serveur) ---------- */
  async function readSSE(res, onEvent) {
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const data = chunk.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
        if (data && data !== '[DONE]') { let ev; try { ev = JSON.parse(data); } catch (e) { continue; } onEvent(ev); }
      }
    }
  }
  function handleEvent(ev, st) {
    if (!ev || !ev.type) return;
    if (ev.type === 'content_block_start' && ev.content_block && ev.content_block.type === 'fallback') { st.text = ''; st.fallback = true; st.onReset && st.onReset(); return; }
    if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') { st.text += ev.delta.text; st.onText && st.onText(ev.delta.text, st.text); return; }
    if (ev.type === 'message_delta' && ev.delta) { if (ev.delta.stop_reason) st.stopReason = ev.delta.stop_reason; return; }
    if (ev.type === 'error') throw new AIError((ev.error && ev.error.message) || 'Erreur pendant la génération', (ev.error && ev.error.status) || 500, ev.error && ev.error.type);
  }

  /** Paramètres de requête (identiques en mode serveur et appareil) */
  function buildParams(req) {
    const model = MODELS[req.model] || MODELS.smart;
    const p = { model, max_tokens: req.maxTokens || 4000, system: req.system, messages: req.messages };
    if (model === MODELS.smart) { p.thinking = { type: 'between_tools' }; p.output_config = { effort: req.effort || 'medium' }; }
    else { p.thinking = { type: 'disabled' }; p.output_config = { effort: req.effort || 'low' }; }
    return p;
  }

  /** Parseur de lignes JSON en flux (une ligne = un objet) */
  function jsonLines(onObj) {
    let buf = '';
    const parse = (line) => {
      line = line.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim();
      if (!line) return;
      if (!line.startsWith('{')) { const m = line.match(/\{.*\}/); if (!m) return; line = m[0]; }
      try { onObj(JSON.parse(line)); } catch (e) { /* ligne incomplète ou invalide : ignorée */ }
    };
    return {
      push(delta) { buf += delta; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); parse(l); } },
      end() { if (buf.trim()) parse(buf); buf = ''; },
      reset() { buf = ''; },
    };
  }

  /* ---------- Mode démo : écriture en direct d'un résultat préparé ---------- */
  function demoWait(ms, signal) {
    return new Promise((res, rej) => {
      if (signal && signal.aborted) return rej(new AIError('Opération annulée', 0, 'abort'));
      const t = setTimeout(res, ms);
      if (signal) signal.addEventListener('abort', () => { clearTimeout(t); rej(new AIError('Opération annulée', 0, 'abort')); }, { once: true });
    });
  }
  async function demoStream(req, h = {}) {
    const text = typeof req.demo === 'function' ? req.demo() : '';
    const p = Object.assign({ first: 900, chunk: 8, delay: 26, jitter: 26, linePause: 0 }, req.pace || {});
    const st = { text: '', stopReason: 'end_turn' };
    await demoWait(p.first + Math.random() * 450, h.signal);
    let i = 0;
    while (i < text.length) {
      const n = Math.max(1, Math.round(p.chunk * (0.6 + Math.random() * 0.9)));
      const piece = text.slice(i, i + n); i += n;
      st.text += piece; h.onText && h.onText(piece, st.text);
      await demoWait(p.delay + Math.random() * p.jitter + (p.linePause && piece.includes('\n') ? Math.random() * p.linePause : 0), h.signal);
    }
    return st;
  }

  const AI = {
    MODELS, AIError, jsonLines,
    status: { server: null, error: null, checkedAt: 0 },
    apiUrl() { return String(Settings.get('apiUrl') || (window.LEMAIRE_CONFIG || {}).apiUrl || '').trim().replace(/\/+$/, ''); },
    serverConfigured() { return /^https?:\/\//.test(this.apiUrl()); },
    pin() { return Settings.get('pin') || ''; },
    keys() { return { anthropic: Settings.get('kAnthropic') || '', openai: Settings.get('kOpenAI') || '', gemini: Settings.get('kGemini') || '' }; },

    async serverFetch(route, body, opts = {}) {
      if (!this.serverConfigured()) throw new AIError('Serveur non configuré', 0, 'noserver');
      let res;
      try {
        res = await fetch(this.apiUrl() + '/' + route, { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-pin': opts.pin != null ? opts.pin : this.pin() }, body: JSON.stringify(body || {}), signal: opts.signal });
      } catch (e) { throw friendly(e, 'serveur'); }
      if (!res.ok) {
        let j = {}; try { j = await res.json(); } catch (e) { /* ignore */ }
        if (res.status === 401 && j.code === 'pin') throw new AIError('Code PIN refusé.', 401, 'pin');
        throw new AIError(j.error || 'Erreur du serveur (' + res.status + ')', res.status, j.code);
      }
      return res;
    },
    async serverJSON(route, body, opts) { const r = await this.serverFetch(route, body, opts); return r.json(); },

    /** Vérifie le serveur (et le PIN) — renvoie les capacités disponibles */
    async checkServer(pin) {
      const r = await this.serverJSON('status', {}, { pin });
      this.status.server = r; this.status.error = null; this.status.checkedAt = Date.now();
      U.bus.emit('ai-status');
      return r;
    },
    async refresh() {
      if (!this.serverConfigured() || !this.pin()) { this.status.server = null; U.bus.emit('ai-status'); return null; }
      try { return await this.checkServer(this.pin()); }
      catch (e) { this.status.server = null; this.status.error = e.message; U.bus.emit('ai-status'); return null; }
    },

    /** Capacité disponible : 'server' | 'direct' | null */
    can(cap) {
      const s = this.status.server; const k = this.keys();
      if (cap === 'text') return s && s.text ? 'server' : k.anthropic ? 'direct' : 'demo';
      if (cap === 'image') {
        if (s && s.image) return 'server';
        const pref = Settings.get('imgProvider', 'auto');
        if (k.gemini && (pref === 'auto' || pref === 'gemini')) return 'direct';
        if (k.openai && (pref === 'auto' || pref === 'openai')) return 'direct';
        return 'demo';
      }
      if (cap === 'sms') return s && s.sms ? 'server' : 'demo';
      return null;
    },
    imageProviderLabel() {
      const s = this.status.server;
      if (s && s.image) return { openai: 'OpenAI', gemini: 'Gemini', replicate: 'Replicate' }[s.image] || s.image;
      const k = this.keys(); const pref = Settings.get('imgProvider', 'auto');
      if (k.gemini && (pref === 'auto' || pref === 'gemini')) return 'Gemini';
      if (k.openai) return 'OpenAI';
      return '';
    },
    missing(cap) {
      if (cap === 'image') return { title: 'Ajoute ta clé OpenAI, Gemini ou Replicate pour activer', text: 'La visualisation génère la pièce rénovée à partir de ta photo. Mets OPENAI_API_KEY, GEMINI_API_KEY ou REPLICATE_API_TOKEN dans les secrets Supabase, ou colle une clé OpenAI / Gemini dans les Réglages.', keys: ['OPENAI_API_KEY', 'GEMINI_API_KEY', 'REPLICATE_API_TOKEN'] };
      if (cap === 'sms') return { title: 'Ajoute ta clé Brevo ou Twilio pour envoyer de vrais SMS', text: 'Sans clé SMS, le message part par WhatsApp, déjà rédigé.', keys: ['BREVO_API_KEY', 'TWILIO_ACCOUNT_SID'] };
      return { title: 'Ajoute ta clé Anthropic pour activer', text: 'L\'IA rédige les devis, les estimations, lit les factures et écrit les messages. Mets ANTHROPIC_API_KEY dans les secrets Supabase (recommandé), ou colle ta clé dans Réglages → Connexion IA.', keys: ['ANTHROPIC_API_KEY'] };
    },
    lockedHTML(cap, extra = '') {
      const m = this.missing(cap);
      return `<div class="locked rise"><span class="ico-tile grad">${icon(cap === 'image' ? 'image' : cap === 'sms' ? 'message-circle' : 'key-round', '', 24)}</span><h3>${m.title}</h3><p>${m.text}</p><div class="keys">${m.keys.map((k) => `<span class="kbd">${k}</span>`).join('')}</div><a class="btn btn-primary" href="#/plus/reglages">${icon('settings')}Ouvrir les réglages</a>${extra}</div>`;
    },

    /** Génération de texte en streaming. handlers : { onText(delta, full), onReset(), signal } */
    async stream(req, handlers = {}) {
      const mode = this.can('text');
      if (!mode) throw new AIError(this.missing('text').title, 0, 'nokey');
      if (mode === 'demo') return demoStream(req, handlers);
      const params = buildParams(req);
      const st = { text: '', stopReason: null, onText: handlers.onText, onReset: handlers.onReset };
      try {
        if (mode === 'server') {
          const res = await this.serverFetch('ai', params, { signal: handlers.signal });
          await readSSE(res, (ev) => handleEvent(ev, st));
        } else {
          const Anthropic = await loadSDK();
          const client = new Anthropic({ apiKey: this.keys().anthropic, dangerouslyAllowBrowser: true, maxRetries: 1 });
          const stream = params.model === MODELS.smart
            ? client.beta.messages.stream(Object.assign({}, params, { betas: [FALLBACK_BETA], fallbacks: 'default' }), { signal: handlers.signal })
            : client.messages.stream(params, { signal: handlers.signal });
          for await (const ev of stream) handleEvent(ev, st);
        }
      } catch (e) { throw friendly(e); }
      if (st.stopReason === 'refusal') throw new AIError('L\'IA n\'a pas pu traiter cette demande. Reformule-la autrement.', 200, 'refusal');
      return st;
    },

    /** Retouche d'image (visualisation) — renvoie une data URL */
    async editImage({ image, prompt, signal }) {
      const mode = this.can('image');
      if (!mode) throw new AIError(this.missing('image').title, 0, 'nokey');
      if (mode === 'demo') { await demoWait(8200 + Math.random() * 1400, signal); return Demo.IMAGE_APRES; }
      if (mode === 'server') {
        const r = await this.serverJSON('image', { image, prompt }, { signal });
        if (!r || !r.image) throw new AIError('Aucune image reçue du serveur.', 500);
        return r.image;
      }
      const k = this.keys(); const pref = Settings.get('imgProvider', 'auto');
      if (k.gemini && (pref === 'auto' || pref === 'gemini')) return geminiEdit(k.gemini, image, prompt, signal);
      return openaiEdit(k.openai, image, prompt, signal);
    },

    /** Précharge le kit Anthropic (mode « clé sur cet appareil ») pour que la 1re génération démarre vite */
    warmup() { if (this.can('text') === 'direct') loadSDK().catch(() => {}); },

    /** Envoi d'un vrai SMS (serveur uniquement : Brevo ou Twilio) */
    async sms(to, text) {
      if (this.can('sms') === 'demo') { await demoWait(850 + Math.random() * 500); return { ok: true, provider: 'demo' }; }
      return this.serverJSON('sms', { to: U.phoneE164(to), text });
    },
  };

  async function geminiEdit(key, image, prompt, signal) {
    const p = U.dataURLparts(image);
    const model = Settings.get('geminiModel') || 'gemini-3.1-flash-image';
    let res, j;
    try {
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }, { inline_data: { mime_type: p.mime, data: p.data } }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
      });
      j = await res.json();
    } catch (e) { throw friendly(e, 'Gemini'); }
    if (!res.ok) throw friendly({ status: res.status, message: (j.error && j.error.message) || 'Erreur Gemini' }, 'Gemini');
    const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    const img = parts.find((x) => x.inlineData || x.inline_data);
    if (!img) { const txt = parts.map((x) => x.text).filter(Boolean).join(' '); throw new AIError('Gemini n\'a pas renvoyé d\'image' + (txt ? ' : ' + txt.slice(0, 160) : '.'), 500); }
    const d = img.inlineData || img.inline_data;
    return 'data:' + (d.mimeType || d.mime_type || 'image/png') + ';base64,' + d.data;
  }
  async function openaiEdit(key, image, prompt, signal) {
    const fd = new FormData();
    fd.append('model', Settings.get('openaiModel') || 'gpt-image-2');
    fd.append('image', U.dataURLtoBlob(image), 'piece.jpg');
    fd.append('prompt', prompt);
    let res, j;
    try { res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', signal, headers: { Authorization: 'Bearer ' + key }, body: fd }); j = await res.json(); }
    catch (e) { throw friendly(e, 'OpenAI'); }
    if (!res.ok) throw friendly({ status: res.status, message: (j.error && j.error.message) || 'Erreur OpenAI' }, 'OpenAI');
    const it = j.data && j.data[0];
    if (it && it.b64_json) return 'data:image/png;base64,' + it.b64_json;
    if (it && it.url) return it.url;
    throw new AIError('OpenAI n\'a pas renvoyé d\'image.', 500);
  }

  /* =====================================================================
     Prompts métier
     ===================================================================== */
  function libraryText() {
    const rows = Store.list('prix').map((p) => `${p.code} | ${p.designation} | ${p.unite} | ${String(p.pu).replace('.', ',')} € | ${String(p.tva).replace('.', ',')} %`);
    return 'BIBLIOTHÈQUE DE PRIX DE LEMAIRE RÉNOVATION (prix unitaires HT)\nCODE | désignation | unité | PU HT | TVA par défaut\n' + rows.join('\n');
  }
  const COMPANY = 'Lemaire Rénovation est une entreprise de rénovation de maisons et d\'appartements de la région lyonnaise (patron : Thomas Lemaire, 6 compagnons : maçon chef d\'équipe, plombier-chauffagiste, électricien, peintre, menuisier-poseur, carreleur-plaquiste).';

  const PROMPTS = {
    devis(ctx) {
      const rules = `${COMPANY}
Tu es son métreur-chiffreur. Tu transformes la description d'un chantier — souvent dictée à l'oral, avec des hésitations et des approximations — en lignes de devis précises, prêtes à être relues par Thomas puis envoyées au client.

Règles de chiffrage
1. Tu ne donnes jamais de prix. Chaque ligne chiffrée référence le code d'un poste de la BIBLIOTHÈQUE DE PRIX : l'application reprend automatiquement le prix unitaire de la bibliothèque.
2. Si un travail nécessaire n'existe pas dans la bibliothèque, écris une ligne avec "c": null, une désignation claire et son unité : elle sera signalée « prix à compléter ». N'invente jamais de code.
3. Quantités : déduis-les de la description. Hauteur sous plafond 2,50 m par défaut ; faïence de douche sur 2,20 m de haut ; surface des murs ≈ périmètre × hauteur − ouvertures ; ajoute environ 10 % de chute sur les fournitures de carrelage, de faïence et de parquet. Arrondis à 0,5 près pour les m² et les ml.
4. N'oublie pas les postes que le client oublie toujours : protection du chantier, dépose, évacuation des gravats, étanchéité sous carrelage en pièce humide, raccordements, finitions, nettoyage de fin de chantier.
5. Gamme : entrée de gamme / standard → Essentielle ; bonne qualité / milieu de gamme → Confort ; haut de gamme / luxe → Prestige. Sans précision : Confort.
6. TVA par ligne : 10 % pour les travaux d'amélioration et d'entretien d'un logement de plus de 2 ans (cas par défaut) ; 5,5 % pour la rénovation énergétique (isolation, menuiseries isolantes, pompe à chaleur, VMC…) et les travaux qui y sont directement liés ; 20 % pour un logement de moins de 2 ans, un local professionnel, une étude ou une fourniture sans pose. Reprends le taux de la bibliothèque sauf si la situation du client impose un autre taux.
7. Regroupe les lignes en lots, dans l'ordre logique du chantier (préparation → réseaux → cloisons → revêtements → équipements → finitions).

Format de réponse — strict
Réponds uniquement avec des lignes JSON, une par ligne, sans texte autour et sans balises de code, dans cet ordre :
{"t":"titre","v":"<objet du devis, 4 à 9 mots>"}
{"t":"lot","v":"<nom du lot>"}
{"t":"l","c":"<CODE>","q":<quantité>,"tva":<5.5|10|20>,"p":"<précision courte facultative>"}
{"t":"l","c":null,"d":"<désignation>","u":"<unité>","q":<quantité>,"tva":<5.5|10|20>}
{"t":"note","v":"<information manquante, hypothèse retenue ou point à vérifier sur place>"}
{"t":"duree","v":"<durée estimée des travaux, ex. : 8 à 10 jours ouvrés>"}
Commence par le titre, puis les lots et leurs lignes, puis 2 à 5 notes, puis la durée. Les notes s'adressent à Thomas : courtes, concrètes, en français.`;
      return {
        model: 'smart', maxTokens: 6000, effort: 'high',
        demo: () => Demo.devis(ctx), pace: { first: 1150, chunk: 9, delay: 26, jitter: 30, linePause: 120 },
        system: [{ type: 'text', text: rules }, { type: 'text', text: libraryText(), cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: `Client : ${ctx.client}\nAdresse du chantier : ${ctx.adresse || 'non précisée'}\nLogement de plus de 2 ans, sauf mention contraire dans la description.\n\nDescription du chantier :\n« ${ctx.texte} »` }],
      };
    },
    estimation(ctx) {
      const rules = `${COMPANY}
Tu es son estimateur. À partir d'un type de travaux, d'une surface, d'une gamme et éventuellement de photos, tu prépares une fourchette de prix réaliste, poste par poste, et une durée.

Règles
1. Tu ne donnes jamais de prix : tu choisis des postes de la BIBLIOTHÈQUE DE PRIX (par leur code) avec une quantité minimum et une quantité maximum. L'application calcule les montants avec les prix de la bibliothèque.
2. La fourchette traduit l'incertitude réelle (état des supports, options probables, métrés à confirmer) : quantités minimum et maximum réalistes, sans écart absurde.
3. Respecte la gamme demandée pour les fournitures (Essentielle, Confort ou Prestige) quand la bibliothèque propose plusieurs gammes.
4. Inclus les postes indispensables : protection, dépose, évacuation des gravats, finitions, nettoyage.
5. Si des photos sont fournies, utilise-les (état, contraintes, éléments à déposer) et dis en une hypothèse ce qu'elles t'ont appris.

Format de réponse — strict
Uniquement des lignes JSON, une par ligne, sans texte autour :
{"t":"poste","nom":"<nom du poste de travaux>","items":[{"c":"<CODE>","min":<qté>,"max":<qté>}]}
(3 à 7 postes, dans l'ordre du chantier)
{"t":"duree","min":<jours ouvrés>,"max":<jours ouvrés>}
{"t":"hyp","v":"<hypothèse retenue ou point à vérifier lors de la visite>"}
(2 à 4 hypothèses)`;
      const content = [];
      (ctx.photos || []).forEach((ph) => { const p = U.dataURLparts(ph); if (p) content.push({ type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } }); });
      content.push({ type: 'text', text: `Type de travaux : ${ctx.type}\nSurface : ${ctx.surface} m²\nGamme : ${ctx.gamme}\n${ctx.notes ? 'Précisions du client : ' + ctx.notes + '\n' : ''}${content.length ? 'Photos de la pièce jointes ci-dessus.' : 'Pas de photo.'}` });
      return { model: 'smart', maxTokens: 3000, effort: 'medium', demo: () => Demo.estimation(ctx), pace: { first: 1000, chunk: 10, delay: 28, jitter: 30, linePause: 220 }, system: [{ type: 'text', text: rules }, { type: 'text', text: libraryText(), cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content }] };
    },
    facture(ctx) {
      const rules = `Tu saisis les factures des fournisseurs du bâtiment pour Lemaire Rénovation (rénovation, région lyonnaise).
Lis tout ce qui figure sur la facture (photo ou PDF). Recopie les montants exactement comme ils sont écrits : ne recalcule pas, n'arrondis pas, n'invente rien. Si une valeur est illisible ou absente, mets null.
Range ensuite la facture dans le bon chantier parmi la liste fournie : appuie-toi sur une référence chantier, un nom de client, une adresse de livraison, ou à défaut sur la nature des fournitures et la date. Si aucun chantier ne correspond, mets "id": null.

Format de réponse — strict
Uniquement des lignes JSON, une par ligne, sans texte autour, dans cet ordre :
{"t":"entete","fournisseur":"<nom>","numero":"<n° de facture>","date":"AAAA-MM-JJ","echeance":"AAAA-MM-JJ ou null"}
{"t":"l","d":"<désignation>","q":<quantité>,"u":"<unité>","pu":<prix unitaire HT>,"tva":<taux en %>,"total":<total HT de la ligne>}
(une ligne "l" par article, dans l'ordre de la facture)
{"t":"totaux","ht":<total HT>,"tva":<montant de TVA>,"ttc":<total TTC>}
{"t":"chantier","id":"<identifiant du chantier ou null>","raison":"<pourquoi, en une phrase>"}`;
      const p = U.dataURLparts(ctx.file);
      const block = p.mime === 'application/pdf'
        ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: p.data } }
        : { type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } };
      return { model: 'smart', maxTokens: 4000, effort: 'medium', demo: () => Demo.facture(ctx), pace: { first: 1700, chunk: 9, delay: 28, jitter: 30, linePause: 260 }, system: rules, messages: [{ role: 'user', content: [block, { type: 'text', text: `Date du jour : ${U.todayISO()}\nChantiers ouverts :\n${ctx.chantiers}\n\nSaisis cette facture.` }] }] };
    },
    messageOuvrier(ctx, data) {
      const ent = Store.data.entreprise;
      const rules = `Tu écris, au nom de ${ent.prenomPatron || 'Thomas'}, patron de ${ent.nom}, le SMS envoyé à un compagnon pour l'affecter à un chantier.
Style : tutoiement, direct et chaleureux, comme un patron qui écrit vite et clairement. 2 à 3 phrases, 300 caractères maximum. Pas de formule de politesse, pas de hashtag, un emoji au plus.
Contenu : quand (jour et heure de début), où (nom du client + adresse courte), ce qu'il y a à faire ce jour-là, et le matériel ou l'outil à prendre quand c'est utile. Ajoute l'info d'accès si elle compte (code, clés).
Termine par « ${ent.prenomPatron || 'Thomas'} ».
Réponds uniquement avec le texte du SMS.`;
      return { model: 'fast', maxTokens: 400, effort: 'low', demo: () => Demo.messageOuvrier(data), pace: { first: 650, chunk: 3, delay: 16, jitter: 22 }, system: rules, messages: [{ role: 'user', content: ctx }] };
    },
    relance(ctx, canal, data) {
      const ent = Store.data.entreprise;
      const rules = `Tu rédiges, au nom de ${ent.patron} (${ent.nom}, ${ent.tel}), la relance d'un devis resté sans réponse.
Objectif : obtenir une réponse sans jamais mettre la pression. Ton chaleureux, professionnel et humain, vouvoiement.
Personnalise avec un détail concret du projet ou de l'historique des échanges.
Propose une aide concrète : répondre aux questions, ajuster une option ou la gamme, repasser voir le chantier.
Pas de fausse urgence, pas de remise inventée, pas de prix modifié.
${canal === 'email' ? `Canal : e-mail. Première ligne « Objet : … », puis un message de 5 à 8 lignes, signé « ${ent.patron} — ${ent.nom} — ${ent.tel} ».` : `Canal : SMS. 3 phrases maximum, 420 caractères maximum, signé « ${ent.prenomPatron || ent.patron} – ${ent.nom} ».`}
Réponds uniquement avec le message.`;
      return { model: 'fast', maxTokens: 700, effort: 'low', demo: () => Demo.relance(data, canal), pace: { first: 700, chunk: 4, delay: 14, jitter: 18 }, system: rules, messages: [{ role: 'user', content: ctx }] };
    },
  };

  /* Styles de visualisation (prompt interne en anglais pour les modèles d'image) */
  const STYLES = [
    { id: 'moderne', label: 'Moderne', sub: 'Lignes nettes, gris clair, noir mat', colors: ['#E7E5E4', '#A8A29E', '#1C1917', '#F5F5F4'], prompt: 'modern contemporary style: clean lines, large-format light grey porcelain tiles, matte black fixtures, frameless glass, floating furniture, hidden warm LED strips' },
    { id: 'scandinave', label: 'Scandinave', sub: 'Bois clair, blanc, douceur', colors: ['#F8F5EF', '#E3D5C1', '#C8A97E', '#9CAF88'], prompt: 'Scandinavian style: white walls, light oak wood, soft natural textiles, pale grey accents, plants, cosy and bright minimalism' },
    { id: 'industriel', label: 'Industriel', sub: 'Métal noir, béton, brique', colors: ['#2B2B2B', '#7A7A7A', '#A0522D', '#C9B79C'], prompt: 'industrial loft style: black steel frames, concrete-effect surfaces, exposed brick, dark wood, vintage Edison bulb lighting' },
    { id: 'japandi', label: 'Japandi', sub: 'Minimalisme chaleureux', colors: ['#EFE7DA', '#D8C3A5', '#8E7F6F', '#3F3A36'], prompt: 'Japandi style: warm minimalism, light natural wood, beige and sand tones, linen, low furniture, paper lamps, calm and uncluttered' },
    { id: 'classique', label: 'Classique chic', sub: 'Moulures, marbre, laiton', colors: ['#FAF7F2', '#E9E2D6', '#C8A96A', '#2F3B4C'], prompt: 'elegant Parisian classic style: wall mouldings, white marble, brushed brass fixtures, cream and white palette, refined details' },
    { id: 'boheme', label: 'Bohème', sub: 'Terracotta, rotin, plantes', colors: ['#E9D8C4', '#C96F4A', '#8C5A3C', '#6B8E5A'], prompt: 'bohemian style: terracotta and warm earthy tones, rattan, woven textures, patterned cement tiles, lots of plants' },
    { id: 'mediterraneen', label: 'Méditerranéen', sub: 'Chaux, zellige, pierre', colors: ['#FBF8F1', '#DCCFB8', '#3E7CB1', '#5E9E8D'], prompt: 'Mediterranean style: white lime plaster, glossy zellige tiles in blue and green, natural stone, soft arches, sunny atmosphere' },
    { id: 'luxe', label: 'Luxe sombre', sub: 'Vert profond, marbre, doré', colors: ['#1F2D2A', '#2F4F4F', '#E8E1D5', '#B8975A'], prompt: 'dark luxury style: deep green or charcoal walls, veined marble, brushed gold fixtures, dramatic warm lighting, hotel-like finish' },
  ];
  function visualPrompt(style, extra) {
    return `Renovate this exact room as a photorealistic interior design photo in a ${style.prompt}. ` +
      'Keep exactly the same camera angle, perspective, framing and room geometry: same walls, ceiling height, windows and door positions. ' +
      'Replace finishes, fixtures, furniture, lighting and decoration to match the style, with realistic high-end materials. ' +
      'Natural daylight, professional interior magazine quality, sharp details. No text, no watermark.' + (extra ? ' Additional request from the client: ' + extra : '');
  }

  AI.PROMPTS = PROMPTS;
  AI.STYLES = STYLES;
  AI.visualPrompt = visualPrompt;
  window.AI = AI;
})();
