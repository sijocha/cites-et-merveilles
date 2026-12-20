// Notifications de jeu (« à ton tour », parties en ligne) : le téléphone s'abonne aux notifications push
// (clé publique VAPID ci-dessous) et confie l'abonnement à l'arbitre pour chaque partie en ligne.
// L'arbitre prévient quand l'ami a rejoint, a joué, ouvre un nouvel Âge ou termine la partie.
// Le choix est gardé sur ce téléphone (« cm-notifs ») : on peut les couper dans les réglages.
import { savedGames, subscribeOnline } from './client';

const VAPID_PUBLIC = 'BNbCa4IIddHrwYBR4BPpMnGXxUK-RJ9ZLjs4V8HH5y_dHGJ4smAmtI17am2ooDXIhYVMHxPbBrQHs022zx1_cus';
const KEY = 'cm-notifs';

export type PushState = 'on' | 'off' | 'blocked' | 'unsupported';

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Activées seulement si le joueur l'a choisi ET que le navigateur les permet encore. */
export const pushState = (): PushState => {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && localStorage.getItem(KEY) === 'on' ? 'on' : 'off';
};
/** Le joueur n'a encore rien choisi : on peut lui proposer de les activer. */
export const pushUndecided = () => pushState() === 'off' && localStorage.getItem(KEY) === null;

const appKey = () => {
  const b = atob(VAPID_PUBLIC.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

async function subscription(): Promise<PushSubscriptionJSON> {
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey() }));
  return sub.toJSON();
}

/** Confie l'abonnement à l'arbitre pour une partie, si les notifications sont activées. */
export async function subscribeGame(code: string): Promise<void> {
  if (pushState() !== 'on') return;
  await subscribeOnline(code, await subscription());
}

/** Demande la permission, puis abonne ce téléphone à toutes ses parties en ligne en cours. */
export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return pushState();
  localStorage.setItem(KEY, 'on');
  const sub = await subscription();
  const games = savedGames().filter((g) => g.status !== 'finished');
  await Promise.allSettled(games.map((g) => subscribeOnline(g.code, sub)));
  return 'on';
}

/** Coupe les notifications : l'abonnement est résilié, l'arbitre l'oublie au prochain envoi. */
export async function disablePush(): Promise<PushState> {
  localStorage.setItem(KEY, 'off');
  if (pushSupported()) {
    const reg = await navigator.serviceWorker.getRegistration();
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
  }
  return pushState();
}
