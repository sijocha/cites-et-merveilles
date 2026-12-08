// La merveille dessinée comme un plan : chaque étape a sa place (pied gauche, pied droit, buste…).
// Les étapes ouvertes montrent leur recette et les matériaux déjà posés ; on touche un bloc pour le viser.
import { getWonder } from '../data/wonders';
import { availableSteps, remainingNeed } from '../engine/gameEngine';
import { RES_ICON, RES_LABEL } from '../ui/labels';
import { RESOURCES, type PlayerState } from '../types/game';

interface Props {
  player: PlayerState;
  focus?: number | null;
  waiting?: number | null;
  onFocus?: (step: number) => void;
  /** Vue réduite (cité rivale) : les blocs sans texte. */
  compact?: boolean;
}

export function WonderView({ player, focus = null, waiting = null, onFocus, compact = false }: Props) {
  if (!player.wonderId) return null;
  const wonder = getWonder(player.wonderId);
  const open = availableSteps(player);
  const rows = Math.max(...wonder.steps.map((s) => s.cell[1])) + 1;
  return (
    <div className={`wonder-view ${compact ? 'compact' : ''}`} aria-label={`${wonder.name} : ${player.doneSteps.length} étapes sur ${wonder.steps.length}`}>
      <div className="plan" style={{ gridTemplateRows: `repeat(${rows}, auto)` }}>
        {wonder.steps.map((step, i) => {
          const done = player.doneSteps.includes(i);
          const isOpen = open.includes(i);
          const state = done ? 'built' : isOpen ? 'open' : 'locked';
          const [col, row, span] = step.cell;
          const style = { gridColumn: `${col + 1} / span ${span}`, gridRow: rows - row };
          const site = player.sites[i];
          return (
            <button
              key={i}
              type="button"
              className={`block ${state} ${step.major ? 'major' : ''} ${focus === i ? 'focus' : ''} ${waiting === i ? 'waiting' : ''}`}
              style={style}
              disabled={!isOpen || !onFocus}
              onClick={() => onFocus?.(i)}
            >
              {!compact && <>
              <span className="block-name">{step.major && '✦ '}{step.name}</span>
              {state === 'open' && (
                <span className="slots">
                  {RESOURCES.flatMap((r) =>
                    Array.from({ length: step.recipe[r] ?? 0 }, (_, k) => (
                      <span key={r + k} className={`slot ${k < site[r] ? 'full' : ''}`} title={RES_LABEL[r]}>
                        {RES_ICON[r]}
                      </span>
                    )),
                  )}
                </span>
              )}
              {state === 'locked' && (
                <span className="recipe">{RESOURCES.filter((r) => step.recipe[r]).map((r) => `${step.recipe[r]}${RES_ICON[r]}`).join(' ')}</span>
              )}
              <span className="block-pv">{step.pv} PV</span>
              </>}
            </button>
          );
        })}
      </div>
      {!compact && onFocus && focus !== null && !player.wonderDone && (
        <div className="site-hint">
          {waiting === focus
            ? `✦ « ${wonder.steps[focus].name} » est remplie : sacrifie une carte du marché pour l'achever`
            : `Chantier visé : « ${wonder.steps[focus].name} », il manque ${RESOURCES.filter((r) => remainingNeed(player, focus)[r])
                .map((r) => `${remainingNeed(player, focus)[r]} ${RES_ICON[r]}`)
                .join(' ')}${wonder.steps[focus].major ? ' puis un sacrifice ✦' : ''}. Touche un autre bloc ouvert pour changer.`}
        </div>
      )}
    </div>
  );
}
