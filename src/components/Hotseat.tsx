// À deux sur ce téléphone : on se le passe à chaque tour. Avant-partie : chaque joueur choisit à son tour
// son architecte et sa terre, puis son origine et sa merveille. En jeu, l'écran est toujours vu par le joueur
// dont c'est le tour (vue en miroir pour le second), et un rideau « Passe le téléphone » cache tout entre deux tours.
import { useMemo, useState } from 'react';
import { GameScreen } from '../App';
import { beginAge, choosePrologue, createGame, submitAction } from '../engine/gameEngine';
import { mirror } from '../engine/online';
import type { BiomeId, GameState, PlayerIndex, TurnAction } from '../types/game';
import { Pregame, biomeBackground, type Architect } from './Pregame';
import { TurnSummary } from './TurnSummary';

type Setup = { name: string; biome: BiomeId };

/** Rideau entre deux joueurs : rien de la partie n'est visible tant que le bon joueur n'a pas touché. */
function PassCurtain({ name, biome, last, onReady }: { name: string; biome: BiomeId; last?: GameState | null; onReady: () => void }) {
  const r = last?.lastReport;
  return (
    <main className="app hs-curtain" style={biomeBackground(biome)}>
      <div className="hs-box">
        <p className="hs-pass">Passe le téléphone à</p>
        <h2>{name}</h2>
        {r && last && (
          <div className="hs-last">
            <span className="tc-head">Le tour précédent</span>
            <TurnSummary entry={{ kind: 'turn', id: 0, age: last.age, name: last.players[r.player].name, isMe: false, report: r, text: '' }} />
          </div>
        )}
        <button className="primary" onClick={onReady}>C'est moi, je joue ›</button>
      </div>
    </main>
  );
}

export function Hotseat({ onHome }: { onHome: () => void }) {
  const [setups, setSetups] = useState<Setup[]>([]);
  const [game, setGame] = useState<GameState | null>(null);
  const [viewer, setViewer] = useState<PlayerIndex | null>(null);

  // Qui doit tenir le téléphone maintenant ?
  const holder: PlayerIndex = !game
    ? (setups.length as PlayerIndex)
    : game.phase === 'prologue'
      ? (game.prologue[0].chosen ? 1 : 0)
      : game.phase === 'play'
        ? game.current
        : (viewer ?? 0);
  const view = useMemo(() => (game && holder === 1 ? mirror(game) : game), [game, holder]);

  // 1. Architecte et terre, pour chacun.
  if (!game) {
    if (setups.length === 1 && viewer !== 1)
      return <PassCurtain name="l'autre architecte" biome={setups[0].biome} onReady={() => setViewer(1)} />;
    const seat = setups.length;
    return (
      <Pregame
        key={`terre-${seat}`}
        mode="local2"
        onStart={() => {}}
        onOnline={() => {}}
        onHome={onHome}
        local={{
          seatName: seat === 0 ? 'Premier architecte' : 'Second architecte',
          guest: seat === 1,
          onLand: (arch: Architect, biome: BiomeId) => {
            const next = [...setups, { name: arch.name, biome }];
            if (next.length < 2) {
              setSetups(next);
              setViewer(0);
              return;
            }
            const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
            setSetups(next);
            setGame(createGame([next[0], next[1]], seed));
            setViewer(1); // le second vient de jouer : le rideau s'affichera pour le premier
          },
        }}
      />
    );
  }

  // Rideau dès que le joueur qui doit jouer n'est pas celui qui tient le téléphone.
  const curtain = viewer !== holder && game.phase !== 'finished' && (
    <PassCurtain name={game.players[holder].name} biome={game.players[holder].biome} last={game.phase === 'play' ? view : null} onReady={() => setViewer(holder)} />
  );

  // 2. Origine puis merveille, pour chacun (sur la vue en miroir du second).
  if (game.phase === 'prologue') {
    if (curtain) return curtain;
    return (
      <Pregame
        key={`prologue-${holder}`}
        mode="local2"
        resume={{ code: '', game: view! }}
        onStart={() => {}}
        onOnline={() => {}}
        onHome={onHome}
        local={{
          seatName: game.players[holder].name,
          onPick: (origin, wonder) => setGame(choosePrologue(game, holder, wonder, origin)),
        }}
      />
    );
  }

  // 3. La partie : les coups sont joués pour le joueur qui tient le téléphone.
  const play = {
    send: async (a: TurnAction) => setGame(submitAction(game, holder, a)),
    begin: () => setGame(beginAge(game)),
  };
  // L'écran de jeu reste monté sous le rideau, pour garder le journal d'un tour à l'autre.
  return (
    <>
      <GameScreen game={view!} strategy="balanced" onChange={() => {}} onQuit={onHome} online={play} />
      {curtain}
    </>
  );
}
