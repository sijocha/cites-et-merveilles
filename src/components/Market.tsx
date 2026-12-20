// Marché de l'Âge : 24 cartes en rangées qui se chevauchent.
// Une carte est prenable quand plus aucune carte de la rangée de devant ne la recouvre.
// Les rangées alternent face visible / face cachée ; une carte cachée se retourne quand elle se libère.
import { useLayoutEffect, useRef, useState } from 'react';
import type React from 'react';
import { CARD_BACK_MINI, cardArtFor } from '../data/cardArt';
import { getCard } from '../data/cards';
import { canAfford, cardCost, isTakable } from '../engine/gameEngine';
import { COIN, cardGlyph, FAMILY_CLASS } from '../ui/labels';
import { IconText } from './ResIcon';
import { CardFace } from './CardFace';
import type { GameState, PlayerState } from '../types/game';

interface Props {
  game: GameState;
  me: PlayerState;
  myTurn: boolean;
  selected: number | null;
  /** Carte que l'IA s'apprête à prendre. */
  aiPick?: number | null;
  onSelect: (slot: number) => void;
}

const CARD_W = 74; // px : mêmes cartes que l’éventail, le marché entier est ensuite mis à l’échelle
const CARD_H = 110;
// Décalage vertical entre deux rangées : resserré au-delà de 5 rangées pour que la pile garde la même hauteur.
const rowStep = (rows: number) => (rows > 5 ? 36 : 44);

export function Market({ game, me, myTurn, selected, aiPick = null, onSelect }: Props) {
  const maxX = Math.max(...game.market.map((s) => s.x));
  const rows = Math.max(...game.market.map((s) => s.row)) + 1;
  const width = ((maxX + 2) * CARD_W) / 2;
  const ROW_STEP = rowStep(rows);
  const height = (rows - 1) * ROW_STEP + CARD_H;
  // Le marché garde ses proportions et se met à l'échelle de la place libre, en largeur comme en hauteur.
  const wrap = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState({ w: width, h: height });
  // Mesure avant le premier affichage : sinon le marché apparaît une image à taille réelle puis se réduit (scintillement).
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setAvail({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(() => setAvail({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = Math.max(0.5, Math.min(2.4, avail.w / width, avail.h / height));
  return (
    <div className="market-wrap" ref={wrap}>
      <div className="market" style={{ width, height, transform: `scale(${scale})` }}>
        {game.market.map((slot) => {
          if (slot.taken) return null;
          const style = { left: (slot.x * CARD_W) / 2, top: slot.row * ROW_STEP, zIndex: slot.row + 1 };
          const takable = isTakable(game.market, slot);
          const card = getCard(slot.cardId);
          if (!slot.faceUp) {
            return (
              <div key={slot.id} className={`mcard back ${CARD_BACK_MINI ? 'painted' : ''}`} style={style} aria-label="Carte cachée">
                {CARD_BACK_MINI && <img className="mc-art" src={CARD_BACK_MINI} alt="" draggable={false} />}
              </div>
            );
          }
          const affordable = canAfford(game, me, card);
          const art = cardArtFor(card.id);
          return (
            <button
              key={slot.id}
              className={`mcard ${FAMILY_CLASS[card.family]} ${art ? 'painted real' : ''} ${takable ? 'takable' : 'covered'} ${selected === slot.id ? 'selected' : ''} ${aiPick === slot.id ? 'ai-pick' : ''}`}
              style={style}
              disabled={!takable || !myTurn}
              onClick={() => onSelect(slot.id)}
              aria-label={card.name}
            >
              {art ? (
                <CardFace cardId={card.id} cost={cardCost(game, me, card)} affordable={affordable} />
              ) : (
                <>
                  <span className="mc-glyph"><IconText text={cardGlyph(card.id)} /></span>
                  <span className="mc-name">{card.name}</span>
                  <span className={`mc-cost ${affordable ? 'ok' : 'ko'}`}>{cardCost(game, me, card)}{COIN}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Marché replié (vue cité) : seulement les cartes prenables et visibles, en éventail, assez grandes pour être lues.
 * Un toucher sur une carte ouvre sa fiche ; le bandeau déplie le marché complet.
 */
export function MarketFan({ game, me, myTurn, selected, aiPick = null, onSelect }: Props) {
  const cards = game.market.filter((s) => !s.taken && s.faceUp && isTakable(game.market, s));
  return (
    <div className="fan" style={{ '--n': cards.length } as React.CSSProperties}>
      {cards.map((slot, i) => {
        const card = getCard(slot.cardId);
        const art = cardArtFor(card.id);
        const affordable = canAfford(game, me, card);
        return (
          <button
            key={slot.id}
            className={`mcard fan-card ${FAMILY_CLASS[card.family]} ${art ? 'painted real' : ''} takable ${selected === slot.id ? 'selected' : ''} ${aiPick === slot.id ? 'ai-pick' : ''}`}
            style={{ '--i': i - (cards.length - 1) / 2 } as React.CSSProperties}
            disabled={!myTurn}
            onClick={() => onSelect(slot.id)}
            aria-label={card.name}
          >
              {art ? (
                <CardFace cardId={card.id} cost={cardCost(game, me, card)} affordable={affordable} />
              ) : (
                <>
                  <span className="mc-glyph"><IconText text={cardGlyph(card.id)} /></span>
                  <span className="mc-name">{card.name}</span>
                  <span className={`mc-cost ${affordable ? 'ok' : 'ko'}`}>{cardCost(game, me, card)}{COIN}</span>
                </>
              )}
          </button>
        );
      })}
    </div>
  );
}
