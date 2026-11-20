// Génère supabase/seed.sql à partir des données de démo de l'application (assets/js/data.js).
// Usage (facultatif, Node.js requis) :  node supabase/outils/generer-seed.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const noop = () => {};
const ctx = { console, Intl, Math, Date, JSON, Object, Array, String, Number, Promise, setTimeout, clearTimeout, performance: { now: () => Date.now() } };
ctx.window = ctx;
ctx.matchMedia = () => ({ matches: false });
ctx.document = { documentElement: { style: { setProperty: noop } }, addEventListener: noop, createElement: () => ({ style: {} }) };
ctx.navigator = { userAgent: 'node', vibrate: noop };
vm.createContext(ctx);
for (const f of ['assets/js/core.js', 'assets/js/data.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const seed = ctx.makeSeed();
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const lines = [
  '-- Données de démo de Lemaire Rénovation (entreprise fictive).',
  '-- Généré par supabase/outils/generer-seed.cjs le ' + new Date().toISOString().slice(0, 10) + '.',
  '-- Les dates suivent automatiquement les semaines dans l\'application (réglage « Garder les dates de démo à jour »).',
  'begin;',
];
const up = (table, id, data) => lines.push(`insert into public.lemaire_${table} (id, data) values (${q(id)}, ${q(JSON.stringify(data))}::jsonb) on conflict (id) do update set data = excluded.data, updated_at = now();`);
up('entreprise', 'main', seed.entreprise);
up('meta', 'main', { anchor: seed.meta.anchor, historique: seed.historique });
for (const c of ['prix', 'ouvriers', 'clients', 'chantiers', 'devis', 'factures', 'planning']) {
  lines.push('', '-- ' + c + ' (' + seed[c].length + ')');
  seed[c].forEach((o) => up(c, o.id, o));
}
lines.push('commit;', '');
const out = path.join(root, 'supabase', 'seed.sql');
fs.writeFileSync(out, lines.join('\n'));
console.log('seed.sql écrit :', out, '—', Object.fromEntries(['prix', 'ouvriers', 'clients', 'chantiers', 'devis', 'factures', 'planning'].map((c) => [c, seed[c].length])));
