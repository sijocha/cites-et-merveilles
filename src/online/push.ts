// Notifications « à ton tour » : le téléphone s'abonne aux notifications push (clé publique VAPID ci-dessous),
// et confie l'abonnement à l'arbitre pour cette partie. L'arbitre le prévient quand l'ami a joué.
import { subscribeOnline } from './client';

const VAPID_PUBLIC = 'BEEx53tpCLk0itHhcgawic-Mrc3OkheGYJ5NhTe6qYfx7_-146FSuz2NiglKed_WVyJmg_a0pH34z0PuWLpiloQ';

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const pushPermission = (): NotificationPermission | 'unsupported' => (pushSupported() ? Notification.permission : 'unsupported');

const key = () => {
  const b = atob(VAPID_PUBLIC.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

/** Abonne ce téléphone (en demandant la permission si `ask`) et confie l'abonnement à l'arbitre pour la partie. */
export async function enablePush(code: string, ask = true): Promise<boolean> {
  if (!pushSupported()) return false;
  if (Notification.permission === 'denied') return false;
  if (Notification.permission !== 'granted') {
    if (!ask) return false;
    if ((await Notification.requestPermission()) !== 'granted') return false;
  }
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }));
  await subscribeOnline(code, sub.toJSON());
  return true;
}
