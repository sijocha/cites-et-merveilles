// Les découvertes : celles qui sont exposées, et celles que chaque empire possède.
import { getDiscovery } from '../data/discoveries';
import { RULES } from '../engine/rules';
import type { GameState } from '../types/game';

export function DiscoveryList({ ids, selected, onSelect, compact = false }: { ids: string[]; selected?: string; onSelect?: (id: string) => void; compact?: boolean }) {
  return (
    <div className={`disc-list ${compact ? 'compact' : ''}`}>
      {ids.map((id) => {
        const d = getDiscovery(id);
        return (
          <button key={id} type="button" className={`disc ${selected === id ? 'on' : ''}`} disabled={!onSelect} onClick={() => onSelect?.(id)}>
            <span className="disc-icon">{d.icon}</span>
            <span>
              <strong>{d.name}</strong>
              <small>{d.description}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function DiscoveriesModal({ game, onClose }: { game: GameState; onClose: () => void }) {
  const [me, ai] = game.players;
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-box discoveries" onClick={(e) => e.stopPropagation()}>
        <h2>Science</h2>
        <p className="intro">
          Réunis {RULES.scienceVictory} symboles différents pour gagner tout de suite. Chaque fois que tu construis un symbole que tu as déjà,
          tu choisis une découverte parmi celles-ci :
        </p>
        <DiscoveryList ids={game.discoveryOffer} />
        <p className="pro-label">Tes découvertes</p>
        {me.discoveries.length ? <DiscoveryList ids={me.discoveries} /> : <small>Aucune pour l'instant.</small>}
        <p className="pro-label">Découvertes de {ai.name}</p>
        {ai.discoveries.length ? <DiscoveryList ids={ai.discoveries} /> : <small>Aucune pour l'instant.</small>}
        <button className="primary" onClick={onClose}>Fermer</button>
      </div>
    </div>
  );
}
