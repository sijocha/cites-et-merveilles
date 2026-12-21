// Banc d'essai (en dev : /banc.html) : l'écran de jeu dans un état donné, pour vérifier la mise en page sans jouer.
// Paramètres : age=1|2|3, fiche=<id de carte> (ouvre sa fiche sur la 1re carte prenable), intro=1 (fenêtre de début d'Âge),
// merveille=<id>, biome=<id>. Pas inclus dans la version publiée.
import { StrictMode, useEffect, useState } from 'react';
import { WonderReveal } from './components/WonderReveal';
import { createRoot } from 'react-dom/client';
import { GameScreen } from './App';
import { Lobby } from './components/Pregame';
import { CARDS } from './data/cards';
import { aiName } from './data/names';
import { beginAge, choosePrologue, createGame, emptyBag, isTakable, submitAction, takableSlots } from './engine/gameEngine';
import { getWonder } from './data/wonders';
import type { BiomeId, GameState } from './types/game';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import './styles.css';
import { startUiScale } from './ui/scale';

startUiScale();

localStorage.setItem('cm-tutorial-v05', '1');
const q = new URLSearchParams(location.search);

function initial(): GameState {
  let g = createGame([{ name: 'Toi', biome: (q.get('biome') as BiomeId) ?? undefined }, { name: aiName(Number(q.get('graine') ?? 7)), isAI: true }], Number(q.get('graine') ?? 7));
  g = choosePrologue(g, 0, q.get('merveille') ?? g.prologue[0].wonders[0], g.prologue[0].origins[0]);
  g = choosePrologue(g, 1, g.prologue[1].wonders[0], g.prologue[1].origins[0]);
  const age = Number(q.get('age') ?? 1);
  if (q.get('intro') && age === 1) return g;
  g = beginAge(g);
  // age=2 ou 3 : on vend les cartes de devant jusqu'à l'Âge voulu (pour voir sa disposition du marché).
  while (g.age < age && g.phase !== 'finished') {
    g = g.phase === 'ageIntro' ? beginAge(g) : submitAction(g, g.current, { slot: takableSlots(g)[0].id, action: 'sell' });
  }
  if (g.phase === 'ageIntro') g = beginAge(g);
  g = structuredClone(g);
  g.current = 0;
  if (q.get('etapes') || q.get('mamerveille')) {
    const m = g.players[0];
    if (q.get('mamerveille')) { m.wonderId = q.get('mamerveille')!; m.sites = getWonder(m.wonderId).steps.map(() => emptyBag()); }
    if (q.get('etapes')) m.doneSteps = q.get('etapes')!.split(',').map(Number);
  }
  if (q.get('rival')) {
    const r = g.players[1];
    if (q.get('rivalmerveille')) { r.wonderId = q.get('rivalmerveille')!; r.sites = getWonder(r.wonderId).steps.map(() => emptyBag()); }
    if (q.get('rivalbiome')) r.biome = q.get('rivalbiome') as BiomeId;
    r.doneSteps = q.get('rival')!.split(',').map(Number);
    r.built = CARDS.filter((_, i) => i % 4 === 1).slice(0, Number(q.get('cartes') ?? 14)).map((c) => c.id);
    r.symbols = ['rouage', 'astrolabe', 'rouage'];
    g.players[0].built = CARDS.filter((_, i) => i % 5 === 0).slice(0, 9).map((c) => c.id);
  }
  const fiche = q.get('fiche');
  if (fiche) {
    const card = CARDS.find((c) => c.id === fiche || c.name === fiche)!;
    const slot = g.market.find((s) => !s.taken && isTakable(g.market, s))!;
    slot.cardId = card.id;
    slot.faceUp = true;
    const me = g.players[0];
    me.coins = 12;
    if (card.symbol) me.symbols.push(card.symbol);
    if (q.get('reserve')) me.reserved = CARDS[0].id;
  }
  return g;
}

function Banc() {
  const [game, setGame] = useState(initial);
  // poser=<n° d'étape> : l'étape s'achève 1,2 s après l'ouverture (animation du bloc qui se pose).
  useEffect(() => {
    const n = q.get('poser');
    if (n === null) return;
    const t = setTimeout(() => setGame((g) => {
      const next = structuredClone(g);
      next.players[0].doneSteps = [...next.players[0].doneSteps, Number(n)];
      return next;
    }), 1200);
    return () => clearTimeout(t);
  }, []);
  if (q.get('inauguration')) {
    const p = structuredClone(game.players[0]);
    p.doneSteps = getWonder(p.wonderId).steps.map((_, i) => i);
    p.wonderDone = true;
    return <WonderReveal player={p} isMe first onClose={() => location.reload()} />;
  }
  return <GameScreen game={game} strategy="balanced" onChange={setGame} onQuit={() => location.reload()} initialVisit={q.get('rival') ? (q.get('vue') === 'moi' ? 0 : 1) : false} initialSelect={q.get('fiche') ? game.market.find((s) => !s.taken && isTakable(game.market, s))!.id : null} />;
}

// salon=<code> : le salon d'attente d'une partie en ligne (sans serveur).
const salon = q.get('salon');
createRoot(document.getElementById('root')!).render(
  <StrictMode>{salon ? <main className="app pregame"><Lobby code={salon} biome={(q.get('biome') as BiomeId) ?? undefined} onHome={() => location.reload()} /></main> : <Banc />}</StrictMode>,
);
