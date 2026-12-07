// Visite de la cité adverse : sa merveille, son stock, ses bâtiments. Sa réserve reste cachée.
import { BIOMES } from '../data/biomes';
import { getCard } from '../data/cards';
import { getWonder } from '../data/wonders';
import { distinctSymbols } from '../engine/gameEngine';
import { COIN, FAMILY_CLASS, RES_ICON, SYMBOL_ICON } from '../ui/labels';
import { RESOURCES, type PlayerState } from '../types/game';
import { WonderView } from './WonderView';

export function RivalCity({ player, onClose }: { player: PlayerState; onClose: () => void }) {
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-box rival-city" onClick={(e) => e.stopPropagation()}>
        <h2>Cité de {player.name}</h2>
        <p className="first">
          Biome {BIOMES[player.biome].name} · {getWonder(player.wonderId).name}
        </p>
        <WonderView player={player} />
        <div className="wallet">
          <span className="coins">{player.coins} {COIN}</span>
          {RESOURCES.map((r) => (
            <span key={r}>{RES_ICON[r]} {player.stock[r]}</span>
          ))}
        </div>
        <div className="wallet">
          <span>⚔️ {player.force}</span>
          <span>🔬 {distinctSymbols(player)}/5 {player.symbols.map((s) => SYMBOL_ICON[s]).join('')}</span>
          <span>Réserve : {player.reserved ? '1 carte cachée' : 'vide'}</span>
        </div>
        <div className="built-list">
          {player.built.map((id) => (
            <span key={id} className={`tag ${FAMILY_CLASS[getCard(id).family]}`}>{getCard(id).name}</span>
          ))}
          {player.built.length === 0 && <small>Aucun bâtiment pour l'instant.</small>}
        </div>
        <button className="primary" onClick={onClose}>Revenir à ma cité</button>
      </div>
    </div>
  );
}
