// Icônes d'interface au trait (menus, accueil) : même famille que les icônes crème des cartes,
// dessinées en SVG pour rester nettes à toute taille. La teinte suit `currentColor`.
import type { ReactNode } from 'react';

const PATHS: Record<string, ReactNode> = {
  // Deux épées croisées
  duel: (
    <>
      <path d="M4 4l11 11M15 15l2.5-.5L20 17l-3 3-2.5-2.5L15 15zM7.5 4.5L4 4l.5 3.5" />
      <path d="M20 4L9 15M9 15l-2.5-.5L4 17l3 3 2.5-2.5L9 15zM16.5 4.5L20 4l-.5 3.5" />
    </>
  ),
  // Astrolabe : parties en ligne
  online: (
    <>
      <circle cx="12" cy="12" r="8" />
      <ellipse cx="12" cy="12" rx="3.4" ry="8" />
      <path d="M4 12h16M5.5 7.5h13M5.5 16.5h13" />
    </>
  ),
  // Sceau + plume : créer une partie
  create: (
    <>
      <path d="M5 19c3-1 5-3 7-6l6-7-2-2-7 6c-3 2-5 4-6 7l2 2z" />
      <path d="M8 13l3 3M4 20l2-2" />
    </>
  ),
  // Porte en arche : rejoindre
  join: (
    <>
      <path d="M6 20V10a6 6 0 0112 0v10H6z" />
      <path d="M3 20h18M14.5 14.5h.01" />
    </>
  ),
  // Deux bustes : à deux sur ce téléphone
  duo: (
    <>
      <circle cx="8.5" cy="8" r="2.8" />
      <circle cx="15.5" cy="8" r="2.8" />
      <path d="M3.5 19c.5-3.5 2.5-5.5 5-5.5s4.5 2 5 5.5M10.5 19c.5-3.5 2.5-5.5 5-5.5s4.5 2 5 5.5" />
    </>
  ),
  // Temple : ma cité
  city: (
    <>
      <path d="M3 9l9-5 9 5H3zM4 20h16M5 18h14" />
      <path d="M6 10v8M10 10v8M14 10v8M18 10v8" />
    </>
  ),
  // Équerres : plein écran
  fullscreen: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  // Équerres rentrées : quitter le plein écran
  windowed: <path d="M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5" />,
  // Parchemin roulé : règles
  rules: (
    <>
      <path d="M7 4h11a2 2 0 010 4h-2v10a2 2 0 01-2 2H5a2 2 0 010-4h2V4z" />
      <path d="M7 16h7a2 2 0 002 2M10 8h4M10 11.5h4" />
    </>
  ),
  // Compas d'architecte : réglages
  settings: (
    <>
      <circle cx="12" cy="5" r="1.8" />
      <path d="M11 6.6L6 20M13 6.6L18 20M7.8 15c2.6 1.3 5.8 1.3 8.4 0" />
    </>
  ),
  // Flèche vers une porte : quitter
  leave: (
    <>
      <path d="M14 4h5v16h-5" />
      <path d="M4 12h10M10 8l4 4-4 4" />
    </>
  ),
  // Pointe de flèche : reprendre
  // Œil (voir la cité du rival)
  eye: (
    <>
      <path d="M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12z" />
      <circle cx="12" cy="12" r="3.2" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" />
    </>
  ),
  journal: <path d="M6 4h10l2 2v14H6zM9 9h6M9 12.5h6M9 16h4" />,
  resume: <path d="M8 5l10 7-10 7V5z" />,
  // Coffre ouvert : installer
  install: (
    <>
      <path d="M12 3v11M8 10l4 4 4-4" />
      <path d="M4 15v4h16v-4" />
    </>
  ),
};

export type UiIconName = keyof typeof PATHS;

export function UiIcon({ name, className = '' }: { name: UiIconName; className?: string }) {
  return (
    <svg className={`ui-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
