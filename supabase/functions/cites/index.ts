// Fonction Supabase « cites » : l'arbitre des parties en ligne de Cités & Merveilles.
// Chaque coup passe par ici : le moteur du jeu (engine.js, empaqueté depuis src/engine) le vérifie et l'applique.
// L'état complet (avec la graine, les cartes cachées, les réserves) reste dans cm_secrets, que seul ce serveur lit.
// cm_games ne garde que la vue publique, lisible par tous et diffusée en temps réel aux deux joueurs.
// Pas de compte : chaque joueur garde un jeton secret sur son téléphone ; on n'en stocke que l'empreinte.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { beginAge, BIOME_IDS, choosePrologue, CODE_ALPHABET, createGame, redact, submitAction, validateAction } from './engine.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

// Notifications « à ton tour » : clé VAPID privée dans les secrets de la fonction (VAPID_PRIVATE_KEY).
const VAPID_PUBLIC = 'BEEx53tpCLk0itHhcgawic-Mrc3OkheGYJ5NhTe6qYfx7_-146FSuz2NiglKed_WVyJmg_a0pH34z0PuWLpiloQ';
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY');
// Chargé à la demande : si la bibliothèque manque, seules les notifications tombent, jamais la partie.
let webpush: any = null;
async function pusher() {
  if (!webpush) {
    webpush = (await import('npm:web-push@3.6.7')).default;
    webpush.setVapidDetails('https://sijocha.github.io/cites-et-merveilles/', VAPID_PUBLIC, VAPID_PRIVATE);
  }
  return webpush;
}

/** Prévient un joueur (s'il s'est abonné) ; un abonnement expiré est oublié. Ne bloque jamais le coup. */
async function notify(code: string, push: Record<string, unknown> | null, seat: number, body: string) {
  const sub = push?.[seat];
  if (!VAPID_PRIVATE || !sub) return;
  try {
    await (await pusher()).sendNotification(sub as any, JSON.stringify({ title: 'Cités & Merveilles', body, code }), { TTL: 86400 });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      const next = { ...(push ?? {}) };
      delete next[seat];
      await db.from('cm_secrets').update({ push: next }).eq('code', code);
    }
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class Refus extends Error {}

const hash = async (token: string) => {
  if (typeof token !== 'string' || token.length < 16 || token.length > 100) throw new Refus('Jeton invalide');
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
};
const cleanName = (n: unknown) => (typeof n === 'string' ? n.trim().slice(0, 18) : '') || 'Architecte';
const cleanBiome = (b: unknown) => (BIOME_IDS.includes(b) ? b : undefined);
const newCode = () => {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return [...r].map((x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join('');
};
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const statusOf = (state: any) => (state.phase === 'prologue' ? 'prologue' : state.phase === 'finished' ? 'finished' : 'playing');

async function load(code: string) {
  const { data: g } = await db.from('cm_games').select('*').eq('code', code).maybeSingle();
  const { data: s } = await db.from('cm_secrets').select('*').eq('code', code).maybeSingle();
  if (!g || !s) throw new Refus('Partie introuvable');
  return { g, s };
}
async function seatOf(s: any, token: string) {
  const h = await hash(token);
  const seat = (s.tokens as string[]).indexOf(h);
  if (seat < 0) throw new Refus("Tu ne joues pas dans cette partie");
  return seat as 0 | 1;
}
/** Enregistre le nouvel état si personne n'a joué entre-temps (version attendue). */
async function save(code: string, version: number, state: any, extra: Record<string, unknown> = {}) {
  const { data, error } = await db
    .from('cm_games')
    .update({ version: version + 1, status: statusOf(state), public_state: redact(state, null), updated_at: new Date().toISOString(), ...extra })
    .eq('code', code)
    .eq('version', version)
    .select('code');
  if (error) throw error;
  if (!data?.length) throw new Refus('La partie a changé entre-temps : réessaie');
  await db.from('cm_secrets').update({ state }).eq('code', code);
  return version + 1;
}
const view = (state: any, seat: 0 | 1, version: number, status: string) => ({ seat, version, status, state: redact(state, seat) });

async function handle(body: any) {
  const op = body?.op;
  if (op === 'create') {
    const h = await hash(body.token);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const host = { name: cleanName(body.name), biome: cleanBiome(body.biome) };
      const { error } = await db.from('cm_games').insert({ code, status: 'waiting', host_name: host.name });
      if (error) continue; // code déjà pris : on en tire un autre
      await db.from('cm_secrets').insert({ code, tokens: [h], host_setup: host });
      return { code, seat: 0, version: 0, status: 'waiting', state: null };
    }
    throw new Refus('Impossible de créer la partie, réessaie');
  }

  const code = typeof body?.code === 'string' ? body.code.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
  const { g, s } = await load(code);

  if (op === 'join') {
    const h = await hash(body.token);
    const known = (s.tokens as string[]).indexOf(h);
    if (known >= 0) return s.state ? view(s.state, known as 0 | 1, g.version, g.status) : { code, seat: known, version: g.version, status: g.status, state: null };
    if (g.status !== 'waiting') throw new Refus('Cette partie a déjà ses deux joueurs');
    const guest = { name: cleanName(body.name), biome: cleanBiome(body.biome) };
    const state = createGame([s.host_setup, guest], newSeed());
    const version = await save(code, g.version, state, { guest_name: guest.name });
    await db.from('cm_secrets').update({ tokens: [...s.tokens, h] }).eq('code', code);
    await notify(code, s.push, 0, `${guest.name} a rejoint ta partie : choisis ton origine et ta merveille !`);
    return view(state, 1, version, 'prologue');
  }

  const seat = await seatOf(s, body.token);
  if (op === 'state') return s.state ? view(s.state, seat, g.version, g.status) : { code, seat, version: g.version, status: g.status, state: null };
  if (op === 'subscribe') {
    const sub = body.sub;
    if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint)) throw new Refus('Abonnement invalide');
    await db.from('cm_secrets').update({ push: { ...(s.push ?? {}), [seat]: sub } }).eq('code', code);
    return s.state ? view(s.state, seat, g.version, g.status) : { code, seat, version: g.version, status: g.status, state: null };
  }
  if (!s.state) throw new Refus("Ton rival n'est pas encore arrivé");

  let next;
  if (op === 'prologue') {
    next = choosePrologue(s.state, seat, body.wonder, body.origin);
  } else if (op === 'begin') {
    next = beginAge(s.state);
    if (next === s.state) return view(s.state, seat, g.version, g.status);
  } else if (op === 'act') {
    if (s.state.phase !== 'play' || s.state.current !== seat) throw new Refus("Ce n'est pas ton tour");
    const err = validateAction(s.state, seat, body.action);
    if (err) throw new Refus(err);
    next = submitAction(s.state, seat, body.action);
  } else {
    throw new Refus('Opération inconnue');
  }
  const version = await save(code, g.version, next);
  // Prévenir l'autre joueur quand la main lui revient (ou que la partie se termine).
  const otherSeat = seat === 0 ? 1 : 0;
  const me = next.players[seat].name;
  if (next.phase === 'finished') await notify(code, s.push, otherSeat, `La partie contre ${me} est terminée : viens voir le décompte !`);
  else if (next.phase === 'play' && next.current === otherSeat && s.state.current !== otherSeat) await notify(code, s.push, otherSeat, `${me} a joué : à toi !`);
  else if (next.phase === 'ageIntro' && s.state.phase !== 'ageIntro') await notify(code, s.push, otherSeat, `Un nouvel Âge commence contre ${me}.`);
  return view(next, seat, version, statusOf(next));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST seulement' }, 405);
  try {
    return json(await handle(await req.json()));
  } catch (e) {
    if (e instanceof Refus) return json({ error: e.message }, 400);
    const msg = e instanceof Error ? e.message : String(e);
    // Les erreurs du moteur (« Merveille non proposée »…) sont des refus de coup, pas des pannes.
    return json({ error: msg }, /^[A-ZÀ-Ü]/.test(msg) && !/fetch|network/i.test(msg) ? 400 : 500);
  }
});
