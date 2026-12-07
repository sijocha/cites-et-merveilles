// Bords latéraux : piste militaire en tir à la corde à gauche, symboles scientifiques à droite.
import { RULES } from '../engine/rules';
import { COIN, SYMBOL_ICON, SYMBOL_LABEL } from '../ui/labels';
import { SCIENCE_SYMBOLS, type PlayerState } from '../types/game';

/** Un seul jeton : en haut, ton armée l'emporte ; en bas, celle de ton rival. */
export function MilitaryTrack({ me, ai }: { me: PlayerState; ai: PlayerState }) {
  const lead = Math.max(-RULES.militaryVictory, Math.min(RULES.militaryVictory, me.force - ai.force));
  const cells = Array.from({ length: RULES.militaryVictory * 2 + 1 }, (_, i) => RULES.militaryVictory - i);
  const lootAt = (n: number) => RULES.militaryLoot.findIndex((l) => l.at === Math.abs(n));
  return (
    <aside className="side left" aria-label={`Piste militaire : ${lead > 0 ? `tu mènes de ${lead}` : lead < 0 ? `le rival mène de ${-lead}` : 'égalité'}`}>
      <span className="side-title" title="Victoire militaire">🏆</span>
      {cells.map((n) => {
        const li = lootAt(n);
        const taken = li >= 0 && (n > 0 ? me.militaryLoot.includes(li) : ai.militaryLoot.includes(li));
        return (
          <div key={n} className={`track-cell ${n > 0 ? 'mine' : n < 0 ? 'theirs' : 'center'} ${Math.abs(n) === RULES.militaryVictory ? 'goal' : ''}`}>
            {li >= 0 && n !== 0 && (
              <span className={`loot ${taken ? 'taken' : ''}`} title={`Palier ${Math.abs(n)} : l'adversaire perd ${RULES.militaryLoot[li].coins} pièces`}>
                −{RULES.militaryLoot[li].coins}{COIN}
              </span>
            )}
            {lead === n && <span className={`pawn ${lead > 0 ? 'me' : lead < 0 ? 'ai' : ''}`}>⚔️</span>}
          </div>
        );
      })}
      <span className="side-title" title="Défaite militaire">💀</span>
      <small className="force-detail">{me.force}–{ai.force}</small>
    </aside>
  );
}

export function ScienceGrid({ me, ai, onOpen }: { me: PlayerState; ai: PlayerState; onOpen: () => void }) {
  const count = (p: PlayerState, s: string) => p.symbols.filter((x) => x === s).length;
  return (
    <button className="side right" aria-label="Symboles scientifiques et découvertes" onClick={onOpen}>
      <span className="side-title">🔬</span>
      {SCIENCE_SYMBOLS.map((s) => (
        <div key={s} className="symbol-cell" title={SYMBOL_LABEL[s]}>
          <div className={`symbol ${me.symbols.includes(s) ? 'lit' : ''}`}>{SYMBOL_ICON[s]}</div>
          {count(me, s) > 1 && <span className="dup">×{count(me, s)}</span>}
          <span className={`ai-dot ${ai.symbols.includes(s) ? 'on' : ''}`} />
        </div>
      ))}
      <small>{new Set(me.symbols).size}/{RULES.scienceVictory}</small>
      <span className="disc-count" title="Tes découvertes">💡{me.discoveries.length}</span>
    </button>
  );
}
