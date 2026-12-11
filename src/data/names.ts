// Noms des architectes rivaux joués par l'IA : consonances d'une antiquité légèrement fantaisiste.
export const AI_NAMES = [
  'Néarque', 'Callidora', 'Théoxène', 'Ysméné', 'Aristandre', 'Lysandra', 'Orontès', 'Tanaquil',
  'Ptolémas', 'Zénaïs', 'Cyrénos', 'Iléa', 'Démarate', 'Phaedrys', 'Corvinia', 'Hélikon',
  'Myrrhine', 'Astérion', 'Sémiria', 'Kallias', 'Thalassa', 'Eudoros', 'Nérissa', 'Archélaos',
];

/** Un nom tiré de la graine de la partie. */
export const aiName = (seed: number) => AI_NAMES[seed % AI_NAMES.length];
