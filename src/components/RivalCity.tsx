// Visite de la cité adverse, en plein écran : son paysage et toute sa merveille (bâtie, et à venir en fantôme),
// ses ressources en bandeau. Sa réserve reste cachée. Un toucher sur la scène ou sur « ‹ Ma cité » ramène chez soi.
import { BIOMES } from '../data/biomes';
import { getCard } from '../data/cards';
import { getWonder } from '../data/wonders';
import { distinctSymbols } from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { COIN, FAMILY_CLASS, RES_ICON, RES_LABEL, SYMBOL_ICON } from '../ui/labels';
import { RESOURCES, type PlayerState } from '../types/game';
import { WonderView } from './WonderView';

export function RivalCity({ player, onClose }: { player: PlayerState; onClose: () => void }) {
  const wonder = getWonder(player.wonderId);
  return (
    <div className="rival-view" role="dialog" aria-label={`Cité de ${player.name}`} onClick={onClose}>
      <WonderView player={player} overview />
      <header className="rv-head" onClick={(e) => e.stopPropagation()}>
        <button className="rv-back" onClick={onClose}>‹ Ma cité</button>
        <div className="rv-title">
          <strong>Cité de {player.name}</strong>
          <small>{BIOMES[player.biome].name} · {wonder.name} · {player.doneSteps.length}/{wonder.steps.length} étapes</small>
        </div>
      </header>
      <aside className="rv-panel" onClick={(e) => e.stopPropagation()}>
        <div className="rv-row">
          <span className="rv-coins">{player.coins} {COIN}</span>
          {RESOURCES.map((r) => (
            <span key={r} title={RES_LABEL[r]}>{RES_ICON[r]} {player.stock[r]}</span>
          ))}
        </div>
        <div className="rv-row">
          <span title="Force">⚔️ {player.force}</span>
          <span title="Science">🔬 {distinctSymbols(player)}/{RULES.scienceVictory} {player.symbols.map((s) => SYMBOL_ICON[s]).join('')}</span>
          <span>🂠 {player.reserved ? 'réserve pleine' : 'réserve vide'}</span>
        </div>
        <div className="built-list">
          {player.built.map((id, i) => (
            <span key={id + i} className={`tag ${FAMILY_CLASS[getCard(id).family]}`}>{getCard(id).name}</span>
          ))}
          {player.built.length === 0 && <small>Aucun bâtiment pour l'instant.</small>}
        </div>
      </aside>
    </div>
  );
}
