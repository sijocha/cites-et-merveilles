// Piste militaire horizontale entre les deux cités, et rangée des symboles scientifiques sous ta merveille.
import { RULES } from '../engine/rules';
import { COIN, SYMBOL_ICON, SYMBOL_LABEL } from '../ui/labels';
import { SCIENCE_SYMBOLS, type PlayerState } from '../types/game';

/**
 * Tir à la corde : un seul jeton. La cité rivale est en miniature à gauche, la tienne au centre.
 * Quand ton armée l'emporte, le jeton part vers la gauche, vers la cité rivale.
 */
export function MilitaryTrack({ me, ai }: { me: PlayerState; ai: PlayerState }) {
  const max = RULES.militaryVictory;
  const lead = Math.max(-max, Math.min(max, me.force - ai.force));
  const cells = Array.from({ length: max * 2 + 1 }, (_, i) => max - i);
  const lootAt = (n: number) => RULES.militaryLoot.findIndex((l) => l.at === Math.abs(n));
  const label = lead > 0 ? `tu mènes de ${lead}` : lead < 0 ? `le rival mène de ${-lead}` : 'égalité';
  return (
    <div className="mtrack" aria-label={`Piste militaire : ${label} (Force ${me.force} contre ${ai.force})`}>
      <span className="mtrack-end" title="Victoire militaire">🏆</span>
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
      <span className="mtrack-end" title="Défaite militaire">💀</span>
      <small className="force-detail">{me.force}–{ai.force}</small>
    </div>
  );
}

export function ScienceRow({ me, ai, onOpen }: { me: PlayerState; ai: PlayerState; onOpen: () => void }) {
  const count = (p: PlayerState, s: string) => p.symbols.filter((x) => x === s).length;
  return (
    <button className="science-row" aria-label="Symboles scientifiques et découvertes" onClick={onOpen}>
      {SCIENCE_SYMBOLS.map((s) => (
        <span key={s} className="symbol-cell" title={SYMBOL_LABEL[s]}>
          <span className={`symbol ${me.symbols.includes(s) ? 'lit' : ''}`}>{SYMBOL_ICON[s]}</span>
          {count(me, s) > 1 && <span className="dup">×{count(me, s)}</span>}
          <span className={`ai-dot ${ai.symbols.includes(s) ? 'on' : ''}`} />
        </span>
      ))}
      <span className="sci-count">
        {new Set(me.symbols).size}/{RULES.scienceVictory}
        {me.discoveries.length > 0 && <> · 💡{me.discoveries.length}</>}
      </span>
    </button>
  );
}
