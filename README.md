# Lemaire Rénovation — « La rénovation sans mauvaise surprise »

Application de démo (entreprise fictive) en **HTML + CSS + JavaScript**, sans installation ni compilation.

**En ligne : https://lemaire-renovation.vercel.app** — chaque envoi sur la branche `main` de ce dépôt met le site à jour automatiquement (Vercel).

## 5 autres designs, mêmes fonctions

Même application (devis dicté, estimation, chantiers, planning, CRM, visualisation, équipe, clients, factures, réglages, mode démo), cinq habillages complètement différents. Chacun a sa propre adresse et **son propre code PIN, à choisir à la première ouverture**.

| Design | Adresse | L'esprit |
|---|---|---|
| **Atelier** | https://lemaire-atelier.vercel.app | Monographie d'architecte : papier, encre, terre cuite, grands titres serif, sommaire numéroté |
| **Chantier** | https://lemaire-chantier.vercel.app | Signalétique de chantier : jaune sécurité, noir, rubans rayés, onglets en bas sur téléphone |
| **Graphite** | https://lemaire-graphite.vercel.app | Haut de gamme de nuit : noir, laiton, ivoire, lumière qui suit le doigt, cadran d'accès |
| **Nordique** | https://lemaire-nordique.vercel.app | Application douce : pastels, eucalyptus, dock flottant avec le micro au centre |
| **Horizon** | https://lemaire-horizon.vercel.app | Produit premium : grandes photos d'intérieurs, bleu cobalt, verre dépoli, écran d'accès façon téléphone |

Comment c'est fait (pour modifier) :
- `themes/<design>/` : la feuille de style (`theme.css`), le comportement propre au design (`theme.js` : en-tête, navigation, écran PIN, transitions) et sa fiche (`theme.json` : nom, polices, icône).
- `designs/<design>/` : le dossier complet et autonome de chaque design (double-clic sur `index.html` pour l'ouvrir). Il est fabriqué automatiquement : ne le modifie pas à la main.
- Après une modification de l'application ou d'un thème, refabrique les dossiers puis envoie sur GitHub : chaque site se met à jour tout seul.

```powershell
node outils/designs.cjs
```

## 1. Ouvrir l'application

- **Sur l'ordinateur** : double-clic sur `index.html` → elle s'ouvre dans Google Chrome.
- Au premier lancement, choisis un **code PIN** (4 à 8 chiffres). Il protège l'accès à l'application sur cet appareil.
- Les données de démo (8 chantiers, 6 ouvriers, 15 clients, 20 devis, factures, bibliothèque de prix) se chargent toutes seules et leurs dates restent à jour.

> Le micro et l'appareil photo du **téléphone** exigent une adresse en `https://` : voir l'étape 3.

## 2. L'IA : mode démo par défaut, vraie IA en option

**Sans aucune clé, l'application fonctionne en mode démo.** Devis dicté, estimation, facture en photo, messages aux ouvriers, relances, visualisation : chaque fonction affiche un résultat préparé, réaliste et calculé avec la bibliothèque de prix. Le résultat s'écrit en direct, comme une vraie IA, et rien n'indique à l'écran que c'est un exemple. Seuls les Réglages précisent « mode démo ».

Fichiers prévus pour tourner tes vidéos :
- **Visualisation IA** : la photo du jardin est déjà chargée. Appuie sur « Générer la visualisation » → la piscine apparaît avec le curseur avant / après. Pour filmer la prise de photo, enregistre d'abord sur ton téléphone l'image `https://lemaire-renovation.vercel.app/assets/img/demo/jardin-avant.jpg`, puis choisis-la avec « Changer ».
- **Facture en photo** : ouvre (ou imprime) `https://lemaire-renovation.vercel.app/assets/demo/facture-odelys.html` et prends-la en photo. Les lignes lues correspondent exactement à cette facture.
- **Devis dicté** : par exemple « Salle de bain de 6 m² chez Madame Fontaine, on enlève la baignoire pour une douche à l'italienne de 90 par 140, faïence jusqu'au plafond, WC suspendu, gamme confort ». Le client cité est sélectionné tout seul. Cuisine, peinture, sols, isolation, électricité, fenêtres… sont aussi reconnus, ainsi que la surface dictée.

Pour passer un jour aux vrais résultats, branche une des deux options ci-dessous : l'application bascule toute seule.

### Option A — Serveur sécurisé Supabase (recommandé, clés jamais dans le navigateur)

1. Crée un projet sur supabase.com et note sa référence (`abcdefghijkl` dans `https://abcdefghijkl.supabase.co`).
2. Dans PowerShell, depuis le dossier de l'application :

```powershell
cd "D:\App exemple"
```
```powershell
npx supabase login
```
```powershell
npx supabase secrets set --project-ref TA_REF APP_PIN=482915 ANTHROPIC_API_KEY=sk-ant-xxx GEMINI_API_KEY=xxx BREVO_API_KEY=xxx SMS_SENDER=Lemaire
```
```powershell
npx supabase functions deploy api --project-ref TA_REF --no-verify-jwt --use-api
```

3. Dans l'application : **Factures & Réglages → Réglages → Connexion IA** → adresse `https://TA_REF.supabase.co/functions/v1/api` + ton code PIN (`APP_PIN`) → **Connecter et tester**.
   Pour que tout le monde arrive directement sur l'écran PIN du serveur, mets aussi cette adresse dans `assets/js/config.js` avant de déployer.
4. *(Facultatif — données partagées entre appareils)* Supabase → SQL Editor : exécute `supabase/schema.sql`, puis `supabase/seed.sql`.

| Secret | Rôle |
|---|---|
| `APP_PIN` | Code PIN obligatoire : sans lui, la fonction refuse tout appel |
| `ANTHROPIC_API_KEY` | Devis, estimation, factures (claude-sonnet-5-5) et messages (claude-haiku-5-5) |
| `GEMINI_API_KEY` **ou** `OPENAI_API_KEY` **ou** `REPLICATE_API_TOKEN` | Visualisation avant / après (modèles réglables : `GEMINI_IMAGE_MODEL`, `OPENAI_IMAGE_MODEL`, `REPLICATE_MODEL`, choix forcé : `IMAGE_PROVIDER`) |
| `BREVO_API_KEY` (+ `SMS_SENDER`) **ou** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | Vrais SMS aux ouvriers et aux clients. Sans clé : bouton WhatsApp avec le message prêt |
| `ALLOWED_ORIGIN` *(facultatif)* | Limite les appels à ton site, ex. `https://lemaire.netlify.app` |

### Option B — Test rapide : clé sur cet appareil

**Réglages → Connexion IA → Clés sur cet appareil** : colle ta clé Anthropic (et Gemini ou OpenAI pour les images). Elle reste uniquement dans ce navigateur, jamais dans le code. Les SMS passent alors par WhatsApp.

## 3. Mettre en ligne en HTTPS (pour filmer sur le téléphone)

- **Le plus simple** : va sur `app.netlify.com/drop` et glisse le dossier `App exemple` → tu obtiens une adresse `https://…netlify.app` à ouvrir sur ton téléphone.
- En ligne de commande (Netlify) :

```powershell
npx netlify-cli deploy --prod --dir .
```

- Ou avec Vercel :

```powershell
npx vercel --prod
```

## 4. Les moments à filmer

| Moment | Où | Astuce |
|---|---|---|
| Dicter 30 s → devis ligne par ligne → PDF | Générateur de Devis | Choisis le client, touche le gros micro, parle, puis « Générer le devis » → bouton **PDF** |
| Glisser un ouvrier → son message part par SMS | Planning | Appui long sur l'ouvrier, glisse-le sur un chantier : le message s'écrit, puis « Envoyer le SMS » (simulé en mode démo ; le bouton WhatsApp envoie vraiment, mets ton numéro sur la fiche de l'ouvrier) |
| Facture en photo → lignes remplies | Factures & Réglages | Photographie la facture `assets/demo/facture-odelys.html` : les lignes se remplissent et la facture est rangée dans le chantier Dupont |
| Jardin → piscine, avant / après | Visualisation IA | Photo déjà chargée, projet « Piscine » : « Générer la visualisation », le curseur balaie tout seul, puis fais-le glisser au doigt |
| Surface + type → fourchette de prix | Estimation automatique | « Transformer en devis » enchaîne sur le générateur |

Remettre la démo à zéro : **Réglages → Données de démo → Réinitialiser**.

Animations : si ton appareil a le réglage « réduire les animations » activé, l'app se contente de fondus discrets. Pour tout réactiver (pratique pour filmer) : **Réglages → Affichage → Toujours animer**.

## Structure

`index.html` (l'app) · `assets/css/app.css` (design) · `assets/js/` (logique + une page par fichier) · `themes/` + `designs/` + `outils/designs.cjs` (les 5 autres designs) · `supabase/functions/api/index.ts` (serveur : PIN, IA en streaming, images, SMS, données) · `supabase/schema.sql` + `seed.sql` · `PLAN.md` (choix techniques).

## Crédits

- Photo du jardin : Josh Lemmon sur Unsplash (licence Unsplash : usage commercial autorisé, modification permise).
- Piscine ajoutée à cette même photo avec le modèle open source FLUX.1 Kontext [dev] (Black Forest Labs). Les images produites peuvent être utilisées à des fins commerciales.
- Icônes : Lucide (licence ISC).
- Photos des chantiers et des en-têtes du design Horizon : Unsplash (licence Unsplash).
- Polices (Google Fonts, licence libre) : Fraunces, Instrument Sans, Barlow, Barlow Condensed, JetBrains Mono, Cormorant Garamond, Manrope, Bricolage Grotesque, Figtree, Geist, Geist Mono.
