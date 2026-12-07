// Interface mobile portrait (DOM). La scène PixiJS remplacera la zone des merveilles à l'étape suivante.
import { useEffect, useState } from 'react';
import { AI_STRATEGIES, chooseAction, type AIStrategy } from './ai/simpleAI';
import { getCard } from './data/cards';
import { BIOMES, BIOME_IDS } from './data/biomes';
import { getEvent } from './data/events';
import { beginAge, createGame, submitAction } from './engine/gameEngine';
import { ActionSheet } from './components/ActionSheet';
import { AgeTransition } from './components/AgeTransition';
import { EndGameModal } from './components/EndGameModal';
import { Market } from './components/Market';
import { MilitaryTrack, ScienceGrid } from './components/TelemetrySidebars';
import { Tutorial } from './components/Tutorial';
import { WonderTrack } from './components/WonderTrack';
import { actionLabel, COIN, fmtBag, RES_ICON, ROMAN } from './ui/labels';
import { RESOURCES, type BiomeId, type GameState, type TurnAction, type TurnReport } from './types/game';

const TUTORIAL_KEY = 'cm-tutorial-done';

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [strategy, setStrategy] = useState<AIStrategy>('balanced');

  const start = (biome: BiomeId | 'random') => {
    setStrategy(AI_STRATEGIES[Math.floor(Math.random() * AI_STRATEGIES.length)]);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    setGame(createGame([{ name: 'Toi' }, { name: 'IA', isAI: true }], seed, biome === 'random' ? {} : { biome }));
  };

  if (!game) return <Home onStart={start} />;
  return <GameScreen game={game} strategy={strategy} onChange={setGame} onQuit={() => setGame(null)} />;
}

function Home({ onStart }: { onStart: (b: BiomeId | 'random') => void }) {
  const [biome, setBiome] = useState<BiomeId | 'random'>('random');
  return (
    <main className="app home">
      <h1>Cités &amp; Merveilles</h1>
      <p className="pitch">Deux empires, un biome, une seule merveille possible. Bâtis-la la première, domine par la science, ou écrase ton rival.</p>
      <div className="biome-pick">
        <span>Biome de la partie</span>
        <button className={biome === 'random' ? 'on' : ''} onClick={() => setBiome('random')}>🎲 Au hasard</button>
        {BIOME_IDS.map((id) => (
          <button key={id} className={biome === id ? 'on' : ''} onClick={() => setBiome(id)} title={BIOMES[id].description}>
            {BIOMES[id].name}
          </button>
        ))}
      </div>
      <button className="primary big" onClick={() => onStart(biome)}>Nouvelle partie contre l'IA</button>
      <button className="link" onClick={() => localStorage.removeItem(TUTORIAL_KEY)}>Revoir le tutoriel à la prochaine partie</button>
    </main>
  );
}

function reportText(r: TurnReport, name: string): string {
  const card = r.action === 'reserve' && name !== 'Toi' ? 'une carte' : `« ${getCard(r.cardId).name} »`;
  const parts = [`${name} : ${card} ${actionLabel(r.action)}`];
  if (r.playedReservedId) parts.push(`« ${getCard(r.playedReservedId).name} » construite depuis la réserve`);
  if (r.sealed) parts.push(`${r.sealed} ressource(s) versée(s) dans la merveille`);
  if (r.newSegments) parts.push(`🏛️ ${r.newSegments} segment(s) achevé(s) !`);
  if (r.sabotage) parts.push('💥 sabotage de la merveille adverse');
  return parts.join(' · ');
}

function GameScreen({ game, strategy, onChange, onQuit }: { game: GameState; strategy: AIStrategy; onChange: (g: GameState) => void; onQuit: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [journal, setJournal] = useState<string[]>([]);
  const [tutorial, setTutorial] = useState(() => !localStorage.getItem(TUTORIAL_KEY));
  const me = game.players[0];
  const ai = game.players[1];
  const myTurn = !game.finished && !game.awaitingAge && game.current === 0;

  const record = (g: GameState) => {
    const r = g.lastReport;
    if (r) setJournal((j) => [reportText(r, g.players[r.player].name), ...j].slice(0, 6));
  };

  // L'IA joue après un court délai pour qu'on voie ce qu'elle fait.
  useEffect(() => {
    if (game.finished || game.awaitingAge || game.current !== 1 || tutorial) return;
    const t = setTimeout(() => {
      const next = submitAction(game, 1, chooseAction(game, 1, strategy));
      record(next);
      onChange(next);
    }, 900);
    return () => clearTimeout(t);
  }, [game, strategy, tutorial]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = (action: TurnAction) => {
    const next = submitAction(game, 0, action);
    setSelected(null);
    record(next);
    onChange(next);
  };

  const income = myTurn ? game.incomeThisTurn : null;
  const myPicksLeft = game.order.slice(game.pick).filter((p) => p === 0).length;

  return (
    <main className="app game">
      <header className="top">
        <div className="topbar">
          <button className="link" onClick={onQuit}>✕ Quitter</button>
          <span>Âge {ROMAN[game.age]} · {getEvent(game.eventId).name}</span>
          <span>{myPicksLeft} tour(s) dans l'Âge</span>
        </div>
        <WonderTrack wonderId={game.wonderId} player={ai} label="Empire rival (IA)" rivalUnique={me.uniqueWonder} highlight={game.current === 1} />
        <WonderTrack wonderId={game.wonderId} player={me} label="Ton empire" rivalUnique={ai.uniqueWonder} highlight={game.current === 0} />
        {game.graceTurnsLeft !== null && <div className="grace">⏳ Merveille achevée : encore {game.graceTurnsLeft} tour(s) avant le décompte</div>}
      </header>

      <MilitaryTrack me={me} ai={ai} />

      <section className="mid">
        <div className={`turn-banner ${myTurn ? 'me' : 'ai'}`}>
          {game.finished ? 'Partie terminée' : myTurn ? 'À toi : touche une carte du bas d’une colonne' : "L'IA réfléchit…"}
        </div>
        {income && (income.coins > 0 || Object.keys(income.resources).length > 0) && (
          <div className="income">Production de ton tour : +{income.coins} {COIN} {fmtBag(income.resources)}</div>
        )}
        <Market game={game} me={me} myTurn={myTurn} selected={selected} onSelect={setSelected} />
        <ul className="journal">
          {journal.map((line, i) => (
            <li key={i} className={i === 0 ? 'latest' : ''}>{line}</li>
          ))}
        </ul>
      </section>

      <ScienceGrid me={me} ai={ai} />

      <section className="dock">
        <div className="wallet">
          <span className="coins">{me.coins} {COIN}</span>
          {RESOURCES.map((r) => (
            <span key={r}>{RES_ICON[r]} {me.reserve[r]}</span>
          ))}
          <span>⚔️ {me.force}</span>
        </div>
        <div className="wallet rival">
          IA : {ai.coins} {COIN} · ⚔️ {ai.force} · réserve {ai.reserved ? '1 carte cachée' : 'vide'}
        </div>
        {me.reserved && <div className="reserved">🂠 Ta réserve secrète : {getCard(me.reserved).name}</div>}
      </section>

      {selected !== null && myTurn && game.market[selected]?.[0] && (
        <ActionSheet key={`${game.turn}-${selected}`} game={game} p={0} column={selected} onPlay={play} onClose={() => setSelected(null)} />
      )}
      {game.awaitingAge && !game.finished && !tutorial && <AgeTransition game={game} onStart={() => onChange(beginAge(game))} />}
      {tutorial && (
        <Tutorial
          onDone={() => {
            localStorage.setItem(TUTORIAL_KEY, '1');
            setTutorial(false);
          }}
        />
      )}
      {game.finished && game.result && <EndGameModal game={game} onRestart={onQuit} />}
    </main>
  );
}
