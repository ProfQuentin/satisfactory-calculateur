# Calculateur Satisfactory — site autonome sur Cloudflare Pages

Site complet et gratuit : calculateur de production, plans d'usine, carte,
bestiaire, et comptes utilisateurs (pseudo + code PIN, ou connexion Discord, sans email) pour
sauvegarder ses plans et sa progression. Il s'installe sur l'écran d'accueil
du téléphone comme une vraie appli.

Hébergement : **Cloudflare Pages** (le site) + **Cloudflare D1** (la base de
données des comptes). Le code vit sur **GitHub** : à chaque modification
poussée sur GitHub, Cloudflare redéploie le site tout seul.

```
public/            le site (pages, styles, images, manifest PWA)
functions/api/     le backend (comptes, plans, progression) — Pages Functions
migrations/        le schéma de la base de données (SQL)
tests/             tests du backend (node tests/api.test.mjs)
wrangler.toml      la configuration Cloudflare (dont le lien vers la base)
```

---

## Mise en ligne pas à pas

Durée : une vingtaine de minutes la première fois. Tout se fait depuis le
navigateur, rien à installer. Suis les étapes dans l'ordre : la base de
données (étape 3) doit exister **avant** le premier déploiement (étape 4),
sinon Cloudflare refusera de publier le site.

### Étape 1 — Créer un compte Cloudflare gratuit

1. Va sur **dash.cloudflare.com** et clique **Sign up** (ou « S'inscrire »).
2. Entre ton email et un mot de passe, valide.
3. Cloudflare t'envoie un email de vérification : ouvre-le et clique le lien.
4. Si on te propose d'ajouter un site / un domaine (« Add a site »), ignore :
   clique le logo Cloudflare en haut à gauche pour arriver au tableau de bord.
   On n'a pas besoin de nom de domaine, Cloudflare nous donnera une adresse
   gratuite en `…pages.dev`.
5. Aucune carte bancaire n'est demandée pour ce qu'on fait ici.

### Étape 2 — Mettre le code sur GitHub

**Option A — par le site GitHub (sans rien installer, recommandée si tu débutes)**

1. Décompresse le fichier zip du projet sur ton ordinateur. Tu obtiens un
   dossier contenant `public`, `functions`, `migrations`, `README.md`, etc.
2. Sur **github.com** (connecté à ton compte), clique le **+** en haut à
   droite → **New repository**.
3. Nom du dépôt : `satisfactory-calculateur`. Laisse **Public** ou choisis
   **Private** (les deux marchent avec Cloudflare ; en privé, seul toi vois
   le code). Ne coche **aucune** case d'initialisation (pas de README, pas de
   .gitignore : ils sont déjà dans le projet). Clique **Create repository**.
4. Sur la page du dépôt vide, clique le lien **uploading an existing file**.
5. Ouvre le dossier décompressé, sélectionne **tout son contenu** (les
   dossiers `public`, `functions`, `migrations`, `tests` et les fichiers à
   la racine — **pas** le dossier parent lui-même) et glisse-le dans la zone
   d'upload de GitHub.
   - ⚠️ GitHub accepte au maximum **100 fichiers par envoi** via le site.
     Si le projet en contient plus (beaucoup d'images), fais plusieurs
     envois successifs en gardant la même structure de dossiers : GitHub
     fusionne tout dans le dépôt.
   - Le fichier `.gitignore` (qui commence par un point) peut être invisible
     dans ton explorateur de fichiers : ce n'est pas grave s'il manque, il
     ne sert qu'au développement local.
6. En bas de la page, clique **Commit changes**. Le code est sur GitHub. 🎉

**Option B — avec git en ligne de commande (si tu es à l'aise)**

```bash
git clone https://github.com/TON-PSEUDO/satisfactory-calculateur.git
# copie le contenu du dossier décompressé dans le dossier cloné, puis :
cd satisfactory-calculateur
git add .
git commit -m "Première version du calculateur"
git push
```

### Étape 3 — Créer la base de données D1 et ses tables

1. Sur **dash.cloudflare.com**, menu de gauche : **Workers & Pages**, puis
   **D1 SQL Database** (parfois sous « Storage & Databases » → **D1**).
2. Clique **Create database** (ou **Create**), nomme-la exactement
   **`satisfactory`**, clique **Create**.
3. Sur la page de la base, copie son **Database ID** (un long identifiant du
   type `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`, affiché en haut). Garde-le
   sous la main pour l'étape suivante. Ce n'est **pas** un secret.
4. Toujours sur la page de la base, ouvre l'onglet **Console**.
5. Ouvre le fichier `migrations/0001_init.sql` du projet (avec un éditeur de
   texte), copie **tout** son contenu, colle-le dans la console D1 et clique
   **Execute**. Ça crée les tables `users`, `sessions`, `plans` et
   `user_state`. (Si la console refuse plusieurs requêtes d'un coup, colle et
   exécute les blocs `CREATE TABLE …` un par un, dans l'ordre du fichier.
   Le script peut être relancé sans risque, il ne casse rien.)
6. **Relier la base au site** : sur GitHub, ouvre le fichier `wrangler.toml`
   à la racine du dépôt, clique le crayon ✏️ (**Edit**), et remplace
   `00000000-0000-0000-0000-000000000000` par le Database ID copié à
   l'étape 3.3. Clique **Commit changes**.
   Le nom du binding doit rester exactement **`DB`** (en majuscules) : c'est
   le nom que le code utilise pour parler à la base.

### Étape 4 — Publier le site avec Cloudflare Pages

1. Sur **dash.cloudflare.com** : **Workers & Pages** → **Create** → onglet
   **Pages** → **Connect to Git**.
2. Autorise Cloudflare à accéder à ton GitHub (bouton **Connect GitHub**,
   puis valide sur la page GitHub), et sélectionne le dépôt
   `satisfactory-calculateur`.
3. Écran de configuration du build :
   - **Framework preset** : `None`
   - **Build command** : laisse **vide** (il n'y a rien à compiler)
   - **Build output directory** : `public`
   - **Root directory** : laisse vide (ou `/`)
4. Clique **Save and Deploy**. Au bout d'une minute environ, Cloudflare
   affiche l'adresse du site, du type
   `https://satisfactory-calculateur.pages.dev`.
5. **Vérifie le lien avec la base** : dans le projet Pages →
   **Settings** → **Functions** (ou **Bindings** selon la version de
   l'interface), tu dois voir un binding D1 nommé **`DB`** pointant sur la
   base `satisfactory`. Il vient du fichier `wrangler.toml`.
   Si ce n'est pas le cas (par exemple si tu as supprimé le bloc
   `[[d1_databases]]` du fichier), ajoute-le ici : **Add binding** →
   **D1 database** → nom de variable `DB`, base `satisfactory`, puis
   redéploie (onglet **Deployments** → bouton **…** du dernier déploiement →
   **Retry deployment**).

### Étape 5 — Tester

1. Ouvre l'adresse `…pages.dev` dans ton navigateur.
2. Crée un compte de test : un pseudo et un code PIN de 4 à 6 chiffres
   (pas `1234` ni `0000`, ils sont refusés — et surtout pas ton code de
   carte bancaire ni de téléphone !).
3. Crée un plan d'usine, sauvegarde-le.
4. Déconnecte-toi, reconnecte-toi : le plan doit toujours être là.
5. Teste aussi depuis une fenêtre de navigation privée ou ton téléphone :
   tu dois retrouver ton compte et tes plans. ✅

### Étape 6 — Icône sur l'écran d'accueil du téléphone

Le site est une **PWA** : il s'installe comme une appli, plein écran, avec
son icône écrou orange.

- **iPhone / iPad (Safari)** : ouvre le site dans Safari → bouton
  **Partager** (le carré avec une flèche) → **Sur l'écran d'accueil** →
  **Ajouter**.
- **Android (Chrome)** : ouvre le site dans Chrome → menu **⋮** →
  **Installer l'application** (ou **Ajouter à l'écran d'accueil**) →
  **Installer**.

### Étape 7 — Pages légales et validation de l'application Discord

Le site contient deux pages publiques, déjà rédigées :

- **Conditions d'utilisation** : `https://TON-SITE.pages.dev/conditions`
- **Politique de confidentialité** : `https://TON-SITE.pages.dev/confidentialite`

Remplace `TON-SITE` par le nom réel de ton projet Pages (visible à l'étape 4,
par exemple `satisfactory-calculateur.pages.dev`). Cloudflare Pages sert ces
adresses sans extension nativement à partir de `conditions.html` et
`confidentialite.html` : ne rajoute **pas** de fichier `public/_redirects`
pour elles, il créerait une boucle de redirection. Vérifie que les deux pages
s'ouvrent bien dans ton navigateur, puis, dans le **portail développeur
Discord** (discord.com/developers/applications), ouvre ton application
« Calculateur Satisfactory » et colle ces deux adresses dans les champs
**Conditions d'utilisation** (Terms of Service URL) et **Politique de
confidentialité** (Privacy Policy URL), puis enregistre. Ce sont les liens
demandés pour valider l'application, avec la création d'une **équipe**
(Team) si le portail te le demande.

Ces pages décrivent les comptes pseudo + code PIN **et** la connexion
Discord optionnelle (identifiant, nom d'utilisateur et avatar stockés,
portée « identify » uniquement, aucune adresse e-mail).

### Connexion Discord (optionnelle, en plus du PIN)

Le bouton « Se connecter avec Discord » apparaît dans **Mon compte**, à côté
du pseudo + PIN (les comptes existants ne changent pas ; un compte PIN
connecté peut lier son Discord, et un compte créé via Discord peut ensuite
définir un PIN). Pour l'activer, dans cet ordre :

1. **Portail Discord** → ton application → **OAuth2 → Redirects** → ajoute
   exactement `https://satisfactory-calculateur.pages.dev/api/auth/discord/callback`
   → **Save Changes**.
2. **Base D1** → console → colle le contenu de `migrations/0002_discord.sql`
   en un bloc → exécute.
3. **Cloudflare Pages** → ton projet → **Settings → Environment variables**
   (Production) → ajoute `DISCORD_CLIENT_ID` (ton Application ID) et
   `DISCORD_CLIENT_SECRET` en cochant **Encrypt** (secret) → enregistre.
   Le secret ne doit jamais être dans le code ni dans un chat.
4. Pousse le code sur GitHub (le redéploiement prend les variables en compte ;
   si tu ajoutes les variables après le push, relance un déploiement depuis
   l'onglet **Deployments** → **Retry deployment**).
5. Teste : site → **Mon compte** → **Se connecter avec Discord**.

### Étape 8 — Mises à jour futures

Chaque modification poussée sur GitHub redéploie le site automatiquement
(1 à 2 minutes). Concrètement :

- Par le site GitHub : ouvre le fichier à modifier → crayon ✏️ → modifie →
  **Commit changes**. Pour ajouter/remplacer des fichiers : **Add file** →
  **Upload files**.
- Ou en ligne de commande : `git add . && git commit -m "…" && git push`.
- Suivi des déploiements : Cloudflare → ton projet Pages → **Deployments**.
  Un déploiement en échec laisse l'ancienne version en ligne, rien ne casse
  pour les visiteurs.
- Si une mise à jour ajoute un fichier `migrations/0002_….sql`, exécute son
  contenu dans la console D1 (étape 3.5) comme pour le premier.

---

## Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| Le déploiement échoue avec une erreur parlant de base de données / `database_id` | Le `database_id` dans `wrangler.toml` est encore le placeholder `00000000-…` ou ne correspond à aucune base | Refais l'étape 3.6 avec le vrai ID, puis redéploie |
| Le site s'affiche mais l'inscription renvoie une erreur 500, ou `DB_NOT_CONFIGURED` | Le binding D1 est absent ou mal nommé | Étape 4.5 : le binding doit s'appeler exactement `DB`, puis redéployer |
| Erreur 500 avec `no such table` dans les logs | La migration n'a pas été exécutée | Étape 3.5 : coller `migrations/0001_init.sql` dans la console D1 |
| Page 404 sur tout le site | Le *build output directory* n'est pas `public` | Projet Pages → Settings → Builds : corriger, puis redéployer |
| « Pseudo déjà pris » alors que c'est toi | Les pseudos sont uniques sans tenir compte des majuscules (`Quentin` = `quentin`) | Connecte-toi au lieu de t'inscrire, ou choisis un autre pseudo |
| Compte verrouillé (`LOCKED`) | 5 PIN faux d'affilée | Attendre 15 minutes, le verrouillage se lève tout seul |
| PIN refusé à l'inscription | PIN trop simple (`123456`, `0000`, `121212`…) ou pas 4 à 6 chiffres | Choisir un PIN moins évident |
| L'icône du téléphone ouvre une vieille version | Cache du navigateur | Fermer complètement l'appli et la rouvrir ; au pire, supprimer l'icône et refaire l'étape 6 |
| Connecté sur le PC mais pas sur le téléphone | C'est normal : la session est par appareil (cookie) | Se connecter sur chaque appareil, les plans suivent le compte |

Pour voir les erreurs côté serveur : Cloudflare → projet Pages →
**Functions** (ou **Logs**) → *Real-time logs*, puis reproduire le problème.

---

## Comptes, PIN et sécurité — ce qu'il faut savoir

- **Pas d'email, pas de mot de passe** : juste un pseudo et un code PIN de
  4 à 6 chiffres. Simple pour les joueurs, mais il faut être lucide sur ce
  que ça vaut : un PIN a très peu de combinaisons possibles. Les protections
  en place sont le **verrouillage 15 minutes après 5 essais ratés**, un
  **sel unique par compte** et un hachage **PBKDF2-SHA256 à 50 000
  itérations** (le maximum raisonnable sous la limite de ~10 ms de CPU par
  requête du plan gratuit Cloudflare ; ~8 ms mesurées en local). Ça suffit
  pour protéger des plans d'usine Satisfactory, pas pour un compte bancaire :
  **ne réutilise jamais un PIN de carte ou de téléphone ici**, et dis-le à
  tes joueurs.
- **PIN oublié = compte perdu.** Sans email, il n'y a aucune récupération
  possible. (En dernier recours, l'administrateur peut supprimer la ligne du
  compte dans la console D1 pour libérer le pseudo, mais les plans partent
  avec.)
- La session dure **30 jours**, via un cookie `httpOnly` (inaccessible au
  JavaScript de la page), `Secure` (HTTPS uniquement) et `SameSite=Lax`.
  Seul le hachage du token de session est stocké en base.
- Changer de PIN déconnecte automatiquement les autres appareils.
- Supprimer son compte efface le compte, les plans et la progression.

## Limites du plan gratuit (largement suffisantes ici)

Chiffres indicatifs du plan gratuit Cloudflare, susceptibles d'évoluer :
Pages ≈ 500 déploiements/mois et bande passante illimitée ; fonctions
(Pages Functions) ≈ 100 000 requêtes/jour ; D1 ≈ 5 Go de stockage,
≈ 5 millions de lignes lues et 100 000 écrites par jour. Pour une appli
communautaire, on est très loin de ces plafonds. Côté appli : maximum
**50 plans par utilisateur**, plans et progression limités à 256 Ko de JSON
chacun.

---

## Référence API (pour le frontend)

Toutes les réponses sont en JSON. Les erreurs ont la forme
`{ "error": "CODE" }` avec des codes stables. L'authentification se fait
par le cookie de session posé par `register` / `login` (rien à gérer côté
JavaScript, juste appeler l'API sur la même origine).

| Route | Corps | Réponse OK | Erreurs |
|---|---|---|---|
| `POST /api/register` | `{username, pin}` | `201 {user:{id,username,createdAt}}` + cookie | `INVALID_USERNAME`, `INVALID_PIN`, `USERNAME_TAKEN` |
| `POST /api/login` | `{username, pin}` | `200 {user}` + cookie | `INVALID_CREDENTIALS` (+ `attemptsRemaining`), `LOCKED` (+ `retryAfterSeconds`) |
| `POST /api/logout` | — | `200 {ok:true}` | — |
| `GET /api/me` | — | `200 {user}` | `UNAUTHORIZED` |
| `GET /api/plans` | — | `200 {plans:[{id,name,data,updatedAt}]}` | `UNAUTHORIZED` |
| `POST /api/plans` | `{name, data}` | `201 {plan}` | `INVALID_PLAN`, `PLAN_LIMIT` |
| `PUT /api/plans/:id` | `{name?, data?}` | `200 {plan}` | `INVALID_PLAN`, `NOT_FOUND` |
| `DELETE /api/plans/:id` | — | `200 {ok:true}` | `NOT_FOUND` |
| `GET /api/state` | — | `200 {state:{tier,altUnlocked,achievements,collectibles}, updatedAt}` | `UNAUTHORIZED` |
| `PUT /api/state` | `{state:{…}}` ou l'objet d'état direct | `200 {state, updatedAt}` | `INVALID_STATE` |
| `POST /api/change-pin` | `{pin, newPin}` | `200 {ok:true}` (autres sessions révoquées) | `INVALID_PIN`, `INVALID_CREDENTIALS`, `LOCKED` |
| `POST /api/delete-account` | `{pin}` | `200 {ok:true}` + cookie effacé | `INVALID_CREDENTIALS`, `LOCKED` |

Autres codes : `INVALID_JSON`, `PAYLOAD_TOO_LARGE` (413), `NOT_FOUND`,
`METHOD_NOT_ALLOWED`, `DB_NOT_CONFIGURED` (500, binding D1 manquant),
`INTERNAL` (500).

Règles : pseudo 3 à 24 caractères (lettres, chiffres, espace, `_ . -`),
unique sans tenir compte de la casse ; PIN 4 à 6 chiffres, suites et motifs
répétés refusés ; verrouillage 15 min après 5 échecs ; session 30 jours.

## Développement local et tests

```bash
node tests/api.test.mjs        # tests du backend, base simulée en mémoire
npx wrangler pages dev public  # site + API en local (base D1 locale)
```

Pour la base locale avec wrangler :
`npx wrangler d1 execute satisfactory --local --file=migrations/0001_init.sql`.
Aucun secret n'est nécessaire dans le code ni dans le dépôt : le seul
identifiant présent, le `database_id`, n'est pas confidentiel.


## Sources des données

- Recettes, objets, créatures, histoire du jeu : wiki officiel
  [satisfactory.wiki.gg](https://satisfactory.wiki.gg).
- Noms français des objets, machines et recettes alternatives : noms du jeu
  (localisation FR officielle), vérifiés via la base de recettes FR
  [satisfactorycalculator.net/fr/recipes](https://satisfactorycalculator.net/fr/recipes)
  et le wiki FR [satisfactory.fandom.com/fr](https://satisfactory.fandom.com/fr).
- Fond de carte (`public/img/map.jpg`) : wiki officiel (fichier `Map.jpg`),
  redimensionné en 2048 px.
- Positions des marqueurs de la carte (`public/js/data-map.js`) : données du
  niveau du jeu (version 1.2.4) via
  [satisfactoryinteractivemap.com](https://satisfactoryinteractivemap.com) —
  459 nœuds de ressources, 118 puits + 17 cœurs, 31 geysers,
  106 Somersloops, 298 sphères Mercer, 118 disques durs, 1 242 limaces.
- Satisfactory est un jeu de Coffee Stain Studios ; site fan-made,
  sans affiliation.
