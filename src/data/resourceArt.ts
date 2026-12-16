// Matériaux peints (bois, argile, pierre, verre, marbre), produits par scripts/materiaux.py.
import type { Resource } from '../types/game';

const urls = import.meta.glob<string>('../assets/materiaux/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (file: string) => urls[`../assets/materiaux/${file}.webp`];

export const RES_ART = Object.fromEntries(
  (['bois', 'argile', 'pierre', 'verre', 'marbre'] as Resource[]).map((r) => [r, { big: url(r), mini: url(`${r}_mini`) }]),
) as Record<Resource, { big?: string; mini?: string }>;
