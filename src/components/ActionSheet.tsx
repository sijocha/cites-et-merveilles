// Panneau d'action : que faire de la carte choisie, combien verser dans la merveille, saboter ou non.
import { useMemo, useState } from 'react';
import { getCard } from '../data/cards';
import { canSabotage, cardCost, conversionRatio, recycleBlocs, recycleCoins, validateAction } from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { COIN, costLabel, describeCard, FAMILY_LABEL, RES_ICON, RES_LABEL } from '../ui/labels';
import { RESOURCES, type CardAction, type GameState, type PlayerIndex, type ResourceBag, type TurnAction } from '../types/game';

interface Props {
  game: GameState;
  p: PlayerIndex;
  column: number;
  onPlay: (action: TurnAction) => void;
  onClose: () => void;
}

const empty = (): ResourceBag => ({ bois: 0, metal: 0, pierre: 0, bloc: 0 });

export function ActionSheet({ game, p, column, onPlay, onClose }: Props) {
  const me = game.players[p];
  const cardId = game.market[column][0].cardId;
  const card = getCard(cardId);
  const [seal, setSeal] = useState<ResourceBag>(empty);
  const [convert, setConvert] = useState(false);
  const [sabotage, setSabotage] = useState(false);
  const ratio = conversionRatio(game, me);
  const sabotageBlock = canSabotage(game, p);

  /** Conversion automatique : on donne les ressources les plus abondantes. */
  const convertBag = useMemo(() => {
    if (!convert || ratio === null) return undefined;
    const pool = { ...me.reserve };
    const bag: Partial<ResourceBag> = {};
    for (let i = 0; i < ratio; i++) {
      const r = (['bois', 'metal', 'pierre'] as const).reduce((a, b) => (pool[a] >= pool[b] ? a : b));
      if (pool[r] <= 0) return undefined;
      pool[r] -= 1;
      bag[r] = (bag[r] ?? 0) + 1;
    }
    return bag;
  }, [convert, ratio, me.reserve]);

  const build = (action: CardAction): TurnAction => ({
    column,
    action,
    seal: Object.values(seal).some((v) => v > 0) ? seal : undefined,
    convert: convertBag,
    sabotage,
  });

  const choices: { action: CardAction; label: string }[] = [
    { action: 'build', label: `Construire (${cardCost(game, me, card).coins} ${COIN}${costLabel(card.resourceCost) ? ' + ' + costLabel(card.resourceCost) : ''})` },
    { action: 'recycleCoins', label: `Recycler : +${recycleCoins(game, me)} ${COIN}` },
    { action: 'recycleBloc', label: `Recycler : +${recycleBlocs(game, me)} 🧱` },
    { action: 'reserve', label: 'Garder en réserve secrète' },
  ];
  if (me.reserved) choices.push({ action: 'playReserved', label: `Jouer ma réserve (${getCard(me.reserved).name}) et recycler celle-ci` });

  const step = (r: keyof ResourceBag, d: number) =>
    setSeal((s) => ({ ...s, [r]: Math.max(0, Math.min(me.reserve[r] + 2, s[r] + d)) }));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-card">
          <span className="family">{FAMILY_LABEL[card.family]} · Âge {card.age}</span>
          <strong>{card.name}</strong>
          <span>{describeCard(cardId)}</span>
        </div>

        <div className="sheet-section">
          <div className="sheet-title">Verser dans ta merveille (irréversible)</div>
          <div className="seal-row">
            {RESOURCES.map((r) => (
              <div key={r} className="seal-cell">
                <span>{RES_ICON[r]} {me.reserve[r]}</span>
                <div className="stepper">
                  <button onClick={() => step(r, -1)}>−</button>
                  <b>{seal[r]}</b>
                  <button onClick={() => step(r, 1)}>+</button>
                </div>
                <small>{RES_LABEL[r]}</small>
              </div>
            ))}
          </div>
          <button className="link" onClick={() => setSeal({ ...me.reserve })}>Tout verser</button>
          {ratio !== null && (
            <label className="check">
              <input type="checkbox" checked={convert} onChange={(e) => setConvert(e.target.checked)} /> Convertir {ratio} ressources en 1 🧱
            </label>
          )}
          <label className={`check ${sabotageBlock ? 'muted' : ''}`} title={sabotageBlock ?? ''}>
            <input type="checkbox" disabled={!!sabotageBlock} checked={sabotage} onChange={(e) => setSabotage(e.target.checked)} />
            Saboter la merveille adverse (−{RULES.sabotageForceCost} ⚔️, −{RULES.sabotageDamage.total} à sa jauge)
            {sabotageBlock && <small> · {sabotageBlock}</small>}
          </label>
        </div>

        <div className="sheet-actions">
          {choices.map(({ action, label }) => {
            const err = validateAction(game, p, build(action));
            return (
              <button key={action} className={action === 'build' ? 'primary' : ''} disabled={!!err} onClick={() => onPlay(build(action))} title={err ?? ''}>
                {label}
                {err && <small>{err}</small>}
              </button>
            );
          })}
          <button className="link" onClick={onClose}>Choisir une autre carte</button>
        </div>
      </div>
    </div>
  );
}
