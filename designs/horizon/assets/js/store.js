/* =====================================================================
   Stockage local + logique métier + synchronisation Supabase (facultative)
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const KEY = U.ns('lemaire-demo-v1');
  const SKEY = U.ns('lemaire-settings-v1');
  const COLLS = ['prix', 'ouvriers', 'clients', 'devis', 'chantiers', 'factures', 'planning', 'visuels'];

  /* ---------- Réglages de l'appareil (jamais synchronisés) ---------- */
  const Settings = {
    data: {},
    load() { try { this.data = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { this.data = {}; } return this.data; },
    get(k, def) { return this.data[k] === undefined ? def : this.data[k]; },
    set(k, v) { if (v === undefined || v === null || v === '') delete this.data[k]; else this.data[k] = v; this.save(); },
    save() { try { localStorage.setItem(SKEY, JSON.stringify(this.data)); } catch (e) { /* stockage plein */ } },
  };

  /* ---------- Décalage des dates (la démo reste « fraîche ») ---------- */
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function shiftDates(o, n) {
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { if (typeof o[i] === 'string' && DATE_RE.test(o[i])) o[i] = U.iso(U.addDays(o[i], n)); else if (o[i] && typeof o[i] === 'object') shiftDates(o[i], n); } return; }
    for (const k in o) {
      if (k === 'meta') continue;
      const v = o[k];
      if (typeof v === 'string' && DATE_RE.test(v)) o[k] = U.iso(U.addDays(v, n));
      else if (v && typeof v === 'object') shiftDates(v, n);
    }
  }

  // Design alternatif : les couleurs des ouvriers et des chantiers suivent sa palette
  const recolor = (d) => { if (!(window.THEME && window.THEME.colors)) return d; ['ouvriers', 'chantiers'].forEach((c) => (d[c] || []).forEach((o) => { if (o.couleur) o.couleur = U.tint(o.couleur); })); return d; };

  const Store = {
    data: null,
    load() {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
      if (!d || !d.meta || d.meta.version !== 1) d = window.makeSeed();
      COLLS.forEach((c) => { if (!Array.isArray(d[c])) d[c] = []; });
      this.data = recolor(d);
      this.rebase();
      this.persist();
    },
    rebase() {
      if (Settings.get('keepFresh', true) === false) return;
      const anchor = this.data.meta.anchor || U.todayISO();
      const weeks = Math.floor(U.daysBetween(anchor, U.todayISO()) / 7);
      if (weeks >= 1) { shiftDates(this.data, weeks * 7); this.data.meta.anchor = U.iso(U.addDays(anchor, weeks * 7)); }
    },
    reset() { this.data = recolor(window.makeSeed()); this.persist(); Sync.pushAll(); U.bus.emit('data', { reset: true }); },
    persist() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { console.warn('Stockage local plein', e); } },
    _t: null,
    save(changes) {
      this.data.meta.modified = true;
      clearTimeout(this._t); this._t = setTimeout(() => this.persist(), 250);
      if (changes) Sync.queue(changes);
      U.bus.emit('data', changes || {});
    },
    list(c) { return this.data[c] || []; },
    get(c, id) { return (this.data[c] || []).find((x) => x.id === id) || null; },
    add(c, obj, front) { if (front) this.data[c].unshift(obj); else this.data[c].push(obj); this.save({ [c]: [obj.id] }); return obj; },
    update(c, id, patch) { const o = this.get(c, id); if (!o) return null; Object.assign(o, patch); this.save({ [c]: [id] }); return o; },
    touch(c, id) { this.save({ [c]: [id] }); },
    remove(c, id) { const i = this.data[c].findIndex((x) => x.id === id); if (i >= 0) this.data[c].splice(i, 1); Sync.queueDelete(c, id); this.save(); },
    setEntreprise(patch) { Object.assign(this.data.entreprise, patch); this.save({ entreprise: ['main'] }); },
  };

  /* =====================================================================
     Logique métier
     ===================================================================== */
  const STAGES = [
    { id: 'nouveau', label: 'Nouveau contact', short: 'Nouveau', color: U.tint('#64748B'), icon: 'user-plus' },
    { id: 'visite', label: 'Visite prévue', short: 'Visite', color: U.tint('#0EA5E9'), icon: 'calendar' },
    { id: 'envoye', label: 'Devis envoyé', short: 'Envoyé', color: U.tint('#7C3AED'), icon: 'send' },
    { id: 'relance', label: 'Relancé', short: 'Relancé', color: U.tint('#F59E0B'), icon: 'rotate-ccw' },
    { id: 'signe', label: 'Signé', short: 'Signé', color: U.tint('#10B981'), icon: 'badge-check' },
    { id: 'perdu', label: 'Perdu', short: 'Perdu', color: U.tint('#EF4444'), icon: 'circle-x' },
  ];
  const STATUTS = {
    en_cours: { label: 'En cours', cls: 'violet' },
    a_venir: { label: 'À venir', cls: 'blue' },
    en_retard: { label: 'En retard', cls: 'red' },
    termine: { label: 'Terminé', cls: 'green' },
  };
  const TYPE_ICONS = { 'Salle de bain': 'bath', 'Cuisine': 'cooking-pot', 'Rénovation complète': 'house', 'Rénovation énergétique': 'thermometer', 'Peinture & sols': 'paint-roller', 'Gros œuvre': 'brick-wall', 'Électricité & plâtrerie': 'plug-zap' };

  const Biz = {
    STAGES, STATUTS, TYPE_ICONS,
    stage: (id) => STAGES.find((s) => s.id === id) || STAGES[0],
    client: (id) => Store.get('clients', id),
    chantier: (id) => Store.get('chantiers', id),
    ouvrier: (id) => Store.get('ouvriers', id),
    devis: (id) => Store.get('devis', id),
    clientName(c) { if (!c) return 'Client'; return (c.prenom && c.prenom.includes(' et ')) ? c.civ + ' ' + c.nom : c.prenom + ' ' + c.nom; },
    clientShort(c) { if (!c) return 'Client'; return c.prenom && c.prenom.includes(' et ') ? 'Famille ' + c.nom : c.prenom + ' ' + c.nom; },
    clientFormal(c) { if (!c) return ''; return c.civ + ' ' + c.nom; },
    clientAddress(c) { return c ? c.adresse + ', ' + c.cp + ' ' + c.ville : ''; },
    siteAddress(ch) { return ch ? ch.adresse + ', ' + ch.cp + ' ' + ch.ville : ''; },
    lib: (code) => Store.list('prix').find((p) => p.code === code) || null,

    totals(lignes) {
      const byRate = {}; let ht = 0;
      (lignes || []).forEach((l) => {
        if (l.type === 'lot' || l.manquant) return;
        const t = U.round2((+l.qte || 0) * (+l.pu || 0));
        ht += t; byRate[l.tva] = (byRate[l.tva] || 0) + t;
      });
      const tvaBy = {}; let tva = 0;
      Object.keys(byRate).sort((a, b) => a - b).forEach((r) => { tvaBy[r] = U.round2((byRate[r] * r) / 100); tva += tvaBy[r]; });
      ht = U.round2(ht); tva = U.round2(tva);
      return { ht, tva, ttc: U.round2(ht + tva), byRate, tvaBy };
    },
    devisHT(d) { return d.lignes && d.lignes.some((l) => l.type !== 'lot') ? Biz.totals(d.lignes).ht : (d.estimation || 0); },
    hasLines: (d) => !!(d.lignes && d.lignes.some((l) => l.type !== 'lot')),
    missingCount: (d) => (d.lignes || []).filter((l) => l.manquant).length,
    lastActionDate(d) { return d.dateRelance || d.dateEnvoi || d.dateCreation; },
    daysWaiting(d) { return U.daysBetween(Biz.lastActionDate(d), U.todayISO()); },
    isStale(d) { return (d.stage === 'envoye' || d.stage === 'relance') && Biz.daysWaiting(d) >= 7; },
    pipeline() { return Store.list('devis').filter((d) => !d.archive); },
    nextNumero() {
      const y = new Date().getFullYear();
      const max = Store.list('devis').reduce((m, d) => { const k = /D-(\d{4})-(\d+)/.exec(d.numero || ''); return k && +k[1] === y ? Math.max(m, +k[2]) : m; }, 100);
      return 'D-' + y + '-' + String(max + 1).padStart(4, '0');
    },

    progress(ch) { const e = ch.etapes || []; if (!e.length) return ch.statut === 'termine' ? 100 : 0; return Math.round((e.filter((x) => x.done).length / e.length) * 100); },
    spent(ch) { return U.round2((ch.depenses || []).reduce((a, d) => a + (+d.montant || 0), 0)); },
    budgetState(ch) { const r = Biz.spent(ch) / (ch.budget || 1); return r > 1 ? 'red' : r > 0.9 ? 'amber' : ''; },
    statut(ch) {
      if (ch.statut === 'termine') return 'termine';
      if (ch.statut !== 'a_venir' && ch.fin < U.todayISO() && Biz.progress(ch) < 100) return 'en_retard';
      return ch.statut;
    },
    activeSites() { return Store.list('chantiers').filter((c) => ['en_cours', 'en_retard', 'a_venir'].includes(Biz.statut(c))); },

    absence(oid, date) { const o = Biz.ouvrier(oid); return o && (o.absences || []).find((a) => a.date === date); },
    assignments(date) { return Store.list('planning').filter((p) => p.date === date); },
    workerDay(oid, date) { return Store.list('planning').filter((p) => p.ouvrierId === oid && p.date === date); },
    hoursOf(p) { const [h1, m1] = p.debut.split(':').map(Number); const [h2, m2] = p.fin.split(':').map(Number); const h = h2 + m2 / 60 - (h1 + m1 / 60); return Math.max(0, h > 6 ? h - 1 : h); },
    weekHours(oid, monday) {
      const days = [0, 1, 2, 3, 4].map((i) => U.iso(U.addDays(monday, i)));
      return days.map((d) => Biz.workerDay(oid, d).reduce((a, p) => a + Biz.hoursOf(p), 0));
    },

    /* --- Chiffres clés --- */
    kpis() {
      const mk = U.todayISO().slice(0, 7);
      const devis = Store.list('devis');
      const signedThisMonth = devis.filter((d) => d.stage === 'signe' && d.dateSignature && d.dateSignature.slice(0, 7) === mk);
      const caMois = signedThisMonth.reduce((a, d) => a + Biz.devisHT(d), 0);
      const prev = (Store.data.historique || []).find((h) => h.offset === -1);
      const attente = devis.filter((d) => !d.archive && (d.stage === 'envoye' || d.stage === 'relance'));
      const hist = Store.data.historique || [];
      const emisMois = devis.filter((d) => d.dateEnvoi && d.dateEnvoi.slice(0, 7) === mk).length;
      const emis = hist.reduce((a, h) => a + h.emis, 0) + emisMois;
      const signes = hist.reduce((a, h) => a + h.signes, 0) + signedThisMonth.length;
      const chantiersEnCours = Store.list('chantiers').filter((c) => ['en_cours', 'en_retard'].includes(Biz.statut(c)));
      return {
        caMois, caPrev: prev ? prev.ca : 0, signedCount: signedThisMonth.length,
        attenteCount: attente.length, attenteMontant: attente.reduce((a, d) => a + Biz.devisHT(d), 0), aRelancer: attente.filter(Biz.isStale).length,
        taux: emis ? Math.round((signes / emis) * 100) : 0, emis, signes,
        chantiers: chantiersEnCours, retard: chantiersEnCours.filter((c) => Biz.statut(c) === 'en_retard').length,
      };
    },
    revenueSeries() {
      const k = Biz.kpis();
      const hist = (Store.data.historique || []).slice().sort((a, b) => a.offset - b.offset);
      return hist.map((h) => ({ label: U.cap(U.monthLabel(h.offset)), value: h.ca })).concat([{ label: U.cap(U.monthLabel(0)), value: k.caMois, current: true }]);
    },
    todos() {
      const out = [];
      const today = U.todayISO();
      Store.list('devis').filter((d) => !d.archive && Biz.isStale(d)).sort((a, b) => Biz.daysWaiting(b) - Biz.daysWaiting(a)).forEach((d) => {
        const c = Biz.client(d.clientId);
        out.push({ id: 'todo-r-' + d.id, kind: 'relance', icon: 'rotate-ccw', tone: 'amber', title: 'Relancer ' + Biz.clientShort(c), sub: d.titre + ' · ' + U.eur(Biz.devisHT(d)) + ' HT · sans réponse depuis ' + Biz.daysWaiting(d) + ' j', ref: d.id });
      });
      Store.list('factures').filter((f) => f.statut === 'a_payer' && U.daysBetween(today, f.echeance) <= 5).sort((a, b) => (a.echeance < b.echeance ? -1 : 1)).forEach((f) => {
        const n = U.daysBetween(today, f.echeance);
        out.push({ id: 'todo-f-' + f.id, kind: 'facture', icon: 'receipt', tone: n < 0 ? 'red' : 'blue', title: 'Payer ' + f.fournisseur, sub: U.eur2(f.ttc) + ' TTC · ' + (n < 0 ? 'échue depuis ' + -n + ' j' : n === 0 ? "échéance aujourd'hui" : 'échéance ' + U.relDay(f.echeance)), ref: f.id });
      });
      Store.list('chantiers').filter((c) => Biz.statut(c) === 'en_retard').forEach((c) => {
        const cl = Biz.client(c.clientId);
        out.push({ id: 'todo-c-' + c.id, kind: 'retard', icon: 'triangle-alert', tone: 'red', title: 'Chantier ' + cl.nom + ' en retard', sub: 'Fin prévue ' + U.fmtDate(c.fin) + ' · avancement ' + Biz.progress(c) + ' %', ref: c.id });
      });
      return out;
    },
  };

  /* =====================================================================
     Synchronisation avec Supabase (via l'Edge Function, protégée par le PIN)
     ===================================================================== */
  const Sync = {
    pending: {}, deletes: {}, _t: null, busy: false,
    enabled() { return !!(window.AI && AI.serverConfigured() && Settings.get('pinOk') && Settings.get('sync', true) && AI.status && AI.status.server && AI.status.server.sync); },
    queue(changes) {
      if (!this.enabled()) return;
      Object.entries(changes).forEach(([c, ids]) => { this.pending[c] = this.pending[c] || new Set(); ids.forEach((id) => this.pending[c].add(id)); });
      clearTimeout(this._t); this._t = setTimeout(() => this.flush(), 900);
    },
    queueDelete(c, id) { if (!this.enabled()) return; (this.deletes[c] = this.deletes[c] || new Set()).add(id); clearTimeout(this._t); this._t = setTimeout(() => this.flush(), 900); },
    async flush() {
      if (this.busy || !this.enabled()) return;
      const upserts = {}; const deletes = {};
      Object.entries(this.pending).forEach(([c, ids]) => {
        if (c === 'entreprise') { upserts.entreprise = [{ id: 'main', data: Store.data.entreprise }]; return; }
        upserts[c] = Array.from(ids).map((id) => Store.get(c, id)).filter(Boolean).map((o) => ({ id: o.id, data: o }));
      });
      Object.entries(this.deletes).forEach(([c, ids]) => { deletes[c] = Array.from(ids); });
      this.pending = {}; this.deletes = {};
      if (!Object.keys(upserts).length && !Object.keys(deletes).length) return;
      this.busy = true;
      try { await AI.serverJSON('data', { op: 'save', upserts, deletes }); }
      catch (e) { console.warn('Synchronisation reportée', e); Object.entries(upserts).forEach(([c, arr]) => { this.pending[c] = this.pending[c] || new Set(); arr.forEach((o) => this.pending[c].add(o.id)); }); }
      finally { this.busy = false; }
    },
    async pull() {
      if (!this.enabled()) return false;
      try {
        const r = await AI.serverJSON('data', { op: 'load' });
        const d = r && r.data;
        if (!d) return false;
        const hasData = COLLS.some((c) => Array.isArray(d[c]) && d[c].length);
        if (!hasData) { await this.pushAll(); return false; }
        COLLS.forEach((c) => { if (Array.isArray(d[c])) Store.data[c] = d[c]; });
        if (d.entreprise) Store.data.entreprise = d.entreprise;
        if (d.meta) { if (d.meta.anchor) Store.data.meta.anchor = d.meta.anchor; if (Array.isArray(d.meta.historique) && d.meta.historique.length) Store.data.historique = d.meta.historique; }
        Store.rebase(); Store.persist(); U.bus.emit('data', { pulled: true });
        return true;
      } catch (e) { console.warn('Lecture Supabase impossible', e); return false; }
    },
    async pushAll() {
      if (!this.enabled()) return false;
      const upserts = { entreprise: [{ id: 'main', data: Store.data.entreprise }], meta: [{ id: 'main', data: { anchor: Store.data.meta.anchor, historique: Store.data.historique } }] };
      COLLS.forEach((c) => { upserts[c] = Store.list(c).map((o) => ({ id: o.id, data: o })); });
      await AI.serverJSON('data', { op: 'save', upserts, replace: true });
      return true;
    },
  };

  window.Settings = Settings;
  window.Store = Store;
  window.Biz = Biz;
  window.Sync = Sync;
})();
