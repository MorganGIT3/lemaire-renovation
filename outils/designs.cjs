#!/usr/bin/env node
/* =====================================================================
   Fabrique les designs alternatifs de l'application.

   node outils/designs.cjs            → tous les designs
   node outils/designs.cjs atelier    → un seul

   Chaque design = même application (mêmes fichiers JS, mêmes fonctions)
   + une feuille de style et un script de thème (themes/<id>/).
   Le résultat va dans designs/<id>/ : un dossier autonome, qu'on ouvre
   en double-cliquant sur index.html ou qu'on met en ligne tel quel.
   ===================================================================== */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const THEMES = path.join(ROOT, 'themes');
const OUT = path.join(ROOT, 'designs');

const wanted = process.argv.slice(2);
const ids = fs.readdirSync(THEMES).filter((d) => fs.existsSync(path.join(THEMES, d, 'theme.json')) && (!wanted.length || wanted.includes(d)));
if (!ids.length) { console.error('Aucun design trouvé.'); process.exit(1); }

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
// Vide le dossier de sortie en gardant le lien Vercel (.vercel) et ses fichiers locaux
function clean(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir)) {
    if (e === '.vercel' || e === '.gitignore' || e.startsWith('.env')) continue;
    fs.rmSync(path.join(dir, e), { recursive: true, force: true });
  }
}
const svgData = (svg) => 'data:image/svg+xml,' + svg.replace(/\s+/g, ' ').trim().replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23');

const base = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

for (const id of ids) {
  const dir = path.join(THEMES, id);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'theme.json'), 'utf8'));
  const out = path.join(OUT, id);
  clean(out);
  fs.mkdirSync(out, { recursive: true });

  // 1. Le socle commun (identique à l'application d'origine)
  for (const sub of ['assets/css', 'assets/js', 'assets/img', 'assets/demo']) copyDir(path.join(ROOT, sub), path.join(out, sub));
  fs.copyFileSync(path.join(ROOT, 'vercel.json'), path.join(out, 'vercel.json'));

  // 2. Le thème
  fs.mkdirSync(path.join(out, 'assets/theme'), { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    const s = path.join(dir, f);
    if (f === 'theme.json') continue;
    if (fs.statSync(s).isDirectory()) copyDir(s, path.join(out, 'assets/theme', f));
    else fs.copyFileSync(s, path.join(out, 'assets/theme', f));
  }

  // 3. La page d'entrée
  let html = base;
  const icon = svgData(meta.favicon);
  html = html.replace(/<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${meta.themeColor}">`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${meta.title}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${meta.description}">`);
  html = html.replace(/<link rel="icon" href="[^"]*">/, `<link rel="icon" href="${icon}">`);
  html = html.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^"]*">/, meta.fonts.map((u) => `<link rel="stylesheet" href="${u}">`).join('\n  '));
  html = html.replace('<link rel="stylesheet" href="assets/css/app.css">', `<link rel="stylesheet" href="assets/css/app.css">\n  <link rel="stylesheet" href="assets/theme/theme.css">`);
  html = html.replace('<html lang="fr">', `<html lang="fr" class="th-${id}">`);
  html = html.replace('<!-- Configuration (adresse du serveur sécurisé, facultatif) -->', `<!-- Design « ${meta.name} » : code PIN et données propres à ce design -->\n  <script>window.APP_NS = '${id}';</script>\n  <!-- Configuration (adresse du serveur sécurisé, facultatif) -->`);
  html = html.replace('<script src="assets/js/core.js"></script>', `<script src="assets/js/core.js"></script>\n  <script src="assets/theme/theme.js"></script>`);
  if (meta.bodyHTML) html = html.replace('<div class="pin" id="pin" hidden></div>', meta.bodyHTML + '\n  <div class="pin" id="pin" hidden></div>');
  fs.writeFileSync(path.join(out, 'index.html'), html);

  // 4. Mise en ligne : rien de local ne part sur le site
  fs.writeFileSync(path.join(out, '.vercelignore'), '.env\n.env.*\n.vercel\n');
  console.log(`✓ ${meta.name} → designs/${id}/`);
}
