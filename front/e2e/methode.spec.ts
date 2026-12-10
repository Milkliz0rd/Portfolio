import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './support/banc';
import { adresse, ouvertSousLEntete } from './support/lecture';
import { scriptPrincipal } from './support/site';

// La section Méthode de travail (TK-40 ; SC-2.0-05, SC-2.0-31 ; EC-05 ; MF-21, MF-22), dans les six
// profils, sous la surveillance de banc.ts (aucune erreur de console, d'hydratation comprise). Les
// textes attendus sont lus dans methode.json et dans le fichier du projet visé, jamais écrits ici :
// les étapes (leurs emplacements étiquetés tant que C-04 manque), le renvoi et le titre de la fiche.
// L'état « renvoi vers un projet absent » (V-09) n'est pas éprouvé ici : le build de test est unique
// et le projet du renvoi y existe toujours ; il l'est par un test unitaire (methode.spec.ts, D2).

interface Etape {
  intitule: string;
  texte: string[];
  illustration: string;
}
const lire = <T>(...chemin: string[]) =>
  JSON.parse(readFileSync(join(__dirname, ...chemin), 'utf8')) as T;
const methode = lire<{ etapes: Etape[]; renvoi: { projet: string } }>(
  '..',
  'src',
  'contenu',
  'fr',
  'methode.json',
);
const PROJET = lire<{ titre: string }>(
  '..',
  'src',
  'contenu',
  'fr',
  'projets',
  `${methode.renvoi.projet}.json`,
);
const FICHE = `/projets/${methode.renvoi.projet}`;
const demonstration = ({ illustration }: Etape) => illustration.startsWith('demonstration-');
/** Tout ce que la section dit, dans l'ordre de lecture : le contenu et les libellés de la maquette. */
const TEXTES = [
  '04',
  'Méthode',
  'Méthode de travail',
  ...methode.etapes.flatMap((etape, rang) => [
    demonstration(etape) ? `Étape ${rang + 1} · exemple de démonstration` : `Étape ${rang + 1}`,
    etape.intitule,
    ...etape.texte,
    ...(demonstration(etape) ? ['Illustration de démonstration'] : []),
  ]),
  'La méthode appliquée',
  PROJET.titre,
  'La fiche du projet portfolio illustre cette méthode : la démarche, l’architecture et le code source du site.',
  'Voir la fiche',
];
// Les boîtes sont des fractions de pixel : Firefox en rend à 1e-4 près de part et d'autre d'un bord.
const TOLERANCE = 0.5;
const LARGEURS = [320, 599, 600, 1199, 1200, 1600, 2560];

const region = (page: Page) =>
  page.getByRole('region', { name: 'Méthode de travail', exact: true });
const etapes = (page: Page) => page.locator('section#methode ol.recit__etapes > li');

/**
 * Les textes et les boîtes de la section, pris par un sélecteur CSS en une seule lecture :
 * evaluateAll sur une région trouvée par son nom fait planter la page dans Firefox (Playwright
 * 1.65.1, constaté par parcours.spec.ts), et la page peut encore défiler entre deux.
 */
function lireSection(page: Page) {
  return page.locator('section#methode').evaluate((section) => {
    const textes: string[] = [];
    const parcours = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    for (let noeud = parcours.nextNode(); noeud; noeud = parcours.nextNode()) {
      const morceau = noeud.textContent?.trim();
      if (morceau) textes.push(morceau);
    }
    const boite = (element: Element | null) => {
      const { left, top, right, bottom } = element!.getBoundingClientRect();
      return { x: left, y: top, droite: right, bas: bottom };
    };
    const visible = document.documentElement.clientWidth;
    return {
      textes,
      titre: boite(section.querySelector('h2')),
      ambiance: boite(section.querySelector('app-ambiance')),
      etapes: [...section.querySelectorAll('ol.recit__etapes > li')].map((etape) => ({
        boite: boite(etape),
        dernierTexte: boite([...etape.querySelectorAll('p')].at(-1) ?? null),
        figure: boite(etape.querySelector('figure')),
        dessin: boite(etape.querySelector('figure svg')),
      })),
      carte: boite(section.querySelector('app-carte')),
      // Les calques de l'ambiance débordent de l'ouverture par dessin, qui les rogne.
      hors: [section, ...section.querySelectorAll('*:not(.ambiance__calque)')]
        .filter((element) => {
          const { left, right, width } = element.getBoundingClientRect();
          return width > 0 && (left < -0.5 || right > visible + 0.5);
        })
        .map((element) => `${element.localName}.${element.className}`),
      contenu: document.documentElement.scrollWidth,
      visible,
    };
  });
}

test('méthode : les étapes du contenu, puis le renvoi suivi jusqu’à la fiche du portfolio, sans rien nommer d’autre (SC-2.0-31)', async ({
  page,
}) => {
  await page.goto('/#methode');
  // La section est l'élément section#methode de la page, nommée par son seul titre, de niveau 2.
  const zone = region(page);
  await expect(zone).toHaveAttribute('id', 'methode');
  await expect(page.locator('app-principale > section#methode > app-methode')).toHaveCount(1);
  await expect(zone.getByRole('heading', { level: 2 })).toHaveText('Méthode de travail');
  await expect(zone.locator('.etiquette--numerotee').first()).toHaveText(/^\s*04\s*Méthode\s*$/);
  // Les étapes, dans l'ordre du contenu, chacune avec son intitulé de niveau 3 et son texte.
  expect(methode.etapes).toHaveLength(4);
  await expect(etapes(page)).toHaveCount(methode.etapes.length);
  for (const [rang, { intitule, texte }] of methode.etapes.entries()) {
    const etape = etapes(page).nth(rang);
    await expect(etape).toBeVisible();
    await expect(etape.getByRole('heading', { level: 3 })).toHaveText(intitule);
    await expect(etape.locator('p.recit__texte')).toHaveText(texte);
  }
  // Rien d'autre que le contenu et ses libellés : aucun document interne, client, projet, outil ni
  // dépôt ; le seul lien est celui du renvoi.
  expect((await lireSection(page)).textes).toEqual(TEXTES);
  const liens = zone.getByRole('link');
  await expect(liens).toHaveCount(1);
  await expect(liens).toHaveText(PROJET.titre);
  await expect(liens).toHaveAttribute('href', FICHE);
  // Le renvoi, suivi : la fiche du portfolio, dont le titre de niveau 1 est celui du projet.
  await liens.click();
  await expect(page).toHaveURL(new RegExp(`${FICHE}$`));
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText(PROJET.titre);
});

test('méthode : /#methode ouvert directement, puis rechargé, s’ouvre sur la section, sous l’en-tête (SC-2.0-05)', async ({
  page,
}) => {
  // SC-2.0-05 exige que le lien direct affiche la section visée sans passer par l'accueil, et
  // qu'après un rechargement la même section reste affichée : le haut de la section est posé sous
  // l'en-tête, l'adresse garde l'ancre, le titre est dans la fenêtre.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const moment of ['à l’ouverture', 'au rechargement']) {
    await (moment === 'à l’ouverture' ? page.goto('/#methode') : page.reload());
    // L'application a démarré : la section est celle qu'elle a rendue, pas seulement le pré-rendu.
    await expect(page.locator('html'), moment).toHaveClass(/\bmv-pret\b/);
    await ouvertSousLEntete(page, 'methode');
    await expect.poll(() => adresse(page), { message: moment }).toBe('/#methode');
    await expect(region(page).getByRole('heading', { level: 2 }), moment).toBeInViewport();
    await expect(etapes(page), moment).toHaveCount(methode.etapes.length);
  }
});

test('méthode : avant le démarrage, /#methode ouvert puis rechargé, la section pré-rendue sous l’en-tête', async ({
  page,
  surveillance,
}) => {
  // Le script principal bloqué : la page reste le document pré-rendu, sans application.
  const principal = scriptPrincipal();
  await page.route(principal, (route) => route.abort());
  for (const moment of ['à l’ouverture', 'au rechargement']) {
    surveillance.attendreRequeteAbandonnee(principal);
    await (moment === 'à l’ouverture' ? page.goto('/#methode') : page.reload());
    await ouvertSousLEntete(page, 'methode');
    expect(await adresse(page), moment).toBe('/#methode');
    await expect(region(page).getByRole('heading', { level: 2 }), moment).toBeInViewport();
    expect((await lireSection(page)).textes, moment).toEqual(TEXTES);
    await expect(etapes(page), moment).toHaveCount(methode.etapes.length);
    await expect(region(page).getByRole('link'), moment).toHaveAttribute('href', FICHE);
    await expect(page.locator('html'), moment).not.toHaveClass(/\bmv-pret\b/);
  }
});

test('méthode : de 320 à 2560 px, rien ne déborde ; les étapes l’une sous l’autre, alignées à gauche, chaque illustration sous son texte, le renvoi hors du halo', async ({
  page,
}) => {
  await page.goto('/#methode');
  await expect(etapes(page)).toHaveCount(methode.etapes.length);
  // L'illustration est décorative : son cadre est masqué aux lecteurs d'écran.
  await expect(page.locator('section#methode figure')).toHaveCount(methode.etapes.length);
  for (const figure of await page.locator('section#methode figure').all()) {
    await expect(figure).toHaveAttribute('aria-hidden', 'true');
  }
  for (const largeur of LARGEURS) {
    await page.setViewportSize({ width: largeur, height: 800 });
    const {
      hors,
      contenu,
      visible,
      titre,
      ambiance,
      etapes: vues,
      carte,
    } = await lireSection(page);
    expect(hors, `hors de la fenêtre à ${largeur} px`).toEqual([]);
    expect(contenu, `défilement horizontal à ${largeur} px`).toBeLessThanOrEqual(visible);
    for (const [rang, etape] of vues.entries()) {
      const msg = `étape ${rang + 1} à ${largeur} px`;
      // Alignée à gauche, au bord de l'en-tête, sous l'ouverture, hors du halo.
      expect(etape.boite.x, msg).toBeCloseTo(titre.x, 0);
      expect(etape.boite.y, msg).toBeGreaterThanOrEqual(ambiance.bas - TOLERANCE);
      // L'illustration sous le texte, dans l'étape, et visible : elle se réduit avec la fenêtre.
      expect(etape.figure.y, msg).toBeGreaterThanOrEqual(etape.dernierTexte.bas - TOLERANCE);
      expect(etape.figure.bas, msg).toBeLessThanOrEqual(etape.boite.bas + TOLERANCE);
      expect(etape.dessin.droite - etape.dessin.x, msg).toBeGreaterThan(0);
      if (rang > 0)
        expect(etape.boite.y, msg).toBeGreaterThanOrEqual(vues[rang - 1].boite.bas - TOLERANCE);
    }
    expect(carte.y, `renvoi à ${largeur} px`).toBeGreaterThanOrEqual(
      vues.at(-1)!.boite.bas - TOLERANCE,
    );
    expect(carte.x, `renvoi à ${largeur} px`).toBeCloseTo(titre.x, 0);
  }
});
