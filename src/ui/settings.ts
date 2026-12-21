// Réglages du joueur, gardés sur ce téléphone (localStorage « cm-reglages »).
import { useEffect, useState } from 'react';

export interface Settings {
  /** Rythme du rival IA : délai avant qu'il désigne puis joue sa carte. */
  aiSpeed: 'lent' | 'normal' | 'rapide';
  /** Durée du bandeau « Tour de <rival> ». */
  turnBanner: 'court' | 'long' | 'aucun';
  /** Animations réduites : pas de blocs qui tombent, de poussière ni de halo. */
  calm: boolean;
}
const KEY = 'cm-reglages';
const DEFAULTS: Settings = { aiSpeed: 'normal', turnBanner: 'long', calm: false };

export const loadSettings = (): Settings => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
};
const apply = (s: Settings) => {
  document.documentElement.classList.toggle('calme', s.calm);
};
apply(loadSettings());

export const saveSettings = (s: Settings) => {
  localStorage.setItem(KEY, JSON.stringify(s));
  apply(s);
  window.dispatchEvent(new Event('cm-reglages'));
};

export function useSettings(): Settings {
  const [s, setS] = useState(loadSettings);
  useEffect(() => {
    const on = () => setS(loadSettings());
    window.addEventListener('cm-reglages', on);
    return () => window.removeEventListener('cm-reglages', on);
  }, []);
  return s;
}

/** Délais du rival IA (désigne sa carte, puis joue), en millisecondes. */
export const AI_DELAYS: Record<Settings['aiSpeed'], [number, number]> = { lent: [1200, 3200], normal: [700, 1900], rapide: [250, 800] };
export const BANNER_MS: Record<Settings['turnBanner'], number> = { court: 3000, long: 6000, aucun: 0 };
