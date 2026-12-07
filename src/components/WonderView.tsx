// La merveille dessinée en blocs : du socle (en bas) au couronnement (en haut).
// L'étape en cours montre sa recette et les matériaux déjà posés sur le chantier.
import { getWonder } from '../data/wonders';
import { awaitingSacrifice, remainingNeed } from '../engine/gameEngine';
import { RES_ICON, RES_LABEL } from '../ui/labels';
import { RESOURCES, type PlayerState } from '../types/game';

export function WonderView({ player, compact = false }: { player: PlayerState; compact?: boolean }) {
  if (!player.wonderId) return null;
  const wonder = getWonder(player.wonderId);
  const n = wonder.steps.length;
  const need = remainingNeed(player);
  const waiting = awaitingSacrifice(player);
  return (
    <div className={`wonder-view ${compact ? 'compact' : ''}`} aria-label={`${wonder.name} : ${player.steps} étapes sur ${n}`}>
      <div className="tower">
        {wonder.steps.map((step, i) => {
          const state = i < player.steps ? 'built' : i === player.steps ? 'current' : 'future';
          // Plus on monte, plus le bloc est étroit : silhouette de monument.
          const width = 100 - (i * 46) / Math.max(1, n - 1);
          return (
            <div key={i} className={`block ${state} ${step.major ? 'major' : ''}`} style={{ width: `${width}%` }}>
              {!compact && <span className="block-name">{step.major && '✦ '}{step.name}</span>}
              {!compact && state === 'current' && (
                <span className="slots">
                  {RESOURCES.flatMap((r) =>
                    Array.from({ length: step.recipe[r] ?? 0 }, (_, k) => (
                      <span key={r + k} className={`slot ${k < player.site[r] ? 'full' : ''}`} title={RES_LABEL[r]}>
                        {RES_ICON[r]}
                      </span>
                    )),
                  )}
                </span>
              )}
              {!compact && state === 'future' && (
                <span className="recipe">
                  {RESOURCES.filter((r) => step.recipe[r]).map((r) => `${step.recipe[r]}${RES_ICON[r]}`).join(' ')}
                </span>
              )}
              {!compact && <span className="block-pv">{step.pv} PV</span>}
            </div>
          );
        })}
      </div>
      {!compact && player.steps < n && (
        <div className="site-hint">
          {waiting
            ? '✦ Grande étape remplie : sacrifie une carte du marché pour l’achever'
            : `Il manque ${RESOURCES.filter((r) => need[r]).map((r) => `${need[r]} ${RES_ICON[r]}`).join(' ')}${wonder.steps[player.steps].major ? ' puis un sacrifice ✦' : ''}`}
        </div>
      )}
    </div>
  );
}
