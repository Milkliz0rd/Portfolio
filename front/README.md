# Front

Le site du portfolio, en Angular 22 : composants autonomes, détection de changement sans zone,
signaux. Le build produit des pages statiques pré-rendues, une par adresse du site.

## Prérequis

- **Node 24.22.1**, la version fixée dans `.nvmrc` ; avec nvm, `nvm install` puis `nvm use` dans
  ce dossier.
- **npm**, livré avec Node. `.npmrc` active `engine-strict` : une installation sous une autre
  version de Node que celle du champ `engines` de `package.json` échoue.

## Commandes

Toutes se lancent depuis `front/`.

| Commande                   | Effet                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `npm ci`                   | installe les dépendances exactes de `package-lock.json`                                                          |
| `npm start`                | lance le serveur de développement sur `http://localhost:4200/`                                                   |
| `npm run build`            | construit le site pré-rendu dans `dist/front/browser/`, place les pages d'erreur et écrit `_headers`             |
| `npm test`                 | lance `test:outils`, puis les tests unitaires (Vitest, par `ng test`) ; avec `CI=true`, un seul passage          |
| `npm run test:outils`      | lance une fois les tests de `outils/tests/` (Vitest), dont ceux des jetons et des polices                        |
| `npm run lint`             | lance l'analyse statique : ESLint, les types du banc de bout en bout (`tsc`), Stylelint, puis Prettier           |
| `npm run i18n:verifier`    | extrait les libellés dans `tmp/i18n/` (non versionné) et échoue si l'un d'eux n'a pas d'identifiant personnalisé |
| `npm run controle-contenu` | contrôle le contenu et ses images, avec `-- --mode=staging` ou `-- --mode=main` (voir « Contenu »)               |
| `npm run serveur-local`    | sert `dist/front/browser/` avec les règles de l'hébergeur, sur `http://localhost:8787` (voir « Hébergement »)    |
| `npm run e2e`              | construit le build de test, puis lance le banc de bout en bout (voir « Tests de bout en bout »)                  |

`npm start`, `npm run build`, `npm test`, `npm run lint` et `npm run i18n:verifier` écrivent
d'abord la configuration de l'environnement (voir « Environnements ») et l'index des projets (voir
« Contenu »).

Une erreur au rendu d'une page fait échouer `npm run build` : en production, le rendu serveur la
relance (`src/app/app.config.server.ts`). Le build n'écrit alors aucune page, et son journal donne
en général l'erreur sous l'adresse de la page en cause. Levée dans le constructeur d'une page, elle
peut manquer au journal ou y être rapportée sous une autre page, et la page en cause ne reçoit que
« The content returned was empty. » : ouverte sous `npm start`, elle écrit le vrai message dans le
journal du serveur de développement. Le serveur de développement (`npm start`) et la configuration
de développement (`npm run watch`) gardent le gestionnaire d'erreurs par défaut : l'erreur s'écrit
dans le journal et la page part incomplète. Le navigateur le garde aussi, et écrit l'erreur dans la
console.

## Environnements

`outils/ecrire-configuration.mjs` écrit `src/configuration/configuration.genere.ts`, non versionné,
le seul fichier que le code lit pour connaître son environnement : `environnement`, `baseApi` (la
base de l'API du back, sans barre finale), `origineSite` (l'origine canonique du site) et
`mentionsLegalesDuBanc`, le contenu de test des mentions légales, vide hors de l'environnement test
(voir « Les mentions légales et la page introuvable »). Il porte aussi `competencesDuBanc`, le
contenu de test des compétences (`e2e/support/competences-du-banc.json`) : une catégorie sans
compétence, que la section Compétences ne doit pas afficher, vide lui aussi hors de
l'environnement test. Il porte enfin `projetsDuBanc`, le contenu de test des fiches
(`e2e/support/projets-du-banc.json`, voir « La fiche d'un projet ») : un projet complet, que l'index
des projets ajoute à ceux du contenu, et dont `outils/finaliser-build.mjs` copie la capture WebP
(`e2e/support/projets-du-banc/<identifiant>/`) dans le seul build de test ; vide ailleurs. Les
adresses publiques sont versionnées dans `src/configuration/adresses-publiques.json` ; l'adresse
technique du back de préproduction n'entre jamais dans le dépôt.

| Environnement   | Choisi quand                                     | `baseApi`                                         | `origineSite`         |
| --------------- | ------------------------------------------------ | ------------------------------------------------- | --------------------- |
| `developpement` | sur le poste, par défaut                         | `PORTFOLIO_BASE_API`, sinon vide                  | `origineSite` du JSON |
| `test`          | `CI` posée (la CI), ou `npm test`                | `http://localhost:8787`, le serveur local de test | la même               |
| `preproduction` | chez l'hébergeur, toute branche autre que `main` | `PORTFOLIO_BASE_API_PREPRODUCTION`, sinon vide    | `origineSite` du JSON |
| `production`    | chez l'hébergeur, branche `main`                 | `baseApiProduction` du JSON                       | `origineSite` du JSON |

- `PORTFOLIO_ENVIRONNEMENT` l'emporte sur tout, par exemple
  `PORTFOLIO_ENVIRONNEMENT=production npm run build`. Chez l'hébergeur, la branche construite
  (`WORKERS_CI_BRANCH`) l'emporte sur `CI`, que l'hébergeur pose aussi.
- `PORTFOLIO_BASE_API_PREPRODUCTION` est une variable de build de l'hébergeur, posée une fois le
  service de préproduction du back créé. Absente, le build réussit avec un avertissement dans son
  journal : elle reste facultative jusqu'au client du contrat d'API (TK-42).
- `PORTFOLIO_BASE_API`, la base du back local, se pose dans `front/.env.local` (non versionné), par
  exemple `PORTFOLIO_BASE_API=http://localhost:8080`, ou dans l'environnement, qui l'emporte.
- En préproduction et en production, une valeur qui n'est pas une origine HTTPS (schéma et hôte en
  minuscules, sans port, chemin ni barre finale) fait échouer la commande ; en développement, une
  origine HTTP ou HTTPS, avec un port si besoin.

## Contenu

Le contenu vit en JSON dans `src/contenu/fr/`, décrit par `src/app/interfaces/contenu.ts` : du
texte brut, jamais de HTML ; un contenu encore à fournir est un emplacement étiqueté
`[C-xx — description]` (le contrôle traite de même toute marque `[… — …]`). Il est lu au build, jamais depuis le back, par les services de
`src/app/services/contenu/`, un par fichier.

**Ajouter un projet**, c'est ajouter un fichier JSON et un dossier d'images, rien d'autre :

- `src/contenu/fr/projets/<identifiant>.json`, nommé par son identifiant (minuscules, chiffres
  et tirets, jamais `404`) : titre, description, description courte, rang, captures ; vignette
  et lien vers le code source facultatifs ;
- `public/images/projets/<identifiant>/`, sa vignette et ses captures.

`outils/generer-index-contenu.mjs` en tire `src/contenu/fr/projets/index.genere.ts`, non
versionné : un import par projet, vérifié par `satisfies Projet` (un champ obligatoire manquant
fait échouer la compilation), puis `projetsDuBanc`, vide hors du build de test. La fiche
`/projets/<identifiant>` (`pages/projet`) est pré-rendue depuis cet index.

**Contrôle du contenu.** `npm run controle-contenu -- --mode=staging` (ou `--mode=main`) lance
`outils/controle-contenu/`, sans dépendance : il lit chaque fichier de `src/contenu/<langue>/` et
les images de `public/images/projets/<identifiant>/`, sort une ligne par faute (fichier, champ,
règle) puis un bilan, et échoue sur la moindre erreur. La CI le lance sur chaque PR et chaque push
vers `staging` et `main`, où chaque ligne devient une annotation. Il vérifie :

- la structure, sur la liste des champs de chaque fichier (`modele.mjs`, qu'un test tient égale
  aux types de `contenu.ts`) : champs obligatoires présents et non vides, aucun champ hors du
  modèle, valeurs fermées connues ;
- les identifiants de projet, les rangs, les images (en WebP, aux dimensions déclarées, lues dans
  l'en-tête VP8, VP8L ou VP8X), les liens en HTTPS, le renvoi de la méthode, l'ordre et les dates
  du parcours, une seule étape mise en avant, les trois volets, l'absence de HTML ;
- les textes : aucune tournure qui se périme (âge, « actuellement », « depuis » suivi d'une date,
  d'un nombre ou d'une durée, « il y a », « en ce moment », « aujourd’hui », « cette année »),
  avec l'une ou l'autre apostrophe ; aucune apostrophe droite hors des adresses (liens, chemins,
  courriels). « depuis » suivi d'autre chose passe, comme « Reconversion depuis la restauration ».

Un emplacement étiqueté n'est soumis qu'à sa propre règle : un avertissement en mode `staging`, une
erreur en mode `main`. La CI prend le mode `main` sur une PR vers `main` ou un push sur `main`, le
mode `staging` partout ailleurs. Restent à la relecture des PR et à la passe manuelle (TK-58) ce
qu'aucune règle ne voit : une tournure qui se périme hors de la liste, et la confidentialité, dont
aucune liste de termes n'est versionnée. Une valeur calculée depuis la date du jour est refusée
dans le code par ESLint (`no-restricted-syntax`, dans `eslint.config.js`).

**La section Accueil** (`src/app/pages/principale/accueil/`), en haut de la page principale, sans
ancre ni numéro, ne tire ses textes que du contenu : le nom, seul titre de niveau 1 de la page, et
l'intitulé de `profil.json` ; la présentation et la phrase d'orientation de chaque carte de
`accueil.json` ; l'entreprise et la période de l'alternance de `experience.json`, qui ouvrent la
carte « Expérience » (`Alternance chez <entreprise>, <période>.`, un libellé à deux espaces
réservés) et que reprend la fenêtre « profil.ts » (`src/app/fragments/profil-code/`). Cette
fenêtre est un décor, masqué aux lecteurs d'écran et retiré sous 600 px : un test vérifie que
chaque valeur qu'elle montre est déjà écrite dans l'accueil, et une valeur propre à la fenêtre le
ferait échouer. Les cartes (`src/app/fragments/cartes-sections/`) sont des liens du routeur vers
`/`, avec l'ancre de leur section et `replaceUrl` : elles font défiler la page sans étape
d'historique. Posées hors de l'arrière-plan d'ambiance, sur le fond uni, elles ne sont jamais sur
un halo. Rien n'y est encore animé.

**La section Parcours** (`src/app/pages/principale/parcours/`) se pose dans l'élément
`section#parcours` de la page principale, dont l'`aria-labelledby` vise l'id `titre-parcours`, que
l'en-tête de section pose sur son `h2` lui-même (`titreId`). Elle ne tire
ses textes que de `parcours.json` : l'introduction (C-10) en chapô de l'en-tête numéroté 01, le
texte d'orientation (C-09) sous l'étiquette « Orientation », puis la frise des trois étapes, dans
l'ordre reconversion, bac+3, master que garantit `LectureParcours`, quel que soit celui du fichier.
Chaque étape donne à la frise son intitulé, son état, son début et sa fin tels quels : une date est
formatée selon la langue par `formaterPeriode`, un emplacement étiqueté (`[C-01 — début]`) s'affiche
tel quel, jamais remplacé par une date. Le bac+3 a pour détail `Bac+3 · <établissement>`, un libellé
à un espace réservé. L'en-tête est seul sur l'ouverture, l'arrière-plan d'ambiance d'une section ;
l'orientation et la frise suivent sur le fond uni, la frise sur le conteneur large. Rien n'y est
encore animé : le tracé de la frise au défilement vient avec TK-53.

**La section Compétences** (`src/app/pages/principale/competences/`), à l'ancre `competences`,
s'ouvre sur l'en-tête de section numéroté 02, titre seul, et ne tire ses textes que de
`competences.json` : une carte pleine par catégorie technique, ses compétences en pastilles, puis
les compétences humaines en pastilles posées sous le titre de leur bloc, sans carte, à gauche de la
carte du récit de reconversion à partir de 900 px, au-dessus d'elle en deçà. `LectureCompetences`
range catégories et compétences par rang et retire une catégorie sans compétence ; aucun niveau
n'est affiché, ni note, ni pourcentage (A-06). L'en-tête de section pose sur son h2 lui-même
l'id `titre-competences` (`titreId`), que nomme l'élément section de la page :
`/#titre-competences` s'ouvre sur le h2, sous l'en-tête, au même endroit dans les trois moteurs. La
section lit sa propre copie de `competences.json`, à laquelle le build de test seul
ajoute `competencesDuBanc`, une catégorie sans compétence, avant la lecture : elle ne doit pas
l'afficher. L'en-tête est seul sur l'ouverture, l'arrière-plan d'ambiance d'une section ; les deux
blocs suivent sur le fond uni, hors du halo, la grille des catégories sur le conteneur large, les
compétences humaines et le récit plafonnés au conteneur standard. Rien n'y est encore animé.

**La section Expérience** (`src/app/pages/principale/experience/`) se pose dans l'élément
`section#experience` de la page principale, nommé par son titre (`titreId` : `titre-experience`).
Elle ne tire ses textes que de `experience.json` : l'en-tête numéroté 03, titre « Expérience »
seul, sans chapô, porte dans son complément, sous le titre, la liste clé-valeur en ligne
« Alternance · <entreprise> » et « Période · <début>–<fin> », la période écrite par
`formaterPeriode` dans la langue de l'application, en chasse fixe (C6) ; puis le rôle en trois
volets, une carte pleine par volet, numérotée de 01 à 03, dans l'ordre du contenu, avec son texte
(C-08, emplacements étiquetés tant qu'il manque) ; enfin la mention que les projets menés en
entreprise ne sont pas partageables, dans un message d'information. Le nom de l'entreprise n'est
écrit ni dans le code ni dans les tests : tous le lisent dans `experience.json`. Aucun projet,
client, outil interne, dépôt ni collègue n'y est nommé, et la section ne dit rien d'autre que le
contenu et les libellés de la maquette, ce que vérifient ses tests. L'en-tête est seul sur
l'ouverture ; les cartes suivent sur le fond uni, en grille sur le conteneur large : une colonne
sous 600 px, deux jusqu'à 1199 px, trois au-delà. Rien n'y est encore animé.

**La section Méthode** (`src/app/pages/principale/methode/`) se pose dans l'élément
`section#methode` de la page principale, nommé par son titre (`titreId` : `titre-methode`). Elle
s'ouvre sur l'arrière-plan d'ambiance avec l'en-tête numéroté 04, titre « Méthode de travail » seul,
sans chapô ; puis, sur le fond uni, le récit des étapes de `methode.json` (`src/app/fragments/recit-methode/`),
sans mouvement : une liste ordonnée, chaque étape avec son étiquette, son intitulé en titre de niveau 3,
son texte, puis, sous le texte, son illustration, celle que le registre `illustrationsMethode` associe
à sa clé, dans un cadre décoratif. Tant que l'illustration est une démonstration (clé
`demonstration-*`), l'étiquette dit « Étape N · exemple de démonstration » et une légende le répète ;
avec les illustrations définitives, elle devient « Étape N » d'elle-même. Le texte est plafonné à la
longueur de ligne de la charte, aligné à gauche. Enfin le renvoi « La méthode appliquée » : une carte
pleine interactive vers `/projets/<renvoi.projet>`, dont le titre est celui du projet lu dans l'index.
Le projet est cherché au rendu, donc au pré-rendu : s'il n'existe plus, la carte et son lien
disparaissent du build (V-09), sans lien cassé. Le scénario du récit au défilement (scène, barre de
progression, étape active) est à TK-55 : rien n'y est encore animé.

## Styles

Les jetons de la charte graphique sont des propriétés personnalisées CSS, déclarées dans
`src/styles/_jetons.scss`, seul fichier qui porte des couleurs. Les points de rupture sont des
variables SCSS de `src/styles/_ruptures.scss` : `src/styles/` étant dans les chemins de Sass
d'`angular.json`, un composant écrit `@use 'ruptures';`, puis
`@include ruptures.depuis(large) { … }` à partir de 900 px, ou `ruptures.jusqua(large)` en dessous.

`src/styles.scss` charge ensuite, dans cet ordre :

| Fichier             | Contenu                                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `_polices.scss`     | une règle de police par fichier de `public/polices/`, avec `font-display: swap`                                                           |
| `_base.scss`        | boîtes, fond de la page, anneau de focus sur `:focus-visible`, cibles de 44 px pour les contrôles natifs                                  |
| `_typographie.scss` | les dix tailles (`--taille-affiche` à `--taille-etiquette`), appliquées à `body`, `h1` à `h4` et `code` ; classes `affiche` et `titre-1`  |
| `_utilitaires.scss` | `masque-visuellement`, `conteneur-standard` et `conteneur-large` (plus la marge de page de chaque côté), `grille` (4, 8 puis 12 colonnes) |
| `_mouvement.scss`   | toutes les règles du mouvement, sur des classes `mv-*` (voir « Mouvement »)                                                               |

Les mélanges de couleur et les valeurs propres à un composant, que la charte donne sans les
nommer, sont des jetons de rôle, en fin de `_jetons.scss` (`--fond-bouton-survol`…).

## Composants

Les composants de la charte vivent dans `src/app/components/`, un dossier par composant. Ils
n'emploient que des jetons et ne dépendent d'aucun contenu ni d'aucun service du portfolio. Le
bouton et le lien se posent sur l'élément natif, qui garde sa sémantique, son clavier et le lien du
routeur :

| Composant      | Se pose                                                                | Entrées                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icône          | `<app-icone nom="fleche" />`                                           | `nom`, l'une des 13 icônes ; décorative, à la couleur et à 1,25 fois la taille du texte (`--taille-icone`)                                           |
| Bouton (CO-01) | `<button appBouton>` pour une action, `<a appBouton>` pour une page    | `variante` (`primaire`, par défaut, `secondaire`, `discret`, `icone`), `compact`, `libelle` (texte masqué, exigé par `icone`), `externe` (lien seul) |
| Lien (CO-02)   | `<a appLien routerLink="/contact">` ; `<a appLien href="…">` hors site | `variante` (`texte`, par défaut, `discret`, `action`, `navigation`), `externe`, `retour`, `courant` (`page` ou `location`)                           |

`courant` fait du lien l'entrée courante et pose `aria-current` à sa valeur : `page` pour la page
affichée, `location` pour la section lue de la page principale. Un lien de navigation courant passe
en `couleur-texte` et prend le trait d'accent, le même pour les deux valeurs, et pour elles seules.
Sans `courant`, le lien ne porte aucun `aria-current`.

Un `button` sans `type` reçoit `type="button"`. `externe` n'est pas une variante mais une entrée
oui/non, qui s'ajoute à chacune : `<a appLien variante="discret" externe href="…">`, posé avec
`href`, s'ouvre dans un nouvel onglet (`target="_blank"`, `rel="noopener noreferrer"`) et l'annonce
par la flèche oblique et le texte masqué « (nouvel onglet) » (`@@commun.nouvel-onglet`). Il garde la
couleur et le survol de sa variante ; un lien d'action externe ne porte que la flèche oblique. Le
bouton posé sur un lien a la même entrée, `<a appBouton externe href="…">` (« Voir le code source »
d'une fiche) : même nouvel onglet, flèche oblique après le texte, même texte masqué, dans l'aspect
de sa variante ; sur un `button`, elle lève une erreur au rendu. `retour`, une entrée oui/non de
même, pose la flèche gauche avant le texte (choix C7), à la place de la flèche du lien d'action :
`<a appLien variante="action" retour routerLink="/">` ; un retour externe ne garde que l'oblique.

Les composants de texte sont statiques, sans survol ni focus. Ils n'ajoutent aucun texte : tout
vient de la page, qui le marque pour la traduction (`i18n`, `i18n-etiquette`, `$localize`).

| Composant                  | Se pose                                                                   | Entrées                                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Pastille (CO-03)           | `<app-pastille variante="succes">Validé</app-pastille>`                   | `variante` (`neutre`, par défaut, `accent`, `secondaire`, `succes`, `attention`, `erreur`, `contour`), `lumineuse` (point qui rayonne) |
| Étiquette (CO-04)          | `<app-etiquette variante="numerotee" numero="02">Section</app-etiquette>` | `variante` (`discrete`, par défaut, `accent`, `numerotee`, `puce`), `numero` (exigé par `numerotee`)                                   |
| En-tête de section (CO-16) | voir ci-dessous                                                           | `numero` (facultatif), `etiquette`, `niveau` (`1` à `3` : `h1` à `h3`), `titreId`, `bloc` (titre de bloc), `centre` (fin de page)      |
| Liste clé-valeur (CO-17)   | `<app-liste-cle-valeur [paires]="paires" />`                              | `variante` (`en-ligne`, par défaut, `tableau`), `paires` (une valeur en texte, ou en paragraphes de segments, avec leurs liens)        |

**Pastille sur le verre.** Sur du verre (carte CO-05) et sur le halo d'un arrière-plan d'ambiance
(CO-13), seule la variante `contour` est permise ; la neutre et les teintées se posent sur un fond
uni, `couleur-fond` ou `couleur-surface` (sur le verre, une teintée tomberait à 3.60:1). La carte en
verre l'impose d'office : toute pastille qu'elle contient, au pied comme dans le texte, se rend en
`contour`, quelle que soit sa variante (jeton `SURFACE_EN_VERRE`, fourni par la carte) ; dans une
carte pleine, la pastille garde sa variante. Sur le halo d'une ambiance, la règle reste à tenir par
la page, qui n'y pose que des pastilles `contour`. Le trait
de l'étiquette numérotée est un élément à part, `etiquette__trait`, que le mouvement étirera
(MV-05).

**Gardes au rendu.** Une pastille sans mot, une étiquette numérotée sans numéro et un bouton à
icône seule sans libellé lèvent une erreur au rendu : au pré-rendu, le build échoue (voir
« Commandes »).

**En-tête de section.** Le titre est le contenu, rendu dans le `h1`, le `h2` ou le `h3` du niveau :
`1` sur une page à part seulement, la page principale ayant déjà le sien dans l'accueil. Sa taille
suit son rôle, pas son niveau : `taille-titre-1`, avec la césure du titre 1, pour une section de la
page principale ou une page à part ; `taille-titre-2` pour un bloc à l'intérieur d'une section
(`bloc`), en `h2` comme en `h3`. L'étiquette reste hors du titre : avec `numero`, sur une section de
la page principale, elle est numérotée, avec son filet ; sans lui, sur une page à part, c'est une
étiquette accent, sans numéro ni filet, et rien n'est rendu à leur place. Le chapô, facultatif, est
un modèle `#chapo` : absent, rien n'est rendu à sa place ; présent, il tient sur environ 68
caractères par ligne (`--conteneur-texte`, 54ch). Sous le titre et le chapô, le modèle
`#complement` reçoit une action, comme le spécimen centré du catalogue, ou une liste, comme la
liste clé-valeur de la section Expérience (EC-04) : absent, rien n'est rendu à sa place ; présent,
il prend toute la largeur de l'en-tête, et une action s'y aligne comme lui, à gauche ou centrée.
`titreId` pose l'id du titre sur le `h1`, le `h2` ou le `h3` lui-même : l'id que nomme
l'`aria-labelledby` d'une section, et la cible d'une ancre vers le titre ; lié
(`[titreId]="'titre-parcours'"`), car la règle i18n du lint prendrait un id écrit en clair pour un
libellé. L'ensemble mesure 56rem de large au plus (`--largeur-entete-section`).

```html
<app-entete-section
  numero="02"
  etiquette="Compétences"
  i18n-etiquette="@@competences.etiquette"
  [niveau]="2"
  [titreId]="'titre-competences'"
>
  <ng-container i18n="@@competences.titre">Compétences techniques</ng-container>
  <ng-template #chapo>
    <ng-container i18n="@@competences.chapo">Le chapô.</ng-container>
  </ng-template>
  <ng-template #complement>
    <app-liste-cle-valeur [paires]="paires" />
  </ng-template>
</app-entete-section>

<app-entete-section
  etiquette="Informations légales"
  i18n-etiquette="@@mentions-legales.etiquette"
  [niveau]="1"
>
  <ng-container i18n="@@mentions-legales.titre">Mentions légales</ng-container>
</app-entete-section>
```

**Liste clé-valeur.** Chaque paire est un `PaireCleValeur` : `cle`, `valeur` et `date`, vrai pour
une date ou une période, écrite en police-mono. La valeur est un texte déjà mis en forme par la page,
ou des paragraphes de segments (`ParagraphesValeur`, la forme des textes du contenu), chacun dans un
`p`, chaque segment rendu tel quel, sans espace ajoutée : un texte seul, ou un texte et son lien, en
variante `texte`, qui prend les noms de la carte. `lien`, une adresse du site, et `fragment`, son
ancre, en font un lien du routeur (`routerLink`, `fragment`), jamais une navigation native vers une
ancre (PF-06) ; avec `externe`, `lien` est une adresse hors du site, posée par `href`, qui s'ouvre
dans un nouvel onglet (CO-02). Une paire dont la valeur manque, est nulle ou vide une fois les
espaces retirés, ou n'a aucun paragraphe avec du texte, disparaît entière ; sans aucune paire,
aucune liste n'est rendue. Les colonnes sont des jetons de rôle : 10rem au moins en ligne
(`--largeur-colonne-paire`), la clé de 6 à 10rem en tableau (`--largeur-cle-min`, `--largeur-cle-max`).

La carte regroupe un contenu autonome ; l'arrière-plan d'ambiance donne sa lumière à une section.
Le titre de la carte et le libellé de son action viennent de la page, marqués pour la traduction
(`i18n-titre`, `i18n-action`).

| Composant                       | Se pose                                             | Entrées                                                                                                                                                                                                                                                                                                                               |
| ------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carte (CO-05)                   | voir ci-dessous                                     | `variante` (`verre`, par défaut, `pleine`), `titre`, `niveauTitre` (`2`, `3` ou `4` : le titre est un `h2`, un `h3` ou un `h4`, à la taille titre-3), `lien` (une adresse du site : la carte devient interactive), `fragment` et `replaceUrl` (l'ancre et le remplacement d'adresse du lien, exigent `lien`), `action` (exige `lien`) |
| Arrière-plan d'ambiance (CO-13) | `<app-ambiance variante="section">…</app-ambiance>` | `variante` (`accueil`, `section`, `sobre`), exigée                                                                                                                                                                                                                                                                                    |

**Carte.** En verre sur un fond d'ambiance, pleine sur un fond uni. La page projette une étiquette
(`app-etiquette`), facultative, rangée au-dessus du titre ; le texte, de préférence en ligne, rangé
sous le titre ; des pastilles (`app-pastille`), facultatives, posées au premier niveau, qui forment
le pied. Sans étiquette ni pastille, rien n'est rendu à leur place : la carte se resserre. Une
pastille d'une carte en verre se rend en `contour` (voir « Pastille sur le verre »). Une carte sans
titre, et une action, une ancre ou un remplacement d'adresse sans lien lèvent une erreur au rendu.

**Carte interactive.** Avec `lien`, posé par `routerLink`, la carte n'a qu'un lien : celui du titre,
dont le texte est le titre et dont la zone de clic s'étend à toute la carte. `fragment` et
`replaceUrl`, aux noms des entrées du lien du routeur, vont à ce même lien : une carte de l'accueil
mène à sa section (`/#parcours`) et remplace l'entrée courante de l'historique au lieu d'en ajouter
une (PF-06) ; une carte vers une page à part s'en passe. L'action du pied
(`action` et sa flèche) est dessinée par la carte, décorative : masquée aux lecteurs d'écran, sans
lien ni clic propre, pour ne pas annoncer deux fois la même destination. Au focus clavier, l'anneau
entoure toute la carte ; au survol à la souris, son filet passe à `couleur-accent` à 45 %
(`--filet-carte-survol`) ; sans animation, la couleur change d'un coup. Le soulèvement, l'ombre et
la lueur (MV-06) prendront place dans les calques `carte__ombre` et `carte__lueur`, vides et
décoratifs. **La règle :** une carte interactive ne se pose jamais sur un halo. Même hors de son
pic, un halo sous la lueur ferait tomber le texte discret sous 4.5:1 (charte, section 8) ; la règle
se vérifie à la relecture des écrans.

```html
<app-carte
  variante="pleine"
  titre="Parcours"
  i18n-titre="@@accueil.parcours-titre"
  [niveauTitre]="3"
  [lien]="'/'"
  [fragment]="'parcours'"
  replaceUrl
  action="Voir la section"
  i18n-action="@@accueil.voir-section"
>
  <app-etiquette variante="numerotee" numero="01" i18n="@@accueil.section">Section</app-etiquette>
  <ng-container i18n="@@accueil.parcours-texte">La phrase d'orientation.</ng-container>
</app-carte>
```

**Arrière-plan d'ambiance.** L'hôte est la boîte de la section qu'il éclaire : la page y projette sa
section, posée au-dessus des calques. Chaque calque est un élément décoratif (`aria-hidden`) qui
porte un seul jeton : la trame (`trame-points`, tous les `pas-trame`), le halo d'accent (accueil et
section), le halo secondaire en coin opposé (accueil), puis le voile bas, qui couvre la section et
atteint `couleur-fond` pleine à son bord bas. Les halos débordent de 10 % de chaque côté
(`--debord-halo`) ; l'hôte les rogne (`overflow: clip` : un contenu collant y colle encore), si bien
qu'aucun ne fait défiler la page, et rien n'est fixé à la fenêtre. Les halos sont dessinés pour leur
calque (`--halo-accent-calque`, `--halo-secondaire-calque`, recalculés depuis `--debord-halo`) : à
l'échelle 1, la tache a la place et la taille que lui donne la charte ; réduit à 0,9 ou porté à 1,08
par la respiration, le dégradé couvre encore toute la section, sans bord net. Les halos restent
fixes : leur respiration viendra avec MV-04. Sur un halo, la page ne pose que des pastilles
`contour`, et aucune carte interactive.

La page principale ouvre chacune de ses cinq sections sur la variante `section`, à l'intérieur de
son élément section, qui reste l'enfant direct de la page : l'en-tête seul sur le halo, sur toute
la largeur de la page, la suite sur le fond uni, sans aucune carte sur le halo. Le contenu se range
dans le conteneur large (`.conteneur-large`, 90rem, marges de page en plus), aligné sur l'accueil,
l'en-tête du site et le pied ; la frise et les grilles de cartes en prennent toute la largeur, le
contenu courant est plafonné au conteneur standard (`--conteneur-standard`, 75rem), le texte à
`--conteneur-texte`. Les halos débordent de l'ouverture, qui les rogne : aucun défilement
horizontal ; posés en absolu, les calques ne prennent aucune place dans la section.

Les composants de formulaire et d'état servent au formulaire de contact. Leurs
seuls textes propres sont ceux que la charte leur donne, marqués pour la traduction : « Envoi en
cours… » (`@@commun.envoi-en-cours`), « Votre adresse e-mail » (`@@champ.indicatif-email`), « Ce
champ est obligatoire. » (`@@champ.erreur-obligatoire`) et « L’adresse e-mail n’est pas valide. »
(`@@champ.erreur-email`). Le reste vient de la page (`i18n-libelle`, `i18n-titre`, `i18n`).

| Composant                     | Se pose                                                                            | Entrées                                                                                                                                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Champ (CO-10)                 | `<app-champ [champ]="formulaire.nom" libelle="Nom" [envoiTente]="envoiTente()" />` | `champ` (un champ de Signal Forms), `libelle`, `type` (`texte`, par défaut, `email`, `zone`), `aide`, `autocomplete` (`email` pour `email`), `envoiTente` (faux par défaut, vrai dès la première tentative d'envoi) |
| Message d'état (CO-11)        | voir ci-dessous                                                                    | `variante` (`information`, par défaut, `envoi`, `succes`, `echec`, `attention`), `titre`                                                                                                                            |
| Indicateur d'activité (CO-15) | `<app-indicateur-activite taille="grand" />`                                       | `taille` (`texte`, par défaut, `bouton`, `grand` : 32 px)                                                                                                                                                           |
| Bouton en cours (CO-01)       | `<button appBouton type="submit" [enCours]="envoi()">`                             | `enCours`                                                                                                                                                                                                           |

**Champ.** Il se lie au champ de Signal Forms par la directive `FormField` : la valeur, `required`
(règle `required()`) et `disabled` (règle `disabled()`, pendant l'envoi) viennent de l'état du
champ. Le formulaire porte `novalidate`, ou `[formRoot]`, qui le pose : les bulles du navigateur ne
remplacent jamais les messages. Le champ désactivé garde sa saisie, lisible, sur un bord pointillé.

**Quand une erreur s'affiche.** À l'envoi seulement (CO-01) : quand `envoiTente` est vrai et que le
champ est invalide pour Signal Forms. La page passe `envoiTente` à vrai à la première tentative
d'envoi (TK-41) ; si elle vide le formulaire, après un succès, elle le remet à faux, sans quoi les
champs vidés montreraient leur erreur. Quitter un champ ne suffit pas : Signal Forms le touche, mais
« touché » ne compte pas. Après une tentative, l'erreur suit l'état du champ : elle disparaît dès
qu'il devient valide. Un champ désactivé n'est pas validé et ne montre aucune erreur. Le message est
celui de la première erreur : la charte donne ceux de `required` et `email`, toute autre erreur
apporte le sien (`message`), sans quoi le rendu échoue. Le champ en faute porte
`aria-invalid="true"` et `aria-describedby` vers l'aide, puis vers l'erreur, affichée sous le champ
avec son icône. Mettre le focus sur le premier champ à corriger revient à la page
(`focusBoundControl()` de Signal Forms).

**Message d'état.** Il dit toujours ce qui se passe par une icône (l'indicateur pendant l'envoi), un
titre et un texte ; sans titre ou sans texte, il lève une erreur au rendu. Le texte est projeté, en
ligne ; un `button` projeté devient l'action, placée sous le texte ; un lien reste dans le texte.
L'échec s'annonce aussitôt (`role="alert"`) ; l'information, l'envoi en cours, le succès et
l'attention, poliment (`role="status"`). Le message ne disparaît jamais de lui-même : la page le
remplace (l'envoi en cours par le succès ou l'échec) ou le retire à la prochaine action.

```html
<app-message-etat variante="echec" titre="L’envoi a échoué" i18n-titre="@@contact.echec-titre">
  <ng-container i18n="@@contact.echec-texte">Votre saisie est conservée.</ng-container>
  <button appBouton variante="secondaire" (click)="reessayer()">
    <app-icone nom="reessayer" /><ng-container i18n="@@contact.reessayer">Réessayer</ng-container>
  </button>
</app-message-etat>
```

**Bouton en cours.** `enCours` garde l'aspect et le focus du bouton, sans l'attribut `disabled` :
l'indicateur et « Envoi en cours… » remplacent son contenu, il porte `aria-disabled="true"` et
annule tout clic, si bien que ni un clic, ni Entrée, ni Espace, ni l'envoi implicite du formulaire
ne relancent l'envoi. L'indicateur, décoratif, tourne en `duree-rotation` et reste fixe quand le
visiteur réduit les animations : le texte voisin dit toujours ce qu'on attend.

La fenêtre factice (CO-12) met en scène un extrait de code, une interface abstraite ou une capture
dans un cadre d'application : une barre à trois points décoratifs, puis le titre en chasse fixe, ou
l'adresse factice du navigateur sur sa pilule, à 14 px à toutes les largeurs (`taille-code`) et
coupés d'une ellipse quand ils sont trop longs. Elle n'a aucun texte propre : titre, adresse, lignes
de code, image et texte alternatif viennent de la page, qui les marque pour la traduction. Toutes
les variantes prennent `titre` et `decorative` (faux par défaut).

| Variante           | Se pose                                                                                                                          | Entrées                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `code`, par défaut | `<app-fenetre titre="exemple.ts" [lignes]="lignes" />`                                                                           | `lignes`                                                |
| `navigateur`       | `<app-fenetre variante="navigateur" adresse="exemple.fr"><div>…</div></app-fenetre>`                                             | `adresse`, à la place du titre ; le contenu est projeté |
| `capture`          | `<app-fenetre variante="capture" titre="capture-01" source="/images/…" [largeur]="1600" [hauteur]="1000" texteAlternatif="…" />` | `source`, `largeur`, `hauteur`, `texteAlternatif`       |

**Code et capture.** Chaque ligne est une liste de `SegmentCode` (type exporté avec `LigneCode`) :
`texte`, en texte brut, et `genre`, qui dit sa couleur : `mot-cle` (accent), `chaine` (accent
secondaire), `commentaire` (texte discret) ou `texte` (texte secondaire). L'extrait passe à la
ligne, même un mot sans espace, sans jamais défiler en largeur, et reste sélectionnable. La capture
passe par `NgOptimizedImage`, chargée à la demande, au format 16:10 à toutes les largeurs (recadrée
si l'image n'y est pas).

**Décorative ou non.** Une fenêtre qui ne fait que répéter des informations déjà affichées sur la
page est décorative : `aria-hidden="true"` sur son cadre, et une capture y a un texte alternatif
vide ; la page n'y projette rien de focalisable. Sinon, c'est une figure nommée par sa légende (le
titre, ou l'adresse) ; l'extrait de code y est lu d'un seul tenant, dans un texte masqué
visuellement, et sa copie colorée est masquée aux lecteurs d'écran. Copier le code d'une fenêtre
lisible donne l'extrait une seule fois, celui de la copie colorée, ligne par ligne. La fenêtre
n'est jamais un lien, sans survol ni focus.

**Jamais de cadre vide.** Rien n'est rendu pour un code sans ligne, ou dont les lignes sont vides,
ni pour une capture sans source ; un navigateur sans contenu projeté est masqué par la feuille de
style, même sans script. L'hôte vide ne prend alors aucune place, ni écart de grille ou de boîte
flexible : la page n'a pas besoin d'un `@if` autour d'une fenêtre facultative. Une capture non
décorative sans texte alternatif, ou toute capture sans `largeur` ou sans `hauteur`, lève une
erreur au rendu : au pré-rendu, le build échoue.

La frise chronologique (CO-09), verticale sous 900 px et horizontale au-delà, présente des périodes
dans l'ordre où la page les donne, jamais triées : `<app-frise [etapes]="etapes" libelle="…" />`
(`libelle`, facultatif, nomme la liste). Chaque `EtapeFrise` a un `intitule`, un `detail`
facultatif, un `debut`, une `fin` et un `etat` écrit par le contenu : `accomplie`, `mise-en-avant`
ou `prevue`.

**Périodes.** Une date est un `DateFrise` (`annee`, `mois` facultatif), dont une partie, ou toute
la date, peut être un emplacement. `formaterPeriode`, dans
`src/app/services/contenu/lecture/periode.ts`, avec les lecteurs du contenu, sert la frise,
l'accueil et la section Expérience ; une fonction pure, qui ne lit aucun contenu, seule exception
de la frise à la règle d'import des composants de la charte (`eslint-disable-next-line`). Elle
écrit la date par `Intl.DateTimeFormat` dans la langue de l'application (`LOCALE_ID`) :
« 09/2025 – 06/2028 », mais « 2025–2028 » entre deux années seules ; le tiret suit une espace insécable U+00A0. Toujours un début et une fin, jamais la date du
jour. Un mois hors de 1 à 12, ou une deuxième étape mise en avant, lève une erreur au rendu.

**États.** Accomplie : point plein. Mise en avant : point d'accent et sa lueur, période en accent,
texte masqué « (étape mise en avant) » (`@@frise.etape-mise-en-avant`). Prévue : point creux,
intitulé en `couleur-texte-secondaire`. Aucun texte n'est grisé. En horizontale, périodes,
intitulés et détails restent alignés (`subgrid`). Le trait, entier, va du premier point à celui de
l'étape mise en avant ; le tracé au défilement (MV-02) se posera sur `.frise__liste::after` et
`.frise__point`. Point et trait : `--taille-point-frise` (13 px), `--epaisseur-trace-frise` (2 px).

**Le pied de page** (CO-08, `layout/pied`), `<app-pied />` après le contenu principal dans
`app.html`, sur toutes les pages, jamais dans une arrivée : un filet `couleur-bordure` au-dessus,
aligné sur le conteneur large comme l'en-tête. Rangée haute : la marque, puis GitHub et LinkedIn, lus
dans `profil.json` (`liens`), liens discrets et externes ; aucun lien vers X. Rangée basse : la
signature, le nom de domaine tiré d'`origineSite` sans `www.` (`localhost` dans le build de test),
sans année ni « © » ; « Mentions légales », lien du routeur vers `/mentions-legales`, que suivra le
bouton de pause des animations (TK-50), dans le même groupe. Chaque lien a 44 px de haut. Sous
600 px, la marque, les profils (GitHub et LinkedIn côte à côte), la signature et les mentions
légales l'un sous l'autre ; à partir de 600 px, chaque rangée met ses éléments aux deux bouts. Le
pied, une région nommée « Pied de page du site », reste en bas de la fenêtre sur une page courte.

## Mouvement

Le socle du mouvement garantit qu'aucune animation ne cache jamais le contenu, ni sans script, ni
avec les animations réduites ; les motifs (MV-01 à MV-10) s'y branchent. Quatre classes sur `html` :

| Classe        | Posée par                                                                                            | Effet                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `mv-actif`    | le petit script de tête, si `(prefers-reduced-motion: no-preference)`                                | les états cachés des motifs existent                  |
| `mv-pret`     | `MouvementService`, une fois démarré                                                                 | l'application tourne : un motif peut révéler          |
| `mv-pause`    | le script de tête, si le stockage local `mv-pause` vaut `1` ; `MouvementService.basculerPause()`     | ce qui tourne en boucle est figé (MV-04)              |
| `mv-immediat` | `MouvementService`, deux images, au retour arrière (`back_forward`, `popstate`, cache du navigateur) | les transitions sont coupées : tout se pose d'un coup |

**Le petit script de tête**, synchrone, dans le `head` de `src/index.html` avant toute feuille de
style, est le seul script en ligne du site ; son empreinte SHA-256 entre dans `script-src` de
`_headers` à chaque build (voir « Hébergement »). **Le repli des 3 s** : si `mv-pret` manque 3 s
après lui (script principal bloqué, lent ou en erreur), il retire `mv-actif` et tout s'affiche.
**Le build l'exige** : `outils/en-tetes.mjs` le reconnaît comme le script en ligne exécutable du
`head` qui pose `mv-actif`, et fait échouer `npm run build`, dans tous les environnements, en
nommant la page, si un HTML produit, pages d'erreur comprises, n'en a pas exactement un.

**La règle** : un état caché (opacité 0, translation de départ, trait non tracé…) ne s'écrit que
dans `src/styles/_mouvement.scss`, sous `.mv-actif`, dans le bloc
`@media (prefers-reduced-motion: no-preference)`, comme `html { scroll-behavior: smooth }`, qui
ne vaut que pour un défilement qui ne donne pas son comportement (un lien d'ancre suivi sans
script). Sous `reduce`, toute transition et toute animation sont instantanées.

**Le défilement du routeur** (PF-06) : l'initialiseur de `app.config.ts` remplace
`scrollToAnchor` et `scrollToPosition` du `ViewportScroller`, et chaque défilement donne son
comportement, `smooth` ou `instant`, selon ce tableau :

| Navigation                                                                       | Défilement                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| vers une autre page, sans ancre                                                  | en haut, d'un coup                                                       |
| vers une autre page, avec une ancre qui nomme un élément                         | sur l'élément, sous l'en-tête, d'un coup                                 |
| sur la page principale (chemin `/` avant et après), vers une section ou son haut | doux ; d'un coup sous `prefers-reduced-motion: reduce`, lu à chaque fois |
| retour ou avance dans l'historique                                               | la position mémorisée, d'un coup                                         |
| vers une ancre qui ne nomme rien, d'où que l'on vienne                           | en haut, d'un coup, et l'adresse perd son ancre                          |

Vers un élément, cherché par son `id`, puis par son `name` : `scrollIntoView({ block: 'start' })`,
puis le focus sans défilement (`preventScroll`), jamais par coordonnées. `scroll-padding-top: 5.5rem`
sur `html` (`_base.scss` : `hauteur-entete` et 1.5rem, comme les maquettes) ouvre toute ancre sous
l'en-tête, que le navigateur l'ouvre ou que le routeur y défile. S'il reste des polices à charger
(`document.fonts.status`, lu après une mise en page forcée, qui les fait demander), le défilement
vers un élément attend `document.fonts.ready`, puis se fait une seule fois, et toute demande de
défilement qui le suit l'annule ; polices prêtes, il se fait aussitôt. Firefox ne prend une police,
même préchargée, qu'à son premier emploi, et la charge après la mise en page : sans cette attente,
l'accueil changeait de hauteur après le défilement, et depuis une page à part, `/#methode` s'ouvrait
26 px trop haut au téléphone (`menu-replie.spec.ts`). « Sur la page principale » se lit
dans `services/navigation`, qui garde le chemin avant et après la dernière navigation finie
(`resteSurPrincipale()`). L'ancre qui ne nomme rien quitte l'adresse par `quitterLAncre()`, avec
`history.replaceState(history.state, '', chemin et requête)`, qui garde l'état que le routeur a posé,
jamais avant la fin du chargement (`document.readyState` à `complete`, sinon à l'événement `load`).
Le routeur ne défile ni au pré-rendu ni pendant l'hydratation : à l'ouverture, c'est le navigateur
qui ouvre l'ancre de l'adresse. Tests : `app.config.spec.ts`, avec le vrai routeur, une ligne du
tableau après l'autre.

**La section lue et l'adresse** (`src/app/services/navigation/`, PF-06). La page principale inscrit
ses sections après son premier rendu (`inscrire()`, retirées quand on la quitte) ; tant qu'il y en
a, chaque image où la page défile (`DefilementService`) calcule la section lue (`section-lue.ts`) :
la dernière dont le haut a passé 40 % de la fenêtre, l'accueil avant la première, la dernière dont
le haut est dans la fenêtre quand la page ne peut plus défiler. L'entrée signalée de l'en-tête et
son `aria-current` en viennent (`courant(entree)`) : `location` pour la section lue, `page` sur une
page à part d'après `data.section` (« Projets » sur une fiche, « Contact » sur le contact),
`undefined` ailleurs, jamais `null` ; le pré-rendu transmet l'entrée de la page au navigateur
(`TransferState`), pour que l'hydratation retrouve le même en-tête. `demarrer()`, lancé par le
composant racine après le premier rendu, attend la fin du chargement : une ancre qui ne nomme rien
quitte l'adresse sur toute page, puis l'adresse de la page principale suit la section lue
(`/#parcours`…, `/` pour l'accueil) par `history.replaceState`, dès qu'elle diffère, jamais pendant
une navigation du routeur ni hors de la page principale. Quand l'ancre de l'adresse nomme un
élément, l'adresse attend que le navigateur y ait défilé. **Au rechargement et au retour dans
l'historique**, Chrome et Firefox n'ouvrent plus l'ancre eux-mêmes, `history.scrollRestoration`
étant à `manual` (relevé de TK-27) : `demarrer()` ouvre alors la page sur l'élément, d'un coup.

**Brancher un motif.** Sa directive injecte `MouvementService` (`src/app/services/mouvement/`) et
n'agit que dans `afterNextRender`, jamais au pré-rendu, si `actif()` est vrai. Elle lit
`modeArrivee()` (`immediat` : poser l'état final sans jouer), `enPause()` et `duree('delai-cascade')`
(lu au démarrage ; un autre jeton s'ajoute à `JETONS_DUREE` de `reglages.ts`) ; ses délais viennent
de `calculs.ts` (`delaiCascade` : 120 ms, puis 70 ms d'écart, six au plus). Pour suivre le
défilement, `DefilementService.abonner(appel)` (un seul écouteur passif, un appel au plus par
image) rend le désabonnement, à appeler à la destruction.

**Les tests de bout en bout**, `e2e/mouvement.spec.ts`, dans les six profils : « sans JavaScript »
et « animations réduites » sur chaque page du build et chaque page d'erreur (`mv-actif` jamais
posé ; avec `reduce`, `scroll-behavior` à `auto` et tout instantané) ; « script principal bloqué »
et « script principal en erreur » sur `/` (`mv-actif` posé, retiré au plus 3 s après l'arrivée,
une seconde de marge comprise, jamais `mv-pret`) ; « animations permises » sur `/` (`mv-actif` et
`mv-pret` gardés après le repli, défilement doux, aucune violation, `mv-immediat` qui coupe les
transitions), aussi avec une pause mémorisée et un stockage local indisponible. Les cinq cas
vérifient que **tout le contenu est visible** : `contenuCache(page)`, de
`e2e/support/contenu-visible.ts`, rend chaque élément de contenu caché avec sa raison ; chaque écran
l'emploie : `expect(await contenuCache(page)).toEqual([])`. Hors du compte : le texte réservé aux
lecteurs d'écran, le décor `aria-hidden`, la navigation complète de l'en-tête là où la charte la
retire (`display: none` sous 1200 px), et le panneau du menu replié tant que son `details` est
fermé.

**Le cadre commun** (EC-00, `app.html`) : le lien d'évitement (`layout/lien-evitement`, premier
élément focalisable ; une fois l'application démarrée, son clic fait défiler le contenu principal et
lui donne le focus, sans toucher l'adresse ni l'historique), l'en-tête (`layout/entete`), puis le
contenu principal (`main`, id `contenu`, `tabindex="-1"`) et le pied de page (`layout/pied`, voir
« Le pied de page » dans « Composants »). L'en-tête, collant, jamais dans une
arrivée : la marque (monogramme « AM » décoratif sous 480 px, le nom restant annoncé), la navigation
complète à partir de 1200 px (liens du routeur vers `/` et l'ancre de la section, `replaceUrl` depuis
la page principale seulement), « Contact » (bouton primaire compact) ; seule l'entrée courante porte
le repère, un élément propre ; fond à 92 %, à 74 % avec flou à partir de 900 px si le navigateur sait
flouter (`@supports`), opacités et monogramme en jetons de rôle (`--opacite-fond-entete`,
`--opacite-fond-entete-flou`, `--taille-monogramme`). Sous 1200 px, le menu replié
(`layout/menu-replie`, CO-07) prend la place de la navigation complète, après « Contact », qui reste
hors du menu : un `details` dont le résumé est le bouton icône « Menu » (libellé masqué,
`aria-controls` vers le panneau) ; le panneau, pleine largeur moins les marges, de 320 px aligné à
droite à partir de 600 px, liste les entrées de la navigation complète, une seule liste
(`layout/entete/entrees.ts`) : mêmes liens, même `replaceUrl`, même entrée signalée, marquée par son
propre repère (fond d'accent à 16 %, barre de 3 px), sans nom de transition de vue ; jamais plus
haut que la fenêtre sous l'en-tête, il défile seul sur un écran bas. Sans script, il s'ouvre et se
ferme par son bouton et ses liens se suivent ; une fois l'application démarrée, Échap le ferme (et
rend le focus au bouton s'il était dans le menu), un clic hors du panneau le ferme, choisir une
entrée le ferme.
Rien d'autre : ce n'est pas une fenêtre modale, la lecture ne bouge pas, et l'attribut `open` n'est
jamais lié (un panneau ouvert avant le démarrage le reste).

**Les mentions légales et la page introuvable** (EC-10, EC-11) sont des pages à part sans entrée
signalée : leurs routes n'ont pas de `data.section`, et chacune vient dans son morceau de code,
chargé à la demande. `pages/mentions-legales`, sous un en-tête sans numéro (titre de niveau 1),
donne une liste clé-valeur en tableau, une paire par bloc de `textes-legaux.json`, rendue telle
quelle, emplacements étiquetés compris jusqu'à TK-45 ; une adresse du site y devient un lien du
routeur, avec son ancre, une adresse HTTPS un lien externe (`segmentDeLaListe`). Le build de test
seul y ajoute le contenu de test du banc, `e2e/support/mentions-legales-du-banc.json`, un lien vers
`/#competence` : `outils/ecrire-configuration.mjs` ne l'importe dans `configuration.genere.ts`
(`mentionsLegalesDuBanc`) qu'en environnement `test` ; partout ailleurs, la liste est vide, et ni le
contenu réel, ni son contrôle, ni le build de production ne le voient. `pages/erreur`, la page
introuvable, est un seul composant pour `/404` (`404.html`), `/projets/404` (`projets/404.html`) et
`**`, rendue dans le navigateur : le « 404 » d'affiche, décoratif, « Cette page n’existe pas »
(`h1`), la phrase de la maquette et « Revenir à l’accueil » ; pour un projet inexistant, en plus,
« Voir la liste des projets », vers `/#projets`. La variante est d'abord celle du document servi,
au démarrage sur lui (`TransferState`, clé `erreur.variante`), puis celle des données de la route,
puis celle de l'adresse, par la règle de l'hébergeur : sous `/projets/`, un projet inexistant ;
partout ailleurs, et à `/projets` seule, servie avec `404.html` (relevé sur le serveur local), une
adresse inconnue. `/projets/`, avec sa barre finale, reçoit `projets/404.html`, mais le routeur la
lit `/projets` : c'est le document servi qui garde la bonne variante. La page porte
`<meta name="robots" content="noindex">` tant qu'elle est affichée ; le statut 404 vient de
l'hébergeur, jamais du script. `guards/projet-existe`, le `canMatch` de `projets/:id`, ne laisse
passer qu'un identifiant de l'index des projets (`LectureProjets`) : un identifiant inconnu va,
sans redirection ni étape d'historique, jusqu'à `**`, et aucune entrée n'est signalée, même une
fois l'application démarrée.

**La fiche d'un projet** (EC-07), `pages/projet`, page à part chargée à la demande, est pré-rendue
pour chaque identifiant de l'index des projets ; sa route garde `projetExiste` et `data.section`
« projets » : « Projets » y est l'entrée signalée (`aria-current="page"`). Sous un en-tête sans
numéro, sur l'ambiance d'une section, l'étiquette « Projets » et le titre du projet, seul `h1`, à
`taille-titre-1`, puis, dans l'ordre : la description ; les captures, seulement s'il y en a, en
fenêtres `capture` (WebP de `public/images/projets/<identifiant>/`, dimensions déclarées, texte
alternatif, chargement à la demande) ; « Voir le code source », seulement si `lienCode` existe, en
bouton primaire externe ; « ← Retour à la liste des projets », lien d'action `retour` du routeur
vers `/` et l'ancre `projets` : une navigation ordinaire, qui ajoute une étape et ouvre la section
des projets sous l'en-tête, d'un coup. Sans capture, aucune zone ; sans lien, ni lien ni bouton.
Une capture encore en emplacement, par son fichier (la marque `[… — …]` que reconnaît le contrôle
du contenu, même expression) ou une dimension qui n'est pas un nombre, n'est pas affichée, comme
s'il n'y en avait aucune (choix 1 de W22) : ni image cassée, ni requête vers la marque ; le
contrôle du contenu la signale toujours. Le build de test ajoute un projet complet,
`projet-du-banc` (voir « Environnements »), dont la capture n'existe que dans ce build.

## Polices

Bricolage Grotesque (700, 800), Hanken Grotesk (400 à 700) et JetBrains Mono (400, 500) sont
servies par le site depuis `public/polices/` : aucune police n'est demandée à un tiers.
`src/index.html` précharge les six fichiers qu'emploie l'accueil : Bricolage Grotesque 700 et 800,
Hanken Grotesk 400, 600 et 700, JetBrains Mono 500 (six au lieu de deux depuis le 25/11/2026).
Chaque règle garde `font-display: swap` : le texte s'affiche aussitôt dans la police de repli. Or
l'accueil est au-dessus des ancres de la page principale : s'il changeait de hauteur à l'arrivée
d'une police, une section ouverte par son ancre (`/#methode`) se retrouverait décalée, de quelques
pixels à l'ordinateur et de 26 px au téléphone, même sans script. Préchargées, elles sont demandées
dès la lecture du `head`, avant la feuille de style ; sur le banc (`adresse.spec.ts`), elles sont là
quand le navigateur ouvre l'ancre. Le dossier ne contient qu'un fichier WOFF2 par graisse et la
licence SIL Open Font License 1.1 de chaque famille, ce que vérifie `outils/tests/polices.test.mjs`
(les six préchargements compris). Les sources sont les
fichiers variables du dossier `ofl/` de
[google/fonts](https://github.com/google/fonts/tree/58466038e19d5a14053e0c9f863715e74af0fe0e/ofl) :

| Famille             | Fichier source                           | Version | Licence                       |
| ------------------- | ---------------------------------------- | ------- | ----------------------------- |
| Bricolage Grotesque | `BricolageGrotesque[opsz,wdth,wght].ttf` | 1.001   | `bricolage-grotesque-ofl.txt` |
| Hanken Grotesk      | `HankenGrotesk[wght].ttf`                | 3.013   | `hanken-grotesk-ofl.txt`      |
| JetBrains Mono      | `JetBrainsMono[wght].ttf`                | 2.211   | `jetbrains-mono-ofl.txt`      |

Chaque fichier se produit une fois avec fontTools et brotli, dans les versions qui ont produit ceux
du dépôt (`pip install fonttools==4.68.0 brotli==1.2.1`) :
fixer la graisse, puis réduire aux caractères utiles et compresser. La version de la police entre
dans le nom du fichier. Par exemple, pour Hanken Grotesk 400 :

```sh
fonttools varLib.instancer "HankenGrotesk[wght].ttf" wght=400 --update-name-table -o hanken-grotesk-400.ttf
pyftsubset hanken-grotesk-400.ttf \
  --unicodes="U+0020-007E,U+00A0-00FF,U+0152-0153,U+0178,U+2013-2014,U+2018-201E,U+2026,U+202F" \
  --name-IDs=0,1,2,3,4,5,6,13,14 --flavor=woff2 \
  --output-file=public/polices/hanken-grotesk-400-v3.013.woff2
```

Bricolage Grotesque se fixe par `wght=700 wdth=100` ou `wght=800 wdth=100` : son axe de taille
optique (`opsz`) reste, accordé par le navigateur à la taille du texte. Les noms 13 et 14 gardent
la licence dans chaque fichier. Manquent aux sources, et viennent donc de la police de repli :
U+202F (espace fine insécable) chez Hanken Grotesk et JetBrains Mono, U+00A4 et U+00AD chez
Bricolage Grotesque, U+201B chez les trois.

## Sortie du build

`dist/front/browser/` contient un `index.html` par page : `index.html` (la page principale),
`contact/index.html`, `mentions-legales/index.html` et un `projets/<identifiant>/index.html` par
projet ; s'y ajoutent les deux pages d'erreur, placées par `outils/finaliser-build.mjs` là où
l'hébergeur les cherche : `404.html` et `projets/404.html`. Ce script y écrit
ensuite le fichier d'en-têtes de l'hébergeur, `_headers` (voir « Hébergement »).

## Hébergement

Le front est servi par les ressources statiques des Workers de Cloudflare, sans script Worker.
`wrangler.jsonc` ne déclare que le dossier `dist/front/browser/`, la page 404 la plus proche
(`not_found_handling` « 404-page », avec le statut 404) et les adresses sans barre finale
(`html_handling` « drop-trailing-slash » : `/contact/` redirige en 307 vers `/contact`). Wrangler,
l'outil de l'hébergeur, est une dépendance de développement à version fixe, télémétrie coupée
(`send_metrics`). Rien de propre à l'hébergeur n'entre dans `src/`.

**Réglages chez Cloudflare**, posés une fois par Alexandre en raccordant le dépôt :

| Réglage                    | Valeur                                                                      |
| -------------------------- | --------------------------------------------------------------------------- |
| Nom du Worker              | `portfolio-front`, le `name` de `wrangler.jsonc`, sans quoi le build échoue |
| Dossier racine             | `front/`                                                                    |
| Commande de build          | `npm run build`                                                             |
| Commande de déploiement    | celle par défaut, `npx wrangler deploy`                                     |
| Branche de production      | `main`                                                                      |
| Builds des autres branches | activés, avec la commande de préversion par défaut, `npx wrangler preview`  |
| Variable de build          | `PORTFOLIO_BASE_API_PREPRODUCTION`, une fois le back de préproduction créé  |

L'hébergeur installe lui-même les dépendances et construit sous Node 24.22.1, sa version par
défaut et celle de `.nvmrc`. Chaque branche a sa préversion, construite en préproduction ; celle de
`staging` est la préproduction du front. Son adresse, sur le domaine technique de l'hébergeur,
n'entre pas dans le dépôt.

**Le fichier d'en-têtes.** `outils/en-tetes.mjs` écrit `_headers` depuis
`hebergement/en-tetes.modele`, pour l'environnement du build :

- la politique de sécurité du contenu, dont `script-src` porte l'empreinte SHA-256 de chaque
  script en ligne exécutable des pages produites, calculée à chaque build, et `connect-src` la base
  de l'API, ou `'self'` seul quand elle est vide ;
- les autres en-têtes : `nosniff`, politique de référent, politique des permissions, interdiction
  du cadre et HTTPS obligatoire (HSTS) ; `X-Robots-Tag: noindex` hors production ; ni
  `upgrade-insecure-requests` ni HSTS en test et en développement, servis en HTTP ;
- un an de cache immuable pour `/*.js`, `/*.css` et `/polices/*` ; aucune règle ne retire la
  politique, ni aucun autre en-tête.

Le build échoue si une page porte un attribut de gestionnaire d'événement (`onload`, `onclick`…)
ou une adresse `javascript:`, qu'aucune empreinte n'autorise, si elle n'a pas exactement un petit
script de tête (voir « Mouvement »), ou si une ligne de `_headers` dépasse 2 000 caractères, la
limite de l'hébergeur.

**Servir le build en local**, avec les règles de l'hébergeur :

```sh
PORTFOLIO_ENVIRONNEMENT=test npm run build
npm run serveur-local
```

Le site répond sur `http://localhost:8787`, avec la page 404 la plus proche, les redirections de
barre finale et les en-têtes de `_headers`, appliqués aussi aux réponses 404 : la spécification de
conformité du banc le vérifie (voir « Tests de bout en bout »). `serveur-local` lance `wrangler dev`
sans télémétrie (`WRANGLER_SEND_METRICS=false`) ni bandeau, dont la recherche de mise à jour
appellerait le registre de npm. L'état local de `wrangler dev` va dans `.wrangler/`, non versionné.

## Tests de bout en bout

Playwright contrôle le build de test pré-rendu, servi par `npm run serveur-local` sur
`http://localhost:8787`, l'origine que le build de test donne au site et au back (voir
« Environnements »). La configuration (`e2e/playwright.config.ts`) et les tests sont dans `e2e/`.

**Installer les navigateurs** de la version de Playwright du lockfile, à chaque montée de version :
`npx playwright install chromium firefox webkit`, avec `--with-deps` sur Linux pour les
bibliothèques système.

**Lancer le banc.** `npm run e2e` construit le build en environnement test, puis lance Playwright,
qui démarre et arrête lui-même le serveur local, sans jamais construire. Le port 8787 doit être
libre : un serveur déjà présent fait échouer le banc, au lieu de lui faire tester un autre build.
Les options de Playwright suivent `--`, par exemple `npm run e2e -- --project chromium-ordinateur`
ou `npm run e2e -- --grep "contrôle commun /contact"` ; sur un build de test déjà fait,
`npx playwright test -c e2e/playwright.config.ts` suffit. Un test instable est un défaut : aucune
nouvelle tentative en local ; deux dans la CI, où un test qui ne passe qu'à une reprise est marqué
instable (flaky) dans le journal et sur la page de la PR, sans bloquer la fusion, puis corrigé dans
la vague où il apparaît. Le rapport va dans `playwright-report/` (`npx playwright show-report`), les
traces des échecs dans `test-results/`, non versionnés.

| Profil                | Navigateur et appareil                                       | Fenêtre    |
| --------------------- | ------------------------------------------------------------ | ---------- |
| `chromium-ordinateur` | Chromium, Desktop Chrome                                     | 1280 × 720 |
| `firefox-ordinateur`  | Firefox, Desktop Firefox                                     | 1280 × 720 |
| `webkit-ordinateur`   | WebKit, Desktop Safari                                       | 1280 × 720 |
| `chromium-telephone`  | Chromium, émulation du Pixel 7                               | 412 × 839  |
| `webkit-telephone`    | WebKit, émulation de l'iPhone 15                             | 393 × 659  |
| `firefox-telephone`   | Firefox, taille de fenêtre seule : il n'émule pas l'appareil | 390 × 844  |

**Ce qui fait échouer le banc** :

- `conformite.spec.ts`, la spécification de conformité du serveur local : `/contact` en 200 sans
  redirection, `/contact/` en 307 vers `/contact`, une adresse inconnue, un projet inconnu et
  `/projets` seule en 404 avec le contenu de leur `404.html` (pour `/projets`, celui de la racine,
  relevé sur le serveur local), chaque page retirée (une par section, et celles de la candidature)
  en 404 avec le contenu de `404.html`, et les en-têtes de la règle `/*`
  de `_headers`, politique de sécurité comprise, sur une page en 200 comme sur une 404. Elle passe
  sous Wrangler 4.158.0 : le serveur de repli prévu par le plan n'a pas lieu d'être.
- `mentions-legales.spec.ts` et `page-introuvable.spec.ts` (avec `e2e/support/page-a-part.ts`), les
  pages à part sans entrée signalée : `/mentions-legales` ouverte directement puis rechargée,
  l'éditeur, le contact par le formulaire et les hébergeurs, sans adresse ni téléphone ; une adresse
  inconnue, un projet inexistant, `/projets` seule et avec sa barre finale, `/parcours`, chacun en
  404 avec le message, la navigation, le pied, la consigne de non-indexation et les retours de la
  variante du document servi ; chacune avant le démarrage (script principal bloqué) comme après,
  hydratée sans être rendue de nouveau (l'hôte de la page perd son `ngh`, le titre reste le même
  élément), sans aucune entrée signalée ; le lien du contenu de test vers `/#competence`, suivi par
  le routeur, ouvre la page principale en haut, à `/` (V-11) ; « Voir la liste des projets » mène à
  `/#projets`, « Revenir à l’accueil » en haut de la page principale ; le message et le retour à
  l'accueil se lisent sans défilement.
- `projet.spec.ts`, la fiche d'un projet : `/projets/portfolio` ouverte directement puis rechargée,
  sans redirection, hydratée sans être rendue de nouveau, son titre et sa description lus dans son
  fichier, « Projets » signalé (`aria-current="page"`), et le même contenu avant le démarrage ; ses
  captures encore en emplacement absentes, sans requête d'image vers elles ; « Voir le code
  source », bouton primaire vers le dépôt public du profil GitHub, dans un nouvel onglet (ses
  attributs : le banc ne sort pas du site) ; le contact en un clic par l'en-tête ; le retour, flèche
  gauche avant le texte, qui mène d'un coup à `/#projets`, la section sous l'en-tête, par le
  routeur et avec une étape d'historique de plus ; le projet complet du contenu de test, ses blocs
  dans l'ordre et sa capture WebP servie à ses dimensions ; aucun défilement horizontal à 320, 900
  et 2560 px, la capture dans la largeur de l'écran.
- `controle-commun.spec.ts`, un test par adresse : chaque `index.html` du build, relevé à
  l'exécution (une page ajoutée est contrôlée sans rien écrire), et les trois adresses d'erreur,
  servies par deux fichiers (`404.html` et `projets/404.html`). Toute violation axe-core des
  règles A et AA (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`),
  nommée par sa règle et ses cibles ; tout défilement horizontal du document à 320, 600, 900, 1200,
  1600 ou 2560 px, dans chaque profil.
- La surveillance de `e2e/support/banc.ts`, sur chaque test qui ouvre une page : toute requête hors
  de `http://localhost:8787` (bloquée : aucun test ne sort sur le réseau), toute erreur de console,
  toute erreur non rattrapée, toute violation de la politique de sécurité. Seules excuses, chacune
  déclarée par le test avant la navigation : le « Failed to load resource » que Chromium et WebKit
  écrivent pour une réponse que le test attend en erreur, à son adresse exacte et avec ce code
  (`surveillance.attendreReponseEnErreur`), comme le document d'une page d'erreur en 404 ; une
  fois, la ligne « Failed to load resource: net::ERR_FAILED » de Chromium rattachée à l'adresse
  exacte d'une requête que le test abandonne (`attendreRequeteAbandonnee` ; Firefox et WebKit n'en
  font pas une erreur) ; une fois, l'erreur non rattrapée `Error` d'un message exact que le test
  fait lever (`attendreErreurDePage`).
- `mouvement.spec.ts`, le socle du mouvement (voir « Mouvement »).
- `pied.spec.ts`, le pied de page de la page principale, du contact, des mentions légales, d'une
  fiche et d'une adresse inconnue, l'application démarrée puis sans script : GitHub et LinkedIn ont
  l'adresse de `profil.json` et s'ouvrent dans un nouvel onglet (`target`, `rel`, nom « GitHub
  (nouvel onglet) »), sans être suivis ; aucun lien vers X ; « Mentions légales » mène à
  `/mentions-legales` ; la signature est le domaine de l'origine du banc, sans année ; chaque lien a
  44 px de haut ; la marque, les profils, la signature et les mentions légales l'un sous l'autre à
  320 et 599 px, chaque rangée aux deux bouts à 600 et 1280 px ; sur une page courte, le pied en bas
  de la fenêtre.
- `adresse.spec.ts`, les ancres de la page principale à l'ouverture et au rechargement : la section
  sous l'en-tête (`e2e/support/lecture.ts` attend la position, jamais un délai), l'élément intérieur
  dont l'adresse devient celle de sa section, l'ancre qui ne nomme rien en haut et hors de l'adresse,
  avant le démarrage de l'application (script principal bloqué) comme après.
- `competences.spec.ts`, la section Compétences, ses textes attendus lus dans `competences.json` :
  les catégories techniques par rang, chacune avec ses compétences par rang (SC-2.0-12) ; les
  compétences humaines en pastilles sous le titre de leur bloc, sans carte, puis la carte du récit
  (SC-2.0-13) ; `/#competences` ouvert puis rechargé, sous l'en-tête, avant le démarrage comme
  après ; la catégorie vide du banc, écrite dans un script du build de test et absente de la page ;
  le récit sous les pastilles à 899 px, à leur droite à 900 px ; aucun niveau ; une compétence
  longue, écrite dans la page, qui passe à la ligne, sans défilement horizontal de 320 à 2560 px.
- `accueil.spec.ts`, la section Accueil, ses textes attendus lus dans le contenu : à l'arrivée, le
  nom, seul titre de niveau 1, l'intitulé, la présentation et une carte par section ; « Écrire un
  message », seul bouton mis en avant, au contact en un clic ; chaque carte qui défile jusqu'à sa
  section, sous l'en-tête, sans étape d'historique ; `/` ouvert puis rechargé, en haut ; l'arbre
  d'accessibilité comparé nœud pour nœud à un instantané (`toMatchAriaSnapshot`), sans rien de la
  fenêtre « profil.ts » ; la fenêtre absente sous 600 px, sous le texte jusqu'à 1199 px, à côté
  dès 1200 px ; les cartes hors de l'ambiance ; aucun défilement horizontal de 320 à 2560 px ; sans
  script, les cartes et le bouton restent de vrais liens.
- `parcours.spec.ts`, la section Parcours, ses textes et ses dates attendus lus dans
  `parcours.json` : les trois étapes dans l'ordre reconversion, bac+3, master, chacune avec le début
  et la fin du contenu (l'emplacement tel quel tant que C-01 manque), le bac+3 avec son intitulé et
  son établissement, aucune date ni durée relative (SC-2.0-10) ; dans `section#parcours`, nommée par
  son seul titre, de niveau 2, l'en-tête numéroté 01, l'introduction, puis l'orientation, qui cite
  le master, avant la frise (SC-2.0-11) ; `/#parcours` ouvert puis rechargé, sous l'en-tête, après
  le démarrage de l'application comme avant (script principal bloqué : la section pré-rendue) ;
  rien ne déborde de 320 à 2560 px, les étapes l'une sous l'autre sous 900 px, côte à côte au-delà,
  la période en tête.
- `experience.spec.ts`, la section Expérience, ses textes attendus lus dans `experience.json`,
  jamais écrits dans le test : dans `section#experience`, enfant direct de la page, nommée par son
  seul titre, l'en-tête numéroté 03, puis les trois volets, application, backend, appui DevOps,
  chacun avec son texte ; l'entreprise et la période du contenu, la période en chasse fixe ; la
  mention dans un message d'information ; tous les textes de la section, nœud par nœud, égaux au
  contenu et aux libellés de la maquette (rien d'autre n'y est nommé), aucun lien, aucune date ni
  durée relative (SC-2.0-14) ; `/#experience` ouvert puis rechargé, sous l'en-tête, après le
  démarrage comme avant ; rien ne déborde de 320 à 2560 px, la liste sous le titre, les cartes hors
  du halo, l'une sous l'autre sous 600 px, côte à côte dès 1200 px.
- `methode.spec.ts`, la section Méthode, ses textes attendus lus dans `methode.json` et dans le
  fichier du projet visé : dans `section#methode`, enfant direct de la page, nommée par son seul
  titre, l'en-tête numéroté 04, puis les étapes du contenu, chacune avec son intitulé de niveau 3
  et son texte ; tous les textes de la section, nœud par nœud, égaux au contenu et aux libellés de
  la maquette ; le renvoi, seul lien de la section, suivi jusqu'à la fiche du portfolio, dont le
  titre de niveau 1 est celui du projet (SC-2.0-31) ; `/#methode` ouvert puis rechargé, sous
  l'en-tête, après le démarrage comme avant (SC-2.0-05) ; rien ne déborde de 320 à 2560 px, les
  étapes l'une sous l'autre, alignées à gauche, chaque illustration sous son texte, le renvoi hors
  du halo. L'état « renvoi vers un projet absent » est éprouvé par un test unitaire.
- `navigation.spec.ts`, l'en-tête : sur la page principale, chaque entrée défile jusqu'à sa section,
  signalée (`aria-current="location"`), sans étape d'historique, et le retour arrière quitte la page ;
  l'entrée signalée et l'adresse suivent la lecture, jusqu'au bout d'un écran de 2560 px ; depuis
  chaque page à part, chaque entrée mène d'un coup à sa section et « Contact » au contact ; la page
  signalée de chaque page ; le retour en haut d'un coup ; le lien d'évitement ; le fond, le flou et
  l'en-tête collant ; la marque à 320 px ; sans script, les liens et l'accueil signalé. La navigation
  complète n'existant qu'à partir de 1200 px, ses tests prennent une fenêtre de 1280 px.
- `menu-replie.spec.ts`, le menu replié, dans les trois profils téléphone (sous 1200 px seulement) :
  sur la page principale, chaque entrée ferme le panneau et défile jusqu'à sa section, signalée, sans
  étape d'historique ; depuis une page à part, d'un coup jusqu'à la section ; le repère de l'entrée
  courante (barre de 3 px, sans trait ni nom de transition) ; refermé par son bouton, par Échap
  (focus rendu au bouton) ou par un clic hors du panneau (qui suit son cours), la lecture ne bouge
  pas ; à 320 px, aucune entrée coupée ni défilement horizontal, et le panneau de 320 px dès 600 px ;
  sur un écran bas (844 × 340, 320 × 256), le panneau tient dans la fenêtre et chaque entrée s'atteint ;
  présent sur chaque page, « Contact » hors du menu ; script principal bloqué, il s'ouvre et se
  ferme par son bouton et ses liens se suivent ; ouvert avant le démarrage, il le reste après.
- Un build qui n'est pas un build de test complet : sans build, `wrangler dev` ne démarre pas et le
  banc échoue sur son message ; sur un build sans aucune page, `/` répond 404 et le banc échoue au
  bout des 60 s d'attente du serveur ; sur le build d'un autre environnement que test, il échoue au
  chargement des fichiers de test (`exigerBuildDeTest`, dans `e2e/support/site.ts`).

**Le back simulé** (`e2e/support/back-simule.ts`) intercepte dans le navigateur
`POST /api/v1/form-tokens` (E-01) et `POST /api/v1/contact-messages` (E-02), et répond selon le
contrat d'API, en-têtes et corps compris ; aucune requête n'atteint un serveur. Scénarios :
`jeton-a-l-heure`, `jeton-en-retard` (réglage `retardJetonMs`, 2 000 ms par défaut),
`refus-de-validation` (réglage `validationErrors`), `indisponible` (503) et `absence-de-reponse`
(E-02 ne répond jamais : la page borne l'attente). `back-simule.spec.ts` éprouve chacun par un
appel depuis une page du site.

**Les scénarios d'un écran** vont dans `e2e/<écran>.spec.ts`. Ils importent `test` et `expect` de
`./support/banc`, pour hériter de la surveillance, et posent le back simulé avant la navigation :

```ts
import { expect, test } from './support/banc';

test('contact : envoi réussi', async ({ page, backSimule }) => {
  const recues = await backSimule('jeton-a-l-heure');
  await page.goto('/contact');
  // Remplir, envoyer, puis vérifier l'état affiché et les requêtes reçues (recues).
});
```

**Dans la CI, à la demande.** Le banc ne tourne pas sur chaque PR : les contrôles de PR
(`.github/workflows/ci.yml`) se limitent aux installations, analyses, tests unitaires, builds et
image du back, qui ne dépendent ni du rythme de la machine ni d'un service extérieur. Le workflow
`.github/workflows/e2e.yml` le lance à la main sur une branche poussée,
`gh workflow run e2e.yml --ref <branche>` : `npm ci`, les navigateurs, `npm run e2e` ; sur échec,
le rapport de Playwright est gardé en artefact (`playwright-report`, 14 jours). Il se lance avant
de rendre une PR, sur chaque PR du robot de mises à jour et avant chaque mise en production.

## Langue

Internationalisation intégrée d'Angular : langue source française (`i18n.sourceLocale` « fr »
dans `angular.json`), aucune autre langue. Chaque libellé d'interface porte l'attribut `i18n`
avec un identifiant personnalisé, de la forme `@@zone.element`.
