/* =====================================================================
   Données de démo — Lemaire Rénovation (entreprise fictive)
   Toutes les dates sont calculées par rapport au jour d'ouverture.
   Téléphones dans la plage réservée à la fiction (06 39 98 xx xx, 04 65 71 xx xx).
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const IMG = (id, w = 1200) => 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + w + '&q=72';
  const P = {
    sdb1: '1584622650111-993a426fbf0a', sdb2: '1620626011761-996317b8d101', sdb3: '1552321554-5fefe8c9ef14', sdb4: '1564540583246-934409427776', sdb5: '1507652313519-d4e9174996dd', sdb6: '1600566752355-35792bedcfea',
    cuis1: '1484154218962-a197022b5858', cuis2: '1556911220-bff31c812dba', cuis3: '1565538810643-b5bdb714032a', cuis4: '1507089947368-19c1da9775ae',
    sej1: '1618221195710-dd6b41faaea6', sej2: '1600607687939-ce8a6c25118c', sej3: '1586023492125-27b2c045efd7', sej4: '1600210492486-724fe5c67fb0', sej5: '1513694203232-719a280e022f', open1: '1600607687920-4e2a09cf159d',
    appt1: '1560448204-e02f11c3d0e2', appt2: '1522708323590-d24dbb6b0267', appt3: '1502672260266-1c1ef2d93688',
    mais1: '1570129477492-45c003edd2be', mais2: '1568605114967-8130f3a36994', ext1: '1600566753190-17f0baa2a6c3',
    vide: '1581858726788-75bc0f6a952d', plans: '1503387762-592deb58ef4e', perceuse: '1621905251189-08b45d6a269e', outil: '1558618666-fcd25c85cd64', rouleau: '1562259949-e8e7689d7828', peintres: '1595814433015-e6f5ce69614e', bois: '1589939705384-5185137a7f0f', toit: '1632759145351-1d592919f522', site: '1504307651254-35680f356dfd',
  };

  /* ------------------------------------------------------------------
     Bibliothèque de prix (HT) — rénovation, région lyonnaise
     tva : taux par défaut (10 % amélioration logement > 2 ans, 5,5 % rénovation énergétique)
     ------------------------------------------------------------------ */
  const CATS = {
    PRE: 'Préparation & démolition', MAC: 'Maçonnerie', PLA: 'Plâtrerie & cloisons', ISO: 'Isolation & ventilation', PLB: 'Plomberie & sanitaires',
    ELE: 'Électricité', CAR: 'Carrelage & faïence', PEI: 'Peinture & murs', SOL: 'Sols', MEN: 'Menuiseries', CUI: 'Cuisine', CHA: 'Chauffage', DIV: 'Divers & main-d\'œuvre',
  };
  const LIB = [
    ['PRE-01', 'Installation et protection de chantier (bâches, sols, accès)', 'forfait', 180, 10, 'mo'],
    ['PRE-02', 'Dépose d\'appareil sanitaire (baignoire, lavabo, WC)', 'u', 95, 10, 'mo'],
    ['PRE-03', 'Dépose de faïence murale', 'm²', 18, 10, 'mo'],
    ['PRE-04', 'Dépose de carrelage au sol et de la chape', 'm²', 24, 10, 'mo'],
    ['PRE-05', 'Démolition de cloison non porteuse', 'm²', 32, 10, 'mo'],
    ['PRE-06', 'Dépose de la cuisine existante', 'forfait', 420, 10, 'mo'],
    ['PRE-07', 'Dépose de revêtement de sol souple ou moquette', 'm²', 7, 10, 'mo'],
    ['PRE-08', 'Évacuation des gravats — benne 8 m³ et mise en décharge', 'forfait', 490, 10, 'mo'],
    ['PRE-09', 'Évacuation des gravats en big-bag', 'u', 140, 10, 'mo'],
    ['PRE-10', 'Dépose de menuiserie extérieure existante', 'u', 85, 5.5, 'mo'],
    ['PRE-11', 'Décollage de papier peint', 'm²', 6, 10, 'mo'],
    ['MAC-01', 'Ouverture de mur porteur avec pose de poutre IPN (jusqu\'à 3 m)', 'forfait', 4900, 10, 'mo'],
    ['MAC-02', 'Étude de structure par bureau d\'études', 'forfait', 850, 20, 'mo'],
    ['MAC-03', 'Ragréage autolissant', 'm²', 22, 10, 'mat'],
    ['MAC-04', 'Chape traditionnelle 5 cm', 'm²', 38, 10, 'mat'],
    ['MAC-05', 'Rebouchage et reprise de maçonnerie', 'm²', 45, 10, 'mo'],
    ['MAC-06', 'Création ou agrandissement de baie (hors poutre)', 'u', 1650, 10, 'mo'],
    ['PLA-01', 'Cloison plaque de plâtre BA13 sur ossature 72/48', 'm²', 52, 10, 'mat'],
    ['PLA-02', 'Cloison hydrofuge BA13 H pour pièce humide', 'm²', 58, 10, 'mat'],
    ['PLA-03', 'Faux plafond en plaque de plâtre sur ossature', 'm²', 48, 10, 'mat'],
    ['PLA-04', 'Doublage isolant thermo-acoustique (plâtre + isolant 100 mm)', 'm²', 49, 5.5, 'mat'],
    ['PLA-05', 'Bandes, enduits et finition des joints', 'm²', 9, 10, 'mo'],
    ['PLA-06', 'Coffrage de gaines et habillage', 'ml', 42, 10, 'mat'],
    ['ISO-01', 'Isolation des combles perdus par soufflage (R ≥ 7)', 'm²', 28, 5.5, 'mat'],
    ['ISO-02', 'Isolation des rampants sous toiture (laine 200 mm + membrane)', 'm²', 62, 5.5, 'mat'],
    ['ISO-03', 'Isolation des murs par l\'intérieur (laine + ossature + BA13)', 'm²', 68, 5.5, 'mat'],
    ['ISO-04', 'Pare-vapeur et traitement de l\'étanchéité à l\'air', 'm²', 9, 5.5, 'mat'],
    ['ISO-05', 'VMC simple flux hygroréglable (fourniture et pose)', 'u', 980, 5.5, 'mat'],
    ['ISO-06', 'Trappe d\'accès aux combles isolée', 'u', 240, 5.5, 'mat'],
    ['PLB-01', 'Création d\'alimentation et d\'évacuation (par point d\'eau)', 'point', 165, 10, 'mo'],
    ['PLB-02', 'Receveur de douche extra-plat 90×120 + bonde (fourniture et pose)', 'u', 520, 10, 'mat'],
    ['PLB-03', 'Douche à l\'italienne carrelée (forme de pente, siphon, natte)', 'forfait', 1450, 10, 'mo'],
    ['PLB-04', 'Paroi de douche vitrée fixe 8 mm (fourniture et pose)', 'u', 560, 10, 'mat'],
    ['PLB-05', 'Colonne de douche thermostatique', 'u', 420, 10, 'mat'],
    ['PLB-06', 'Meuble vasque 80 cm + miroir (fourniture et pose)', 'u', 890, 10, 'mat'],
    ['PLB-07', 'Meuble double vasque 120 cm + miroir (fourniture et pose)', 'u', 1490, 10, 'mat'],
    ['PLB-08', 'Mitigeur de lavabo', 'u', 145, 10, 'mat'],
    ['PLB-09', 'WC suspendu avec bâti-support (fourniture et pose)', 'u', 920, 10, 'mat'],
    ['PLB-10', 'WC à poser (fourniture et pose)', 'u', 420, 10, 'mat'],
    ['PLB-11', 'Baignoire acrylique 170×75 + tablier (fourniture et pose)', 'u', 980, 10, 'mat'],
    ['PLB-12', 'Ballon d\'eau chaude 200 L (fourniture et pose)', 'u', 1250, 10, 'mat'],
    ['PLB-13', 'Évier + mitigeur de cuisine (fourniture et pose)', 'u', 380, 10, 'mat'],
    ['PLB-14', 'Raccordement lave-vaisselle ou lave-linge', 'u', 95, 10, 'mo'],
    ['PLB-15', 'Remplacement d\'alimentation en PER', 'ml', 38, 10, 'mat'],
    ['ELE-01', 'Mise en sécurité électrique (tableau, différentiels, terre)', 'forfait', 1450, 10, 'mo'],
    ['ELE-02', 'Tableau électrique neuf pré-équipé', 'u', 1150, 10, 'mat'],
    ['ELE-03', 'Rénovation électrique complète aux normes NF C 15-100', 'm²', 95, 10, 'mo'],
    ['ELE-04', 'Prise de courant 16 A encastrée', 'u', 75, 10, 'mat'],
    ['ELE-05', 'Point lumineux (DCL + interrupteur)', 'u', 110, 10, 'mat'],
    ['ELE-06', 'Spot LED encastré basse consommation', 'u', 85, 10, 'mat'],
    ['ELE-07', 'Ligne spécialisée (four, plaque, lave-linge…)', 'u', 190, 10, 'mat'],
    ['ELE-08', 'Sèche-serviettes électrique 750 W (fourniture et pose)', 'u', 520, 10, 'mat'],
    ['ELE-09', 'Visiophone (fourniture et pose)', 'u', 450, 10, 'mat'],
    ['ELE-10', 'Radiateur électrique à inertie (fourniture et pose)', 'u', 690, 10, 'mat'],
    ['ELE-11', 'Prise RJ45 / TV', 'u', 95, 10, 'mat'],
    ['CAR-01', 'Pose de carrelage au sol (main-d\'œuvre, colle, joints)', 'm²', 48, 10, 'mo'],
    ['CAR-02', 'Carrelage sol grès cérame — gamme Essentielle', 'm²', 24, 10, 'mat', 'E'],
    ['CAR-03', 'Carrelage sol grès cérame — gamme Confort', 'm²', 42, 10, 'mat', 'C'],
    ['CAR-04', 'Carrelage sol grand format — gamme Prestige', 'm²', 78, 10, 'mat', 'P'],
    ['CAR-05', 'Pose de faïence murale (main-d\'œuvre, colle, joints)', 'm²', 52, 10, 'mo'],
    ['CAR-06', 'Faïence murale — gamme Essentielle', 'm²', 22, 10, 'mat', 'E'],
    ['CAR-07', 'Faïence murale — gamme Confort', 'm²', 39, 10, 'mat', 'C'],
    ['CAR-08', 'Faïence grand format — gamme Prestige', 'm²', 82, 10, 'mat', 'P'],
    ['CAR-09', 'Système d\'étanchéité sous carrelage (SPEC)', 'm²', 34, 10, 'mat'],
    ['CAR-10', 'Plinthes carrelées', 'ml', 16, 10, 'mat'],
    ['CAR-11', 'Crédence carrelée de cuisine (fourniture et pose)', 'm²', 95, 10, 'mat'],
    ['CAR-12', 'Profilés de finition et angles inox', 'ml', 14, 10, 'mat'],
    ['PEI-01', 'Préparation des supports (rebouchage, ponçage, impression)', 'm²', 9, 10, 'mo'],
    ['PEI-02', 'Enduit de lissage complet', 'm²', 14, 10, 'mo'],
    ['PEI-03', 'Peinture murs 2 couches — gamme Essentielle (acrylique mat)', 'm²', 16, 10, 'mat', 'E'],
    ['PEI-04', 'Peinture murs 2 couches — gamme Confort (velours lessivable)', 'm²', 21, 10, 'mat', 'C'],
    ['PEI-05', 'Peinture murs 2 couches — gamme Prestige (minérale haut de gamme)', 'm²', 29, 10, 'mat', 'P'],
    ['PEI-06', 'Peinture plafond 2 couches', 'm²', 22, 10, 'mat'],
    ['PEI-07', 'Peinture de porte (2 faces) ou boiserie', 'u', 110, 10, 'mat'],
    ['PEI-08', 'Pose de papier peint intissé (hors fourniture)', 'm²', 18, 10, 'mo'],
    ['PEI-09', 'Peinture de radiateur', 'u', 75, 10, 'mat'],
    ['SOL-01', 'Pose de parquet contrecollé (main-d\'œuvre + sous-couche)', 'm²', 32, 10, 'mo'],
    ['SOL-02', 'Parquet contrecollé chêne — gamme Essentielle', 'm²', 38, 10, 'mat', 'E'],
    ['SOL-03', 'Parquet contrecollé chêne — gamme Confort', 'm²', 58, 10, 'mat', 'C'],
    ['SOL-04', 'Parquet chêne massif / point de Hongrie — gamme Prestige', 'm²', 105, 10, 'mat', 'P'],
    ['SOL-05', 'Sol vinyle LVT clipsable (fourniture et pose)', 'm²', 49, 10, 'mat'],
    ['SOL-06', 'Ponçage et vitrification de parquet existant', 'm²', 34, 10, 'mo'],
    ['SOL-07', 'Plinthes bois MDF peintes (fourniture et pose)', 'ml', 14, 10, 'mat'],
    ['SOL-08', 'Barre de seuil / transition', 'u', 28, 10, 'mat'],
    ['MEN-01', 'Bloc-porte intérieur prépeint (fourniture et pose)', 'u', 420, 10, 'mat'],
    ['MEN-02', 'Porte coulissante à galandage (fourniture et pose)', 'u', 1150, 10, 'mat'],
    ['MEN-03', 'Fenêtre PVC double vitrage Uw ≤ 1,3 (fourniture et pose)', 'u', 890, 5.5, 'mat'],
    ['MEN-04', 'Porte-fenêtre PVC double vitrage (fourniture et pose)', 'u', 1380, 5.5, 'mat'],
    ['MEN-05', 'Fenêtre aluminium à rupture de pont thermique (fourniture et pose)', 'u', 1290, 5.5, 'mat'],
    ['MEN-06', 'Volet roulant électrique (fourniture et pose)', 'u', 640, 10, 'mat'],
    ['MEN-07', 'Porte d\'entrée isolante (fourniture et pose)', 'u', 2350, 5.5, 'mat'],
    ['MEN-08', 'Placard sur mesure (façades + aménagement intérieur)', 'ml', 690, 10, 'mat'],
    ['MEN-09', 'Habillage et tablette de fenêtre', 'u', 95, 10, 'mat'],
    ['CUI-01', 'Pose de cuisine équipée (meubles, réglages, finitions)', 'ml', 210, 10, 'mo'],
    ['CUI-02', 'Meubles de cuisine — gamme Essentielle', 'ml', 450, 10, 'mat', 'E'],
    ['CUI-03', 'Meubles de cuisine — gamme Confort', 'ml', 780, 10, 'mat', 'C'],
    ['CUI-04', 'Meubles de cuisine — gamme Prestige', 'ml', 1350, 10, 'mat', 'P'],
    ['CUI-05', 'Plan de travail stratifié (fourniture et pose)', 'ml', 140, 10, 'mat'],
    ['CUI-06', 'Plan de travail quartz (fourniture et pose)', 'ml', 520, 10, 'mat'],
    ['CUI-07', 'Îlot central (structure + plan de travail)', 'forfait', 2400, 10, 'mat'],
    ['CUI-08', 'Pose et raccordement de l\'électroménager', 'forfait', 290, 10, 'mo'],
    ['CUI-09', 'Hotte aspirante (fourniture et pose)', 'u', 480, 10, 'mat'],
    ['CHA-01', 'Pompe à chaleur air/eau (fourniture et pose)', 'u', 11500, 5.5, 'mat'],
    ['CHA-02', 'Chaudière gaz à condensation (fourniture et pose)', 'u', 4200, 5.5, 'mat'],
    ['CHA-03', 'Radiateur eau chaude acier (fourniture et pose)', 'u', 520, 10, 'mat'],
    ['CHA-04', 'Plancher chauffant hydraulique', 'm²', 75, 10, 'mat'],
    ['CHA-05', 'Thermostat connecté programmable', 'u', 290, 5.5, 'mat'],
    ['CHA-06', 'Désembouage du circuit de chauffage', 'forfait', 480, 10, 'mo'],
    ['DIV-01', 'Nettoyage de fin de chantier', 'forfait', 220, 10, 'mo'],
    ['DIV-02', 'Main-d\'œuvre — compagnon qualifié', 'h', 48, 10, 'mo'],
    ['DIV-03', 'Main-d\'œuvre — chef d\'équipe', 'h', 56, 10, 'mo'],
    ['DIV-04', 'Location d\'échafaudage', 'semaine', 380, 10, 'mat'],
    ['DIV-05', 'Frais de déplacement et d\'approvisionnement', 'forfait', 90, 10, 'mo'],
    ['DIV-06', 'Diagnostic amiante avant travaux (sous-traité)', 'forfait', 390, 20, 'mo'],
  ].map(([code, designation, unite, pu, tva, type, gamme]) => ({ id: code, code, cat: CATS[code.slice(0, 3)], designation, unite, pu, tva, type, gamme: gamme || null }));

  window.LIB_CATS = CATS;

  window.makeSeed = function makeSeed() {
    const T = U.TODAY();
    const D = (n) => U.iso(U.addDays(T, n));
    const mon = U.startOfWeek(T);
    const W = (n) => U.iso(U.addDays(mon, n));
    const firstOfMonth = new Date(T.getFullYear(), T.getMonth(), 1);
    const inMonth = (n) => { const d = U.addDays(T, n); return U.iso(d < firstOfMonth ? firstOfMonth : d); };
    const lib = JSON.parse(JSON.stringify(LIB));
    const byCode = Object.fromEntries(lib.map((x) => [x.code, x]));
    let lineId = 0;
    const L = (code, q, p) => { const x = byCode[code]; return { id: 'l' + ++lineId, type: 'ligne', code, designation: x.designation, precision: p || '', unite: x.unite, qte: q, pu: x.pu, tva: x.tva }; };
    const LOT = (t) => ({ id: 'l' + ++lineId, type: 'lot', designation: t });

    /* ---------------- Entreprise ---------------- */
    const entreprise = {
      nom: 'Lemaire Rénovation', slogan: 'La rénovation sans mauvaise surprise', patron: 'Thomas Lemaire', prenomPatron: 'Thomas',
      adresse: '14 rue des Artisans', cp: '69003', ville: 'Lyon', tel: '04 65 71 00 42', email: 'contact@lemaire-renovation.fr', web: 'lemaire-renovation.fr',
      forme: 'SARL au capital de 20 000 €', siret: '123 456 789 00012', rcs: 'RCS Lyon 123 456 789', tvaIntra: 'FR12 123456789', ape: '4339Z',
      logo: null,
      mentions: {
        validiteJours: 30, acomptePct: 30,
        conditions: 'Acompte de 30 % à la signature, 40 % à mi-chantier, solde à la réception des travaux. Règlement par virement ou chèque.',
        delais: 'Date de démarrage à convenir ensemble à la signature du devis.',
        legales: 'Devis gratuit. Prix fournitures et main-d\'œuvre compris, sauf mention contraire. Tout travail supplémentaire fera l\'objet d\'un avenant signé. Pénalités de retard : 3 fois le taux d\'intérêt légal. Indemnité forfaitaire pour frais de recouvrement : 40 €.',
        tva: 'TVA à taux réduit (10 % / 5,5 %) : le client atteste que les travaux portent sur un logement achevé depuis plus de deux ans et affecté à l\'habitation.',
        assurance: 'Garantie décennale — contrat n° RD-2026-0472 — Lyonnaise de Garanties BTP — couverture France métropolitaine.',
      },
      objectifMensuel: 65000,
    };

    /* ---------------- Ouvriers ---------------- */
    const ouvriers = [
      { id: 'o-karim', prenom: 'Karim', nom: 'Belkacem', metier: 'Chef d\'équipe · Maçon', tel: '06 39 98 00 11', couleur: '#7C3AED', depuis: 2014, competences: ['Maçonnerie', 'Gros œuvre', 'Ouverture de murs', 'Coordination'], vehicule: 'Fourgon n° 1', absences: [] },
      { id: 'o-julien', prenom: 'Julien', nom: 'Faure', metier: 'Plombier-chauffagiste', tel: '06 39 98 00 12', couleur: '#0EA5E9', depuis: 2017, competences: ['Plomberie', 'Sanitaires', 'Chauffage', 'Soudure cuivre'], vehicule: 'Fourgon n° 2', absences: [] },
      { id: 'o-antoine', prenom: 'Antoine', nom: 'Mercier', metier: 'Électricien', tel: '06 39 98 00 13', couleur: '#F59E0B', depuis: 2019, competences: ['NF C 15-100', 'Tableaux', 'Domotique', 'Éclairage LED'], vehicule: 'Utilitaire n° 3', absences: [] },
      { id: 'o-lea', prenom: 'Léa', nom: 'Marchand', metier: 'Peintre-décoratrice', tel: '06 39 98 00 14', couleur: '#EC4899', depuis: 2020, competences: ['Peinture', 'Enduits', 'Papier peint', 'Finitions'], vehicule: '—', absences: [{ date: W(4), motif: 'Congé' }] },
      { id: 'o-romain', prenom: 'Romain', nom: 'Girard', metier: 'Menuisier-poseur', tel: '06 39 98 00 15', couleur: '#10B981', depuis: 2016, competences: ['Menuiseries', 'Cuisines', 'Parquet', 'Placards'], vehicule: 'Fourgon n° 4', absences: [{ date: W(2), motif: 'Formation' }] },
      { id: 'o-yanis', prenom: 'Yanis', nom: 'Benhamou', metier: 'Carreleur-plaquiste', tel: '06 39 98 00 16', couleur: '#6366F1', depuis: 2021, competences: ['Carrelage', 'Faïence', 'Plaques de plâtre', 'Étanchéité'], vehicule: '—', absences: [] },
    ];

    /* ---------------- Clients ---------------- */
    const C = (id, civ, prenom, nom, tel, email, adresse, cp, ville, source, depuis, notes, echanges) => ({ id, civ, prenom, nom, tel, email, adresse, cp, ville, type: 'Particulier', source, depuis, notes, echanges: echanges.map((e, i) => ({ id: id + '-e' + i, date: e[0], type: e[1], texte: e[2] })) });
    const clients = [
      C('c-dupont', 'Mme', 'Claire', 'Dupont', '06 39 98 01 01', 'claire.dupont@exemple.fr', '12 rue des Lilas', '69300', 'Caluire-et-Cuire', 'Bouche-à-oreille', D(-75), 'Maison des années 80. Très attentive aux finitions. Préfère être appelée après 18 h.', [
        [D(-62), 'appel', 'Premier appel : salle de bain à refaire entièrement, baignoire à remplacer par une douche à l\'italienne.'],
        [D(-55), 'visite', 'Visite technique avec Thomas. Pièce de 6 m², faïence sur 2,20 m, WC à suspendre.'],
        [D(-50), 'devis', 'Devis D-' + T.getFullYear() + '-0118 envoyé par e-mail.'],
        [D(-41), 'signature', 'Devis signé, acompte de 30 % reçu.'],
        [D(-3), 'devis', 'Devis peinture entrée et couloir envoyé.'],
      ]),
      C('c-martin', 'M. et Mme', 'Sébastien et Aurélie', 'Martin', '06 39 98 01 02', 'famille.martin@exemple.fr', '8 avenue Jean Jaurès', '69100', 'Villeurbanne', 'Site internet', D(-90), 'Cuisine ouverte sur le séjour. Deux enfants, chantier en site occupé.', [
        [D(-80), 'email', 'Demande de devis via le site pour une cuisine ouverte.'],
        [D(-72), 'visite', 'Visite : linéaire de 5,5 m, îlot central souhaité, sol à changer.'],
        [D(-60), 'signature', 'Devis cuisine signé.'],
        [D(-11), 'devis', 'Devis remplacement des fenêtres envoyé.'],
      ]),
      C('c-bernard', 'M.', 'Hugo', 'Bernard', '06 39 98 01 03', 'hugo.bernard@exemple.fr', '27 rue Duguesclin', '69006', 'Lyon 6e', 'Recommandation', D(-120), 'Appartement haussmannien de 72 m² au 3e étage sans ascenseur. Syndic prévenu.', [
        [D(-110), 'appel', 'Achat d\'un T3 à rénover entièrement avant emménagement.'],
        [D(-100), 'visite', 'Visite complète avec métrés. Électricité à refaire, parquet à poser.'],
        [D(-70), 'signature', 'Devis rénovation complète signé.'],
        [D(-2), 'devis', 'Devis placards sur mesure envoyé.'],
      ]),
      C('c-leroy', 'Mme', 'Nathalie', 'Leroy', '06 39 98 01 04', 'n.leroy@exemple.fr', '5 chemin des Vignes', '69160', 'Tassin-la-Demi-Lune', 'Salon de l\'habitat', D(-60), 'Maison de 1975, factures de chauffage élevées. Dossier d\'aides en cours.', [
        [D(-45), 'visite', 'Visite : combles perdus de 85 m² non isolés, 6 menuiseries simple vitrage.'],
        [D(-30), 'devis', 'Devis isolation + menuiseries envoyé.'],
        [inMonth(-9), 'signature', 'Devis signé. Démarrage lundi prochain.'],
        [D(-4), 'relance', 'Relance devis volets roulants par SMS.'],
      ]),
      C('c-garnier', 'M.', 'Pierre', 'Garnier', '06 39 98 01 05', 'pierre.garnier@exemple.fr', '41 rue Sully', '69006', 'Lyon 6e', 'Bouche-à-oreille', D(-150), 'Client très satisfait du séjour. Pense à la salle de bain parentale.', [
        [D(-50), 'signature', 'Devis séjour signé.'],
        [D(-12), 'note', 'Réception des travaux du séjour sans réserve. Avis 5 étoiles laissé.'],
        [D(-20), 'devis', 'Devis salle de bain parentale envoyé.'],
        [D(-8), 'relance', 'Relance par téléphone : hésite sur la gamme de faïence.'],
      ]),
      C('c-rousseau', 'M. et Mme', 'Marc et Isabelle', 'Rousseau', '06 39 98 01 06', 'rousseau.famille@exemple.fr', '16 allée des Tilleuls', '69130', 'Écully', 'Recommandation', D(-140), 'Ouverture du mur entre cuisine et salon. Bureau d\'études mandaté.', [
        [D(-95), 'signature', 'Devis ouverture de mur porteur signé.'],
        [D(-30), 'note', 'Retard de livraison de la poutre (fournisseur). Client informé.'],
        [D(-25), 'devis', 'Devis véranda envoyé.'],
        [D(-9), 'note', 'Projet véranda reporté à l\'an prochain.'],
      ]),
      C('c-chevalier', 'Mme', 'Sophie', 'Chevalier', '06 39 98 01 07', 'sophie.chevalier@exemple.fr', '3 rue Auguste Comte', '69002', 'Lyon 2e', 'Site internet', D(-45), 'Appartement en étage, accès par cour intérieure. Code : 2468B.', [
        [D(-40), 'visite', 'Visite salle d\'eau de 4 m² + WC.'],
        [inMonth(-15), 'signature', 'Devis salle d\'eau signé.'],
        [D(-8), 'devis', 'Devis cuisine envoyé.'],
      ]),
      C('c-lefevre', 'M.', 'Olivier', 'Lefèvre', '06 39 98 01 08', 'olivier.lefevre@exemple.fr', '22 rue de la République', '69800', 'Saint-Priest', 'Panneau de chantier', D(-35), 'Maison de ville de 95 m². Électricité d\'origine (1962).', [
        [D(-28), 'visite', 'Visite : électricité dangereuse, cloisons à reprendre.'],
        [inMonth(-6), 'signature', 'Devis électricité + plâtrerie signé.'],
        [D(-1), 'appel', 'Souhaite aussi aménager les combles : visite à prévoir.'],
      ]),
      C('c-morel', 'M.', 'Thierry', 'Morel', '06 39 98 01 09', 'thierry.morel@exemple.fr', '9 rue de la Paix', '69600', 'Oullins', 'Site internet', D(-6), 'Cuisine de 12 m² à refaire, budget annoncé 15 000 €.', [
        [D(-6), 'email', 'Demande via le site : cuisine complète.'],
        [D(-4), 'appel', 'Appel de qualification, visite fixée.'],
      ]),
      C('c-fontaine', 'Mme', 'Camille', 'Fontaine', '06 39 98 01 10', 'camille.fontaine@exemple.fr', '18 rue Vauban', '69110', 'Sainte-Foy-lès-Lyon', 'Recommandation', D(-30), 'Recommandée par Mme Dupont. Salle de bain de 7 m².', [
        [D(-24), 'visite', 'Visite : baignoire à conserver, douche à créer.'],
        [D(-9), 'devis', 'Devis salle de bain envoyé par e-mail.'],
      ]),
      C('c-lambert', 'M. et Mme', 'Yves et Martine', 'Lambert', '06 39 98 01 11', 'lambert.yves@exemple.fr', '7 impasse des Cerisiers', '69340', 'Francheville', 'Salon de l\'habitat', D(-3), 'Rénovation énergétique globale : pompe à chaleur + isolation.', [
        [D(-3), 'appel', 'Contact au salon : remplacer la chaudière fioul et isoler.'],
      ]),
      C('c-bonnet', 'Mme', 'Élodie', 'Bonnet', '06 39 98 01 12', 'elodie.bonnet@exemple.fr', '52 cours Gambetta', '69003', 'Lyon 3e', 'Bouche-à-oreille', D(-70), 'Appartement T2. Avait choisi un autre artisan pour sa salle de bain.', [
        [D(-60), 'devis', 'Devis salle de bain envoyé.'],
        [D(-40), 'note', 'Perdu : a choisi un artisan moins cher.'],
        [D(-2), 'email', 'Nouvelle demande : peinture complète du T2.'],
      ]),
      C('c-roux', 'M.', 'Damien', 'Roux', '06 39 98 01 13', 'damien.roux@exemple.fr', '31 avenue Franklin Roosevelt', '69500', 'Bron', 'Site internet', D(-40), 'Cuisine en L, souhaite démarrer au printemps.', [
        [D(-33), 'visite', 'Visite cuisine.'],
        [D(-25), 'devis', 'Devis cuisine envoyé.'],
        [D(-12), 'relance', 'Relance par e-mail, pas de réponse.'],
      ]),
      C('c-perrin', 'Mme', 'Hélène', 'Perrin', '06 39 98 01 14', 'helene.perrin@exemple.fr', '4 chemin du Lac', '69260', 'Charbonnières-les-Bains', 'Recommandation', D(-5), 'Cuisine + séjour, maison avec grande hauteur sous plafond.', [
        [D(-5), 'appel', 'Appel : souhaite ouvrir la cuisine sur le séjour.'],
      ]),
      C('c-guerin', 'M.', 'Nicolas', 'Guérin', '06 39 98 01 15', 'nicolas.guerin@exemple.fr', '63 avenue Jean Jaurès', '69007', 'Lyon 7e', 'Site internet', D(-1), 'Salle de bain + WC dans un appartement des années 60.', [
        [D(-1), 'email', 'Demande de rappel pour une salle de bain + WC.'],
      ]),
    ];

    /* ---------------- Devis ---------------- */
    const Y = T.getFullYear();
    const tmpl = {
      sdbDupont: () => [LOT('Préparation et dépose'), L('PRE-01', 1), L('PRE-02', 3, 'Baignoire, lavabo et WC'), L('PRE-03', 18), L('PRE-04', 6), L('PRE-08', 1),
        LOT('Plomberie et sanitaires'), L('PLB-01', 4), L('PLB-03', 1, 'Douche 90×140'), L('PLB-04', 1), L('PLB-05', 1), L('PLB-06', 1), L('PLB-08', 1), L('PLB-09', 1),
        LOT('Cloisons'), L('PLA-02', 6, 'Coffrage du bâti WC'),
        LOT('Carrelage et faïence'), L('CAR-09', 9), L('CAR-05', 19), L('CAR-07', 21, 'Faïence 30×60 blanc satiné'), L('CAR-01', 6), L('CAR-03', 6.6, 'Grès effet béton 60×60'), L('CAR-12', 6),
        LOT('Électricité'), L('ELE-06', 4), L('ELE-08', 1), L('ELE-04', 1),
        LOT('Finitions'), L('PEI-06', 6), L('MEN-01', 1), L('DIV-01', 1)],
      cuisineMartin: () => [LOT('Dépose'), L('PRE-06', 1), L('PRE-07', 24), L('PRE-08', 1),
        LOT('Électricité et plomberie'), L('ELE-07', 3), L('ELE-04', 6), L('ELE-06', 5), L('PLB-01', 2), L('PLB-13', 1), L('PLB-14', 2),
        LOT('Cuisine'), L('CUI-03', 5.5), L('CUI-01', 5.5), L('CUI-05', 5.5), L('CUI-07', 1), L('CUI-09', 1), L('CUI-08', 1), L('CAR-11', 3),
        LOT('Sols et murs'), L('SOL-05', 24), L('PEI-01', 38), L('PEI-04', 38), L('PEI-06', 24), L('DIV-01', 1)],
      t3Bernard: () => [LOT('Préparation et démolition'), L('PRE-01', 1), L('PRE-05', 14), L('PRE-07', 64), L('PRE-11', 120), L('PRE-08', 2),
        LOT('Électricité'), L('ELE-03', 72), L('ELE-11', 3),
        LOT('Plâtrerie'), L('PLA-01', 22), L('PLA-03', 18), L('PLA-05', 40),
        LOT('Salle de bain'), L('PLB-01', 4), L('PLB-02', 1), L('PLB-04', 1), L('PLB-05', 1), L('PLB-06', 1), L('PLB-09', 1), L('CAR-09', 6), L('CAR-05', 16), L('CAR-07', 17.5), L('CAR-01', 4), L('CAR-03', 4.5),
        LOT('Sols'), L('SOL-01', 60), L('SOL-03', 64), L('SOL-07', 70),
        LOT('Peinture et menuiseries'), L('PEI-01', 210), L('PEI-04', 190), L('PEI-06', 72), L('MEN-01', 5), L('DIV-01', 1)],
      isoLeroy: () => [LOT('Isolation des combles'), L('ISO-01', 85, 'Ouate de cellulose, R = 7,5'), L('ISO-06', 1), L('ISO-04', 12, 'Traitement des passages de gaines'), L('ISO-05', 1),
        LOT('Menuiseries'), L('PRE-10', 6), L('MEN-03', 5, 'Fenêtres 2 vantaux, blanc'), L('MEN-04', 1), L('MEN-09', 6),
        LOT('Finitions'), L('DIV-01', 1)],
      sejourGarnier: () => [LOT('Préparation'), L('PRE-01', 1), L('PRE-07', 32), L('PEI-01', 85),
        LOT('Peinture'), L('PEI-02', 85), L('PEI-04', 85, 'Teinte « Argile douce »'), L('PEI-06', 32), L('PEI-07', 2),
        LOT('Parquet'), L('SOL-01', 32), L('SOL-03', 35, 'Chêne naturel verni mat'), L('SOL-07', 26), L('DIV-01', 1)],
      murRousseau: () => [LOT('Études et préparation'), L('MAC-02', 1), L('PRE-01', 1), L('DIV-04', 2),
        LOT('Gros œuvre'), L('MAC-01', 1, 'Poutre HEB 200, portée 2,80 m'), L('PRE-05', 9), L('MAC-05', 12), L('PRE-08', 1),
        LOT('Second œuvre'), L('PLA-03', 20), L('PLA-05', 30), L('ELE-05', 4), L('ELE-06', 8), L('ELE-04', 6),
        LOT('Finitions'), L('PEI-01', 70), L('PEI-04', 70), L('PEI-06', 38), L('SOL-05', 38), L('DIV-01', 1)],
      sdeChevalier: () => [LOT('Dépose'), L('PRE-01', 1), L('PRE-02', 2), L('PRE-03', 14), L('PRE-04', 4), L('PRE-09', 2),
        LOT('Plomberie'), L('PLB-01', 3), L('PLB-02', 1), L('PLB-04', 1), L('PLB-05', 1), L('PLB-06', 1), L('PLB-08', 1), L('PLB-09', 1),
        LOT('Revêtements'), L('CAR-09', 6), L('CAR-05', 15), L('CAR-07', 16.5), L('CAR-01', 4), L('CAR-03', 4.5),
        LOT('Électricité et finitions'), L('ELE-06', 3), L('ELE-08', 1), L('PEI-06', 4), L('DIV-01', 1)],
      elecLefevre: () => [LOT('Préparation'), L('PRE-01', 1), L('DIV-06', 1),
        LOT('Électricité'), L('ELE-03', 95), L('ELE-02', 1), L('ELE-09', 1), L('ELE-11', 4),
        LOT('Plâtrerie et isolation'), L('PLA-04', 60), L('PLA-03', 45), L('PLA-01', 20), L('PLA-05', 120),
        LOT('Évacuation et nettoyage'), L('PRE-08', 1), L('DIV-01', 1)],
      fenetresMartin: () => [LOT('Menuiseries'), L('PRE-10', 5), L('MEN-03', 4), L('MEN-04', 1), L('MEN-09', 5), L('DIV-01', 1)],
      cuisineChevalier: () => [LOT('Dépose'), L('PRE-06', 1), L('PRE-09', 2), LOT('Réseaux'), L('ELE-07', 3), L('ELE-04', 4), L('PLB-01', 2), L('PLB-13', 1),
        LOT('Cuisine'), L('CUI-03', 4.5), L('CUI-01', 4.5), L('CUI-06', 4.5), L('CUI-09', 1), L('CUI-08', 1), L('CAR-11', 2.5), LOT('Finitions'), L('PEI-04', 22), L('DIV-01', 1)],
      placardsBernard: () => [LOT('Agencement'), L('MEN-08', 5, 'Façades laquées blanc mat'), L('ELE-06', 4, 'Éclairage intérieur des placards'), L('DIV-01', 1)],
      peintureDupont: () => [LOT('Peinture'), L('PEI-01', 42), L('PEI-04', 42), L('PEI-06', 9), L('PEI-07', 4)],
      sdbGarnier: () => [LOT('Dépose'), L('PRE-01', 1), L('PRE-02', 3), L('PRE-03', 20), L('PRE-04', 7), L('PRE-08', 1),
        LOT('Plomberie'), L('PLB-01', 5), L('PLB-03', 1), L('PLB-04', 1), L('PLB-05', 1), L('PLB-07', 1), L('PLB-09', 1),
        LOT('Revêtements'), L('CAR-09', 10), L('CAR-05', 21), L('CAR-08', 23, 'Grand format effet marbre'), L('CAR-01', 7), L('CAR-04', 7.7), L('CAR-12', 8),
        LOT('Électricité et finitions'), L('ELE-06', 5), L('ELE-08', 1), L('PEI-06', 7), L('DIV-01', 1)],
      cuisineRoux: () => [LOT('Dépose'), L('PRE-06', 1), L('PRE-08', 1), LOT('Réseaux'), L('ELE-07', 3), L('ELE-04', 5), L('ELE-06', 4), L('PLB-01', 2), L('PLB-13', 1), L('PLB-14', 1),
        LOT('Cuisine'), L('CUI-03', 6), L('CUI-01', 6), L('CUI-05', 6), L('CUI-09', 1), L('CUI-08', 1), L('CAR-11', 3.5), LOT('Sol'), L('SOL-05', 16), L('DIV-01', 1)],
      voletsLeroy: () => [LOT('Fermetures'), L('MEN-06', 6, 'Coffre tunnel, manœuvre radio')],
      sdbFontaine: () => [LOT('Dépose'), L('PRE-01', 1), L('PRE-02', 2), L('PRE-03', 16), L('PRE-04', 7), L('PRE-08', 1),
        LOT('Plomberie'), L('PLB-01', 4), L('PLB-02', 1), L('PLB-04', 1), L('PLB-05', 1), L('PLB-07', 1), L('PLB-08', 2), L('PLB-10', 1),
        LOT('Revêtements'), L('CAR-09', 8), L('CAR-05', 17), L('CAR-07', 19), L('CAR-01', 7), L('CAR-03', 7.7),
        LOT('Électricité et finitions'), L('ELE-06', 4), L('ELE-08', 1), L('PEI-06', 7), L('DIV-01', 1)],
    };
    const DV = (o) => Object.assign({ notesIA: [], acompte: 30, archive: false, dateEnvoi: null, dateRelance: null, dateSignature: null, dateVisite: null, heureVisite: null, estimation: null, motifPerte: null, chantierId: null, lignes: [] }, o);
    const devis = [
      // Signés anciens (liés aux chantiers, hors pipeline)
      DV({ id: 'd-dupont-1', numero: 'D-' + Y + '-0118', clientId: 'c-dupont', titre: 'Rénovation complète de la salle de bain', stage: 'signe', archive: true, dateCreation: D(-52), dateEnvoi: D(-50), dateSignature: D(-41), lignes: tmpl.sdbDupont(), chantierId: 'ch-dupont', duree: '3 semaines' }),
      DV({ id: 'd-martin-1', numero: 'D-' + Y + '-0109', clientId: 'c-martin', titre: 'Cuisine ouverte sur séjour', stage: 'signe', archive: true, dateCreation: D(-68), dateEnvoi: D(-66), dateSignature: D(-60), lignes: tmpl.cuisineMartin(), chantierId: 'ch-martin', duree: '4 semaines' }),
      DV({ id: 'd-bernard-1', numero: 'D-' + Y + '-0102', clientId: 'c-bernard', titre: 'Rénovation complète T3 haussmannien (72 m²)', stage: 'signe', archive: true, dateCreation: D(-90), dateEnvoi: D(-88), dateSignature: D(-70), lignes: tmpl.t3Bernard(), chantierId: 'ch-bernard', duree: '9 semaines' }),
      DV({ id: 'd-garnier-1', numero: 'D-' + Y + '-0114', clientId: 'c-garnier', titre: 'Peinture et parquet du séjour', stage: 'signe', archive: true, dateCreation: D(-56), dateEnvoi: D(-55), dateSignature: D(-50), lignes: tmpl.sejourGarnier(), chantierId: 'ch-garnier', duree: '2 semaines' }),
      DV({ id: 'd-rousseau-1', numero: 'D-' + Y + '-0098', clientId: 'c-rousseau', titre: 'Ouverture de mur porteur + cuisine-salon', stage: 'signe', archive: true, dateCreation: D(-104), dateEnvoi: D(-102), dateSignature: D(-95), lignes: tmpl.murRousseau(), chantierId: 'ch-rousseau', duree: '5 semaines' }),
      // Pipeline (20)
      DV({ id: 'd-guerin-1', numero: 'D-' + Y + '-0141', clientId: 'c-guerin', titre: 'Salle de bain + WC (appartement années 60)', stage: 'nouveau', dateCreation: D(-1), estimation: 9500 }),
      DV({ id: 'd-bonnet-2', numero: 'D-' + Y + '-0140', clientId: 'c-bonnet', titre: 'Peinture complète d\'un T2', stage: 'nouveau', dateCreation: D(-2), estimation: 4800 }),
      DV({ id: 'd-lambert-1', numero: 'D-' + Y + '-0139', clientId: 'c-lambert', titre: 'Pompe à chaleur + isolation des combles', stage: 'nouveau', dateCreation: D(-3), estimation: 26000 }),
      DV({ id: 'd-morel-1', numero: 'D-' + Y + '-0137', clientId: 'c-morel', titre: 'Cuisine complète 12 m²', stage: 'visite', dateCreation: D(-6), estimation: 14500, dateVisite: U.iso(U.nextWorkday(T, 1)), heureVisite: '17:30' }),
      DV({ id: 'd-perrin-1', numero: 'D-' + Y + '-0138', clientId: 'c-perrin', titre: 'Cuisine ouverte + séjour', stage: 'visite', dateCreation: D(-5), estimation: 18000, dateVisite: U.iso(U.nextWorkday(T, 2)), heureVisite: '10:00' }),
      DV({ id: 'd-lefevre-2', numero: 'D-' + Y + '-0142', clientId: 'c-lefevre', titre: 'Aménagement des combles', stage: 'visite', dateCreation: D(-1), estimation: 21000, dateVisite: U.iso(U.nextWorkday(T, 5)), heureVisite: '09:00' }),
      DV({ id: 'd-fontaine-1', numero: 'D-' + Y + '-0131', clientId: 'c-fontaine', titre: 'Salle de bain avec douche et baignoire', stage: 'envoye', dateCreation: D(-11), dateEnvoi: D(-9), lignes: tmpl.sdbFontaine(), duree: '12 à 14 jours ouvrés' }),
      DV({ id: 'd-martin-2', numero: 'D-' + Y + '-0129', clientId: 'c-martin', titre: 'Remplacement des fenêtres', stage: 'envoye', dateCreation: D(-13), dateEnvoi: D(-11), lignes: tmpl.fenetresMartin(), duree: '3 jours' }),
      DV({ id: 'd-chevalier-2', numero: 'D-' + Y + '-0132', clientId: 'c-chevalier', titre: 'Cuisine sur mesure', stage: 'envoye', dateCreation: D(-10), dateEnvoi: D(-8), lignes: tmpl.cuisineChevalier(), duree: '10 jours ouvrés' }),
      DV({ id: 'd-bernard-2', numero: 'D-' + Y + '-0135', clientId: 'c-bernard', titre: 'Placards sur mesure (entrée et chambres)', stage: 'envoye', dateCreation: D(-3), dateEnvoi: D(-2), lignes: tmpl.placardsBernard(), duree: '4 jours' }),
      DV({ id: 'd-dupont-2', numero: 'D-' + Y + '-0136', clientId: 'c-dupont', titre: 'Peinture entrée et couloir', stage: 'envoye', dateCreation: D(-4), dateEnvoi: D(-3), lignes: tmpl.peintureDupont(), duree: '3 jours' }),
      DV({ id: 'd-garnier-2', numero: 'D-' + Y + '-0124', clientId: 'c-garnier', titre: 'Salle de bain parentale', stage: 'relance', dateCreation: D(-22), dateEnvoi: D(-20), dateRelance: D(-8), lignes: tmpl.sdbGarnier(), duree: '15 jours ouvrés' }),
      DV({ id: 'd-roux-1', numero: 'D-' + Y + '-0121', clientId: 'c-roux', titre: 'Cuisine en L', stage: 'relance', dateCreation: D(-27), dateEnvoi: D(-25), dateRelance: D(-12), lignes: tmpl.cuisineRoux(), duree: '8 jours ouvrés' }),
      DV({ id: 'd-leroy-2', numero: 'D-' + Y + '-0127', clientId: 'c-leroy', titre: 'Volets roulants électriques', stage: 'relance', dateCreation: D(-16), dateEnvoi: D(-14), dateRelance: D(-4), lignes: tmpl.voletsLeroy(), duree: '2 jours' }),
      DV({ id: 'd-leroy-1', numero: 'D-' + Y + '-0125', clientId: 'c-leroy', titre: 'Isolation des combles + menuiseries', stage: 'signe', dateCreation: D(-32), dateEnvoi: D(-30), dateSignature: inMonth(-9), lignes: tmpl.isoLeroy(), chantierId: 'ch-leroy', duree: '6 jours ouvrés' }),
      DV({ id: 'd-lefevre-1', numero: 'D-' + Y + '-0130', clientId: 'c-lefevre', titre: 'Électricité + plâtrerie maison de ville', stage: 'signe', dateCreation: D(-24), dateEnvoi: D(-22), dateSignature: inMonth(-6), lignes: tmpl.elecLefevre(), chantierId: 'ch-lefevre', duree: '5 semaines' }),
      DV({ id: 'd-chevalier-1', numero: 'D-' + Y + '-0123', clientId: 'c-chevalier', titre: 'Salle d\'eau + WC suspendu', stage: 'signe', dateCreation: D(-35), dateEnvoi: D(-34), dateSignature: inMonth(-15), lignes: tmpl.sdeChevalier(), chantierId: 'ch-chevalier', duree: '12 jours ouvrés' }),
      DV({ id: 'd-perrin-0', numero: 'D-' + Y + '-0143', clientId: 'c-perrin', titre: 'Rafraîchissement chambre d\'amis', stage: 'signe', dateCreation: D(-5), dateEnvoi: D(-4), dateSignature: inMonth(-1), lignes: [LOT('Peinture'), L('PEI-01', 38), L('PEI-04', 38), L('PEI-06', 12), L('PEI-07', 1), LOT('Sol'), L('SOL-06', 12)], duree: '3 jours' }),
      DV({ id: 'd-rousseau-2', numero: 'D-' + Y + '-0117', clientId: 'c-rousseau', titre: 'Véranda sur terrasse', stage: 'perdu', dateCreation: D(-27), dateEnvoi: D(-25), estimation: 28400, motifPerte: 'Projet reporté à l\'an prochain' }),
      DV({ id: 'd-bonnet-1', numero: 'D-' + Y + '-0093', clientId: 'c-bonnet', titre: 'Salle de bain', stage: 'perdu', dateCreation: D(-62), dateEnvoi: D(-60), estimation: 8900, motifPerte: 'A choisi un artisan moins cher' }),
    ];

    /* ---------------- Chantiers ---------------- */
    const S = (label, done, materiel) => ({ id: 'e' + ++lineId, label, done: !!done, materiel: materiel || '' });
    const DEP = (date, fournisseur, libelle, montant, categorie, factureId) => ({ id: 'dp' + ++lineId, date, fournisseur, libelle, montant, categorie, factureId: factureId || null });
    const chantiers = [
      { id: 'ch-dupont', clientId: 'c-dupont', devisId: 'd-dupont-1', titre: 'Rénovation complète de la salle de bain', type: 'Salle de bain', adresse: '12 rue des Lilas', cp: '69300', ville: 'Caluire-et-Cuire', statut: 'en_cours', debut: D(-12), fin: D(9), budget: 9800, couleur: '#7C3AED', photo: IMG(P.sdb1), equipe: ['o-julien', 'o-yanis', 'o-antoine'],
        acces: 'Clés chez la voisine du n° 14 (Mme Roche). Stationnement possible devant le garage.',
        etapes: [S('Protection et dépose des sanitaires', 1), S('Évacuation des gravats', 1), S('Alimentations et évacuations', 1, 'Poste à souder, raccords PER'), S('Forme de pente et receveur', 1), S('Cloison hydrofuge du bâti WC', 1), S('Étanchéité sous carrelage (SPEC)', 1), S('Pose de la faïence murale', 1, 'Carrelette, colle C2, croisillons 2 mm'), S('Pose du carrelage au sol', 0, 'Carrelette, niveau laser, colle flex'), S('Électricité : spots et sèche-serviettes', 0, 'Spots LED, perforateur'), S('Pose du meuble vasque, WC et paroi', 0, 'Visseuse, silicone sanitaire'), S('Peinture du plafond', 0, 'Ponceuse, rouleau plafond'), S('Nettoyage et réception', 0)],
        photos: { avant: [IMG(P.plans, 900)], pendant: [IMG(P.perceuse, 900), IMG(P.outil, 900)], apres: [] },
        depenses: [], notes: [{ id: 'n1', date: D(-5), auteur: 'Yanis', texte: 'Faïence posée sur les 3 murs. Il manque 2 m² de plinthes, commandées.' }, { id: 'n2', date: D(-2), auteur: 'Thomas', texte: 'La cliente valide le grès effet béton pour le sol.' }] },
      { id: 'ch-martin', clientId: 'c-martin', devisId: 'd-martin-1', titre: 'Cuisine ouverte sur séjour', type: 'Cuisine', adresse: '8 avenue Jean Jaurès', cp: '69100', ville: 'Villeurbanne', statut: 'en_cours', debut: D(-8), fin: D(16), budget: 16200, couleur: '#10B981', photo: IMG(P.cuis1), equipe: ['o-romain', 'o-julien', 'o-antoine'],
        acces: 'Famille présente le matin. Sonner à l\'interphone « Martin ».',
        etapes: [S('Dépose de l\'ancienne cuisine', 1), S('Évacuation des gravats', 1), S('Lignes électriques spécialisées', 1, 'Gaines ICTA, tire-fil'), S('Alimentations et évacuations', 1), S('Pose du sol vinyle', 0, 'Cutter, maillet, cales de dilatation'), S('Montage des meubles bas et hauts', 0, 'Visseuse, niveau, serre-joints'), S('Îlot central', 0), S('Plan de travail et crédence', 0, 'Scie plongeante, défonceuse'), S('Raccordement électroménager', 0), S('Peinture des murs', 0, 'Ponceuse girafe, rouleaux'), S('Nettoyage et réception', 0)],
        photos: { avant: [], pendant: [IMG(P.bois, 900)], apres: [] }, depenses: [], notes: [{ id: 'n3', date: D(-3), auteur: 'Romain', texte: 'Livraison des meubles prévue jeudi matin. Prévoir deux personnes pour décharger.' }] },
      { id: 'ch-bernard', clientId: 'c-bernard', devisId: 'd-bernard-1', titre: 'Rénovation complète T3 haussmannien (72 m²)', type: 'Rénovation complète', adresse: '27 rue Duguesclin', cp: '69006', ville: 'Lyon 6e', statut: 'en_cours', debut: D(-15), fin: D(35), budget: 34500, couleur: '#F59E0B', photo: IMG(P.appt1), equipe: ['o-karim', 'o-antoine', 'o-yanis', 'o-lea'],
        acces: '3e étage sans ascenseur. Digicode 4521A. Badge parking chez Thomas.',
        etapes: [S('Protection des parties communes', 1), S('Démolition des cloisons', 1, 'Perforateur, masses, big-bags'), S('Dépose des sols et papiers peints', 1), S('Électricité : saignées et gaines', 0, 'Rainureuse, aspirateur chantier'), S('Cloisons et faux plafonds', 0, 'Lève-plaque, visseuse'), S('Salle de bain', 0), S('Bandes et enduits', 0), S('Pose du parquet', 0, 'Scie à onglet, cales'), S('Peintures', 0), S('Pose des portes', 0), S('Nettoyage et réception', 0)],
        photos: { avant: [IMG(P.appt2, 900)], pendant: [IMG(P.site, 900)], apres: [] }, depenses: [], notes: [{ id: 'n4', date: D(-4), auteur: 'Karim', texte: 'Cloisons démolies. Le plancher est en bon état, pas de reprise à prévoir.' }] },
      { id: 'ch-leroy', clientId: 'c-leroy', devisId: 'd-leroy-1', titre: 'Isolation des combles + menuiseries', type: 'Rénovation énergétique', adresse: '5 chemin des Vignes', cp: '69160', ville: 'Tassin-la-Demi-Lune', statut: 'a_venir', debut: U.iso(U.addDays(mon, 7)), fin: U.iso(U.addDays(mon, 14)), budget: 10400, couleur: '#0EA5E9', photo: IMG(P.mais1), equipe: ['o-romain', 'o-karim'],
        acces: 'Accès aux combles par la trappe du couloir. Prévoir une échelle de 3 m.',
        etapes: [S('Pose des menuiseries', 0, 'Visseuse à chocs, mousse PU, cales'), S('Habillages et tablettes', 0), S('Traitement de l\'étanchéité à l\'air', 0), S('Soufflage de l\'isolant', 0, 'Machine à souffler (location)'), S('VMC hygroréglable', 0), S('Nettoyage et réception', 0)],
        photos: { avant: [IMG(P.toit, 900)], pendant: [], apres: [] }, depenses: [], notes: [] },
      { id: 'ch-garnier', clientId: 'c-garnier', devisId: 'd-garnier-1', titre: 'Peinture et parquet du séjour', type: 'Peinture & sols', adresse: '41 rue Sully', cp: '69006', ville: 'Lyon 6e', statut: 'termine', debut: D(-35), fin: D(-14), budget: 5900, couleur: '#EC4899', photo: IMG(P.sej1), equipe: ['o-lea', 'o-romain'],
        acces: '',
        etapes: [S('Protection et dépose de la moquette', 1), S('Préparation des murs', 1), S('Enduit de lissage', 1), S('Peinture murs et plafond', 1), S('Pose du parquet', 1), S('Plinthes et finitions', 1), S('Nettoyage et réception', 1)],
        photos: { avant: [IMG(P.vide, 900)], pendant: [IMG(P.rouleau, 900), IMG(P.peintres, 900)], apres: [IMG(P.sej1, 900), IMG(P.sej2, 900)] }, depenses: [], notes: [{ id: 'n5', date: D(-14), auteur: 'Thomas', texte: 'Réception sans réserve. Client ravi, avis 5 étoiles.' }] },
      { id: 'ch-rousseau', clientId: 'c-rousseau', devisId: 'd-rousseau-1', titre: 'Ouverture de mur porteur + cuisine-salon', type: 'Gros œuvre', adresse: '16 allée des Tilleuls', cp: '69130', ville: 'Écully', statut: 'en_retard', debut: D(-30), fin: D(-3), budget: 13600, couleur: '#EF4444', photo: IMG(P.open1), equipe: ['o-karim', 'o-yanis'],
        acces: 'Portail : code 1975. Chien gentil dans le jardin.',
        etapes: [S('Étude de structure', 1), S('Étaiement et protection', 1, 'Étais, bastaings'), S('Ouverture du mur et pose de la poutre', 1, 'Scie murale, palan'), S('Reprises de maçonnerie', 1), S('Démolition de la cloison', 1), S('Faux plafond', 1), S('Électricité', 0, 'Spots, tire-fil'), S('Sol vinyle', 0), S('Peintures', 0), S('Nettoyage et réception', 0)],
        photos: { avant: [], pendant: [IMG(P.site, 900), IMG(P.perceuse, 900)], apres: [] }, depenses: [], notes: [{ id: 'n6', date: D(-6), auteur: 'Karim', texte: 'Poutre livrée avec 10 jours de retard. On rattrape, fin prévue la semaine prochaine.' }] },
      { id: 'ch-chevalier', clientId: 'c-chevalier', devisId: 'd-chevalier-1', titre: 'Salle d\'eau + WC suspendu', type: 'Salle de bain', adresse: '3 rue Auguste Comte', cp: '69002', ville: 'Lyon 2e', statut: 'en_cours', debut: D(-14), fin: D(3), budget: 6900, couleur: '#6366F1', photo: IMG(P.sdb4), equipe: ['o-julien', 'o-yanis', 'o-lea'],
        acces: 'Accès par la cour intérieure, code 2468B. Monter le matériel par l\'escalier de service.',
        etapes: [S('Dépose et évacuation', 1), S('Plomberie', 1), S('Receveur et étanchéité', 1), S('Faïence murale', 1), S('Carrelage au sol', 1), S('Pose de la paroi et du meuble', 1), S('Électricité', 1), S('Peinture du plafond', 0, 'Rouleau, perche, bâches'), S('Joints silicone et nettoyage', 0)],
        photos: { avant: [], pendant: [IMG(P.outil, 900)], apres: [IMG(P.sdb4, 900)] }, depenses: [], notes: [] },
      { id: 'ch-lefevre', clientId: 'c-lefevre', devisId: 'd-lefevre-1', titre: 'Rénovation électrique + plâtrerie maison de ville', type: 'Électricité & plâtrerie', adresse: '22 rue de la République', cp: '69800', ville: 'Saint-Priest', statut: 'a_venir', debut: U.iso(U.addDays(mon, 14)), fin: U.iso(U.addDays(mon, 49)), budget: 16100, couleur: '#14B8A6', photo: IMG(P.mais2), equipe: ['o-antoine', 'o-yanis'],
        acces: 'Maison inoccupée pendant les travaux. Boîte à clés : 0712.',
        etapes: [S('Diagnostic amiante', 0), S('Dépose de l\'ancienne installation', 0), S('Saignées et passage des gaines', 0, 'Rainureuse'), S('Doublages isolants', 0), S('Faux plafonds', 0), S('Tableau et appareillage', 0), S('Bandes et enduits', 0), S('Consuel et réception', 0)],
        photos: { avant: [IMG(P.plans, 900)], pendant: [], apres: [] }, depenses: [], notes: [{ id: 'n7', date: D(-1), auteur: 'Thomas', texte: 'Le client veut aussi aménager les combles. Visite prévue.' }] },
    ];

    /* ---------------- Factures fournisseurs ---------------- */
    const FL = (designation, qte, unite, pu, tva = 20) => ({ designation, qte, unite, pu, tva });
    const factures = [
      { id: 'f-1', fournisseur: 'Sanitaires Odelys', numero: 'SO-24518', date: D(-10), echeance: D(20), chantierId: 'ch-dupont', statut: 'payee', lignes: [FL('Receveur extra-plat 90×140 blanc', 1, 'u', 289), FL('Paroi fixe 8 mm 90 cm', 1, 'u', 312), FL('Colonne de douche thermostatique', 1, 'u', 236), FL('Meuble vasque 80 cm chêne clair', 1, 'u', 498), FL('Bâti-support WC + cuvette suspendue', 1, 'u', 452), FL('Mitigeur lavabo', 1, 'u', 79)] },
      { id: 'f-2', fournisseur: 'Carrelages Vidal & Cie', numero: 'CV-8812', date: D(-6), echeance: D(1), chantierId: 'ch-dupont', statut: 'a_payer', lignes: [FL('Faïence 30×60 blanc satiné', 22, 'm²', 26.9), FL('Grès cérame effet béton 60×60', 7, 'm²', 31.5), FL('Colle C2 S1 25 kg', 8, 'sac', 21.4), FL('Joint fin gris perle 5 kg', 2, 'u', 18.9), FL('Kit SPEC étanchéité', 1, 'kit', 167)] },
      { id: 'f-3', fournisseur: 'Négoce Valmont', numero: 'NV-77120', date: D(-14), echeance: D(16), chantierId: 'ch-rousseau', statut: 'payee', lignes: [FL('Poutre HEB 200 — 3,20 m', 1, 'u', 1480), FL('Plaques d\'appui et platines', 2, 'u', 128), FL('Béton prêt à l\'emploi 35 kg', 30, 'sac', 8.9), FL('Parpaings 20×20×50', 60, 'u', 2.35), FL('Mortier de calage', 10, 'sac', 14.5)] },
      { id: 'f-4', fournisseur: 'Comptoir Cuisine & Bain Saône', numero: 'CCB-2207', date: D(-9), echeance: D(5), chantierId: 'ch-martin', statut: 'a_payer', lignes: [FL('Meubles bas et hauts — linéaire 5,5 m', 1, 'lot', 3890), FL('Îlot central structure', 1, 'u', 1260), FL('Plan de travail stratifié chêne', 6, 'ml', 86), FL('Hotte îlot 90 cm', 1, 'u', 389)] },
      { id: 'f-5', fournisseur: 'Élec\'Pro Saône', numero: 'EP-55201', date: D(-4), echeance: D(26), chantierId: 'ch-bernard', statut: 'a_payer', lignes: [FL('Tableau 3 rangées pré-équipé', 1, 'u', 412), FL('Câble R2V 3G2,5 — 100 m', 2, 'u', 128), FL('Câble R2V 3G1,5 — 100 m', 2, 'u', 92), FL('Gaine ICTA 20 mm — 100 m', 3, 'u', 34.9), FL('Prises 16 A complètes', 28, 'u', 7.9), FL('Spots LED orientables', 12, 'u', 14.5)] },
      { id: 'f-6', fournisseur: 'Peintures Alcyone', numero: 'PA-1207', date: D(-30), echeance: D(0), chantierId: 'ch-garnier', statut: 'payee', lignes: [FL('Peinture velours lessivable 15 L', 4, 'u', 118), FL('Sous-couche universelle 15 L', 2, 'u', 79), FL('Enduit de lissage 25 kg', 4, 'sac', 24.5), FL('Rubans et protections', 1, 'lot', 46)] },
      { id: 'f-7', fournisseur: 'Bois Delorme', numero: 'BD-3391', date: D(-28), echeance: D(2), chantierId: 'ch-garnier', statut: 'payee', lignes: [FL('Parquet contrecollé chêne verni mat', 35, 'm²', 44.9), FL('Sous-couche acoustique', 35, 'm²', 4.2), FL('Plinthes MDF à peindre', 28, 'ml', 3.6)] },
      { id: 'f-8', fournisseur: 'Négoce Valmont', numero: 'NV-77845', date: D(-3), echeance: D(27), chantierId: 'ch-bernard', statut: 'a_payer', lignes: [FL('Plaques BA13 standard', 40, 'u', 8.9), FL('Rails 48 mm — 3 m', 30, 'u', 3.1), FL('Montants 48 mm — 2,80 m', 60, 'u', 3.6), FL('Laine minérale 45 mm', 24, 'm²', 5.4), FL('Vis TTPC 25 mm — 1000', 2, 'u', 19.9)] },
      { id: 'f-9', fournisseur: 'Quincaillerie Rambert', numero: 'QR-0902', date: D(-2), echeance: D(-1), chantierId: 'ch-chevalier', statut: 'a_payer', lignes: [FL('Silicone sanitaire blanc', 6, 'u', 8.4), FL('Visserie inox assortie', 1, 'lot', 38.5), FL('Joints et raccords de vidage', 1, 'lot', 42.9), FL('Chevilles à frapper', 2, 'boîte', 12.9)] },
      { id: 'f-10', fournisseur: 'Location Rhône Matériel', numero: 'LRM-4410', date: D(-12), echeance: D(18), chantierId: 'ch-rousseau', statut: 'payee', lignes: [FL('Location étais acier (10 u) — 2 semaines', 1, 'forfait', 380), FL('Location échafaudage roulant — 1 semaine', 1, 'forfait', 260)] },
    ];
    factures.forEach((f) => {
      f.ht = U.round2(f.lignes.reduce((a, l) => a + l.qte * l.pu, 0));
      f.tva = U.round2(f.lignes.reduce((a, l) => a + (l.qte * l.pu * l.tva) / 100, 0));
      f.ttc = U.round2(f.ht + f.tva);
      f.source = 'demo';
      const ch = chantiers.find((c) => c.id === f.chantierId);
      if (ch) ch.depenses.push(DEP(f.date, f.fournisseur, 'Facture ' + f.numero, f.ht, 'Matériaux', f.id));
    });
    // Main-d'œuvre pointée et autres frais
    const mo = { 'ch-dupont': [2950, 1720], 'ch-martin': [2380], 'ch-bernard': [3640, 2210], 'ch-rousseau': [5120, 3760, 640], 'ch-chevalier': [3020, 1460], 'ch-garnier': [2210, 520] };
    Object.entries(mo).forEach(([id, arr]) => { const ch = chantiers.find((c) => c.id === id); arr.forEach((m, i) => ch.depenses.push(DEP(D(-2 - i * 7), 'Équipe Lemaire', i === 2 ? 'Location benne et décharge' : 'Main-d\'œuvre pointée — semaine ' + (i + 1), m, i === 2 ? 'Location' : 'Main-d\'œuvre'))); });
    chantiers.forEach((c) => c.depenses.sort((a, b) => (a.date < b.date ? 1 : -1)));

    /* ---------------- Planning (semaine en cours + suivante) ---------------- */
    const plan = {
      'o-karim': ['ch-rousseau', 'ch-rousseau', 'ch-rousseau', 'ch-bernard', 'ch-bernard', 'ch-leroy', 'ch-leroy', 'ch-rousseau', 'ch-rousseau', 'ch-bernard'],
      'o-julien': ['ch-dupont', 'ch-dupont', 'ch-chevalier', 'ch-martin', 'ch-martin', 'ch-dupont', 'ch-chevalier', 'ch-martin', 'ch-bernard', 'ch-bernard'],
      'o-antoine': ['ch-martin', 'ch-bernard', 'ch-bernard', 'ch-dupont', 'ch-martin', 'ch-bernard', 'ch-bernard', 'ch-dupont', 'ch-rousseau', 'ch-martin'],
      'o-lea': ['ch-chevalier', 'ch-chevalier', 'ch-chevalier', 'ch-bernard', null, 'ch-bernard', 'ch-bernard', 'ch-chevalier', 'ch-dupont', 'ch-dupont'],
      'o-romain': ['ch-martin', 'ch-martin', null, 'ch-martin', 'ch-martin', 'ch-leroy', 'ch-leroy', 'ch-leroy', 'ch-leroy', 'ch-martin'],
      'o-yanis': ['ch-dupont', 'ch-dupont', 'ch-dupont', 'ch-rousseau', 'ch-rousseau', 'ch-dupont', 'ch-dupont', 'ch-chevalier', 'ch-rousseau', 'ch-rousseau'],
    };
    const hours = { 'o-lea': ['08:00', '17:00'], 'o-antoine': ['08:00', '16:30'] };
    const tomorrow = U.iso(U.nextWorkday(T, 1));
    const planning = [];
    Object.entries(plan).forEach(([oid, arr]) => arr.forEach((chId, i) => {
      if (!chId) return;
      const date = W(i < 5 ? i : i + 2);
      // Demain : Julien et Yanis restent libres pour la démo (glisser un ouvrier sur un chantier)
      if (date === tomorrow && (oid === 'o-julien' || oid === 'o-yanis')) return;
      const hh = hours[oid] || ['07:30', '16:30'];
      planning.push({ id: 'p-' + oid.slice(2) + '-' + i, ouvrierId: oid, chantierId: chId, date, debut: hh[0], fin: hh[1], note: '', messageEnvoye: date < U.todayISO() });
    }));

    /* ---------------- Historique (5 mois précédents) ---------------- */
    const historique = [
      { offset: -5, ca: 52400, emis: 9, signes: 4 },
      { offset: -4, ca: 61200, emis: 11, signes: 5 },
      { offset: -3, ca: 47900, emis: 8, signes: 3 },
      { offset: -2, ca: 67800, emis: 12, signes: 5 },
      { offset: -1, ca: 72300, emis: 10, signes: 4 },
    ];

    return {
      meta: { version: 1, anchor: U.iso(T), createdAt: Date.now(), modified: false },
      entreprise, prix: lib, ouvriers, clients, devis, chantiers, factures, planning, historique,
      visuels: [],
    };
  };
})();
