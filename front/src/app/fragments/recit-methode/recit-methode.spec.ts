import { TestBed } from '@angular/core/testing';
import type { CleIllustration, EtapeMethode } from '../../interfaces/contenu';
import { RecitMethode } from './recit-methode';

const ETAPES: readonly EtapeMethode[] = [
  {
    intitule: 'Intitulé A',
    texte: ['Premier A.', 'Second A.'],
    illustration: 'demonstration-barres',
  },
  { intitule: 'Intitulé B', texte: ['Texte B.'], illustration: 'demonstration-couches' },
  { intitule: 'Intitulé C', texte: ['Texte C.'], illustration: 'demonstration-validation' },
  { intitule: 'Intitulé D', texte: ['Texte D.'], illustration: 'demonstration-schema' },
];

function rendre(etapes: readonly EtapeMethode[] = ETAPES): HTMLElement {
  const fixture = TestBed.createComponent(RecitMethode);
  fixture.componentRef.setInput('etapes', etapes);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const texte = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim();
const etapesRendues = (hote: Element) => [...hote.querySelectorAll('ol > li')];

describe('RecitMethode', () => {
  it('rend une liste ordonnée des étapes, dans l’ordre du contenu', () => {
    const hote = rendre();
    expect(hote.querySelectorAll('ol')).toHaveLength(1);
    expect(etapesRendues(hote).map((e) => texte(e.querySelector('h3')))).toEqual([
      'Intitulé A',
      'Intitulé B',
      'Intitulé C',
      'Intitulé D',
    ]);
  });

  it('porte chaque intitulé en titre de niveau 3, sans autre titre', () => {
    const hote = rendre();
    const titres = [...hote.querySelectorAll('h1, h2, h3, h4, h5, h6')];
    expect(titres).toHaveLength(4);
    expect(titres.every((titre) => titre.localName === 'h3')).toBe(true);
  });

  it('rend les paragraphes du texte de chaque étape', () => {
    const hote = rendre();
    const [premiere, seconde] = etapesRendues(hote);
    expect([...premiere.querySelectorAll('p')].map(texte)).toEqual(['Premier A.', 'Second A.']);
    expect([...seconde.querySelectorAll('p')].map(texte)).toEqual(['Texte B.']);
  });

  it('associe à chaque étape l’illustration de sa clé', () => {
    const hote = rendre();
    const balises = etapesRendues(hote).map((e) => e.querySelector('figure > *')?.localName);
    expect(balises).toEqual([
      'app-demonstration-barres',
      'app-demonstration-couches',
      'app-demonstration-validation',
      'app-demonstration-schema',
    ]);
    // Deux clés différentes ne donnent jamais la même illustration.
    expect(new Set(balises).size).toBe(4);
  });

  it('pose l’illustration sous le texte, dans un cadre décoratif masqué aux lecteurs d’écran', () => {
    const hote = rendre();
    for (const etape of etapesRendues(hote)) {
      const figure = etape.querySelector('figure')!;
      expect(figure.getAttribute('aria-hidden')).toBe('true');
      expect(figure.classList).toContain('recit__illustration');
      for (const p of etape.querySelectorAll('p')) {
        expect(p.compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
      expect(figure.querySelector('svg')).not.toBeNull();
    }
  });

  it('marque une illustration de démonstration : étiquette « Étape N · exemple de démonstration » et légende', () => {
    const hote = rendre();
    expect(etapesRendues(hote).map((e) => texte(e.querySelector('app-etiquette')))).toEqual([
      'Étape 1 · exemple de démonstration',
      'Étape 2 · exemple de démonstration',
      'Étape 3 · exemple de démonstration',
      'Étape 4 · exemple de démonstration',
    ]);
    expect(etapesRendues(hote).map((e) => texte(e.querySelector('figcaption')))).toEqual(
      Array(4).fill('Illustration de démonstration'),
    );
  });

  it('une illustration qui n’est plus une démonstration : étiquette « Étape N » seule, sans légende', () => {
    // Une clé définitive, que le registre d’aujourd’hui ne connaît pas encore (TK-66) : aucun dessin.
    const definitive = 'schema-final' as CleIllustration;
    const hote = rendre([{ intitule: 'Définitive', texte: ['Texte.'], illustration: definitive }]);
    expect(texte(hote.querySelector('app-etiquette'))).toBe('Étape 1');
    expect(hote.querySelector('figcaption')).toBeNull();
  });

  it('n’a ni scène, ni barre de progression, ni fenêtre factice', () => {
    const hote = rendre();
    expect(hote.querySelector('.recit__scene, .recit__progression, .recit__fenetre')).toBeNull();
  });
});
