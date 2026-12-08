// Inauguration : le jour où la merveille s'illumine devant le peuple. C'est la fin de la partie.
// La merveille achevée ne se découvre qu'à ce moment-là.
// (Une illustration peinte remplacera ce dessin quand les visuels arriveront.)
import { getWonder } from '../data/wonders';
import type { PlayerState } from '../types/game';

export function WonderReveal({ player, isMe, first, onClose }: { player: PlayerState; isMe: boolean; first: boolean; onClose: () => void }) {
  const w = getWonder(player.wonderId);
  const rows = Math.max(...w.steps.map((s) => s.cell[1])) + 1;
  const pv = w.steps.reduce((s, st) => s + st.pv, 0);
  return (
    <div className="modal reveal" onClick={onClose}>
      <div className="reveal-box" onClick={(e) => e.stopPropagation()}>
        <p className="age-number">Inauguration</p>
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
          {isMe ? 'Ton peuple' : `Le peuple de ${player.name}`} se presse au pied de la merveille : elle s'illumine pour la première fois.
          <br />
          <b>+{pv} PV</b>
          {first ? ` et la gloire d'avoir été le premier.` : '.'}
        </p>
        <button className="primary" onClick={onClose}>Voir le décompte</button>
      </div>
    </div>
  );
}
