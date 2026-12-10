import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Etiquette } from '../../components/etiquette/etiquette';
import type { EtapeMethode } from '../../interfaces/contenu';
import { illustrationsMethode } from '../illustrations-methode/registre';

/**
 * Le récit de la méthode dans sa présentation réduite (MV-08), la seule que ce composant dessine :
 * une liste ordonnée des étapes que la page lui donne, rendue de la même façon au pré-rendu et
 * dans le navigateur. Chaque étape porte son étiquette (« Étape 2 », et « · exemple de
 * démonstration » tant que son illustration en est une, clé « demonstration-* » du registre), son
 * intitulé en titre de niveau 3, les paragraphes de son texte, puis, sous le texte, son
 * illustration : le composant que le registre associe à sa clé, dans un cadre décoratif masqué aux
 * lecteurs d'écran, avec la légende « Illustration de démonstration » quand c'en est une. La
 * marque de démonstration part d'elle-même avec les illustrations définitives (TK-66). Statique :
 * la scène, la barre de progression et l'étape active viennent avec le récit au défilement (TK-55).
 */
@Component({
  selector: 'app-recit-methode',
  imports: [Etiquette, NgComponentOutlet],
  templateUrl: './recit-methode.html',
  styleUrl: './recit-methode.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecitMethode {
  readonly etapes = input.required<readonly EtapeMethode[]>();

  /** Chaque étape avec son rang, le composant de son illustration et sa marque de démonstration. */
  protected readonly vues = computed(() =>
    this.etapes().map((etape, rang) => ({
      ...etape,
      numero: rang + 1,
      dessin: illustrationsMethode[etape.illustration],
      demonstration: etape.illustration.startsWith('demonstration-'),
    })),
  );
}
