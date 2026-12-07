// Merveille découpée en segments : chaque segment se remplit à mesure que la jauge monte.
import { getWonder } from '../data/wonders';
import type { PlayerState } from '../types/game';

interface Props {
  wonderId: string;
  player: PlayerState;
  label: string;
  rivalUnique: boolean;
  highlight?: boolean;
}

export function WonderTrack({ wonderId, player, label, rivalUnique, highlight }: Props) {
  const wonder = getWonder(wonderId);
  return (
    <div className={`wonder ${highlight ? 'active' : ''}`}>
      <div className="wonder-head">
        <span>{label}</span>
        <span className="wonder-gauge">
          Jauge {player.gauge.total} · 🧱 {player.gauge.bloc}
          {player.uniqueWonder && <b className="crown"> 👑 Merveille unique</b>}
        </span>
      </div>
      <div className="segments">
        {wonder.segments.map((seg, i) => {
          const prev = i === 0 ? { total: 0, blocs: 0 } : wonder.segments[i - 1];
          const built = i < player.segments;
          const locked = rivalUnique && i === wonder.segments.length - 1 && !built;
          const progress = built ? 1 : i === player.segments ? Math.max(0, Math.min(1, (player.gauge.total - prev.total) / (seg.total - prev.total))) : 0;
          const blocProgress = built ? 1 : i === player.segments ? Math.max(0, Math.min(1, (player.gauge.bloc - prev.blocs) / (seg.blocs - prev.blocs))) : 0;
          const state = built ? 'built' : locked ? 'locked' : i === player.segments ? 'progress' : 'empty';
          return (
            <div key={i} className={`segment ${state}`} title={`Segment ${i + 1} : ${seg.total} ressources dont ${seg.blocs} Blocs (cumulé)`}>
              {state === 'progress' && progress >= 1 && blocProgress < 1 && <span className="need">manque {seg.blocs - player.gauge.bloc} 🧱</span>}
              <div className="fill" style={{ height: `${progress * 100}%` }} />
              <div className="bloc-bar" style={{ width: `${blocProgress * 100}%` }} />
              <span className="seg-label">{locked ? '🔒' : built ? '✓' : `${Math.round(Math.min(progress, blocProgress) * 100)}%`}</span>
              <span className="seg-pv">{seg.pv} PV</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
