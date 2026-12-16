// Ambiances météo : un effet animé (particules, brume, lumière) posé sur le paysage peint.
// Purement décoratif : rien ici ne touche aux règles ni au moteur.
import type { BiomeId } from '../types/game';

export type WeatherId = 'braises' | 'givre' | 'vent' | 'embruns' | 'brume';

export interface WeatherDef {
  id: WeatherId;
  name: string;
  /** Terre dont le paysage accompagne cette météo sur l'accueil. */
  biome: BiomeId;
}

export const WEATHERS: Record<WeatherId, WeatherDef> = {
  braises: { id: 'braises', name: 'Braises et cendres', biome: 'desertique' },
  givre: { id: 'givre', name: 'Givre', biome: 'montagneux' },
  vent: { id: 'vent', name: 'Vent de sable', biome: 'desertique' },
  embruns: { id: 'embruns', name: 'Embruns salés', biome: 'littoral' },
  brume: { id: 'brume', name: 'Brume du fleuve', biome: 'fluvial' },
};
export const WEATHER_IDS = Object.keys(WEATHERS) as WeatherId[];

/** Météos possibles en partie, selon la terre du joueur (la première est la plus fréquente). */
export const WEATHER_BY_BIOME: Record<BiomeId, WeatherId[]> = {
  littoral: ['embruns', 'embruns', 'brume', 'vent'],
  fluvial: ['brume', 'brume', 'embruns', 'braises'],
  desertique: ['vent', 'braises', 'braises', 'brume'],
  montagneux: ['givre', 'givre', 'vent', 'brume'],
};

/** Durée d'une météo avant qu'elle ne change (millisecondes). */
export const HOME_WEATHER_MS = 24_000;
export const GAME_WEATHER_MS = 150_000;
