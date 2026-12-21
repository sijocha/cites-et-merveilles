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

/** Science des deux joueurs : à gauche ceux du rival, à droite les tiens (choix de JONATHAN, 21/12), à la même taille et chacun à sa couleur. Victoire à 5. */
export function ScienceColumn({ me, ai, onOpen }: { me: PlayerState; ai: PlayerState; onOpen: () => void }) {
  const count = (p: PlayerState, s: string) => p.symbols.filter((x) => x === s).length;
  const mine = new Set(me.symbols).size;
  const theirs = new Set(ai.symbols).size;
  return (
    <button className="scol" aria-label={`Science : toi ${mine}/${RULES.scienceVictory}, rival ${theirs}/${RULES.scienceVictory}`} onClick={onOpen}>
      <span className="scol-head"><b className="sc-ai" title={ai.name}>{theirs}/{RULES.scienceVictory}</b><b className="sc-me" title="Toi">{mine}/{RULES.scienceVictory}</b></span>
      <span className="scol-who sc-me" aria-hidden>Toi</span>
      <span className="scol-who sc-ai" aria-hidden>Rival</span>
      {SCIENCE_SYMBOLS.map((s) => (
        <span key={s} className="scol-row" title={SYMBOL_LABEL[s]}>
          <span className={`symbol rival ${ai.symbols.includes(s) ? 'lit' : ''}`}>
            <Ico name={s} fallback={SYMBOL_ICON[s]} />
            {count(ai, s) > 1 && <span className="dup">×{count(ai, s)}</span>}
          </span>
          <span className={`symbol me ${me.symbols.includes(s) ? 'lit' : ''}`}>
            <Ico name={s} fallback={SYMBOL_ICON[s]} />
            {count(me, s) > 1 && <span className="dup">×{count(me, s)}</span>}
          </span>
        </span>
      ))}
      {me.discoveries.length > 0 && <span className="scol-disc">💡{me.discoveries.length}</span>}
    </button>
  );
}
