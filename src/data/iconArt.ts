// Icônes au trait crème (planches Gemini), découpées par scripts/icones.py. Utilisées en masque CSS.
const urls = import.meta.glob<string>('../assets/icones/*.webp', { eager: true, query: '?url', import: 'default' });

export const ICON_ART: Record<string, string | undefined> = Object.fromEntries(
  Object.entries(urls).map(([k, v]) => [k.replace('../assets/icones/', '').replace('.webp', ''), v]),
);

/** Emoji encore présent dans les textes → icône peinte qui le remplace à l'affichage. */
export const EMOJI_ICON: Record<string, string> = {
  '🏛️': 'but', '⏳': 'tour', '🂠': 'marche', '🏗️': 'merveille', '🔥': 'raid', '💥': 'sabotage',
  '💡': 'decouverte', '🏆': 'decompte', '📯': 'evenement', '🕯️': 'inauguration', '🌍': 'biome', '🎖️': 'origine',
  '⚔️': 'force', '⚙️': 'rouage', '🧭': 'astrolabe', '⚗️': 'alambic', '📜': 'parchemin', '⚖️': 'balance',
  '🔬': 'alambic', '★': 'pv',
};
