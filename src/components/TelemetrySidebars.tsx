// Bords latéraux : piste militaire 0–15 à gauche, 5 symboles scientifiques à droite.
import { RULES } from '../engine/rules';
import { SYMBOL_ICON, SYMBOL_LABEL } from '../ui/labels';
import { SCIENCE_SYMBOLS, type PlayerState } from '../types/game';

export function MilitaryTrack({ me, ai }: { me: PlayerState; ai: PlayerState }) {
  return (
    <aside className="side left" aria-label="Piste militaire">
      <span className="side-title">⚔️</span>
      {Array.from({ length: RULES.militaryVictory + 1 }, (_, i) => RULES.militaryVictory - i).map((n) => (
        <div key={n} className={`track-step ${n === RULES.militaryVictory ? 'goal' : ''}`}>
          {me.force === n && <span className="pawn me" title="Ta Force">●</span>}
          {ai.force === n && <span className="pawn ai" title="Force de l'IA">●</span>}
          <small>{n}</small>
        </div>
      ))}
    </aside>
  );
}

export function ScienceGrid({ me, ai }: { me: PlayerState; ai: PlayerState }) {
  return (
    <aside className="side right" aria-label="Symboles scientifiques">
      <span className="side-title">🔬</span>
      {SCIENCE_SYMBOLS.map((s) => (
        <div key={s} className="symbol-cell" title={SYMBOL_LABEL[s]}>
          <div className={`symbol ${me.symbols.includes(s) ? 'lit' : ''}`}>{SYMBOL_ICON[s]}</div>
          <span className={`ai-dot ${ai.symbols.includes(s) ? 'on' : ''}`} />
        </div>
      ))}
      <small>{new Set(me.symbols).size}/{RULES.scienceVictory}</small>
    </aside>
  );
}
