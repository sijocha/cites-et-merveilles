// Réglages du joueur, gardés sur ce téléphone (localStorage « cm-reglages »).
import { useEffect, useState } from 'react';

export interface Settings {
  /** Rythme du rival IA : délai avant qu'il désigne puis joue sa carte. */
  aiSpeed: 'lent' | 'normal' | 'rapide';
  /** Durée du bandeau « Tour de <rival> ». */
  turnBanner: 'court' | 'long' | 'aucun';
  /** Animations réduites : pas de blocs qui tombent, de poussière ni de halo. */
  calm: boolean;
  /** Taille de l'interface : comme le zoom du navigateur (0.75 = tout à 75 %). */
  uiScale: UiScale;
}
export type UiScale = 0.65 | 0.75 | 1;
export const UI_SCALES: UiScale[] = [0.65, 0.75, 1];
const KEY = 'cm-reglages';
const DEFAULTS: Settings = { aiSpeed: 'normal', turnBanner: 'long', calm: false, uiScale: 0.75 };

export const loadSettings = (): Settings => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
};
/** Taille de l'interface, sur téléphone et tablette : l'échelle de la page (balise viewport). La page se
 *  met en page comme sur un écran plus grand, exactement comme le zoom du navigateur (unités vw/dvh, zones
 *  sûres et toucher compris). Les navigateurs d'ordinateur ignorent cette balise : on y garde Ctrl −/+. */
export const UI_SCALE_WORKS = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const applyScale = (raw: number) => {
  const k = UI_SCALES.includes(raw as UiScale) ? raw : DEFAULTS.uiScale;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (meta) meta.content = `width=device-width, initial-scale=${k}, minimum-scale=${k}, maximum-scale=${k}, user-scalable=no, viewport-fit=cover`;
  // Les marges de sécurité (coins arrondis, encoche) se comptent en points d'écran réels : --k les agrandit d'autant.
  document.documentElement.style.setProperty('--k', String(UI_SCALE_WORKS ? 1 / k : 1));
};
const apply = (s: Settings) => {
  document.documentElement.classList.toggle('calme', s.calm);
  applyScale(s.uiScale);
};
apply(loadSettings());

/** L'échelle demandée est-elle vraiment appliquée ? (Certains navigateurs ne la prennent qu'au chargement.) */
export const uiScaleApplied = (k: number) => !window.visualViewport || Math.abs(window.visualViewport.scale - k) < 0.03;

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
