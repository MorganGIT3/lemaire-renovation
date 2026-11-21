/* =====================================================================
   Export PDF du devis (jsPDF, chargé à la demande) — mise en page soignée, au logo de l'entreprise
   ===================================================================== */
(function () {
  'use strict';
  const U = window.U;
  const JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  // Couleurs du PDF : celles du design actif s'il en définit (THEME.pdf), sinon le violet d'origine
  const TP = (window.THEME && window.THEME.pdf) || {};
  const VIOLET = TP.accent || [124, 58, 237], NIGHT = TP.night || [30, 27, 75], INK = TP.ink || [23, 20, 47], INK2 = TP.ink2 || [75, 72, 103], INK3 = TP.ink3 || [139, 136, 166], LINE = TP.line || [236, 234, 244], SOFT = TP.soft || [243, 238, 255];
  const ACC_TXT = TP.accentText || VIOLET, LOT_TXT = TP.lotText || [91, 33, 182], TOT_FILL = TP.totalFill || VIOLET, TOT_TXT = TP.totalText || [255, 255, 255];
  const DEFAULT_LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='256' height='256'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%238B5CF6'/%3E%3Cstop offset='1' stop-color='%235B21B6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='48' height='48' rx='13' fill='url(%23g)'/%3E%3Cpath d='M11 23 24 12l13 11' fill='none' stroke='white' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M18 22v13h13' fill='none' stroke='white' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

  /** Les polices standard du PDF ne connaissent que le jeu de caractères Windows-1252 */
  const MAP = { ' ': ' ', ' ': ' ', ' ': ' ', '≤': '<=', '≥': '>=', '→': '->', '←': '<-', '✓': 'v', '‑': '-', '‒': '-', '−': '-', '…': '...' };
  const WIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  const clean = (s) => String(s == null ? '' : s).replace(/[   ≤≥→←✓‑‒−…]/g, (c) => MAP[c]).replace(/[^\x00-\xff]/g, (c) => (WIN.includes(c) ? c : ''));
  const eur = (n) => clean(U.eur2(n));

  async function logoPNG(src) {
    try {
      if (src && U.isIdb(src)) src = await U.Media.get(src);
      const img = await U.loadImage(src || (window.THEME && window.THEME.logo) || DEFAULT_LOGO);
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      const s = Math.min(256 / (img.naturalWidth || 256), 256 / (img.naturalHeight || 256));
      const w = (img.naturalWidth || 256) * s, h = (img.naturalHeight || 256) * s;
      ctx.drawImage(img, (256 - w) / 2, (256 - h) / 2, w, h);
      return c.toDataURL('image/png');
    } catch (e) { return null; }
  }

  async function devis(d, opts = {}) {
    await U.loadScript(JSPDF);
    const { jsPDF } = window.jspdf;
    const e = Store.data.entreprise;
    const c = Biz.client(d.clientId);
    const t = Biz.totals(d.lignes);
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    doc.setProperties({ title: 'Devis ' + d.numero, author: e.nom, subject: clean(d.titre), creator: e.nom });
    const W = 210, M = 16, R = W - M;
    const logo = await logoPNG(e.logo);
    const setC = (rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    const font = (style, size, rgb) => { doc.setFont('helvetica', style); doc.setFontSize(size); if (rgb) setC(rgb); };

    /* ---------- En-tête ---------- */
    doc.setFillColor(...VIOLET); doc.rect(0, 0, W, 3.2, 'F');
    if (logo) doc.addImage(logo, 'PNG', M, 12, 17, 17);
    font('bold', 15, INK); doc.text(clean(e.nom), M + 21, 18.5);
    font('italic', 8.8, ACC_TXT); doc.text(clean(e.slogan), M + 21, 23.3);
    font('normal', 8.2, INK2);
    doc.text(clean(`${e.adresse}, ${e.cp} ${e.ville}`), M + 21, 28.2);
    doc.text(clean(`${e.tel} · ${e.email}`), M + 21, 32.2);
    font('bold', 22, ACC_TXT); doc.text('DEVIS', R, 20, { align: 'right' });
    font('bold', 10, INK); doc.text(clean('N° ' + d.numero), R, 26, { align: 'right' });
    font('normal', 8.5, INK2);
    const valid = U.iso(U.addDays(d.dateCreation, e.mentions.validiteJours || 30));
    doc.text(clean('Date : ' + U.fmtFull(d.dateCreation)), R, 30.5, { align: 'right' });
    doc.text(clean('Valable jusqu\'au : ' + U.fmtFull(valid)), R, 34.5, { align: 'right' });

    /* ---------- Bloc client + chantier ---------- */
    let y = 44;
    const boxW = 86;
    doc.setFillColor(...SOFT); doc.roundedRect(R - boxW, y, boxW, 31, 3, 3, 'F');
    font('bold', 7.5, ACC_TXT); doc.text('CLIENT', R - boxW + 5, y + 6.5);
    font('bold', 10.5, INK); doc.text(clean(c ? Biz.clientName(c) : 'Client'), R - boxW + 5, y + 12.5);
    font('normal', 8.6, INK2);
    if (c) { doc.text(clean(c.adresse), R - boxW + 5, y + 17.5); doc.text(clean(c.cp + ' ' + c.ville), R - boxW + 5, y + 21.6); doc.text(clean([c.tel, c.email].filter(Boolean).join(' · ')), R - boxW + 5, y + 25.7); }
    font('bold', 7.5, ACC_TXT); doc.text('ENTREPRISE', M, y + 6.5);
    font('normal', 8.4, INK2);
    [e.forme, 'SIRET ' + e.siret, e.rcs, 'TVA intracom. ' + e.tvaIntra, 'Responsable : ' + e.patron].forEach((l, i) => doc.text(clean(l), M, y + 12 + i * 4.1));
    y += 39;
    font('bold', 11, INK);
    const obj = doc.splitTextToSize(clean('Objet : ' + (d.titre || 'Travaux de rénovation')), R - M);
    doc.text(obj, M, y); y += obj.length * 5 + 1;
    if (c) { font('normal', 8.6, INK2); doc.text(clean('Adresse du chantier : ' + Biz.clientAddress(c)), M, y); y += 6; }

    /* ---------- Tableau ---------- */
    const X = { d: M + 3, q: 128, u: 131, pu: 161, tva: 174, tot: R - 2 };
    const header = () => {
      doc.setFillColor(...NIGHT); doc.roundedRect(M, y, R - M, 8.5, 2, 2, 'F');
      font('bold', 7.8, [255, 255, 255]);
      doc.text('DÉSIGNATION', X.d, y + 5.5); doc.text('QTÉ', X.q, y + 5.5, { align: 'right' }); doc.text('UNITÉ', X.u, y + 5.5);
      doc.text('PU HT', X.pu, y + 5.5, { align: 'right' }); doc.text('TVA', X.tva, y + 5.5, { align: 'right' }); doc.text('TOTAL HT', X.tot, y + 5.5, { align: 'right' });
      y += 12.4;
    };
    const PAGE_BOTTOM = 276;
    const newPage = () => { doc.addPage(); doc.setFillColor(...VIOLET); doc.rect(0, 0, W, 3.2, 'F'); y = 14; font('bold', 8.5, INK3); doc.text(clean(`Devis ${d.numero} — suite`), M, y); y += 5; header(); };
    header();
    let zebra = false;
    d.lignes.forEach((l) => {
      if (l.type === 'lot') {
        if (y + 16 > PAGE_BOTTOM) newPage();
        y += 0.2;
        doc.setFillColor(...SOFT); doc.rect(M, y - 4.2, R - M, 6.6, 'F');
        doc.setFillColor(...VIOLET); doc.rect(M, y - 4.2, 1.2, 6.6, 'F');
        font('bold', 8.6, LOT_TXT); doc.text(clean(l.designation.toUpperCase()), X.d, y + 0.3);
        y += 6.2; zebra = false;
        return;
      }
      font('normal', 8.8, INK);
      const dl = doc.splitTextToSize(clean(l.designation), X.q - X.d - 16);
      const pl = l.precision ? doc.splitTextToSize(clean(l.precision), X.q - X.d - 16) : [];
      const h = dl.length * 3.9 + pl.length * 3.5 + 3.2;
      if (y + h > PAGE_BOTTOM) newPage();
      if (zebra) { doc.setFillColor(251, 250, 254); doc.rect(M, y - 3.6, R - M, h, 'F'); }
      zebra = !zebra;
      font('normal', 8.8, INK); doc.text(dl, X.d, y);
      if (pl.length) { font('italic', 7.8, INK3); doc.text(pl, X.d, y + dl.length * 3.9); }
      font('normal', 8.8, INK);
      doc.text(clean(U.qty(l.qte)), X.q, y, { align: 'right' });
      doc.text(clean(l.unite), X.u, y);
      doc.text(l.manquant ? '—' : eur(l.pu), X.pu, y, { align: 'right' });
      doc.text(clean(U.tvaLabel(l.tva)), X.tva, y, { align: 'right' });
      font('bold', 8.8, l.manquant ? [180, 83, 9] : INK);
      doc.text(l.manquant ? 'à chiffrer' : eur(U.round2(l.qte * l.pu)), X.tot, y, { align: 'right' });
      y += h;
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y - 3.6, R, y - 3.6);
    });

    /* ---------- Totaux ---------- */
    const rates = Object.keys(t.tvaBy);
    const totH = 10 + rates.length * 5.2 + 22;
    if (y + totH > PAGE_BOTTOM) newPage();
    y += 4;
    const TX = R - 82;
    const kv = (k, v, bold) => { font(bold ? 'bold' : 'normal', 9, bold ? INK : INK2); doc.text(clean(k), TX + 2, y); font(bold ? 'bold' : 'normal', 9, INK); doc.text(v, R - 2, y, { align: 'right' }); y += 5.2; };
    kv('Total HT', eur(t.ht), true);
    rates.forEach((r) => kv(`TVA ${U.tvaLabel(+r)} (base ${U.eur2(t.byRate[r])})`, eur(t.tvaBy[r])));
    y += 1;
    doc.setFillColor(...TOT_FILL); doc.roundedRect(TX, y - 4.6, 82, 10, 2.5, 2.5, 'F');
    font('bold', 11, TOT_TXT); doc.text('TOTAL TTC', TX + 4, y + 1.8); doc.text(eur(t.ttc), R - 4, y + 1.8, { align: 'right' });
    y += 11;
    const ac = U.round2((t.ttc * (d.acompte || e.mentions.acomptePct || 30)) / 100);
    kv(`Acompte de ${d.acompte || e.mentions.acomptePct || 30} % à la signature`, eur(ac));
    if (d.duree) { font('normal', 8.6, INK2); doc.text(clean('Durée estimée des travaux : ' + d.duree), M, y - 18); }

    /* ---------- Conditions + signatures ---------- */
    const m = e.mentions;
    const blocks = [['Conditions de paiement', m.conditions], ['Délais', m.delais], ['TVA', m.tva], ['Assurance', m.assurance], ['Mentions', m.legales]].filter((b) => b[1]);
    let need = 10; blocks.forEach((b) => { need += doc.splitTextToSize(clean(b[1]), R - M).length * 3.4 + 6; });
    if (y + need + 34 > PAGE_BOTTOM) newPage();
    y += 4;
    blocks.forEach(([k, v]) => {
      font('bold', 7.8, ACC_TXT); doc.text(clean(k.toUpperCase()), M, y); y += 3.8;
      font('normal', 7.9, INK2); const ls = doc.splitTextToSize(clean(v), R - M); doc.text(ls, M, y); y += ls.length * 3.4 + 2.6;
    });
    if (y + 34 > PAGE_BOTTOM) newPage();
    y += 3;
    const bw = (R - M - 8) / 2;
    [[M, 'BON POUR ACCORD — LE CLIENT', 'Date, signature et mention « Devis reçu avant l\'exécution des travaux, bon pour accord »'], [M + bw + 8, 'POUR L\'ENTREPRISE', e.patron + ' — ' + e.nom]].forEach(([x, ttl, sub]) => {
      doc.setDrawColor(221, 214, 254); doc.setLineWidth(0.4); doc.roundedRect(x, y, bw, 30, 2.5, 2.5, 'S');
      font('bold', 7.8, ACC_TXT); doc.text(clean(ttl), x + 4, y + 6);
      font('normal', 7.4, INK3); doc.text(doc.splitTextToSize(clean(sub), bw - 8), x + 4, y + 10.5);
    });

    /* ---------- Pied de page ---------- */
    const n = doc.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, 284, R, 284);
      font('normal', 6.9, INK3);
      doc.text(clean(`${e.nom} · ${e.forme} · SIRET ${e.siret} · ${e.rcs} · APE ${e.ape} · TVA ${e.tvaIntra}`), W / 2, 288.5, { align: 'center' });
      doc.text(clean(`${e.adresse}, ${e.cp} ${e.ville} · ${e.tel} · ${e.email}`), W / 2, 292, { align: 'center' });
      doc.text(`Page ${i} / ${n}`, R, 292, { align: 'right' });
    }

    const name = clean(`Devis ${d.numero} - ${c ? c.nom : 'client'}.pdf`).replace(/[\\/:*?"<>|]/g, '');
    const blob = doc.output('blob');
    const file = new File([blob], name, { type: 'application/pdf' });
    if (opts.download !== false) U.downloadBlob(blob, name);
    return { blob, file, name };
  }

  window.PDF = { devis };
})();
