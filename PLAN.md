# PLAN — Lemaire Rénovation (application de démo)

> « La rénovation sans mauvaise surprise » — application web de démonstration pour une entreprise de rénovation fictive, pensée pour être filmée en vertical sur téléphone.

## Choix techniques (adaptés à ta demande « tout en HTML »)

Tu as demandé que tout soit codé en HTML et accessible directement dans Google Chrome. Le cahier des charges parlait de React + Vite + TypeScript : j'ai gardé **les mêmes fonctions et le même niveau de finition**, mais en **HTML + CSS + JavaScript pur**, sans installation ni compilation :

| Cahier des charges | Ce qui est fait | Pourquoi |
|---|---|---|
| React + Vite + TS | HTML + CSS + JS (scripts classiques) | Double-clic sur `index.html` → ça marche. Aucun `npm install`. |
| Tailwind + shadcn/ui | Système de design maison (`assets/css/app.css`) | Mêmes codes visuels : cartes arrondies, ombres douces, Inter, tabular-nums. |
| Framer Motion | CSS + Web Animations API + ressorts calculés (`linear()`) | 150–400 ms, respect de « réduire les animations ». |
| lucide-react | Icônes Lucide intégrées (`assets/js/icons.js`) | Même jeu d'icônes, sans dépendance. |
| Recharts | Graphiques SVG faits main | Se dessinent à l'apparition. |
| dnd-kit | Moteur glisser-déposer maison (souris + doigt) | Effet ressort, lueur sur la zone de dépôt, appui long sur téléphone. |
| Supabase | Edge Function `api` + tables + seed | Clés IA/SMS dans les secrets Supabase, code PIN vérifié côté serveur. |

## Architecture

```
index.html                  ← l'application (ouvrir dans Chrome)
assets/css/app.css          ← design system complet + animations
assets/js/icons.js          ← icônes Lucide
assets/js/core.js           ← utilitaires, formatage, toasts, tiroirs, compteurs, ressorts, médias
assets/js/data.js           ← données de démo (dates calculées par rapport à aujourd'hui)
assets/js/store.js          ← sauvegarde locale + synchronisation Supabase (optionnelle)
assets/js/ai.js             ← connecteur IA (serveur sécurisé ou clé sur l'appareil) + prompts
assets/js/dnd.js            ← glisser-déposer
assets/js/charts.js         ← graphiques SVG
assets/js/pdf.js            ← export PDF du devis (jsPDF)
assets/js/app.js            ← navigation, routeur, écran PIN
assets/js/pages/*.js        ← une page par fichier
supabase/functions/api/     ← Edge Function unique : statut, IA (streaming), image, SMS, données
supabase/schema.sql         ← tables
supabase/seed.sql           ← données de démo
netlify.toml / vercel.json  ← déploiement HTTPS
```

### IA — jamais de faux résultat
- Deux façons de brancher l'IA, au choix dans **Réglages → Connexion IA** :
  1. **Serveur sécurisé (recommandé)** : l'app appelle l'Edge Function Supabase avec le code PIN. Les clés restent dans les secrets Supabase. Sans le bon PIN, la fonction refuse tout.
  2. **Clé sur cet appareil** (test rapide) : la clé est tapée dans les réglages et gardée uniquement dans ce navigateur, jamais dans le code.
- Si rien n'est branché, chaque écran IA affiche clairement « Ajoute ta clé … pour activer ».
- `claude-sonnet-5-5` : devis, estimation, lecture des factures (streaming, ligne par ligne).
- `claude-haiku-5-5` : messages aux ouvriers, relances clients (streaming).
- Les prix viennent **toujours** de la bibliothèque de prix : l'IA choisit les postes et les quantités, l'app reprend le prix unitaire dans la bibliothèque. Un poste absent de la bibliothèque est signalé « prix à compléter ».
- Visualisation : OpenAI (gpt-image-2), Gemini (gemini-3.1-flash-image) ou Replicate (flux-kontext-pro) — celui dont la clé est présente.
- SMS : Brevo ou Twilio (serveur). Sans clé SMS → bouton WhatsApp avec le message prêt.

### Données de démo
8 chantiers à différents stades, 6 ouvriers, 15 clients, 20 devis répartis dans le pipeline, des factures fournisseurs, une bibliothèque de prix (~110 postes main-d'œuvre + matériaux). Les dates sont calculées par rapport au jour où tu ouvres l'app (la démo reste « fraîche » quand tu filmes).

## Ordre de construction
1. Design system, navigation (barre latérale + tiroir mobile), écran PIN, routeur, animations de base
2. Données de démo + stockage
3. Vue d'ensemble, Mes Chantiers (+ fiche), Clients (+ fiche), Équipe
4. Générateur de Devis (dictée, streaming ligne par ligne, édition, export PDF)
5. Planning (glisser un ouvrier sur un chantier → message IA → SMS / WhatsApp)
6. Estimation automatique + Visualisation IA (avant/après)
7. CRM Pipeline (glisser-déposer, relances IA)
8. Factures en photo + Réglages (entreprise, mentions, bibliothèque de prix, connexion IA)
9. Edge Function, tables, seed, déploiement
10. Finitions des animations, tests téléphone + ordinateur, README

## Vérifications à chaque étape
- Aucune erreur dans la console.
- Rendu vérifié en largeur téléphone (375 px) et ordinateur (1440 px).
- Animations fluides, `prefers-reduced-motion` respecté.

## Designs alternatifs (themes/ → designs/)

- Le socle est commun : mêmes fichiers JavaScript, mêmes pages, mêmes données de démo. `assets/css/app.css` passe par des variables (couleurs, surfaces, polices) dont les valeurs par défaut gardent le design d'origine à l'identique.
- Un design = `themes/<id>/theme.css` (chargé après `app.css`) + `theme.js` (objet `window.THEME`, chargé juste après `core.js`). Crochets disponibles : `hero(o, def)` (en-tête), `sidebar(el)`, `init()`, `ready()`, `pin.{decor, head, unlock, unlockMs}`, `route.{out, in}` (transitions), `colors` (palette des ouvriers, chantiers, étapes), `confetti`, `pdf` (couleurs du devis PDF), `logo`, `navFree` (indicateur de navigation libre).
- `window.APP_NS` (injecté par `outils/designs.cjs`) sépare le stockage de chaque design : code PIN, données et photos propres, même ouverts depuis le disque.
- `node outils/designs.cjs` fabrique `designs/<id>/` (dossier autonome). Sur Vercel, chaque projet `lemaire-<id>` a pour dossier racine `designs/<id>` et ne se reconstruit que si ce dossier change.
