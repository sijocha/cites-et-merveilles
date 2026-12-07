// Marché commun : 3 colonnes, seule la carte du bas est accessible.
// Dans chaque colonne, les cartes alternent face visible / face cachée ; une carte cachée se retourne quand elle devient accessible.
import { getCard } from '../data/cards';
import { canAfford, cardCost } from '../engine/gameEngine';
import { COIN, costLabel, describeCard, FAMILY_CLASS, FAMILY_LABEL } from '../ui/labels';
import type { GameState, PlayerState } from '../types/game';

interface Props {
  game: GameState;
  me: PlayerState;
  myTurn: boolean;
  selected: number | null;
  onSelect: (column: number) => void;
}

export function Market({ game, me, myTurn, selected, onSelect }: Props) {
  return (
    <div className="market">
      {game.market.map((column, ci) => (
        <div key={ci} className="column">
          {/* Cartes du haut (non accessibles), de la plus lointaine à la plus proche */}
          <div className="stack">
            {column
              .slice(1)
              .reverse()
              .map((slot, i) =>
                slot.faceUp ? (
                  <div key={i} className={`mini ${FAMILY_CLASS[getCard(slot.cardId).family]}`} title={describeCard(slot.cardId)}>
                    {getCard(slot.cardId).name}
                  </div>
                ) : (
                  <div key={i} className="mini back">?</div>
                ),
              )}
          </div>
          {column[0] ? (
            <AccessibleCard
              cardId={column[0].cardId}
              me={me}
              game={game}
              disabled={!myTurn}
              selected={selected === ci}
              onClick={() => onSelect(ci)}
            />
          ) : (
            <div className="card empty">Colonne vide</div>
          )}
        </div>
      ))}
    </div>
  );
}

function AccessibleCard({ cardId, me, game, disabled, selected, onClick }: {
  cardId: string;
  me: PlayerState;
  game: GameState;
  disabled: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  const card = getCard(cardId);
  const cost = cardCost(game, me, card);
  const affordable = canAfford(game, me, card);
  return (
    <button className={`card ${FAMILY_CLASS[card.family]} ${selected ? 'selected' : ''}`} disabled={disabled} onClick={onClick}>
      <span className="family">{FAMILY_LABEL[card.family]}</span>
      <strong>{card.name}</strong>
      <span className="effect">{describeCard(cardId)}</span>
      <span className={`cost ${affordable ? 'ok' : 'ko'}`}>
        {cost.coins} {COIN} {costLabel(cost.resources)}
      </span>
    </button>
  );
}
