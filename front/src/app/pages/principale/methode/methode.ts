import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Ambiance } from '../../../components/ambiance/ambiance';
import { Carte } from '../../../components/carte/carte';
import { EnteteSection } from '../../../components/entete-section/entete-section';
import { Etiquette } from '../../../components/etiquette/etiquette';
import { RecitMethode } from '../../../fragments/recit-methode/recit-methode';
import { LectureMethode } from '../../../services/contenu/methode';
import { LectureProjets } from '../../../services/contenu/projets';

/**
 * La section Méthode de travail de la page principale (EC-05 ; MF-21, MF-22), posée par la page
 * dans son élément section#methode. Dans l'ordre de lecture : l'en-tête de section numéroté 04,
 * titre « Méthode de travail » seul, de niveau 2, sans chapô (choix C5), sur l'arrière-plan
 * d'ambiance d'une section (CO-13) ; puis, sur le fond uni, le récit des étapes lues par
 * LectureMethode, plafonné à la longueur de ligne et aligné à gauche ; enfin le renvoi « La méthode
 * appliquée », une carte pleine interactive vers la fiche du projet que methode.json désigne (D5).
 * V-09 : la carte n'est rendue que si ce projet existe dans l'index de LectureProjets, lu au rendu,
 * donc au pré-rendu ; sinon, ni carte ni lien. Statique : le récit au défilement viendra avec
 * TK-55, la cascade avec TK-48.
 */
@Component({
  selector: 'app-methode',
  imports: [Ambiance, Carte, EnteteSection, Etiquette, RecitMethode],
  templateUrl: './methode.html',
  styleUrl: './methode.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Methode {
  protected readonly etapes = inject(LectureMethode).methode.etapes;
  /** Le projet du renvoi, lu dans methode.json ; absent de l'index, il n'y a pas de renvoi (V-09). */
  protected readonly projet = inject(LectureProjets).trouver(
    inject(LectureMethode).methode.renvoi.projet,
  );
}
