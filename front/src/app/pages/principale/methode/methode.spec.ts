import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Brut, Methode as ContenuMethode, Projet } from '../../../interfaces/contenu';
import { FICHIER_METHODE } from '../../../services/contenu/methode';
import { FICHIERS_PROJETS } from '../../../services/contenu/projets';
import { Methode } from './methode';

// Un contenu de test, autre que celui du build : chaque texte de la section en vient, hors les
// libellés de la maquette.
const METHODE: Brut<ContenuMethode> = {
  etapes: [
    { intitule: 'Étape A', texte: ['Texte A.'], illustration: 'demonstration-schema' },
    { intitule: 'Étape B', texte: ['Texte B.'], illustration: 'demonstration-barres' },
    {
      intitule: 'Étape C',
      texte: ['Texte C1.', 'Texte C2.'],
      illustration: 'demonstration-couches',
    },
    { intitule: 'Étape D', texte: ['Texte D.'], illustration: 'demonstration-validation' },
  ],
  renvoi: { projet: 'projet-de-test' },
};
const PROJET: Projet = {
  identifiant: 'projet-de-test',
  titre: 'Titre du projet de test',
  description: ['Description.'],
  descriptionCourte: 'Courte.',
  rang: 1,
  captures: [],
};
const AUTRE: Projet = { ...PROJET, identifiant: 'autre', titre: 'Un autre projet', rang: 2 };

function rendre(methode: Brut<ContenuMethode>, projets: readonly Projet[]): HTMLElement {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: FICHIER_METHODE, useValue: methode },
      { provide: FICHIERS_PROJETS, useValue: projets },
    ],
  });
  const fixture = TestBed.createComponent(Methode);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const tous = (hote: Element, selecteur: string) => [...hote.querySelectorAll(selecteur)];
const texte = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim();
const precede = (a: Node, b: Node) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('Methode', () => {
  it('s’ouvre sur l’ambiance d’une section, l’en-tête numéroté 04 seul dessus, titre seul de niveau 2 qui porte l’id de la section', () => {
    const section = rendre(METHODE, [PROJET, AUTRE]);
    const ouverture = section.firstElementChild!;
    expect(ouverture.localName).toBe('app-ambiance');
    expect(ouverture.classList).toContain('ambiance--section');
    const entete = ouverture.querySelector('.conteneur-large > app-entete-section')!;
    expect(tous(entete, '.etiquette--numerotee > *').map(texte)).toEqual(['04', '', 'Méthode']);
    const titres = tous(section, 'h1, h2');
    expect(titres.map((titre) => [titre.localName, texte(titre)])).toEqual([
      ['h2', 'Méthode de travail'],
    ]);
    expect(section.querySelector('#titre-methode')).toBe(titres[0]);
    expect(entete.querySelector('.entete-section__chapo')).toBeNull();
    expect(ouverture.querySelector('app-carte, app-recit-methode, h3')).toBeNull();
  });

  it('rend les quatre étapes du contenu, dans l’ordre, sur le fond uni, hors de l’ambiance', () => {
    const section = rendre(METHODE, [PROJET]);
    const recit = section.querySelector('app-recit-methode')!;
    expect(section.querySelector('app-ambiance')!.contains(recit)).toBe(false);
    expect(tous(recit, 'ol > li h3').map(texte)).toEqual([
      'Étape A',
      'Étape B',
      'Étape C',
      'Étape D',
    ]);
    expect(tous(recit, 'ol > li:nth-child(3) p.recit__texte').map(texte)).toEqual([
      'Texte C1.',
      'Texte C2.',
    ]);
  });

  it('pose le renvoi, une carte pleine interactive vers la fiche du projet, sous le récit', () => {
    const section = rendre(METHODE, [PROJET, AUTRE]);
    const cartes = tous(section, 'app-carte');
    expect(cartes).toHaveLength(1);
    const carte = cartes[0];
    expect(carte.classList).toContain('carte--pleine');
    expect(carte.classList).toContain('carte--interactive');
    expect(texte(carte.querySelector('app-etiquette'))).toBe('La méthode appliquée');
    const titre = carte.querySelector('h3')!;
    expect(texte(titre)).toBe(PROJET.titre);
    const liens = tous(carte, 'a');
    expect(liens).toHaveLength(1);
    expect(liens[0].getAttribute('href')).toBe('/projets/projet-de-test');
    expect(liens[0].hasAttribute('fragment')).toBe(false);
    expect(texte(carte.querySelector('.carte__action'))).toBe('Voir la fiche');
    expect(precede(section.querySelector('app-recit-methode')!, carte)).toBe(true);
    expect(section.querySelector('app-ambiance')!.contains(carte)).toBe(false);
    // Les titres ne sautent aucun niveau : h2, puis h3 pour chaque étape et pour la carte.
    expect(tous(section, 'h1, h2, h3, h4').map((t) => t.localName)).toEqual([
      'h2',
      'h3',
      'h3',
      'h3',
      'h3',
      'h3',
    ]);
  });

  it('prend le titre et l’adresse du projet que le contenu désigne, non d’un autre', () => {
    const section = rendre({ ...METHODE, renvoi: { projet: 'autre' } }, [PROJET, AUTRE]);
    expect(texte(section.querySelector('app-carte h3'))).toBe('Un autre projet');
    expect(section.querySelector('app-carte a')!.getAttribute('href')).toBe('/projets/autre');
  });

  it('V-09 : le renvoi vise un projet absent de l’index, ni carte ni lien vers une fiche', () => {
    const section = rendre({ ...METHODE, renvoi: { projet: 'projet-disparu' } }, [AUTRE]);
    expect(section.querySelector('app-carte')).toBeNull();
    expect(section.querySelector('a[href*="/projets/"]')).toBeNull();
    expect(section.querySelector('a')).toBeNull();
    // Le reste de la section est rendu : l'en-tête et les quatre étapes.
    expect(texte(section.querySelector('h2'))).toBe('Méthode de travail');
    expect(section.querySelectorAll('ol > li')).toHaveLength(4);
  });

  it('V-09 : un index sans aucun projet ne laisse aucun renvoi', () => {
    const section = rendre(METHODE, []);
    expect(section.querySelector('app-carte, a')).toBeNull();
  });
});
