// Client des parties en ligne : appels à la fonction Supabase « cites » (l'arbitre) et écoute en temps réel
// de la vue publique de la partie. Le jeton du joueur ne quitte jamais son téléphone, sauf vers l'arbitre.
import type { SupabaseClient } from '@supabase/supabase-js';
import { mirror } from '../engine/online';
import type { BiomeId, GameState, PlayerIndex, TurnAction } from '../types/game';

// Projet Supabase « somme-toute » (partagé) : URL et clé publiable, faites pour être dans le code du navigateur.
const URL = 'https://veldrmvackjqcwqfxlif.supabase.co';
const KEY = 'sb_publishable_9_yaHYN_EhOCNmy6fYA6jA_8LCMISRA';
// Le client Supabase (lourd) n'est chargé qu'à la première écoute d'une partie en ligne : le jeu solo s'en passe.
let supabase: Promise<SupabaseClient> | null = null;
const realtime = () =>
  (supabase ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(URL, KEY, { auth: { persistSession: false } })));

export type OnlineStatus = 'waiting' | 'prologue' | 'playing' | 'finished';
export interface OnlineView {
  code: string;
  seat: PlayerIndex;
  version: number;
  status: OnlineStatus;
  /** La partie vue depuis ce téléphone : toujours en miroir, le joueur de ce téléphone est le joueur 0. */
  state: GameState | null;
}
export interface SavedGame {
  code: string;
  seat: PlayerIndex;
  token: string;
  rival?: string;
  status?: OnlineStatus;
  updated: number;
}

const GAMES_KEY = 'cm-parties';
const TOKEN_KEY = 'cm-jeton';

/** Un jeton par téléphone : il prouve à l'arbitre que tu es bien ce joueur. */
export const myToken = (): string => {
  let t = localStorage.getItem(TOKEN_KEY);
  if (!t) {
    t = crypto.randomUUID() + crypto.randomUUID();
    localStorage.setItem(TOKEN_KEY, t);
  }
  return t;
};

export const savedGames = (): SavedGame[] => {
  try {
    return JSON.parse(localStorage.getItem(GAMES_KEY) ?? '[]');
  } catch {
    return [];
  }
};
const remember = (g: Omit<SavedGame, 'token' | 'updated'>) => {
  const list = savedGames().filter((x) => x.code !== g.code);
  list.unshift({ ...g, token: myToken(), updated: Date.now() });
  localStorage.setItem(GAMES_KEY, JSON.stringify(list.slice(0, 20)));
};
export const forget = (code: string) => localStorage.setItem(GAMES_KEY, JSON.stringify(savedGames().filter((x) => x.code !== code)));

async function call(body: Record<string, unknown>): Promise<OnlineView> {
  const res = await fetch(`${URL}/functions/v1/cites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ ...body, token: myToken() }),
  }).catch(() => {
    throw new Error('Pas de connexion au serveur');
  });
  const data = await res.json().catch(() => ({ error: `Erreur ${res.status}` }));
  if (!res.ok || data.error) throw new Error(data.error ?? `Erreur ${res.status}`);
  const code = data.code ?? body.code;
  const state: GameState | null = data.state ? (data.seat === 1 ? mirror(data.state) : data.state) : null;
  const view: OnlineView = { code, seat: data.seat, version: data.version, status: data.status, state };
  if (state) remember({ code, seat: view.seat, rival: state.players[1].name, status: view.status });
  else remember({ code, seat: view.seat, status: view.status });
  return view;
}

export const createOnline = (name: string, biome: BiomeId) => call({ op: 'create', name, biome });
export const joinOnline = (code: string, name: string, biome: BiomeId) => call({ op: 'join', code, name, biome });
export const fetchOnline = (code: string) => call({ op: 'state', code });
export const choosePrologueOnline = (code: string, origin: string, wonder: string) => call({ op: 'prologue', code, origin, wonder });
export const beginAgeOnline = (code: string) => call({ op: 'begin', code });
export const actOnline = (code: string, action: TurnAction) => call({ op: 'act', code, action });
export const subscribeOnline = (code: string, sub: PushSubscriptionJSON) => call({ op: 'subscribe', code, sub });

/** Prévient à chaque changement de la partie (coup de l'adversaire, arrivée d'un joueur). */
export const watchOnline = (code: string, onChange: (version: number) => void): (() => void) => {
  let stop = false;
  let unsubscribe = () => {};
  void realtime().then((client) => {
    if (stop) return;
    const channel = client
      .channel(`cm-${code}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'cm_games', filter: `code=eq.${code}` }, (p) =>
        onChange((p.new as { version: number }).version),
      )
      .subscribe();
    unsubscribe = () => void client.removeChannel(channel);
  });
  return () => {
    stop = true;
    unsubscribe();
  };
};

/** Lien d'invitation : ouvre le jeu directement sur « Rejoindre » avec le code. */
export const inviteLink = (code: string) => `${location.origin}${location.pathname}?partie=${code}`;
