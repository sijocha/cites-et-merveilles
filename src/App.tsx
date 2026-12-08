// Interface mobile portrait (DOM). La scène PixiJS remplacera la merveille dessinée en blocs à l'étape suivante.
import { useEffect, useState } from 'react';
import { AI_STRATEGIES, AI_STRATEGY_LABEL, chooseAction, type AIStrategy } from './ai/simpleAI';
import { BIOMES } from './data/biomes';
import { getCard } from './data/cards';
import { getEvent } from './data/events';
import { getWonder } from './data/wonders';
import { autoPlace, availableSteps, awaitingSacrifice, bagTotal, beginAge, choosePrologue, createGame, isUnlocked, stockCap, submitAction, suggestedStep } from './engine/gameEngine';
import { getDiscovery } from './data/discoveries';
import { DiscoveriesModal } from './components/Discoveries';
import { RULES } from './engine/rules';
import { ActionSheet } from './components/ActionSheet';
import { AgeTransition } from './components/AgeTransition';
import { EndGameModal } from './components/EndGameModal';
import { Market } from './components/Market';
import { Prologue } from './components/Prologue';
import { RivalCity } from './components/RivalCity';
import { MilitaryTrack, ScienceGrid } from './components/TelemetrySidebars';
import { Tutorial } from './components/Tutorial';
import { WonderView } from './components/WonderView';
import { WonderReveal } from './components/WonderReveal';
import { actionLabel, COIN, describeCard, fmtBag, RES_ICON, RES_LABEL, ROMAN } from './ui/labels';
import { RESOURCES, type GameState, type TurnAction, type TurnReport } from './types/game';

const TUTORIAL_KEY = 'cm-tutorial-v05';

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [strategy, setStrategy] = useState<AIStrategy>('balanced');

  const start = () => {
    setStrategy(AI_STRATEGIES[Math.floor(Math.random() * AI_STRATEGIES.length)]);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    let g = createGame([{ name: 'Toi' }, { name: 'Rival', isAI: true }], seed);
    const ai = g.prologue[1];
    g = choosePrologue(g, 1, ai.wonders[seed % 2], ai.origins[(seed >> 1) % 2]);
    setGame(g);
  };

  if (!game) return <Home onStart={start} />;
  if (game.phase === 'prologue') {
    return <Prologue game={game} onChoose={(w, o) => setGame(choosePrologue(game, 0, w, o))} />;
  }
  return <GameScreen game={game} strategy={strategy} onChange={setGame} onQuit={() => setGame(null)} />;
}

function Home({ onStart }: { onStart: () => void }) {
  return (
    <main className="app home">
      <div className="home-sky" aria-hidden />
      <h1>Cités &amp; Merveilles</h1>
      <p className="pitch">
        Architecte d'un jeune empire, bâtis ta merveille bloc par bloc avant ton rival. Ou écrase-le par la science, ou par les armes.
      </p>
      <button className="primary big" onClick={onStart}>Nouvelle partie contre l'IA</button>
      <button className="link" onClick={() => localStorage.removeItem(TUTORIAL_KEY)}>Revoir le tutoriel à la prochaine partie</button>
      <small className="version">Règles v0.5</small>
    </main>
  );
}

function reportText(r: TurnReport, name: string, isMe: boolean): string {
  const card = r.action === 'reserve' && !isMe ? 'une carte' : `« ${getCard(r.cardId).name} »`;
  const parts = [`${name} : ${card} ${actionLabel(r.action)}`];
  if (r.bought) parts.push(`achète 1 ${RES_ICON[r.bought]}`);
  if (r.playedReservedId) parts.push(`construit « ${getCard(r.playedReservedId).name} » depuis la réserve`);
  if (r.soldReserved) parts.push('vend sa réserve');
  if (r.placed) parts.push(`pose ${r.placed} matériau(x) sur le chantier`);
  if (r.newSteps) parts.push(`🏛️ ${r.newSteps} étape(s) achevée(s) !`);
  if (r.discovery) parts.push(`💡 découverte : ${getDiscovery(r.discovery).name}`);
  if (r.loot) parts.push(`⚔️ l'armée fait perdre ${r.loot} pièce(s)`);
  if (r.raid) parts.push(`🔥 raid : ${r.raid.destroyed} ${RES_ICON[r.raid.target]} détruit(s)`);
  if (r.sabotage) parts.push('💥 sabote le chantier adverse');
  return parts.join(' · ');
}

function GameScreen({ game, strategy, onChange, onQuit }: { game: GameState; strategy: AIStrategy; onChange: (g: GameState) => void; onQuit: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [journal, setJournal] = useState<string[]>([]);
  const [visit, setVisit] = useState(false);
  const [science, setScience] = useState(false);
  const [focusPick, setFocus] = useState<number | null>(null);
  const [aiPick, setAiPick] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [tutorial, setTutorial] = useState(() => !localStorage.getItem(TUTORIAL_KEY));
  const me = game.players[0];
  const ai = game.players[1];
  const playing = game.phase === 'play';
  const myTurn = playing && game.current === 0;

  const record = (g: GameState) => {
    const r = g.lastReport;
    if (!r) return;
    const text = reportText(r, g.players[r.player].name, r.player === 0);
    setJournal((j) => [text, ...j].slice(0, 5));
    if (r.player === 1) setToast(text);
  };

  // L'IA désigne d'abord sa carte, puis joue : on voit ce qu'elle prend et ce qu'elle en fait.
  useEffect(() => {
    if (!playing || game.current !== 1 || tutorial || visit || science) return;
    const action = chooseAction(game, 1, strategy);
    const t1 = setTimeout(() => setAiPick(action.slot), 700);
    const t2 = setTimeout(() => {
      setAiPick(null);
      const next = submitAction(game, 1, action);
      record(next);
      onChange(next);
    }, 1900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [game, strategy, tutorial, visit, science]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dernière pierre : un bandeau annonce l'inauguration. Le jour où la merveille s'illumine, la partie s'achève.
  useEffect(() => {
    if (game.players[0].wonderDone && game.phase !== 'finished')
      setToast(`Dernière pierre posée ! ${getWonder(game.players[0].wonderId).name} sera inaugurée dans ${RULES.graceTurnsPerPlayer} tours.`);
  }, [game.players[0].wonderDone]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (game.phase === 'finished' && game.result?.kind === 'points' && game.players.some((p) => p.wonderDone)) setReveal(true);
  }, [game.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const play = (action: TurnAction) => {
    const next = submitAction(game, 0, action);
    setSelected(null);
    record(next);
    onChange(next);
  };

  const income = myTurn ? game.incomeThisTurn : null;
  const myPicksLeft = game.order.slice(game.pick).filter((p) => p === 0).length;
  const wonder = getWonder(me.wonderId);
  const open = availableSteps(me);
  const waiting = awaitingSacrifice(game, me);
  const focus = focusPick !== null && open.includes(focusPick) ? focusPick : suggestedStep(game, me);
  const canPlace = focus === null ? 0 : bagTotal(autoPlace(me, focus));
  const cap = stockCap(game, me);

  return (
    <main className="app game">
      <header className="top">
        <div className="topbar">
          <button className="link" onClick={onQuit}>✕</button>
          <span>Âge {ROMAN[game.age]} · {game.layoutName}</span>
          <span title={getEvent(game.eventId).description}>✨ {getEvent(game.eventId).name}</span>
          <span>{myPicksLeft} tour(s)</span>
        </div>
        <button className="rival-strip" onClick={() => setVisit(true)}>
          <span className="who">{ai.name} <small>({AI_STRATEGY_LABEL[strategy]})</small></span>
          <span>{BIOMES[ai.biome].name}</span>
          <span className="mini-tower">
            {getWonder(ai.wonderId).steps.map((_, i) => (
              <i key={i} className={i < ai.doneSteps.length ? 'on' : ''} />
            ))}
          </span>
          <span>⚔️{ai.force}</span>
          <span>{ai.coins}{COIN}</span>
          <span className="visit">Voir sa cité ›</span>
        </button>
      </header>

      <MilitaryTrack me={me} ai={ai} />

      <section className="mid">
        <div className="my-wonder">
          <div className="wonder-title">
            <strong>{wonder.name}</strong>
            <span>{me.doneSteps.length}/{wonder.steps.length} étapes</span>
          </div>
          <WonderView player={me} focus={focus} waiting={waiting} onFocus={setFocus} />
          {game.graceTurnsLeft !== null && game.phase !== 'finished' && (
            <div className="grace">
              🕯️ {me.firstWonder ? `Préparatifs de l'inauguration de ${wonder.name}` : `${ai.name} prépare l'inauguration de sa merveille`} :
              encore {game.graceTurnsLeft} tour(s) avant que la merveille ne s'illumine
            </div>
          )}
        </div>

        <div className={`turn-banner ${myTurn ? 'me' : 'ai'}`}>
          {game.phase === 'finished'
            ? 'Partie terminée'
            : myTurn
              ? 'À toi : touche une carte à bord doré'
              : `${ai.name} réfléchit…`}
        </div>
        {income && (
          <div className="income">
            Ce tour : +{income.coins} {COIN} {fmtBag(income.resources)}
            {canPlace > 0 && <> · tu peux poser {canPlace} matériau(x) sur le chantier visé</>}
          </div>
        )}
        <Market game={game} me={me} myTurn={myTurn} selected={selected} aiPick={aiPick} onSelect={setSelected} />
        <ul className="journal">
          {journal.map((line, i) => (
            <li key={i} className={i === 0 ? 'latest' : ''}>{line}</li>
          ))}
        </ul>
      </section>

      <ScienceGrid me={me} ai={ai} onOpen={() => setScience(true)} />

      <section className="dock">
        <div className="dock-row">
          <div className="purse" title="Ta bourse">
            <span className="purse-n">{me.coins}</span>
            <span>{COIN} bourse</span>
          </div>
          <div className="stock" title="Ton stock de matériaux">
            {RESOURCES.map((r) => (
              <span key={r} className={`res ${r} ${isUnlocked(game, r) ? '' : 'locked'}`} title={isUnlocked(game, r) ? RES_LABEL[r] : `${RES_LABEL[r]} : Âge ${ROMAN[RULES.unlockAge[r]]}`}>
                <span className="res-icon">{RES_ICON[r]}</span>
                <b>{isUnlocked(game, r) ? me.stock[r] : '🔒'}</b>
              </span>
            ))}
            <small className="cap">{bagTotal(me.stock)}/{cap}</small>
          </div>
        </div>
        <div className="dock-row small">
          <span className="biome-tag" title={BIOMES[me.biome].description}>🌍 {BIOMES[me.biome].name} : {BIOMES[me.biome].description}</span>
        </div>
        {me.reserved && (
          <div className="reserved">🂠 Ta réserve : <b>{getCard(me.reserved).name}</b> · {describeCard(me.reserved)}</div>
        )}
      </section>

      {selected !== null && myTurn && (
        <ActionSheet key={`${game.turn}-${selected}`} game={game} p={0} slot={selected} focus={focus} onPlay={play} onClose={() => setSelected(null)} />
      )}
      {toast && <div className="ai-toast" onClick={() => setToast(null)}>{toast}</div>}
      {reveal && <WonderReveal player={me.wonderDone ? me : ai} isMe={me.wonderDone} first={(me.wonderDone ? me : ai).firstWonder} onClose={() => setReveal(false)} />}
      {science && <DiscoveriesModal game={game} onClose={() => setScience(false)} />}
      {visit && <RivalCity player={ai} onClose={() => setVisit(false)} />}
      {game.phase === 'ageIntro' && !tutorial && <AgeTransition game={game} onStart={() => onChange(beginAge(game))} />}
      {tutorial && (
        <Tutorial
          onDone={() => {
            localStorage.setItem(TUTORIAL_KEY, '1');
            setTutorial(false);
          }}
        />
      )}
      {game.phase === 'finished' && game.result && !reveal && <EndGameModal game={game} onRestart={onQuit} />}
    </main>
  );
}
