// Interface provisoire (DOM) pour jouer contre l'IA : la scène PixiJS viendra à l'étape 6.
import { useState } from 'react';
import { chooseAction, type AIStrategy } from './ai/simpleAI';
import { getCard } from './data/cards';
import { BIOMES, BIOME_IDS } from './data/biomes';
import { getWonder, wondersForBiome } from './data/wonders';
import { canAfford, cardCost, computeScore, createGame, distinctSymbols, submitAction, validateAction } from './engine/gameEngine';
import { RULES } from './engine/rules';
import { RESOURCES, SCIENCE_SYMBOLS, type BiomeId, type CardAction, type GameState, type PlayerState, type ResourceBag } from './types/game';

const RES_LABEL: Record<string, string> = { bois: 'Bois', metal: 'Métal', pierre: 'Pierre', bloc: 'Bloc' };
const FAMILY_CLASS: Record<string, string> = { INFRASTRUCTURE: 'infra', MILITARY: 'mil', SCIENTIFIC: 'sci', PRESTIGE: 'pre' };
const SYMBOL_ICON: Record<string, string> = { rouage: '⚙', astrolabe: '✶', alambic: '⚗', parchemin: '✎', balance: '⚖' };

const fmtBag = (bag: Partial<ResourceBag>) =>
  RESOURCES.filter((r) => (bag[r] ?? 0) > 0).map((r) => `${bag[r]} ${RES_LABEL[r]}`).join(', ');

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [aiStrategy] = useState<AIStrategy>(() => (['wonder', 'military', 'science', 'balanced'] as const)[Math.floor(Math.random() * 4)]);

  if (!game) return <BiomeSelector onStart={(biome) => {
    const aiBiome = BIOME_IDS.filter((b) => b !== biome)[Math.floor(Math.random() * 3)];
    setGame(createGame([{ name: 'Toi', biome }, { name: 'IA', biome: aiBiome, isAI: true }], Date.now() >>> 0));
  }} />;

  return <GameScreen game={game} aiStrategy={aiStrategy} onChange={setGame} onRestart={() => setGame(null)} />;
}

function BiomeSelector({ onStart }: { onStart: (b: BiomeId) => void }) {
  return (
    <main className="app selector">
      <h1>Cités &amp; Merveilles</h1>
      <p>Choisis ton biome</p>
      {BIOME_IDS.map((id) => (
        <button key={id} className="biome" onClick={() => onStart(id)}>
          <strong>{BIOMES[id].name}</strong>
          <span>{BIOMES[id].description}</span>
          <em>{wondersForBiome(id)[0]?.name}</em>
        </button>
      ))}
    </main>
  );
}

function WonderView({ player, label }: { player: PlayerState; label: string }) {
  const wonder = getWonder(player.wonderId);
  return (
    <div className="wonder">
      <div className="wonder-title">{label} · {wonder.name}</div>
      <div className="segments">
        {wonder.segments.map((seg, i) => {
          const state = i < player.segments ? 'built' : i === player.segments ? 'progress' : 'empty';
          return (
            <div key={i} className={`segment ${state}`} title={`${seg.total} ressources dont ${seg.blocs} Blocs · ${seg.pv} PV`}>
              {seg.pv} PV
            </div>
          );
        })}
      </div>
      <div className="gauge">Jauge {player.gauge.total}/40 · Blocs {player.gauge.bloc}/21</div>
    </div>
  );
}

function GameScreen({ game, aiStrategy, onChange, onRestart }: { game: GameState; aiStrategy: AIStrategy; onChange: (g: GameState) => void; onRestart: () => void }) {
  const [sealAll, setSealAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const me = game.players[0];
  const ai = game.players[1];

  const play = (cardId: string, action: CardAction) => {
    const seal = sealAll ? { ...me.reserve } : undefined;
    const attempt = { cardId, action, seal };
    // Sceller « tout » se fait après le paiement : on garde ce qu'il faut pour la carte jouée.
    if (seal && (action === 'build' || action === 'playReserved')) {
      const card = getCard(action === 'playReserved' && me.reserved ? me.reserved : cardId);
      for (const r of RESOURCES) seal[r] = Math.max(0, seal[r] - (card.resourceCost[r] ?? 0));
    }
    if (seal && action === 'recycleBloc') seal.bloc += RULES.recycleBloc;
    const err = validateAction(game, 0, attempt);
    if (err) return setError(err);
    setError(null);
    let next = submitAction(game, 0, attempt);
    next = submitAction(next, 1, chooseAction(next, 1, aiStrategy));
    onChange(next);
  };

  return (
    <main className="app game">
      <header className="top">
        <div className="turn">Âge {game.age} · Tour {game.turnInAge}/8{game.graceTurnsLeft !== null ? ` · Grâce ${game.graceTurnsLeft}` : ''}</div>
        <WonderView player={ai} label="IA" />
        <WonderView player={me} label="Toi" />
      </header>

      <aside className="side left" aria-label="Piste militaire">
        {Array.from({ length: 16 }, (_, i) => 15 - i).map((n) => (
          <div key={n} className="track-step">
            {me.force === n && <span className="pawn me">●</span>}
            {ai.force === n && <span className="pawn ai">●</span>}
            <small>{n}</small>
          </div>
        ))}
      </aside>

      <aside className="side right" aria-label="Symboles scientifiques">
        {SCIENCE_SYMBOLS.map((s) => (
          <div key={s} className={`symbol ${me.symbols.includes(s) ? 'lit' : ''} ${ai.symbols.includes(s) ? 'ai' : ''}`}>{SYMBOL_ICON[s]}</div>
        ))}
        <small>{distinctSymbols(me)}/5</small>
      </aside>

      <section className="dock">
        <div className="wallet">
          <span>🪙 {me.coins}</span>
          {RESOURCES.map((r) => <span key={r}>{RES_LABEL[r]} {me.reserve[r]}</span>)}
          <label><input type="checkbox" checked={sealAll} onChange={(e) => setSealAll(e.target.checked)} /> Sceller le reste</label>
        </div>
        {me.reserved && <div className="reserved">Réserve secrète : {getCard(me.reserved).name}</div>}
        {error && <div className="error">{error}</div>}
        <div className="hand">
          {game.hands[0].map((id) => {
            const card = getCard(id);
            const cost = cardCost(me, card);
            return (
              <div key={id} className={`card ${FAMILY_CLASS[card.family]}`}>
                <strong>{card.name}</strong>
                <small>{cost.coins} 🪙{fmtBag(cost.resources) ? ` + ${fmtBag(cost.resources)}` : ''}</small>
                <small>{describe(card.id)}</small>
                <div className="actions">
                  <button disabled={!canAfford(me, card)} onClick={() => play(id, 'build')}>Construire</button>
                  <button onClick={() => play(id, 'recycleCoins')}>+🪙</button>
                  <button onClick={() => play(id, 'recycleBloc')}>+Bloc</button>
                  <button onClick={() => play(id, 'reserve')}>Réserver</button>
                  {me.reserved && <button onClick={() => play(id, 'playReserved')}>Jouer réserve</button>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {game.finished && game.result && (
        <div className="modal">
          <div className="modal-box">
            <h2>{game.result.winner === 0 ? 'Victoire !' : 'Défaite'}</h2>
            <p>{{ military: 'Suprématie militaire', science: 'Découverte scientifique', points: 'Décompte aux points' }[game.result.kind]}</p>
            <table>
              <thead><tr><th></th><th>Toi</th><th>IA</th></tr></thead>
              <tbody>
                {(['wonder', 'prestige', 'military', 'science', 'coins', 'total'] as const).map((k) => (
                  <tr key={k}><td>{{ wonder: 'Merveille', prestige: 'Prestige', military: 'Assauts', science: 'Science', coins: 'Pièces', total: 'Total' }[k]}</td>
                    <td>{computeScore(me)[k]}</td><td>{computeScore(ai)[k]}</td></tr>
                ))}
              </tbody>
            </table>
            <button onClick={onRestart}>Rejouer</button>
          </div>
        </div>
      )}
    </main>
  );
}

function describe(id: string): string {
  const card = getCard(id);
  if (card.symbol) return `Symbole ${card.symbol}`;
  const parts = card.effects.map((e) => {
    switch (e.kind) {
      case 'force': return `+${e.amount} Force`;
      case 'income': return `+${[e.coins ? `${e.coins} 🪙` : '', e.bag ? fmtBag(e.bag) : ''].filter(Boolean).join(', ')}/tour`;
      case 'conversion': return `Conversion ${e.ratio}→1 Bloc`;
      case 'reserveCap': return `Réserve +${e.amount}`;
      default: return '';
    }
  });
  const scoring = (card.scoring ?? []).map((s) => {
    switch (s.kind) {
      case 'flat': return `${s.pv} PV`;
      case 'perFamily': return `${s.pv} PV/carte ${s.family.toLowerCase()}`;
      case 'perWonderSegment': return `${s.pv} PV/segment`;
      case 'perAssaultWon': return `${s.pv} PV/assaut`;
      case 'coinsRate': return `1 PV/${s.coinsPerPv} 🪙`;
    }
  });
  return [...parts, ...scoring].filter(Boolean).join(' · ');
}
