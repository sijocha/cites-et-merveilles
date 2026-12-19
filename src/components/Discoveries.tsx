// Les découvertes : celles qui sont exposées, et celles que chaque empire possède.
import { getDiscovery } from '../data/discoveries';
import { RULES } from '../engine/rules';
import type { GameState } from '../types/game';
import type { ReactNode } from 'react';
import { COIN_ART } from '../data/coinArt';
import { Ico, ResIcon } from './ResIcon';

/** Icônes peintes du jeu à la place des emojis (20/12). */
const DISC_ART: Record<string, ReactNode> = {
  architecture: <Ico name="merveille" />,
  commerce: <Ico name="marche" />,
  verrerie: <ResIcon r="verre" />,
  marbrerie: <ResIcon r="marbre" />,
  monnaie: COIN_ART.face ? <img className="disc-coin" src={COIN_ART.face} alt="" draggable={false} /> : null,
  entrepots: <ResIcon r="pierre" />,
  tactique: <Ico name="force" />,
  urbanisme: <Ico name="but" />,
};

export function DiscoveryList({ ids, selected, onSelect, compact = false }: { ids: string[]; selected?: string; onSelect?: (id: string) => void; compact?: boolean }) {
  return (
    <div className={`disc-list ${compact ? 'compact' : ''}`}>
      {ids.map((id) => {
        const d = getDiscovery(id);
        return (
          <button key={id} type="button" className={`disc ${selected === id ? 'on' : ''}`} disabled={!onSelect} onClick={() => onSelect?.(id)}>
            <span className="disc-icon">{DISC_ART[id] ?? d.icon}</span>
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
        {/* Le texte défile sous un fondu, sans barre, sans jamais passer sur le cadre. */}
        <div className="disc-scroll">
          <p className="intro">
            Réunis {RULES.scienceVictory} symboles différents pour gagner tout de suite. Chaque symbole existe sur deux cartes, dans deux Âges différents.
            Si tu as les deux, tu choisis une découverte parmi celles-ci :
          </p>
          <DiscoveryList ids={game.discoveryOffer} />
          <p className="pro-label">Tes découvertes</p>
          {me.discoveries.length ? <DiscoveryList ids={me.discoveries} /> : <small>Aucune pour l'instant.</small>}
          <p className="pro-label">Découvertes de {ai.name}</p>
          {ai.discoveries.length ? <DiscoveryList ids={ai.discoveries} /> : <small>Aucune pour l'instant.</small>}
        </div>
        <button className="primary" onClick={onClose}>Fermer</button>
      </div>
    </div>
  );
}
