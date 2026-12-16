// Merveilles peintes : un calque par bloc, empilés dans un ordre fixe quel que soit l'ordre de construction.
// Les images viennent du dossier partagé merveilles/<id>/calques/ et sont préparées par
// `python3 scripts/calques.py <dossier merveilles/>` (recadrage sur la boîte utile, réduction, WebP).
// calques.json donne, en pixels du cadre peint d'origine (1664×2408), la boîte de la scène et de chaque calque.
// Une merveille sans calques garde le plan en blocs.

export type Box = [x: number, y: number, w: number, h: number];
interface Manifest {
  cadre: [number, number];
  scene: Box;
  calques: Record<string, Box>;
}

/** Un calque : le bloc qu'il montre (absent = toujours là, comme le socle) et sa variante éventuelle. */
interface LayerRule {
  file: string;
  step?: number;
  /** Variante : dessinée seulement si la condition tient sur les étapes achevées. */
  when?: (done: Set<number>) => boolean;
}

interface ArtRules {
  layers: LayerRule[];
  /** Image finale à montrer à la place de la pile quand tout est construit. */
  final?: string;
}

/** Ordre d'empilement et variantes, d'après le LISEZMOI de chaque dossier de calques. */
const RULES: Record<string, ArtRules> = {
  // Étapes : 0 Quai, 1 Môle est, 2 Môle ouest, 3 Escalier, 4 Base, 5 Fût, 6 Tour octogonale, 7 Galeries, 8 Lanterne
  phare: {
    layers: [
      { file: '00_socle' },
      { file: '02_mole_est_gris', step: 1 },
      { file: '05_base_tour_avec_escalier', step: 4, when: (d) => d.has(3) },
      { file: '05_base_tour_sans_escalier', step: 4, when: (d) => !d.has(3) },
      { file: '03_mole_ouest_rouge', step: 2 },
      { file: '04_escalier', step: 3 },
      { file: '01_quai_ponton', step: 0 },
      { file: '06_fut_chantier', step: 5, when: (d) => !d.has(6) && !d.has(7) },
      { file: '06_fut', step: 5, when: (d) => d.has(6) || d.has(7) },
      { file: '07_tour_octogonale', step: 6 },
      { file: '08_galeries_avec_tour', step: 7, when: (d) => d.has(6) },
      { file: '08_galeries_sans_tour', step: 7, when: (d) => !d.has(6) },
      { file: '09_lanterne', step: 8 },
    ],
  },
  // Étapes : 0 Fondations, 1 Allée nord, 2 Allée sud, 3 Cœur astral, 4 Obélisque est, 5 Obélisque ouest, 6 Couronnement
  necropole: {
    layers: [
      { file: '00_socle' },
      { file: '01_fondations', step: 0 },
      { file: '02_allee_gauche', step: 1 },
      // Le couronnement contient le temple entier avec son dôme : il remplace le temple percé.
      { file: '03_coeur_astral', step: 3, when: (d) => !d.has(6) },
      { file: '04_allee_droite', step: 2 },
      { file: '05_couronnement', step: 6 },
      // Lueur turquoise entre les colonnes (optionnelle) : retirer cette ligne pour s'en passer.
      { file: '08_lueur', step: 6 },
      { file: '06_obelisque_gauche', step: 4 },
      { file: '07_obelisque_droit', step: 5 },
    ],
  },
  // Étapes 0 à 7 dans l'ordre des calques 01 à 08 ; tout construit, on montre l'image finale (plus feuillue).
  jardins: {
    layers: [
      { file: '00_socle' },
      ...['01_terrasse_basse_ouest', '02_terrasse_basse_est', '03_canaux_2e_etage', '04_terrasse_haute_ouest',
        '05_terrasse_haute_est', '06_eaux', '07_vegetation', '08_couronnement'].map((file, step) => ({ file, step })),
    ],
    final: 'finale',
  },
  // Étapes : 0 Fondation gauche, 1 Fondation droite, 2 Jambe gauche, 3 Jambe droite, 4 Torse,
  // 5 Bras gauche à l'arc, 6 Bras droit au flambeau, 7 Tête couronnée (avec la cape). Pas de variante.
  // Ordre : la pile du fond et sa jambe, puis la pile de devant et sa jambe, puis le haut du corps.
  colosse: {
    layers: [
      { file: '00_socle' },
      { file: '01_fondation_gauche', step: 0 },
      { file: '02_jambe_gauche', step: 2 },
      { file: '03_fondation_droite', step: 1 },
      { file: '04_jambe_droite', step: 3 },
      { file: '05_torse', step: 4 },
      { file: '06_bras_arc', step: 5 },
      { file: '07_bras_flambeau', step: 6 },
      { file: '08_tete', step: 7 },
    ],
  },
};

const manifests = import.meta.glob<Manifest>('../assets/merveilles/*/calques.json', { eager: true, import: 'default' });
const urls = import.meta.glob<string>('../assets/merveilles/*/*.webp', { eager: true, query: '?url', import: 'default' });

const manifestOf = (id: string) => manifests[`../assets/merveilles/${id}/calques.json`];
const urlOf = (id: string, file: string) => urls[`../assets/merveilles/${id}/${file}.webp`];

/** Le bloc en construction (bas monté, échafaudage), produit par scripts/scenes.py. */
export const chantierUrl = (id: string, file: string): string | undefined => urlOf(id, `chantier_${file}`);

/** Un calque prêt à poser : position et taille en % de la scène. */
export interface PlacedLayer {
  key: string;
  src: string;
  step: number | null;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Boîte en pixels du cadre peint d'origine (pour poser la merveille dans un décor de biome). */
  box: Box;
}

export interface WonderArt {
  /** Largeur / hauteur de la scène. */
  ratio: number;
  layers: PlacedLayer[];
  /** Calques du bloc visé, dessinés en fantôme (vides si aucun). */
  ghost: PlacedLayer[];
}

export const hasWonderArt = (id: string) => Boolean(RULES[id] && manifestOf(id));

function place(id: string, file: string, scene: Box, box: Box | undefined, step: number | null): PlacedLayer | null {
  const src = urlOf(id, file);
  if (!box || !src) return null;
  const [sx, sy, sw, sh] = scene;
  const [x, y, w, h] = box;
  return { key: file, src, step, box, left: (100 * (x - sx)) / sw, top: (100 * (y - sy)) / sh, width: (100 * w) / sw, height: (100 * h) / sh };
}

function visible(id: string, done: Set<number>, total: number): PlacedLayer[] {
  const rules = RULES[id];
  const m = manifestOf(id);
  if (rules.final && done.size >= total && m.calques[rules.final]) {
    const finale = place(id, rules.final, m.scene, m.calques[rules.final], null);
    if (finale) return [finale];
  }
  return rules.layers
    .filter((l) => (l.step === undefined || done.has(l.step)) && (!l.when || l.when(done)))
    .map((l) => place(id, l.file, m.scene, m.calques[l.file], l.step ?? null))
    .filter((l): l is PlacedLayer => l !== null);
}

/** La pile à dessiner pour ces étapes achevées, et le fantôme du bloc visé. Null sans calques. */
export function wonderArt(id: string, doneSteps: number[], totalSteps: number, ghostStep: number | 'reste' | null = null): WonderArt | null {
  if (!hasWonderArt(id)) return null;
  const m = manifestOf(id);
  const done = new Set(doneSteps);
  let ghost: PlacedLayer[] = [];
  if (ghostStep === 'reste') {
    // Vue d'ensemble : tout ce qui reste à bâtir, en fantôme, avec les variantes de la merveille achevée.
    const all = new Set(Array.from({ length: totalSteps }, (_, i) => i));
    ghost = visible(id, all, Number.POSITIVE_INFINITY).filter((l) => l.step !== null && !done.has(l.step));
  } else if (ghostStep !== null && !done.has(ghostStep)) {
    // Le fantôme prend la variante qu'aurait le bloc une fois posé.
    const after = new Set(done).add(ghostStep);
    ghost = visible(id, after, Number.POSITIVE_INFINITY).filter((l) => l.step === ghostStep);
  }
  return { ratio: m.scene[2] / m.scene[3], layers: visible(id, done, totalSteps), ghost };
}
