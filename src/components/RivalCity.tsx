// Visite d'une cité en plein écran (la sienne ou celle du rival) : à gauche la piste militaire, puis le paysage et la
// merveille (seulement la partie bâtie), les cartes posées rangées par famille, et la science en colonne à droite.
// La réserve du rival reste cachée. Un onglet passe d'une cité à l'autre ; « ‹ Retour » ramène au jeu.
import { useState } from 'react';
import { BIOMES } from '../data/biomes';
import { getCard } from '../data/cards';
import { getDiscovery } from '../data/discoveries';
import { getWonder } from '../data/wonders';
import { RULES } from '../engine/rules';
import { COIN, describeCard, FAMILY_CLASS, FAMILY_LABEL, RES_LABEL, SYMBOL_ICON, SYMBOL_LABEL } from '../ui/labels';
import { RESOURCES, SCIENCE_SYMBOLS, type Family, type PlayerState } from '../types/game';
import { CardFace, CardThumb } from './CardFace';
import { MilitaryTrack } from './TelemetrySidebars';
import { WonderView } from './WonderView';
import { ResIcon } from './ResIcon';
import { Ico } from './ResIcon';

const FAMILIES: Family[] = ['INFRASTRUCTURE', 'MILITARY', 'SCIENTIFIC', 'PRESTIGE'];

/** La science d'une seule cité : ses symboles, ses doublons et ses découvertes. */
function CityScience({ player }: { player: PlayerState }) {
  const count = (s: string) => player.symbols.filter((x) => x === s).length;
  const distinct = new Set(player.symbols).size;
  return (
    <aside className="cv-sci" aria-label={`Science : ${distinct}/${RULES.scienceVictory}`}>
      <b className="cv-sci-head">🔬<br />{distinct}/{RULES.scienceVictory}</b>
      {SCIENCE_SYMBOLS.map((s) => (
        <span key={s} className={`symbol ${count(s) ? 'lit' : ''}`} title={SYMBOL_LABEL[s]}>
          <Ico name={s} fallback={SYMBOL_ICON[s]} />
          {count(s) > 1 && <span className="dup">×{count(s)}</span>}
        </span>
      ))}
      {player.discoveries.map((id) => (
        <span key={id} className="cv-disc" title={`${getDiscovery(id).name} : ${getDiscovery(id).description}`}>{getDiscovery(id).icon}</span>
      ))}
    </aside>
  );
}

export function RivalCity({ me, rival, start = 1, onClose }: { me: PlayerState; rival: PlayerState; start?: 0 | 1; onClose: () => void }) {
  const [who, setWho] = useState<0 | 1>(start);
  const [card, setCard] = useState<string | null>(null);
  const player = who === 0 ? me : rival;
  const wonder = getWonder(player.wonderId);
  const byFamily = (f: Family) => player.built.filter((id) => getCard(id).family === f);
  const dense = Math.max(...FAMILIES.map((f) => byFamily(f).length)) > 8;
  return (
    <div className="rival-view city-view" role="dialog" aria-label={`Cité de ${player.name}`}>
      <WonderView key={who} player={player} overview />
      <header className="rv-head">
        <button className="rv-back" onClick={onClose}>‹ Retour</button>
        <div className="cv-tabs" role="tablist">
          {[me, rival].map((p, i) => (
            <button key={i} role="tab" aria-selected={who === i} className={who === i ? 'on' : ''} onClick={() => { setWho(i as 0 | 1); setCard(null); }}>
              {i === 0 ? 'Ma cité' : `Cité de ${p.name}`}
            </button>
          ))}
        </div>
      </header>
      <div className="rv-title cv-title">
        <strong>{wonder.name}</strong>
        <small>{BIOMES[player.biome].name} · {player.doneSteps.length}/{wonder.steps.length} étapes</small>
      </div>

      <MilitaryTrack me={me} ai={rival} />

      <section className="cv-board" aria-label="Cartes posées">
        <div className="rv-row cv-stats">
          <span className="rv-coins">{player.coins} {COIN}</span>
          {RESOURCES.map((r) => (
            <span key={r} title={RES_LABEL[r]}><ResIcon r={r} /> {player.stock[r]}</span>
          ))}
          <span title="Force">⚔️ {player.force}</span>
          <span title="Réserve">🂠 {who === 0 && player.reserved ? getCard(player.reserved).name : player.reserved ? 'réserve pleine' : 'réserve vide'}</span>
        </div>
        <div className={`cv-cols ${dense ? 'dense' : ''}`}>
          {FAMILIES.map((f) => {
            const ids = byFamily(f);
            return (
              <div key={f} className={`cv-col ${FAMILY_CLASS[f]}`}>
                <h3>{FAMILY_LABEL[f]} <span>{ids.length}</span></h3>
                {ids.map((id, i) => (
                  <button key={id + i} className={`cv-card ${FAMILY_CLASS[f]} ${card === id ? 'on' : ''}`} onClick={() => setCard(card === id ? null : id)} title={describeCard(id)}>
                    <CardThumb cardId={id} />
                    <span>{getCard(id).name}</span>
                  </button>
                ))}
                {ids.length === 0 && <small className="cv-empty">aucune</small>}
              </div>
            );
          })}
        </div>
      </section>

      <CityScience player={player} />

      {card && (
        <div className="cv-zoom" onClick={() => setCard(null)}>
          <CardFace cardId={card} />
        </div>
      )}
    </div>
  );
}
