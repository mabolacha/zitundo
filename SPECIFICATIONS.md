# Zitundo — Dossier de spécifications

**Comparateur d'offres internet en France** — comparaison indépendante, simulation de coût réel, guide de changement d'opérateur, test d'éligibilité et blog éditorial.

| | |
|---|---|
| **Nom commercial** | Zitundo |
| **Domaine** | zitundo.com (www) |
| **Hébergement** | Vercel (monorepo multi-services) — migration Hostinger envisagée |
| **Statut** | MVP fonctionnel — thème clair "charte Zitundo" v2 (bleu marine), backend connecté, RGPD en place, blog actif |
| **Dernière mise à jour** | 2026-11-26 |

---

## 1. Présentation générale

Zitundo est un comparateur indépendant d'offres internet (fibre, ADSL) pour le marché français. L'objectif est d'aider l'utilisateur à :

1. **Comparer** les offres des opérateurs historiques (Orange, Free, SFR, Bouygues) et des marques low-cost (Sosh, RED by SFR, B&You) selon des critères objectifs (prix, débit, services).
2. **Simuler le coût réel** d'un abonnement sur 24 mois, en intégrant les frais souvent dissimulés derrière un prix promo (installation, activation, location de box, résiliation).
3. **Changer d'opérateur sans coupure** grâce à un guide étape par étape (récupération du RIO, souscription, restitution du matériel).
4. **Vérifier son éligibilité** à la fibre/ADSL à une adresse donnée.
5. **Se tenir informé** via un blog éditorial (comparatifs, guides, actualités du secteur — ex. rachat SFR).

Le site se positionne comme 100% gratuit et indépendant (pas de commission cachée affichée), et affiche un bloc de méthodologie ("Comment fonctionne Zitundo ?") citant l'UFC-Que Choisir comme source de vérification des données.

---

## 2. Architecture technique

### 2.1 Stack

| Couche | Technologies |
|---|---|
| Frontend | React 18 + TypeScript, Vite 5, React Router v6, Tailwind CSS v3, Framer Motion, Axios, react-helmet-async, lucide-react / @heroicons/react / @headlessui/react |
| Backend | Express 4 + TypeScript, ts-node/nodemon en dev |
| Données | Fichier JSON statique (`offres.json`), relu à la volée à chaque requête (`fs.readFileSync`, pas de cache mémoire) — pas de base de données branchée |
| Polices | Space Grotesk (titres / `font-display`), DM Sans (texte / `font-sans`), chargées via Google Fonts dans `index.html` |
| Déploiement | Vercel — "Experimental Services" monorepo : service `frontend` (Vite, route `/`) + service `backend` (Express, route `/_/backend`) |

### 2.2 Structure des dossiers

```
comparateur-internet-france/
├── vercel.json                      # Config monorepo multi-services (frontend + backend)
├── SPECIFICATIONS.md                # Ce document
├── deploiement-vercel-render.md     # Guide de déploiement
├── backend/
│   ├── src/
│   │   ├── data/offres.json         # Source de vérité des 19 offres
│   │   ├── routes/offres.ts         # GET /api/offres
│   │   └── server.ts                # App Express — mount cors, /health, /api/offres
│   ├── .env                         # PORT=5001 (non versionné)
│   └── nodemon.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── comparateur/         # Filters, OfferCard, CompareTable, Comparateur
│   │   │   ├── simulateur/          # SimulateurTCO
│   │   │   ├── migration/           # MigrationStepper
│   │   │   ├── eligibilite/         # EligibiliteChecker
│   │   │   ├── Navbar.tsx
│   │   │   ├── PageSEO.tsx          # Wrapper react-helmet-async (title/description/OG)
│   │   │   ├── CookieConsent.tsx    # Bandeau + modal RGPD (3 catégories)
│   │   │   └── ConsentScripts.tsx   # Chargement conditionnel scripts tiers (GA4...)
│   │   ├── hooks/
│   │   │   └── useConsent.ts        # Hook RGPD, réactif multi-onglets (localStorage)
│   │   ├── pages/                   # HomePage, ComparateurPage, SimulateurPage,
│   │   │                            # MigrationPage, EligibilitePage, MentionsLegalesPage,
│   │   │                            # BlogListPage, BlogArticlePage
│   │   ├── data/
│   │   │   └── articles.ts          # Contenu du blog (4 articles, statique)
│   │   ├── types/index.ts           # Offer, Filters, TCOResult, EligibilityResult, MigrationStep
│   │   └── styles/index.css         # Design system Tailwind (@layer components)
│   ├── public/
│   │   ├── robots.txt
│   │   ├── sitemap.xml              # 10 routes (pages + 4 articles de blog)
│   │   ├── favicon.svg / favicon-32x32.png / favicon.ico
│   │   └── og-image.png
│   ├── tailwind.config.js
│   └── vite.config.ts               # Proxy dev /api → http://localhost:5001
└── package.json                     # Scripts racine (concurrently dev:backend + dev:frontend)
```

> L'ancien mock local `frontend/src/data/offers.ts` a été supprimé : **Comparateur** et **SimulateurTCO** consomment tous les deux la même source (voir §2.3 ci-dessous pour une subtilité dev/prod).

### 2.3 Environnements, ports & appel API

| Service | Port dev | Commande |
|---|---|---|
| Frontend (Vite) | 3000 | `npm run dev:frontend` |
| Backend (Express) | 5001 (`.env` → `PORT`) | `npm run dev:backend` |
| Les deux ensemble | — | `npm run dev` (racine, via `concurrently`) |

Le backend monte sa route sur `/api/offres` (voir `server.ts`). `Comparateur.tsx` et `SimulateurTCO.tsx` appellent `axios.get('/_/backend/api/offres')` — le chemin de **production Vercel** (`routePrefix: /_/backend` défini dans `vercel.json`).

`vite.config.ts` proxy à la fois `/api/*` et `/_/backend/*` vers `http://localhost:5001`, ce second proxy réécrivant le chemin pour retirer le préfixe `/_/backend` avant de le transmettre au backend. Le même appel frontend fonctionne donc identiquement en dev local et en prod Vercel.

### 2.4 Déploiement (Vercel)

- `vercel.json` déclare deux `experimentalServices` : `frontend` (root `frontend`, framework `vite`, route `/`) et `backend` (root `backend`, framework `express`, route `/_/backend`).
- Guide détaillé : [deploiement-vercel-render.md](deploiement-vercel-render.md).
- GA4 (`G-SN475MDZ82`) chargé conditionnellement : balises statiques dans `index.html` pour le visiteur de retour (consentement déjà en localStorage), et via `ConsentScripts.tsx` pour le consentement donné en session.

### 2.5 Dépendances backend scaffoldées mais non utilisées

Le `package.json` backend liste `pg`, `sequelize`, `redis`, `jsonwebtoken`, `bcryptjs`, `helmet`, `compression`, `express-rate-limit`, `winston`, `morgan` — **aucune n'est actuellement importée dans le code**. Le serveur réel (`server.ts`) ne fait que : `cors`, `express.json`, une route `/health` et le routeur `/api/offres`. Ces dépendances correspondent à une architecture prévue (auth, base de données, logs, rate-limiting) pour une phase ultérieure, pas à l'état actuel.

---

## 3. Pages & fonctionnalités

8 routes au total : Accueil, Comparer, Simulateur, Changer d'Opérateur, Éligibilité, Mentions légales, Blog (liste), Blog (article).

### 3.1 Accueil (`/`)

- Hero avec titre "Trouvez la **meilleure offre internet** en France", badge "Comparaison 100% indépendante", CTA primaire → `/comparer`, CTA secondaire → `/eligibilite`.
- Bande de 4 statistiques (100% gratuit, **19 offres**, temps réel, < 2 minutes).
- 4 cartes fonctionnalités (Comparateur, Simulateur, Changer d'Opérateur, Éligibilité), cliquables, redirigent vers la page correspondante.
- 3 témoignages utilisateurs (contenu statique, pas de CMS).
- Bandeau CTA de fin de page.

### 3.2 Comparateur (`/comparer`)

- **Filtres** (`Filters.tsx`) : technologie (Fibre/ADSL/Toutes), prix max (slider 15–100€), débit minimum (boutons 0/100/500/1000/5000 Mbps), opérateur (select), services inclus (TV, téléphonie).
- **Liste des offres** (`OfferCard.tsx`), répartie en deux sections :
  - *Opérateurs historiques* (`categorie: 'pure-player'`) : Orange, Free, SFR, Bouygues — 14 offres.
  - *Marques low-cost* (`categorie: 'low-cost'`) : Sosh, RED by SFR, B&You — 5 offres.
- Chaque carte affiche : marque/logo, technologie, prix promo + prix régulier post-promo, débits montant/descendant, services (TV, téléphonie fixe/mobile), frais (installation, activation, location box, résiliation), engagement.
- **Sélection multi-offres** : jusqu'à 4 offres comparables simultanément, **limitées à une seule catégorie à la fois** (on ne peut pas comparer un opérateur historique avec un low-cost dans le même tableau).
- **Mode comparaison** (`CompareTable.tsx`) : tableau côte-à-côte de tous les critères pour les offres sélectionnées.
- Bouton "Simuler le coût" sur chaque carte → redirige vers `/simulateur?offer={id}`.
- **Chargement des données** : `axios.get('/_/backend/api/offres')` au montage, avec état de chargement (skeleton grid à 6 cartes `animate-pulse`) et état d'erreur (message + bouton "Réessayer"). Voir §2.3 pour la limite en dev local.
- **Badge d'avertissement rachat SFR** sur toutes les offres `operator === 'SFR'` (Power, Premium, Starter, ADSL, RED by SFR) : mentionne le rachat prévu 2027, sous réserve de validation réglementaire.
- **Bloc "Comment fonctionne Zitundo ?"** en bas de page (après les offres, avant le footer) : carte `bg-card border-border rounded-[14px] p-6`, 2 colonnes (desktop) / empilées (mobile) — "Notre engagement" (indépendance, no data, affiliation, équité) et "Les offres présentées" (opérateurs couverts, vérification mensuelle via UFC-Que Choisir, représentativité).

### 3.3 Simulateur de coût réel (`/simulateur`)

- Sélection d'une offre (pré-remplie via `?offer=id` si on arrive depuis le comparateur).
- Option "Inclure les frais de résiliation actuels".
- **Formule de calcul (sur 24 mois)** :
  ```
  Coût total = (prix promo × mois_promo)
             + (prix régulier × mois_restants)
             + frais d'installation
             + frais d'activation
             + (location box × 24)
             + frais de résiliation (optionnel)
  ```
- Affichage : coût total sur 24 mois, coût mensuel lissé, détail ligne par ligne avec barres de progression proportionnelles, explication "Pourquoi 24 mois ?" en accordéon.
- Entièrement connecté à `axios.get('/_/backend/api/offres')` — le mock local `offers.ts` a été supprimé (`a0e6074`). Même limite dev locale que le Comparateur (§2.3).

### 3.4 Changer d'Opérateur (`/migration`)

> Anciennement nommée "Migration" — texte affiché renommé, route et noms de fichiers/composants (`MigrationPage.tsx`, `MigrationStepper.tsx`) conservés pour stabilité SEO et code.

- Checklist interactive en 4 étapes : récupération du RIO (3179), souscription chez le nouveau FAI (mandat de résiliation via RIO), réception/installation du nouveau matériel, restitution de l'ancien matériel.
- Barre de progression globale, étapes dépliables, avertissement sur le risque de coupure si résiliation manuelle.
- **Bloc "portabilité impossible"** (étape 1, après les bullets du 3179) : carte `bg-warning/10 border border-warning rounded-[10px] p-4`, 3 cas de refus (demande en cours, numéro inactif > 40 jours, changement de zone — 414 zones), note italique sur l'exception des numéros 09 (portables partout).
- Génération d'un **email de demande de remboursement des frais de résiliation** (modal avec template pré-rempli, copie ou téléchargement `.txt`).

### 3.5 Éligibilité (`/eligibilite`)

- Formulaire d'adresse avec validation basique (longueur, présence d'un numéro, ≥ 3 mots).
- **Simulation déterministe côté client** (`simulateEligibility`) basée sur un hash de l'adresse — **pas d'appel à une API officielle (ARCEP, opérateurs)** : résultat illustratif, pas réel.
- Résultat : disponibilité fibre/ADSL, NRO le plus proche (liste statique de NRO fictifs), débit max estimé, opérateurs disponibles, CTA vers le comparateur.

### 3.6 Blog (`/blog`)

- Liste des articles (`BlogListPage.tsx`) : cartes avec image/illustration, titre, chapeau, catégorie (`comparatif` / `guide` / `actualite`), date de publication, temps de lecture.
- Contenu entièrement statique, défini dans `frontend/src/data/articles.ts` (voir §4.4) — pas de CMS.

### 3.7 Article de blog (`/blog/:slug`)

- `BlogArticlePage.tsx` résout l'article par son `slug`, affiche le contenu complet (`contenu`), les métadonnées SEO via `PageSEO` (title/description dérivés de l'article), et un fil d'Ariane retour vers `/blog`.

### 3.8 Mentions légales (`/mentions-legales`)

- 7 sections (éditeur, hébergeur, propriété intellectuelle, données personnelles, cookies, responsabilité, droit applicable).
- Placeholders remplis : éditeur **Zitundo**, adresse **2A impasse Simone de Beauvoir, 31240 Saint-Jean**, contact **contact@zitundo.com**, DPO **DPO@zitundo.com**.
- Exclue du `sitemap.xml` (page non indexable par choix).

---

## 4. Modèle de données

### 4.1 `Offer` (backend `offres.json` ↔ frontend `types/index.ts`)

```ts
interface Offer {
  id: string;
  categorie: 'pure-player' | 'low-cost';
  operator: string;          // Orange, Free, SFR, Bouygues
  brand: string;             // Orange, Sosh, Free, RED by SFR, SFR, B&You, Bouygues Telecom
  name: string;
  promoPrice: number;        // €/mois pendant la promo
  regularPrice: number;      // €/mois après la promo (= promoPrice si prix fixe)
  promoDuration: number;     // mois (0 = prix fixe, pas de promo)
  technology: 'Fibre' | 'ADSL' | 'VDSL' | '4G Box' | '5G Box';
  downloadSpeed: number;     // Mbps
  uploadSpeed: number;       // Mbps
  installationFee: number;
  activationFee: number;
  modemRental: number;       // €/mois
  terminationFee: number;
  hasTV: boolean;
  tvChannels?: number;
  hasFixedPhone: boolean;
  hasMobilePhone: boolean;
  mobileData?: string;       // présent dans le type, non utilisé dans le jeu de données actuel
  commitment: number;        // mois (0 = sans engagement)
  highlight?: string;        // ex: "2 Gb/s fibre", "Sans engagement"
  color: string;             // couleur de marque (hex), affichage badge
  logo: string;               // emoji
}
```

### 4.2 Jeu de données actuel (19 offres, données juin 2026)

**Pure-player (14) :**

| Brand | Offre | Prix promo | Prix régulier | Débit | Engagement |
|---|---|---|---|---|---|
| Orange | Livebox Up | 39,99€ | 51,99€ | 2 Gb/s | 12 mois |
| Orange | Livebox Max | 44,99€ | 59,99€ | 8 Gb/s, Wi-Fi 7 | 12 mois |
| Orange | Livebox Fibre | 29,99€ | 44,99€ | 500 Mb/s | 12 mois |
| Free | Freebox Ultra | 49,99€ | 59,99€ | 8 Gb/s, Netflix+Disney+ | sans engagement |
| Free | Freebox Ultra Essentiel | 39,99€ | 49,99€ | 8 Gb/s | sans engagement |
| Free | Freebox Pop | 29,99€ | 39,99€ | 5 Gb/s | sans engagement |
| Free | Freebox Révolution Light | 24,99€ | 29,99€ | 1 Gb/s | sans engagement |
| SFR | Fibre Power | 36,99€ | — (fixe) | 1 Gb/s | 12 mois |
| SFR | Fibre Premium | 45,99€ | — (fixe) | 8 Gb/s, Wi-Fi 7 | 12 mois |
| SFR | Fibre Starter | 27,99€ | — (fixe) | 500 Mb/s | 12 mois |
| SFR | Box 7 ADSL | 18,99€ | 28,99€ | ADSL | 12 mois |
| Bouygues | Bbox Ultym | 52,99€ | 65,99€ | 8 Gb/s, décodeur IA | 12 mois |
| Bouygues | Bbox Must | 36,99€ | 43,99€ | 2 Gb/s | 12 mois |
| Bouygues | Bbox Fit | 28,99€ | 35,99€ | 2 Gb/s | 12 mois |

**Low-cost (5) :**

| Brand | Offre | Prix | Débit | Engagement |
|---|---|---|---|---|
| Sosh | Boîte Sosh Fibre | 24,99€ (fixe) | 500 Mb/s | sans engagement |
| RED by SFR | RED Box Fibre | 22,99€ (fixe) | 1 Gb/s | sans engagement |
| B&You | Box ADSL | 12,99€ → 22,99€ | ADSL | sans engagement |
| B&You | Pure Fibre | 24,99€ (fixe) | 2 Gb/s | sans engagement |
| B&You | Pure Fibre Plus | 27,99€ (fixe) | 8 Gb/s | sans engagement |

### 4.3 Autres types

- `Filters` : `technology`, `maxPrice`, `minDownload`, `operator`, `hasTV`, `hasPhone`.
- `TCOResult` : sortie du calcul de coût réel (détail des postes + total + mensuel lissé).
- `EligibilityResult` : `address`, `hasFiber`, `hasADSL`, `nro`, `maxSpeed`, `availableOperators`.
- `MigrationStep` : structure d'une étape de la checklist changement d'opérateur.

### 4.4 `Article` (blog, `frontend/src/data/articles.ts`)

```ts
interface Article {
  id: string;
  slug: string;
  titre: string;
  metaDescription: string;
  datePublication: string;
  tempsLecture: number;              // minutes
  categorie: 'comparatif' | 'guide' | 'actualite';
  imageAlt: string;
  chapeau: string;                   // accroche affichée en liste
  contenu: string;                   // corps de l'article
}
```

4 articles publiés, 100% statiques (pas de CMS/backend) :

| id | slug | catégorie |
|---|---|---|
| 1 | `meilleure-box-fibre-2026` | comparatif |
| 2 | `pieges-offres-fai-a-eviter` | guide |
| 3 | `rachat-sfr-2026-ce-qui-change` | actualite |
| 4 | `comparatif-box-premium-2026` | comparatif |

---

## 5. API backend

| Méthode | Route (locale) | Route (prod Vercel) | Description | Réponse |
|---|---|---|---|---|
| GET | `/health` | `/_/backend/health` | Healthcheck | `{ status: 'OK', message: 'Backend is running!' }` |
| GET | `/api/offres` | `/_/backend/api/offres` | Liste des 19 offres | `Offer[]` (lu depuis `offres.json` à chaque requête via `fs.readFileSync`) |

Le fichier JSON est relu à chaque appel (pas de cache en mémoire) : toute modification de `backend/src/data/offres.json` est donc reflétée immédiatement, sans redémarrage du serveur.

En cas d'erreur de lecture/parsing : `500 { error: 'Impossible de charger les offres.' }`.

Le frontend appelle le chemin de prod (`/_/backend/api/offres`) aussi bien en dev qu'en prod, grâce au proxy Vite dédié qui réécrit ce chemin en local — voir §2.3.

---

## 6. Charte graphique "Zitundo"

### 6.1 Palette (thème clair, `frontend/tailwind.config.js`)

| Token | Valeur | Usage |
|---|---|---|
| `primary` | `#1A3A5C` (bleu marine) | Liens actifs, icônes, mots-clés de titres, bordures de focus |
| `primary-dark` | `#0D2238` | Navbar (fond), titres principaux, dégradé `text-gradient` |
| `primary-light` | `#F0F5FA` | Fond de section (Hero, fond principal) |
| `accent` | `#E8714A` (corail) | Boutons principaux (CTA), badges promo, élément du logo |
| `accent-hover` | `#D9622B` | État hover des boutons/CTA |
| `cream` | `#F7F1E3` | Texte sur fond marine (navbar, logo) |
| `background` | `#F0F5FA` | Fond de page global |
| `card` | `#FFFFFF` | Fond des cartes |
| `card-hover` | `#EAF0F7` | Fond secondaire (zones internes de carte) |
| `border` | `#D0DCE8` | Bordures par défaut |
| `foreground` | `hsl(222, 47%, 11%)` | Texte principal |
| `muted` / `muted-foreground` | `hsl(215, 16%, 47%)` / `hsl(215, 16%, 65%)` | Texte secondaire |
| `success` / `warning` / `error` | `hsl(160,84%,39%)` / `hsl(43,96%,56%)` / `hsl(0,84%,60%)` | États sémantiques — inchangés depuis la v1 |

> Historique : la palette est passée par deux itérations avant le bleu marine actuel — thème sombre cyan/corail initial → thème clair teal/corail (`#1F6B5C`) → thème clair bleu marine (`#1A3A5C`, version actuelle, v2 finale).

### 6.2 Typographie

- Titres (`font-display`) : **Space Grotesk** (500/700).
- Texte courant (`font-sans`) : **DM Sans** (400/500/600/700).
- Chargées via `<link>` Google Fonts dans `index.html` (pas de self-hosting des polices actuellement).

### 6.3 Composants CSS (`@layer components` dans `index.css`)

`.btn-primary` (CTA corail), `.btn-secondary` (bordure marine), `.glass-card` (carte blanche + ombre), `.badge-*` (primary/accent/success/muted), `.input-field`, `.nav-link`, `.offer-selected-ring`, `.text-gradient` (dégradé `primary` → `primary-dark`).

**Règle de design établie** : aucune couleur codée en dur (hex/hsl/rgba) dans les composants `.tsx` — tout passe par les tokens Tailwind ou les classes `@layer components`, pour que les futures refontes de palette ne nécessitent qu'une modification de `tailwind.config.js` + `index.css`.

### 6.4 Favicon

3 formats : `favicon.svg` (priorité 1), `favicon-32x32.png` (fallback), `favicon.ico` (fallback universel). Design : carré `#0D2238` coins arrondis, "Z" blanc bold centré.

---

## 7. SEO

- Composant `PageSEO.tsx` (react-helmet-async) injecte `<title>`, `meta description`, `canonical`, `og:title`, `og:description`, `og:url`, `og:image:alt` — un seul point de vérité par page, cohérence title/OG garantie structurellement.
- `BASE_URL` = `https://www.zitundo.com` (canonical et `og:url` corrigés en `www`).
- `index.html` contient les balises statiques par défaut (avant hydratation React) + Twitter Card, alignées sur la page d'accueil.
- `og-image.png` (1200×630, généré en HTML/CSS → capture Chromium headless/Playwright) reproduit fidèlement le thème clair du site (navbar marine, fond clair, CTA corail).
- `sitemap.xml` : **10 routes** — `/`, `/comparer`, `/simulateur`, `/migration`, `/eligibilite`, `/blog`, et les 4 articles (`/blog/meilleure-box-fibre-2026`, `/blog/pieges-offres-fai-a-eviter`, `/blog/rachat-sfr-2026-ce-qui-change`, `/blog/comparatif-box-premium-2026`). `/mentions-legales` volontairement exclue.
- `robots.txt` : `Allow: /` sans restriction, référence le sitemap.

| Page | `<title>` | Meta description |
|---|---|---|
| Accueil | Comparez les offres Internet en France \| Zitundo | Comparez gratuitement les offres internet fibre et ADSL d'Orange, Free, SFR, Bouygues, Sosh, RED et B&You. Simulez le coût réel sur 24 mois. |
| Comparer | Comparateur Offres Internet Fibre & ADSL \| Zitundo | Filtrez et comparez les offres internet des principaux opérateurs français. Fibre ou ADSL, avec ou sans TV, avec ou sans engagement. |
| Simulateur | Simulateur de Coût Réel Internet sur 24 mois \| Zitundo | Calculez le coût total réel de votre abonnement internet sur 24 mois, frais cachés inclus (installation, activation, résiliation, location box). |
| Changer d'Opérateur | Changer d'Opérateur Internet sans coupure \| Zitundo | Changez de fournisseur internet en 4 étapes sans coupure de service. Récupérez votre RIO, souscrivez au nouveau FAI et gérez la transition sereinement. |
| Éligibilité | Tester mon Éligibilité Fibre & ADSL \| Zitundo | Vérifiez si la fibre optique est disponible à votre adresse en France. Résultats basés sur les données des opérateurs. |
| Blog | Blog — Guides & Comparatifs Internet \| Zitundo | Comparatifs, guides et actualités sur les offres internet fibre et ADSL en France. |

---

## 8. RGPD & confidentialité

- **`CookieConsent.tsx`** : bandeau bas de page + modal à 3 catégories (essentiels verrouillés, affiliation + analytics désactivés par défaut). Boutons : "Tout accepter" (corail), "Continuer sans accepter", "Personnaliser".
- **`useConsent()`** (`hooks/useConsent.ts`) : expose `{ loaded, essential, affiliation, analytics }`, réactif multi-onglets via `localStorage` (clé `zitundo_cookie_consent`, expiration 13 mois conforme CNIL).
- **`ConsentScripts.tsx`** : charge les scripts tiers conditionnellement selon le consentement (GA4 actif ; Plausible et script d'affiliation présents en commentaires, prêts à décommenter quand le réseau partenaire sera choisi).
- **GA4** : `G-SN475MDZ82`, double chargement conditionnel (balises statiques `index.html` pour le visiteur de retour + `ConsentScripts.tsx` pour le consentement donné en session).
- Footer : liens "Mentions légales" + "Gérer mes cookies" (dispatch d'un event pour rouvrir la modal).

---

## 9. Limites connues / dette technique

1. **Éligibilité simulée, pas réelle** — aucun appel à une source officielle (ARCEP, API opérateurs) ; le résultat est un hash déterministe de l'adresse, à but de démonstration uniquement.
2. **Pas de base de données** — `offres.json` est un fichier statique versionné ; toute mise à jour des offres nécessite un commit/déploiement. Idem pour le contenu du blog (`articles.ts`).
3. **Dépendances backend non utilisées** (auth, Postgres, Redis, logs) — scaffoldées dans `package.json` mais aucun code ne les importe.
4. **Champ `mobileData` inutilisé** — présent dans l'interface `Offer` mais absent de toutes les 19 entrées de `offres.json`.
5. **Pas de tests automatisés** (unitaires ou e2e) à ce stade.
6. **Script d'affiliation non branché** — prévu dans `ConsentScripts.tsx` (en commentaire), en attente du choix d'un réseau partenaire.
7. **Hébergement cible encore incertain** — le monorepo est actuellement servi via Vercel ; une migration vers Hostinger (mentionnée comme hébergeur cible) nécessiterait d'adapter `vercel.json` / le routage `/_/backend`.

---

## 10. Pistes d'évolution (non engagées)

- Remplacer la simulation d'éligibilité par un vrai appel à une API ARCEP ou opérateur.
- Persister les offres (et le blog) en base de données (le scaffolding `pg`/`sequelize` existe déjà côté backend).
- Brancher un réseau d'affiliation réel (script déjà prévu, en commentaire).
- Ajouter des tests (au minimum sur le calcul du simulateur TCO et le filtrage du comparateur).
- Clarifier/finaliser la cible d'hébergement (Vercel vs Hostinger).
