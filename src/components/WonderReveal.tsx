// Inauguration : le jour où la merveille s'illumine devant le peuple. C'est la fin de la partie.
// Scène peinte plein écran : à la tombée du jour, la merveille se dresse bloc par bloc, de la base au sommet,
// puis la lumière revient et elle s'illumine (halo, rayons, étincelles). Le récit est à droite.
import type { CSSProperties } from 'react';
import { getWonder } from '../data/wonders';
import type { PlayerState } from '../types/game';
import { WonderView } from './WonderView';

export function WonderReveal({ player, isMe, first, onClose }: { player: PlayerState; isMe: boolean; first: boolean; onClose: () => void }) {
  const w = getWonder(player.wonderId);
  const pv = w.steps.reduce((s, st) => s + st.pv, 0);
  return (
    <div className="inaug" role="dialog" aria-label={`Inauguration : ${w.name}`}>
      <div className="inaug-scene">
        <WonderView player={player} overview inaugurate />
        <div className="inaug-sparks" aria-hidden>
          {Array.from({ length: 14 }, (_, k) => <i key={k} style={{ '--k': k, '--d': 4 + ((k * 7) % 10) * 0.32 } as CSSProperties} />)}
        </div>
      </div>
      <div className="inaug-panel">
        <p className="age-number">Inauguration</p>
        <h2>{w.name}</h2>
        <p className="showcase-story">{w.story}</p>
        <p>
          {isMe ? 'Ton peuple' : `Le peuple de ${player.name}`} se presse au pied de la merveille : elle s'illumine pour la première fois.
        </p>
        <p className="inaug-pv"><b>+{pv} PV</b>{first ? ` et la gloire d'avoir été le premier` : ''}</p>
        <button className="primary" onClick={onClose}>Voir le décompte</button>
      </div>
    </div>
  );
}
