// Révélation : la merveille achevée ne se découvre qu'une fois bâtie.
// (Une illustration peinte remplacera ce dessin quand les visuels arriveront.)
import { getWonder } from '../data/wonders';
import type { PlayerState } from '../types/game';

export function WonderReveal({ player, first, onClose }: { player: PlayerState; first: boolean; onClose: () => void }) {
  const w = getWonder(player.wonderId);
  const rows = Math.max(...w.steps.map((s) => s.cell[1])) + 1;
  const pv = w.steps.reduce((s, st) => s + st.pv, 0);
  return (
    <div className="modal reveal" onClick={onClose}>
      <div className="reveal-box" onClick={(e) => e.stopPropagation()}>
        <p className="age-number">Merveille achevée</p>
        <div className="reveal-scene">
          <div className="reveal-rays" />
          <div className="reveal-plan" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
            {w.steps.map((st, i) => {
              const [col, row, span] = st.cell;
              return (
                <div key={i} className="reveal-block" style={{ gridColumn: `${col + 1} / span ${span}`, gridRow: rows - row, animationDelay: `${i * 160}ms` }}>
                  {st.name}
                </div>
              );
            })}
          </div>
        </div>
        <h2>{w.name}</h2>
        <p className="showcase-story">{w.story}</p>
        <p>
          <b>+{pv} PV</b>
          {first ? ' et la gloire d’être le premier : il ne reste que 2 tours à chacun.' : '.'}
        </p>
        <button className="primary" onClick={onClose}>Contempler ma cité</button>
      </div>
    </div>
  );
}
