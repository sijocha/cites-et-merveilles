// Panneau d'action : acheter un matériau, choisir quoi faire de la carte, poser sur le chantier, saboter.
import { useMemo, useState } from 'react';
import { getCard } from '../data/cards';
import { getWonder } from '../data/wonders';
import { cardArt } from '../data/cardArt';
import { CardFace } from './CardFace';
import { DiscoveryList } from './Discoveries';
import {
  autoPlace,
  awaitingSacrifice,
  bagTotal,
  canAfford,
  buyPrice,
  canSabotage,
  cardCost,
  getSlot,
  grantsDiscovery,
  isUnlocked,
  other,
  sellCoins,
  stockCap,
  validateAction,
} from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { COIN, costLabel, describeCard, FAMILY_LABEL, fmtBag, RES_ICON, RES_LABEL, ROMAN } from '../ui/labels';
import { RESOURCES, type CardAction, type CardDef, type GameState, type PlayerIndex, type Resource, type ResourceBag, type TurnAction } from '../types/game';

interface Props {
  game: GameState;
  p: PlayerIndex;
  slot: number;
  /** Étape de la merveille visée par la pose. */
  focus: number | null;
  onPlay: (a: TurnAction) => void;
  onClose: () => void;
}

/** Stock après l'achat et l'action de carte, pour savoir ce qu'on pourra poser. */
const stockAfter = (stock: ResourceBag, buy: Resource | undefined, card: CardDef | null): ResourceBag => {
  const s = { ...stock };
  if (buy) s[buy] += 1;
  if (card) {
    for (const r of RESOURCES) s[r] -= card.resourceCost[r] ?? 0;
    for (const e of card.effects) if (e.kind === 'resources') for (const r of RESOURCES) s[r] += e.bag[r] ?? 0;
  }
  for (const r of RESOURCES) s[r] = Math.max(0, s[r]);
  return s;
};

export function ActionSheet({ game, p, slot, focus, onPlay, onClose }: Props) {
  const me = game.players[p];
  const opp = game.players[other(p)];
  const card = getCard(getSlot(game, slot)!.cardId);
  const reserved = me.reserved ? getCard(me.reserved) : null;
  const [buy, setBuy] = useState<Resource | undefined>(undefined);
  const [place, setPlace] = useState(true);
  const [sabotage, setSabotage] = useState(false);
  const [sellReserved, setSellReserved] = useState(false);
  const [discovery, setDiscovery] = useState<string | undefined>(undefined);
  const waiting = awaitingSacrifice(game, me);
  const needsDiscovery = (c: CardDef | null) => !!c && grantsDiscovery(game, me, c);
  const hasRaid = (c: CardDef | null) => !!c?.effects.some((e) => e.kind === 'raid');
  const defaultRaid = RESOURCES.reduce((best, r) => (opp.stock[r] > opp.stock[best] ? r : best), 'bois' as Resource);
  const [raidTarget, setRaidTarget] = useState<Resource>(defaultRaid);
  const sabotageWhy = canSabotage(game, p);

  const options = useMemo(() => {
    const make = (action: CardAction, built: CardDef | null): TurnAction => {
      const a: TurnAction = { slot, action, buy, sabotage: sabotage || undefined, sellReserved: sellReserved || undefined };
      if (hasRaid(built)) a.raidTarget = raidTarget;
      if (needsDiscovery(built)) a.discovery = discovery;
      const step = action === 'sacrifice' && waiting !== null ? waiting : focus;
      if (step !== null && (place || action === 'sacrifice')) {
        a.placeStep = step;
        const bag = autoPlace(me, step, stockAfter(me.stock, buy, built));
        if (bagTotal(bag) > 0) a.place = bag;
      }
      return a;
    };
    const list: { action: CardAction; label: string; detail: string; a: TurnAction }[] = [
      { action: 'build', label: `Construire ${card.name}`, detail: `${cardCost(game, me, card)} ${COIN} ${costLabel(card.resourceCost)}`, a: make('build', card) },
      { action: 'sell', label: 'Vendre', detail: `+${sellCoins(game, me)} ${COIN}`, a: make('sell', null) },
      { action: 'reserve', label: 'Mettre en réserve', detail: 'Cachée à ton rival. À jouer ou vendre plus tard (1 par Âge)', a: make('reserve', null) },
    ];
    if (reserved) {
      list.push({
        action: 'playReserved',
        label: `Jouer ta réserve : ${reserved.name}`,
        detail: `${cardCost(game, me, reserved)} ${COIN} ${costLabel(reserved.resourceCost)} · la carte prise est vendue`,
        a: make('playReserved', reserved),
      });
    }
    const out = list.map((o) => ({ ...o, error: validateAction(game, p, o.a) }));
    // Le sacrifice n'apparaît que s'il achève une grande étape.
    const sac = make('sacrifice', null);
    if (validateAction(game, p, sac) === null) {
      out.unshift({ action: 'sacrifice', label: '✦ Sacrifier sous la merveille', detail: 'Achève la grande étape. La carte est perdue.', a: sac, error: null });
    }
    return out;
  }, [game, p, slot, focus, buy, place, sabotage, sellReserved, raidTarget, discovery]); // eslint-disable-line react-hooks/exhaustive-deps

  const placeBag = options.find((o) => o.action === 'sell')?.a.place ?? {};
  const full = bagTotal(me.stock) >= stockCap(game, me);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-card">
          {cardArt(card.family) ? (
            <CardFace cardId={card.id} cost={cardCost(game, me, card)} affordable={canAfford(game, me, card)} />
          ) : (
            <>
              <span className="family">{FAMILY_LABEL[card.family]} · Âge {ROMAN[card.age]}</span>
              <strong>{card.name}</strong>
              <span>{describeCard(card.id)}</span>
            </>
          )}
        </div>
        <div className="sheet-body">

        <div className="sheet-section">
          <span className="sheet-title">1. Acheter 1 matériau (facultatif)</span>
          <div className="chips">
            {RESOURCES.map((r) => {
              const locked = !isUnlocked(game, r);
              const price = buyPrice(game, me, r);
              return (
                <button
                  key={r}
                  className={`chip ${buy === r ? 'on' : ''}`}
                  disabled={locked || full || me.coins < price}
                  onClick={() => setBuy(buy === r ? undefined : r)}
                  title={RES_LABEL[r]}
                >
                  {RES_ICON[r]} {locked ? `Âge ${ROMAN[RULES.unlockAge[r]]}` : `${price}${COIN}`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sheet-section">
          <label className="check">
            <input type="checkbox" checked={place} onChange={(e) => setPlace(e.target.checked)} />
            <span>
              2. Poser sur « {focus !== null ? getWonder(me.wonderId).steps[focus].name : '—'} » ce qui sert : <b>{bagTotal(placeBag) ? fmtBag(placeBag).replaceAll('+', '') : 'rien pour l’instant'}</b>
              <br />
              <small>Posés, les matériaux ne craignent plus les raids ni le pillage. Seul un sabotage peut les détruire.</small>
            </span>
          </label>
        </div>

        {(needsDiscovery(card) || needsDiscovery(reserved)) && (
          <div className="sheet-section">
            <span className="sheet-title">💡 Symbole en double : choisis ta découverte</span>
            <DiscoveryList ids={game.discoveryOffer} selected={discovery} onSelect={setDiscovery} />
          </div>
        )}

        <div className="sheet-actions">
          <span className="sheet-title">3. Que fais-tu de la carte ?</span>
          {options.map((o) => (
            <button key={o.action} className={o.action === 'build' || o.action === 'sacrifice' ? 'primary' : ''} disabled={!!o.error} onClick={() => onPlay(o.a)}>
              <span>{o.label}</span>
              <small>{o.error ?? o.detail}</small>
            </button>
          ))}
        </div>

        {(hasRaid(card) || hasRaid(reserved)) && (
          <div className="sheet-section">
            <span className="sheet-title">🔥 Raid : quel matériau détruire chez {opp.name} ?</span>
            <div className="chips">
              {RESOURCES.map((r) => (
                <button key={r} className={`chip ${raidTarget === r ? 'on' : ''}`} onClick={() => setRaidTarget(r)}>
                  {RES_ICON[r]} {opp.stock[r]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sheet-section">
          {reserved && (
            <label className="check">
              <input type="checkbox" checked={sellReserved} onChange={(e) => setSellReserved(e.target.checked)} />
              <span>Vendre aussi ta réserve ({reserved.name}) : +{RULES.sellReservedCoins} {COIN}</span>
            </label>
          )}
          <label className={`check ${sabotageWhy ? 'muted' : ''}`}>
            <input type="checkbox" checked={sabotage} disabled={!!sabotageWhy} onChange={(e) => setSabotage(e.target.checked)} />
            <span>
              💥 Saboter le chantier de {opp.name} : −{RULES.sabotageForceCost} Force, détruit jusqu'à {RULES.sabotageDamage} matériaux posés
              {sabotageWhy && <small> ({sabotageWhy})</small>}
            </span>
          </label>
        </div>
        <button className="link" onClick={onClose}>Choisir une autre carte</button>
        </div>
      </div>
    </div>
  );
}

