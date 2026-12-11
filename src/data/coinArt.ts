// Pièce de monnaie peinte (bronze, arche et tour, tranche en briques), produite par scripts/piece.py.
const urls = import.meta.glob<string>('../assets/piece/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (file: string) => urls[`../assets/piece/${file}.webp`];

export const COIN_ART = {
  face: url('face'),
  threeQuarter: url('trois_quarts'),
  smallPile: url('petit_tas'),
  bigPile: url('gros_tas'),
  icon: url('icone'),
};
