// Équilibre de l'écran : piste militaire en colonne à gauche, science en colonne à droite.
import { RULES } from '../engine/rules';
import { COIN, SYMBOL_ICON, SYMBOL_LABEL } from '../ui/labels';
import { SCIENCE_SYMBOLS, type PlayerState } from '../types/game';
import { Ico } from './ResIcon';
import { COIN_ART } from '../data/coinArt';

/**
 * Tir à la corde vertical : un seul jeton. En haut, ton armée l'emporte (victoire à 10) ;
 * en bas, celle du rival.
 */
export function MilitaryTrack({ me, ai }: { me: PlayerState; ai: PlayerState }) {
  const max = RULES.militaryVictory;
  const lead = Math.max(-max, Math.min(max, me.force - ai.force));
  const cells = Array.from({ length: max * 2 + 1 }, (_, i) => max - i);
  const lootAt = (n: number) => RULES.militaryLoot.findIndex((l) => l.at === Math.abs(n));
  const label = lead > 0 ? `tu mènes de ${lead}` : lead < 0 ? `le rival mène de ${-lead}` : 'égalité';
  return (
    <aside className="mtrack" aria-label={`Piste militaire : ${label} (Force ${me.force} contre ${ai.force})`}>
      <span className="mtrack-end" title="Victoire militaire">🏆</span>
      <div className="mtrack-cells">
        {cells.map((n) => {
          const li = lootAt(n);
          const taken = li >= 0 && (n > 0 ? me.militaryLoot.includes(li) : ai.militaryLoot.includes(li));
          const side = n > 0 ? 'theirs' : n < 0 ? 'mine' : 'center';
          return (
            <div key={n} className={`mcell ${side} ${Math.abs(n) === max ? 'goal' : ''} ${li >= 0 ? 'loot-cell' : ''}`}>
              {li >= 0 && n !== 0 && (
                <span className={`loot ${taken ? 'taken' : ''}`} title={`Palier ${Math.abs(n)} : l'adversaire perd ${RULES.militaryLoot[li].coins} pièces`}>
                  −{RULES.militaryLoot[li].coins}
                  {COIN_ART.face ? <img src={COIN_ART.face} alt="" draggable={false} /> : COIN}
                </span>
              )}
              {lead === n && <span className="pawn">⚔️</span>}
            </div>
          );
        })}
      </div>
      <span className="mtrack-end" title="Défaite militaire">💀</span>
      <small className="force-detail" title="Force : toi contre le rival"><b className="fd-me">{me.force}</b><i>–</i><b className="fd-ai">{ai.force}</b></small>
    </aside>
  );
}

/** Science des deux joueurs : deux colonnes peintes côte à côte, une par joueur (retour de JONATHAN 21/12),
 *  le rival à gauche (rouille), toi à droite (or). Chaque colonne porte son compte sur le chapiteau et le nom
 *  du joueur sous le socle. Victoire à 5 symboles différents. */
export function ScienceColumn({ me, ai, onOpen }: { me: PlayerState; ai: PlayerState; onOpen: () => void }) {
  const mine = new Set(me.symbols).size;
  const theirs = new Set(ai.symbols).size;
  const pillar = (p: PlayerState, who: 'ai' | 'me', n: number, label: string) => (
    <span className={`sp sp-${who}`}>
      <b className="sp-count">{n}/{RULES.scienceVictory}</b>
      {SCIENCE_SYMBOLS.map((s) => {
        const k = p.symbols.filter((x) => x === s).length;
        return (
          <span key={s} className={`sp-cell ${k ? 'lit' : ''}`} title={SYMBOL_LABEL[s]}>
            <Ico name={s} fallback={SYMBOL_ICON[s]} />
            {k > 1 && <span className="sp-dup">×{k}</span>}
          </span>
        );
      })}
      <span className="sp-who" aria-hidden>{label}</span>
    </span>
  );
  return (
    <button className="scol2" aria-label={`Science : rival ${theirs}/${RULES.scienceVictory}, toi ${mine}/${RULES.scienceVictory}`} onClick={onOpen}>
      {pillar(ai, 'ai', theirs, 'Rival')}
      {pillar(me, 'me', mine, 'Toi')}
      {me.discoveries.length > 0 && <span className="sp-disc">💡{me.discoveries.length}</span>}
    </button>
  );
}
