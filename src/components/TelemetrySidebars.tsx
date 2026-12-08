// En haut de l'écran : piste militaire au centre, et de chaque côté la piste scientifique de chaque joueur.
import { RULES } from '../engine/rules';
import { COIN, SYMBOL_ICON, SYMBOL_LABEL } from '../ui/labels';
import { SCIENCE_SYMBOLS, type PlayerState } from '../types/game';

/**
 * Tir à la corde : un seul jeton. Ta cité est à gauche, la vignette du rival à droite.
 * Quand ton armée l'emporte, le jeton avance vers la droite, vers la cité rivale.
 */
export function MilitaryTrack({ me, ai }: { me: PlayerState; ai: PlayerState }) {
  const max = RULES.militaryVictory;
  const lead = Math.max(-max, Math.min(max, me.force - ai.force));
  const cells = Array.from({ length: max * 2 + 1 }, (_, i) => i - max);
  const lootAt = (n: number) => RULES.militaryLoot.findIndex((l) => l.at === Math.abs(n));
  const label = lead > 0 ? `tu mènes de ${lead}` : lead < 0 ? `le rival mène de ${-lead}` : 'égalité';
  return (
    <div className="mtrack" aria-label={`Piste militaire : ${label} (Force ${me.force} contre ${ai.force})`}>
      <span className="mtrack-end" title="Défaite militaire">💀</span>
      <div className="mtrack-cells">
        {cells.map((n) => {
          const li = lootAt(n);
          const taken = li >= 0 && (n > 0 ? me.militaryLoot.includes(li) : ai.militaryLoot.includes(li));
          const side = n > 0 ? 'theirs' : n < 0 ? 'mine' : 'center';
          return (
            <div key={n} className={`mcell ${side} ${Math.abs(n) === max ? 'goal' : ''} ${li >= 0 ? 'loot-cell' : ''}`}>
              {li >= 0 && n !== 0 && (
                <span className={`loot ${taken ? 'taken' : ''}`} title={`Palier ${Math.abs(n)} : l'adversaire perd ${RULES.militaryLoot[li].coins} pièces`}>
                  −{RULES.militaryLoot[li].coins}{COIN}
                </span>
              )}
              {lead === n && <span className="pawn">⚔️</span>}
            </div>
          );
        })}
      </div>
      <span className="mtrack-end" title="Victoire militaire">🏆</span>
      <small className="force-detail">{me.force}–{ai.force}</small>
    </div>
  );
}

/** Piste scientifique d'un joueur : ses 5 symboles, allumés quand il les possède. Victoire à 5 symboles différents. */
export function ScienceTrack({ player, rival = false, onOpen }: { player: PlayerState; rival?: boolean; onOpen: () => void }) {
  const owned = new Set(player.symbols);
  const count = (s: string) => player.symbols.filter((x) => x === s).length;
  return (
    <button
      className={`strack ${rival ? 'rival' : ''}`}
      aria-label={`Science ${rival ? `de ${player.name}` : 'à toi'} : ${owned.size} symboles sur ${RULES.scienceVictory}`}
      onClick={onOpen}
    >
      {SCIENCE_SYMBOLS.map((s) => (
        <span key={s} className={`symbol ${owned.has(s) ? 'lit' : ''}`} title={SYMBOL_LABEL[s]}>
          {SYMBOL_ICON[s]}
          {count(s) > 1 && <span className="dup">×{count(s)}</span>}
        </span>
      ))}
      <span className="sci-count">
        {owned.size}/{RULES.scienceVictory}
        {player.discoveries.length > 0 && <> 💡{player.discoveries.length}</>}
      </span>
    </button>
  );
}
