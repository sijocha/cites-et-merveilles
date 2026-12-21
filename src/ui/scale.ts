// Échelle de l'interface (21/12, choix de JONATHAN) : tout le jeu s'affiche comme avec le zoom du navigateur
// à 75 % sur son téléphone. Plutôt qu'un réglage, l'échelle se calcule : la page se met en page comme sur un
// écran d'au moins REF_H × REF_W points CSS (sa capture à 75 % : 1232 × 566), en réduisant tout avec `zoom`
// CSS sur <html>. Jamais plus grand qu'en vrai (zoom ≤ 1), jamais sous MIN.
// --k = 1 / zoom : les marges de sécurité (coins arrondis, encoche) restent en points d'écran réels.
const REF_W = 1232;
const REF_H = 566;
const MIN = 0.6;

export function uiZoom(w = window.innerWidth, h = window.innerHeight): number {
  return Math.max(MIN, Math.min(1, w / REF_W, h / REF_H));
}

function apply() {
  const z = Math.round(uiZoom() * 1000) / 1000;
  const root = document.documentElement;
  root.style.zoom = z === 1 ? '' : String(z);
  root.style.setProperty('--k', String(1 / z));
}

export function startUiScale() {
  apply();
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
}
