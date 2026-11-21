/* =====================================================================
   Mode démo — utilisé automatiquement quand aucune clé IA n'est branchée.
   Produit des résultats préparés, réalistes et cohérents (prix de la bibliothèque),
   que l'application affiche exactement comme des résultats d'IA (écriture en direct).
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;

  const lib = (code) => Biz.lib(code);
  const isArea = (code) => { const l = lib(code); return l && (l.unite === 'm²' || l.unite === 'ml'); };
  const r05 = (v) => Math.max(0.5, Math.round(v * 2) / 2);
  const qMid = (code, a, b) => (isArea(code) ? r05((a + b) / 2) : Math.max(1, Math.round((a + b) / 2)));
  const qMin = (code, v) => (isArea(code) ? r05(v) : Math.max(0, Math.floor(v)));
  const qMax = (code, v) => (isArea(code) ? r05(v) : Math.max(1, Math.ceil(v)));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const G = { sol: ['CAR-02', 'CAR-03', 'CAR-04'], faience: ['CAR-06', 'CAR-07', 'CAR-08'], peinture: ['PEI-03', 'PEI-04', 'PEI-05'], parquet: ['SOL-02', 'SOL-03', 'SOL-04'], cuisine: ['CUI-02', 'CUI-03', 'CUI-04'] };
  const GAMMES = ['Essentielle', 'Confort', 'Prestige'];

  /* ---------- Lecture du texte (dictée ou précisions) ---------- */
  function flags(text) {
    const t = norm(text);
    const num = (re) => { const m = re.exec(t); return m ? parseFloat(m[1].replace(',', '.')) : null; };
    const dims = /(\d{2,3})\s*(?:x|×|par)\s*(\d{2,3})/.exec(t);
    return {
      surface: num(/(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metres? carres?|m carres?)/),
      lineaire: num(/(\d+(?:[.,]\d+)?)\s*(?:m|metres?)\s*(?:lineaires?|de meubles)/),
      fenetres: num(/(\d+)\s*(?:fenetres?|menuiseries?)/),
      italienne: /italienne/.test(t),
      douche: dims ? dims[1] + '×' + dims[2] : null,
      garderBaignoire: /(garde|conserve|garder|conserver)[^.]{0,20}baignoire/.test(t) || /baignoire[^.]{0,20}(conserv|garde)/.test(t),
      wcPose: /wc (a poser|classique|au sol)/.test(t),
      doubleVasque: /double vasque|deux vasques/.test(t),
      ilot: /ilot/.test(t), quartz: /quartz|granit|ceramique/.test(t),
      vinyle: /vinyle|lvt|lino/.test(t), papier: /papier peint|decoll/.test(t),
      volets: /volet/.test(t), pac: /pompe a chaleur|\bpac\b/.test(t), rampants: /rampant/.test(t),
      gamme: /haut de gamme|luxe|prestige|premium/.test(t) ? 2 : /entree de gamme|economique|pas cher|basique|essentiel/.test(t) ? 0 : 1,
      t,
    };
  }

  /* ---------- Modules de travaux (quantités min / max en fonction de la surface S) ---------- */
  const MOD = {
    sdb: {
      S: 6, titre: 'Rénovation complète de la salle de bain', court: 'salle de bain',
      lots: (S, g, f) => [
        ['Préparation et dépose', [['PRE-01', 1, 1], ['PRE-02', f.garderBaignoire ? 2 : 3, 3, f.garderBaignoire ? 'Lavabo et WC' : 'Baignoire, lavabo et WC'], ['PRE-03', 2.6 * S, 3.2 * S], ['PRE-04', S, S], S > 7 ? ['PRE-08', 1, 1] : ['PRE-09', 1, 2]]],
        ['Plomberie et sanitaires', [['PLB-01', 3, 5], f.italienne ? ['PLB-03', 1, 1, f.douche ? 'Douche ' + f.douche : 'Douche à l\'italienne'] : ['PLB-02', 1, 1, f.douche ? 'Receveur ' + f.douche : ''], ['PLB-04', 1, 1], ['PLB-05', 1, 1], [f.doubleVasque ? 'PLB-07' : 'PLB-06', 1, 1], ['PLB-08', 1, 1], [f.wcPose ? 'PLB-10' : 'PLB-09', 1, 1]]],
        ...(f.wcPose ? [] : [['Cloisons', [['PLA-02', 4, 7, 'Coffrage du bâti WC']]]]),
        ['Carrelage et faïence', [['CAR-09', 1.3 * S, 1.7 * S], ['CAR-05', 2.6 * S, 3.4 * S], [G.faience[g], 2.8 * S, 3.7 * S], ['CAR-01', S, S], [G.sol[g], 1.08 * S, 1.15 * S], ['CAR-12', S, 1.4 * S]]],
        ['Électricité', [['ELE-06', 3, 5], ['ELE-08', 1, 1], ['ELE-04', 1, 1]]],
        ['Finitions', [['PEI-06', S, S], ['DIV-01', 1, 1]]],
      ],
      duree: (S) => [8 + Math.round(S / 3), 11 + Math.round(S / 2.5)],
      notes: (S, f) => [!/plafond/.test(f.t) && 'Hauteur sous plafond non précisée : j\'ai compté 2,50 m pour la faïence.', !f.garderBaignoire && /baignoire/.test(f.t) && 'Vérifier l\'état du plancher sous la baignoire avant la forme de pente.', 'Format et coloris de la faïence à valider avec le client.', 'Accès et stationnement à vérifier pour l\'évacuation des gravats.'],
      hyps: (S) => ['Faïence posée sur toute la hauteur dans la zone douche, à mi-hauteur ailleurs.', 'Réseaux d\'eau existants en bon état, sans reprise de colonne.', 'Hauteur sous plafond standard (2,50 m).'],
    },
    cuisine: {
      S: 12, titre: 'Rénovation complète de la cuisine', court: 'cuisine',
      lots: (S, g, f) => { const L = f.lineaire || Math.max(3, r05(S * 0.42)); return [
        ['Dépose', [['PRE-06', 1, 1], ['PRE-07', S, S], ['PRE-08', 1, 1]]],
        ['Électricité et plomberie', [['ELE-07', 3, 4], ['ELE-04', 4, 7], ['ELE-06', 4, 6], ['PLB-01', 2, 3], ['PLB-13', 1, 1], ['PLB-14', 1, 2]]],
        ['Cuisine', [[G.cuisine[g], L, L * 1.2], ['CUI-01', L, L * 1.2], [f.quartz || g === 2 ? 'CUI-06' : 'CUI-05', L, L * 1.2], ...(f.ilot ? [['CUI-07', 1, 1]] : []), ['CUI-09', 1, 1], ['CUI-08', 1, 1], ['CAR-11', 2, 3.5]]],
        ['Sols et murs', [['SOL-05', S, S], ['PEI-01', 2.4 * S, 3 * S], [G.peinture[g], 2.4 * S, 3 * S], ['PEI-06', S, S], ['DIV-01', 1, 1]]],
      ]; },
      duree: (S) => [8 + Math.round(S / 4), 11 + Math.round(S / 3)],
      notes: () => ['Plan d\'implantation à valider avec le client avant la commande des meubles.', 'Électroménager non compris (fourni par le client).', 'Vérifier la puissance du tableau électrique pour les lignes spécialisées.'],
      hyps: () => ['Implantation conservée (arrivées d\'eau au même endroit).', 'Électroménager fourni par le client.', 'Murs sains : préparation légère avant peinture.'],
    },
    peinture: {
      S: 30, titre: 'Travaux de peinture', court: 'peinture',
      lots: (S, g, f) => [
        ['Préparation', [['PRE-01', 1, 1], ...(f.papier ? [['PRE-11', 2.6 * S, 3 * S]] : []), ['PEI-01', 2.6 * S, 3.4 * S]]],
        ['Murs', [['PEI-02', 1.3 * S, 2.6 * S], [G.peinture[g], 2.6 * S, 3 * S]]],
        ['Plafonds', [['PEI-06', S, S]]],
        ['Boiseries', [['PEI-07', Math.max(1, Math.round(S / 14)), Math.max(2, Math.round(S / 9))]]],
        ['Finitions', [['DIV-01', 1, 1]]],
      ],
      duree: (S) => [Math.max(2, Math.round(S / 14)), Math.max(3, Math.round(S / 9))],
      notes: () => ['État des murs à confirmer sur place : enduit partiel ou complet.', 'Teintes à choisir avec le client (nuancier à présenter).'],
      hyps: () => ['Hauteur sous plafond standard (2,50 m).', 'Supports en bon état général, sans reprise de plâtre.'],
    },
    sols: {
      S: 30, titre: 'Pose de sol', court: 'sols',
      lots: (S, g, f) => [
        ['Dépose et préparation', [['PRE-07', S, S], ['MAC-03', 0.5 * S, S], ['PRE-09', 1, 2]]],
        ['Pose du sol', f.vinyle ? [['SOL-05', 1.05 * S, 1.1 * S]] : [['SOL-01', S, S], [G.parquet[g], 1.08 * S, 1.12 * S]]],
        ['Finitions', [['SOL-07', 3.6 * Math.sqrt(S), 4.4 * Math.sqrt(S)], ['SOL-08', 1, 3], ['DIV-01', 1, 1]]],
      ],
      duree: (S) => [Math.max(1, Math.round(S / 20)) + 1, Math.round(S / 14) + 2],
      notes: () => ['Planéité de la chape à vérifier : ragréage compté sur une partie de la surface.', 'Prévoir le rabotage des portes si le niveau du sol remonte.'],
      hyps: () => ['Chape existante saine, ragréage partiel.', 'Pose flottante sur sous-couche acoustique.'],
    },
    complete: {
      S: 65, titre: 'Rénovation complète', court: 'rénovation complète',
      lots: (S, g) => [
        ['Préparation et démolition', [['PRE-01', 1, 1], ['PRE-05', 0.12 * S, 0.25 * S], ['PRE-07', 0.85 * S, 0.95 * S], ['PRE-11', 1.2 * S, 1.8 * S], ['PRE-08', 1, 2]]],
        ['Électricité', [['ELE-03', S, S], ['ELE-11', 2, 4]]],
        ['Plâtrerie', [['PLA-01', 0.25 * S, 0.4 * S], ['PLA-03', 0.2 * S, 0.35 * S], ['PLA-05', 0.5 * S, 0.8 * S]]],
        ['Sols', [['SOL-01', 0.85 * S, 0.9 * S], [G.parquet[g], 0.9 * S, 0.95 * S], ['SOL-07', 0.9 * S, 1.1 * S]]],
        ['Peinture et menuiseries', [['PEI-01', 2.6 * S, 3 * S], [G.peinture[g], 2.4 * S, 2.8 * S], ['PEI-06', S, S], ['MEN-01', Math.max(2, Math.round(S / 15)), Math.max(3, Math.round(S / 11))]]],
        ['Finitions', [['DIV-01', 1, 1]]],
      ],
      duree: (S) => [Math.round(S / 2.6), Math.round(S / 2)],
      notes: () => ['Diagnostic amiante à prévoir si le logement date d\'avant 1997.', 'Implantation des cloisons à valider avec le client sur plan.', 'Accès et stationnement à vérifier pour l\'évacuation des gravats.'],
      hyps: () => ['Réseaux électriques entièrement refaits aux normes.', 'Planchers en bon état, sans reprise de structure.', 'Pièces d\'eau chiffrées à part si besoin.'],
    },
    isolation: {
      S: 80, titre: 'Rénovation énergétique : isolation', court: 'isolation',
      lots: (S, g, f) => [
        ['Isolation', f.rampants ? [['ISO-02', S, 1.05 * S], ['ISO-04', S, 1.05 * S]] : [['ISO-01', S, 1.05 * S, 'Ouate de cellulose, R = 7,5'], ['ISO-06', 1, 1], ['ISO-04', 0.1 * S, 0.2 * S]]],
        ['Ventilation', [['ISO-05', 1, 1]]],
        ...(f.pac ? [['Chauffage', [['CHA-01', 1, 1], ['CHA-05', 1, 1]]]] : []),
        ['Finitions', [['DIV-01', 1, 1]]],
      ],
      duree: (S, f) => [2 + Math.round(S / 80) + (f.pac ? 3 : 0), 4 + Math.round(S / 50) + (f.pac ? 4 : 0)],
      notes: () => ['Éligibilité aux aides (MaPrimeRénov\', CEE) à vérifier avec le client.', 'Accès aux combles à confirmer (trappe existante ou à créer).'],
      hyps: () => ['Combles perdus accessibles, sans plancher à déposer.', 'Isolant soufflé en ouate de cellulose (R ≥ 7).'],
    },
    elec: {
      S: 70, titre: 'Rénovation électrique', court: 'électricité',
      lots: (S) => [
        ['Mise en sécurité', [['ELE-01', 0, 1], ['ELE-02', 1, 1]]],
        ['Installation', [['ELE-03', S, S], ['ELE-11', 2, 4], ['ELE-09', 0, 1]]],
        ['Finitions', [['PLA-05', 0.3 * S, 0.5 * S], ['DIV-01', 1, 1]]],
      ],
      duree: (S) => [Math.round(S / 12) + 2, Math.round(S / 8) + 3],
      notes: () => ['Consuel à prévoir en fin de chantier.', 'Nombre de prises et de points lumineux à valider pièce par pièce.'],
      hyps: () => ['Installation existante entièrement remplacée.', 'Saignées rebouchées, peinture non comprise.'],
    },
    menuiserie: {
      S: 45, titre: 'Remplacement des menuiseries', court: 'menuiseries',
      lots: (S, g, f) => { const n = f.fenetres || Math.max(2, Math.round(S / 12)); return [
        ['Dépose', [['PRE-10', n, n + 1]]],
        ['Menuiseries', [[g === 2 ? 'MEN-05' : 'MEN-03', Math.max(1, n - 1), n], ['MEN-04', 1, 1], ['MEN-09', n, n + 1]]],
        ...(f.volets ? [['Fermetures', [['MEN-06', n, n + 1]]]] : []),
        ['Finitions', [['DIV-01', 1, 1]]],
      ]; },
      duree: (S, f) => { const n = f.fenetres || Math.max(2, Math.round(S / 12)); return [1 + Math.ceil(n / 3), 2 + Math.ceil(n / 2)]; },
      notes: () => ['Dimensions exactes des baies à relever sur place avant la commande.', 'Coloris des menuiseries à valider (blanc par défaut).'],
      hyps: () => ['Pose en rénovation sur dormants existants.', 'Double vitrage performant (Uw ≤ 1,3), éligible à la TVA à 5,5 %.'],
    },
    plomberie: {
      S: 60, titre: 'Travaux de plomberie', court: 'plomberie',
      lots: (S) => [
        ['Réseaux', [['PLB-15', 0.8 * S, 1.2 * S], ['PLB-01', 2, 4]]],
        ['Équipements', [['PLB-12', 1, 1], ['PLB-08', 1, 2]]],
        ['Finitions', [['MAC-05', 1, 2], ['DIV-01', 1, 1]]],
      ],
      duree: (S) => [2 + Math.round(S / 60), 4 + Math.round(S / 40)],
      notes: () => ['Tracé exact des réseaux à confirmer sur place.'],
      hyps: () => ['Remplacement des alimentations en PER.', 'Évacuations existantes conservées.'],
    },
  };
  const TYPE_FROM_LABEL = { 'Salle de bain': 'sdb', 'Cuisine': 'cuisine', 'Peinture': 'peinture', 'Sols': 'sols', 'Rénovation complète': 'complete', 'Isolation': 'isolation', 'Électricité': 'elec', 'Menuiseries': 'menuiserie', 'Plomberie': 'plomberie' };
  function detectModules(f) {
    const t = f.t, out = [];
    if (/renovation complete|tout refaire|appartement entier|maison entiere|\bt[2-5]\b/.test(t)) return ['complete'];
    if (/salle de bain|salle d'eau|\bsdb\b|douche|baignoire|vasque|\bwc\b|toilettes/.test(t)) out.push('sdb');
    if (/cuisine|plan de travail|ilot|credence/.test(t)) out.push('cuisine');
    if (/isol|combles|rampant|pompe a chaleur|\bpac\b/.test(t)) out.push('isolation');
    if (/electri|tableau electrique|prises?\b|interrupteur/.test(t) && !out.length) out.push('elec');
    if (/fenetre|menuiserie|volet|porte d'entree|porte-fenetre/.test(t)) out.push('menuiserie');
    if (/peinture|peindre|repeindre|enduit|papier peint/.test(t)) out.push('peinture');
    if (/parquet|vinyle|\blvt\b|lino|\bsol\b|\bsols\b/.test(t) && !out.includes('sdb') && !out.includes('cuisine')) out.push('sols');
    if (/plomberie|fuite|ballon|chauffe-eau|tuyau/.test(t) && !out.length) out.push('plomberie');
    return out.length ? out : ['sdb'];
  }
  const MISSING = [
    [/niche/, 'Niche murale carrelée dans la douche', 'u', 10, 'Carrelage'],
    [/velux|fenetre de toit/, 'Fenêtre de toit (fourniture et pose)', 'u', 10, ''],
    [/cheminee/, 'Dépose de la cheminée et rebouchage', 'forfait', 10, ''],
    [/clim/, 'Climatisation réversible (fourniture et pose)', 'u', 10, ''],
    [/sur mesure/, 'Meuble sur mesure', 'u', 10, ''],
  ];

  /* ---------- Devis (lignes JSON, comme la vraie IA) ---------- */
  function devis(ctx) {
    const f = flags(ctx.texte);
    const mods = detectModules(f);
    const lines = [];
    const push = (o) => lines.push(JSON.stringify(o));
    const room = /sejour|salon/.test(f.t) ? 'du séjour' : /chambre/.test(f.t) ? 'de la chambre' : /entree|couloir/.test(f.t) ? 'de l\'entrée' : '';
    let titre = MOD[mods[0]].titre;
    if (mods[0] === 'peinture' && room) titre = 'Peinture ' + room;
    if (mods[0] === 'sols') titre = (f.vinyle ? 'Pose d\'un sol vinyle' : 'Pose de parquet') + (room ? ' ' + room : '');
    if (mods.length > 1) titre += ' + ' + mods.slice(1).map((m) => MOD[m].court).join(', ');
    push({ t: 'titre', v: titre });
    let dmin = 0, dmax = 0, notes = [];
    const allLots = [];
    mods.forEach((m, i) => {
      const M = MOD[m];
      const S = (i === 0 && f.surface) || (f.surface && mods.length > 1 ? Math.min(f.surface, M.S * 2) : null) || M.S;
      M.lots(S, f.gamme, f).forEach(([nom, items]) => allLots.push([nom, items.map(([c, a, b, p]) => ({ c, q: qMid(c, a, b), p }))]));
      const [a, b] = M.duree(S, f); dmin += a; dmax += b;
      notes = notes.concat(M.notes(S, f).filter(Boolean));
    });
    MISSING.forEach(([re, d, u, tva, lot]) => { if (!re.test(f.t)) return; const target = allLots.find(([n]) => lot && n.includes(lot)) || allLots[Math.max(0, allLots.length - 2)]; target[1].push({ missing: { d, u, tva } }); });
    allLots.forEach(([nom, items]) => {
      push({ t: 'lot', v: nom });
      items.forEach((it) => {
        if (it.missing) { push({ t: 'l', c: null, d: it.missing.d, u: it.missing.u, q: 1, tva: it.missing.tva }); return; }
        const l = lib(it.c); if (!l) return;
        const o = { t: 'l', c: it.c, q: it.q, tva: l.tva }; if (it.p) o.p = it.p; push(o);
      });
    });
    notes.slice(0, 4).forEach((v) => push({ t: 'note', v }));
    if (mods.length > 1) { dmin = Math.round(dmin * 0.8); dmax = Math.round(dmax * 0.85); }
    push({ t: 'duree', v: dmin + ' à ' + Math.max(dmin + 1, dmax) + ' jours ouvrés' });
    return lines.join('\n') + '\n';
  }

  /* ---------- Estimation (postes avec quantités min / max) ---------- */
  function estimation(ctx) {
    const key = TYPE_FROM_LABEL[ctx.type] || 'sdb';
    const M = MOD[key];
    const f = flags(ctx.notes || '');
    const g = Math.max(0, GAMMES.indexOf(ctx.gamme));
    const S = +ctx.surface || M.S;
    const out = [];
    M.lots(S, g, f).forEach(([nom, items]) => out.push(JSON.stringify({ t: 'poste', nom, items: items.map(([c, a, b]) => ({ c, min: qMin(c, a), max: qMax(c, b) })) })));
    const [a, b] = M.duree(S, f);
    out.push(JSON.stringify({ t: 'duree', min: a, max: Math.max(a + 1, b) }));
    const hyps = M.hyps(S, f).slice(0, 2);
    if (ctx.photos && ctx.photos.length) hyps.unshift('D\'après les photos : revêtements existants à déposer, accès sans difficulté particulière.');
    hyps.forEach((v) => out.push(JSON.stringify({ t: 'hyp', v })));
    return out.join('\n') + '\n';
  }

  /* ---------- Facture fournisseur lue « en photo » ---------- */
  const FACTURE = {
    fournisseur: 'Sanitaires Odelys', numero: 'SO-24977',
    lignes: [['Receveur extra-plat 90×140 blanc', 1, 'u', 289], ['Paroi fixe 8 mm, 90 cm', 1, 'u', 312], ['Colonne de douche thermostatique', 1, 'u', 236], ['Siphon extra-plat Ø 90', 2, 'u', 24.5], ['Kit d\'étanchéité SPEC 6 m²', 1, 'kit', 98]],
  };
  function factureSite() {
    const all = Store.list('chantiers');
    return all.find((c) => c.id === 'ch-dupont' && Biz.statut(c) !== 'termine') || all.find((c) => ['en_cours', 'en_retard'].includes(Biz.statut(c))) || all[0] || null;
  }
  function facture() {
    const d = U.iso(U.addDays(U.TODAY(), -1)), e = U.iso(U.addDays(U.TODAY(), 29));
    const out = [JSON.stringify({ t: 'entete', fournisseur: FACTURE.fournisseur, numero: FACTURE.numero, date: d, echeance: e })];
    let ht = 0;
    FACTURE.lignes.forEach(([des, q, u, pu]) => { const tot = U.round2(q * pu); ht += tot; out.push(JSON.stringify({ t: 'l', d: des, q, u, pu, tva: 20, total: tot })); });
    ht = U.round2(ht); const tva = U.round2(ht * 0.2);
    out.push(JSON.stringify({ t: 'totaux', ht, tva, ttc: U.round2(ht + tva) }));
    const ch = factureSite();
    if (ch) { const cl = Biz.client(ch.clientId); out.push(JSON.stringify({ t: 'chantier', id: ch.id, raison: 'Adresse de livraison : ' + ch.adresse + ', ' + ch.ville + ' (chantier ' + (cl ? cl.nom : '') + ').' })); }
    return out.join('\n') + '\n';
  }

  /* ---------- Message au compagnon ---------- */
  const OUTILS = { plomb: 'caisse de raccords, poste à souder', electr: 'testeur, gaines et tire-fil', peintre: 'rouleaux, bâches et ponceuse', carrel: 'carrelette, colle et croisillons', menuis: 'visseuse, niveau et cales', macon: 'perforateur et étais' };
  function messageOuvrier(x) {
    if (!x || !x.o) return '';
    const { o, ch, c, p } = x;
    const metier = norm(o.metier);
    const etape = (x.todo || [])[0];
    const tache = etape ? etape.label.charAt(0).toLowerCase() + etape.label.slice(1) : 'finitions et nettoyage';
    const outil = (etape && etape.materiel) || Object.entries(OUTILS).find(([k]) => metier.includes(k))?.[1] || '';
    const acces = ch.acces ? ' ' + ch.acces.split('.')[0].trim() + '.' : '';
    const avec = (x.team || []).length ? ' Tu seras avec ' + x.team.map((w) => w.prenom).join(' et ') + '.' : '';
    const patron = (Store.data.entreprise.prenomPatron || 'Thomas');
    const [hh, mm] = String(p.debut || '07:30').split(':');
    const heure = (+hh) + 'h' + (mm && mm !== '00' ? mm : '');
    return `Salut ${o.prenom}, ${U.dayWord(p.date)} ${heure} chantier ${c ? c.nom : ''}, ${ch.adresse} à ${ch.ville}. Au programme : ${tache}.${outil ? ' Pense à prendre : ' + outil.charAt(0).toLowerCase() + outil.slice(1) + '.' : ''}${avec}${acces} ${patron}`;
  }

  /* ---------- Relance d'un devis ---------- */
  function relance(x, canal) {
    if (!x || !x.c || !x.d) return '';
    const { c, d } = x;
    const e = Store.data.entreprise;
    const civ = c.civ === 'Mme' ? 'Madame' : c.civ === 'M.' ? 'Monsieur' : 'Madame, Monsieur';
    const envoi = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(U.parseISO(d.dateEnvoi || d.dateCreation));
    const ttc = U.eur(x.t ? x.t.ttc : Biz.devisHT(d));
    if (canal === 'email') {
      return `Objet : Votre projet « ${d.titre} » — devis ${d.numero}

Bonjour ${civ} ${c.nom},

Je reviens vers vous au sujet de notre devis ${d.numero} « ${d.titre} », envoyé le ${envoi}.
Avez-vous eu le temps de le parcourir ? Je serais ravi de répondre à vos questions ou d'ajuster certaines options (gamme, finitions, planning) pour qu'il colle parfaitement à votre projet.
Si vous le souhaitez, je peux aussi repasser sur place pour en discuter de vive voix.

Bien cordialement,
${e.patron} — ${e.nom} — ${e.tel}`;
    }
    return `Bonjour ${civ} ${c.nom}, je me permets de revenir vers vous au sujet de notre devis « ${d.titre} » (${ttc} TTC). Avez-vous pu le consulter ? Je peux ajuster une option ou repasser vous voir si besoin. ${e.prenomPatron || e.patron} – ${e.nom}`;
  }

  /* ---------- Visualisation : photo du jardin → piscine ---------- */
  const IMAGE_AVANT = 'assets/img/demo/jardin-avant.jpg';
  const IMAGE_APRES = 'assets/img/demo/jardin-apres.jpg';

  window.Demo = { devis, estimation, facture, messageOuvrier, relance, IMAGE_AVANT, IMAGE_APRES, FACTURE };
})();
