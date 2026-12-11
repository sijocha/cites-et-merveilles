// Application installable (PWA) et plein écran : service worker, invite d'installation Android, mode plein écran.
import { useEffect, useState } from 'react';

/** Enregistre le service worker (build seulement : en dev, il gênerait le rechargement à chaud). */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
      .then((reg) => {
        // Vérifie une nouvelle version à chaque retour sur le jeu.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(() => {});
  });
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// L'événement peut arriver avant le premier rendu : on le garde dès le chargement du module.
let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

/** Le jeu tourne-t-il comme application installée (icône d'écran d'accueil) ? */
export function isInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone / iPad (Safari ne propose ni invite d'installation ni plein écran). */
export function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** Invite d'installation d'Android / Chrome, quand le navigateur la propose. */
export function useInstallPrompt() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  const install = async () => {
    if (!deferred) return;
    const e = deferred;
    deferred = null;
    await e.prompt();
    await e.userChoice.catch(() => null);
    notify();
  };
  return { canInstall: deferred !== null, install };
}

/** Plein écran (Android, ordinateur). Indisponible sur iPhone : passer par « Sur l'écran d'accueil ». */
export function useFullscreen() {
  const supported = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const [active, setActive] = useState(() => supported && !!document.fullscreenElement);
  useEffect(() => {
    if (!supported) return;
    const on = () => setActive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, [supported]);

  const toggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      // En plein écran, Android accepte de bloquer l'orientation en paysage.
      const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      await orientation.lock?.('landscape').catch(() => {});
    } catch {
      /* refusé par le navigateur : on reste tel quel */
    }
  };
  return { supported, active, toggle };
}

/**
 * Retour sur le jeu : Android quitte le plein écran quand on change d'application. Si le jeu était en plein écran
 * au moment de partir, le premier toucher au retour le rétablit (le navigateur exige un geste de l'utilisateur).
 */
export function restoreFullscreenOnReturn() {
  if (typeof document === 'undefined' || !document.fullscreenEnabled) return;
  let wanted = false;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') wanted = !!document.fullscreenElement || wanted;
  });
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) wanted = false;
  });
  const retry = () => {
    if (!wanted || document.fullscreenElement || document.visibilityState !== 'visible') return;
    wanted = false;
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => {});
  };
  document.addEventListener('pointerdown', retry, true);
}
