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
import { COIN, costLabel, describeCard, FAMILY_LABEL, fmtBag, RES_LABEL, ROMAN } from '../ui/labels';
import { RESOURCES, type CardAction, type CardDef, type GameState, type PlayerIndex, type Resource, type ResourceBag, type TurnAction } from '../types/game';
import { IconText, ResIcon } from './ResIcon';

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

  const placeStep = focus !== null ? getWonder(me.wonderId).steps[focus].name : null;
  const primary = options.find((o) => o.action === 'sacrifice' || o.action === 'build');
  const discoveryNeeded = needsDiscovery(card) || needsDiscovery(reserved);
  const raidNeeded = hasRaid(card) || hasRaid(reserved);

  // Tout tient sur l'écran, sans défilement : la carte à gauche, la préparation au centre, les choix à droite.
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={card.name}>
        <div className="sheet-card">
          {cardArt(card.family) ? (
            <CardFace cardId={card.id} cost={cardCost(game, me, card)} affordable={canAfford(game, me, card)} />
          ) : (
            <>
              <span className="family">{FAMILY_LABEL[card.family]} · Âge {ROMAN[card.age]}</span>
              <strong>{card.name}</strong>
              <span><IconText text={describeCard(card.id)} /></span>
            </>
          )}
        </div>

        <div className="sheet-body">
          <div className="sheet-section">
            <span className="sheet-title">Acheter 1 matériau <small>(facultatif)</small></span>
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
                    title={locked ? `${RES_LABEL[r]} : Âge ${ROMAN[RULES.unlockAge[r]]}` : RES_LABEL[r]}
                  >
                    <ResIcon r={r} /> {locked ? '🔒' : `${price}${COIN}`}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="sheet-section check" title="Posés, les matériaux ne craignent plus les raids ni le pillage. Seul un sabotage peut les détruire.">
            <input type="checkbox" checked={place} onChange={(e) => setPlace(e.target.checked)} />
            <span>
              Poser sur « {placeStep ?? '—'} » : <b>{bagTotal(placeBag) ? <IconText text={fmtBag(placeBag).replaceAll('+', '')} /> : 'rien pour l’instant'}</b>
            </span>
          </label>

          {discoveryNeeded && (
            <div className="sheet-section">
              <span className="sheet-title"><IconText text="💡" /> Symbole en double : choisis ta découverte</span>
              <DiscoveryList ids={game.discoveryOffer} selected={discovery} onSelect={setDiscovery} compact />
            </div>
          )}

          {raidNeeded && (
            <div className="sheet-section">
              <span className="sheet-title"><IconText text="🔥" /> Raid : quel matériau détruire chez {opp.name} ?</span>
              <div className="chips">
                {RESOURCES.map((r) => (
                  <button key={r} className={`chip ${raidTarget === r ? 'on' : ''}`} onClick={() => setRaidTarget(r)}>
                    <ResIcon r={r} /> {opp.stock[r]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sheet-section toggles">
            {reserved && (
              <button className={`chip ${sellReserved ? 'on' : ''}`} onClick={() => setSellReserved(!sellReserved)} title={`Vendre aussi ta réserve (${reserved.name})`}>
                Vendre ta réserve +{RULES.sellReservedCoins} {COIN}
              </button>
            )}
            <button
              className={`chip ${sabotage ? 'on' : ''}`}
              disabled={!!sabotageWhy}
              onClick={() => setSabotage(!sabotage)}
              title={sabotageWhy ?? `−${RULES.sabotageForceCost} Force, détruit jusqu'à ${RULES.sabotageDamage} matériaux posés chez ${opp.name}`}
            >
              <IconText text="💥" /> Saboter {opp.name}
            </button>
          </div>
        </div>

        <div className="sheet-actions">
          {options.map((o) => (
            <button key={o.action} className={o === primary ? 'primary' : ''} disabled={!!o.error} onClick={() => onPlay(o.a)}>
              <span>{o.label}</span>
              <small><IconText text={o.error ?? o.detail} /></small>
            </button>
          ))}
          <button className="link" onClick={onClose}>Choisir une autre carte</button>
        </div>
      </div>
    </div>
  );
}
