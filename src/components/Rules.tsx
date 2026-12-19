// Règles du jeu, consultables à tout moment (menu de partie et accueil) : huit chapitres courts en onglets,
// chacun tient dans l'écran sans défilement. Les nombres viennent de RULES : la page suit les réglages.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { cardArt, CARD_BACK_MINI } from '../data/cardArt';
import { COIN_ART } from '../data/coinArt';
import { RULES } from '../engine/rules';
import { RES_LABEL, ROMAN, SYMBOL_ICON } from '../ui/labels';
import { RESOURCES, SCIENCE_SYMBOLS, type Family } from '../types/game';

import { Ico, IconText, ResIcon } from './ResIcon';

const plans = import.meta.glob<string>('../assets/plans/*.webp', { eager: true, query: '?url', import: 'default' });
const PLAN = plans['../assets/plans/phare_peint.webp'] ?? plans['../assets/plans/phare.webp'];

const Mini = ({ family, label }: { family: Family; label: string }) => {
  const art = cardArt(family);
  return (
    <figure className="rl-card">
      {art && <img src={art.mini} alt="" />}
      <figcaption>{label}</figcaption>
    </figure>
  );
};

const [loot1, loot2] = RULES.militaryLoot;

const CHAPTERS: { icon: string; title: string; art?: ReactNode; body: ReactNode }[] = [
  {
    icon: '🏛️',
    title: 'Le but',
    art: PLAN && <img className="rl-plan" src={PLAN} alt="" />,
    body: (
      <>
        <p>Deux architectes rivaux bâtissent chacun leur merveille. Trois chemins mènent à la victoire :</p>
        <ul>
          <li><b>La merveille</b> : achève-la la première. Après {RULES.graceTurnsPerPlayer} tours de préparatifs chacun, elle est inaugurée, la partie s'arrête et on compte les points de victoire (PV).</li>
          <li><b>La science</b> : réunis les {RULES.scienceVictory} symboles différents, et tu gagnes aussitôt.</li>
          <li><b>L'armée</b> : prends {RULES.militaryVictory} cases d'avance sur la piste militaire, et tu gagnes aussitôt.</li>
        </ul>
        <p>Si personne ne l'emporte avant la fin de l'Âge {ROMAN[3]}, le décompte des PV désigne le vainqueur.</p>
      </>
    ),
  },
  {
    icon: '⏳',
    title: 'Ton tour',
    art: COIN_ART.bigPile && <img className="rl-coin" src={COIN_ART.bigPile} alt="" />,
    body: (
      <ol>
        <li><b>Revenus</b> : le souverain te verse {RULES.salary} pièces, et tes bâtiments produisent.</li>
        <li><b>Achat</b> (facultatif) : 1 matériau, pour {RULES.buyPrice} pièces.</li>
        <li><b>Une carte</b> du marché, au choix :
          <ul>
            <li><b>Construire</b> : paie son coût, son effet s'applique.</li>
            <li><b>Vendre</b> : +{RULES.sellCoins} pièces.</li>
            <li><b>Réserver</b> (1 fois par Âge) : cachée à ton rival, à jouer ou vendre plus tard.</li>
            <li><b>Sacrifier</b> sous ta merveille, pour sceller une grande étape ✦.</li>
          </ul>
        </li>
        <li><b>Chantier</b> : pose tes matériaux sur une étape de ta merveille.</li>
      </ol>
    ),
  },
  {
    icon: '🂠',
    title: 'Le marché',
    art: (
      <div className="rl-market">
        {CARD_BACK_MINI && <img src={CARD_BACK_MINI} alt="" className="back" />}
        <Mini family="INFRASTRUCTURE" label="prenable" />
      </div>
    ),
    body: (
      <>
        <p>Chaque Âge, les cartes sont posées en rangées qui se chevauchent, certaines face cachée.</p>
        <ul>
          <li>Seules les cartes que <b>rien ne recouvre</b> sont prenables : elles ont une bordure dorée.</li>
          <li>Une carte cachée se retourne dès qu'elle est libérée. Prendre une carte peut donc en offrir une meilleure à ton rival.</li>
          <li>
            {RULES.picksPerTurn === 1
              ? 'On joue chacun son tour : une carte chacun, puis la main passe (A, B, A, B…).'
              : `On joue chacun son tour, ${RULES.picksPerTurn} cartes d'affilée (A, B, B, A…).`}{' '}
            L'Âge s'achève quand le marché est vide.
          </li>
        </ul>
      </>
    ),
  },
  {
    icon: '🏗️',
    title: 'Ta merveille',
    art: PLAN && <img className="rl-plan" src={PLAN} alt="" />,
    body: (
      <ul>
        <li>Elle se bâtit comme un plan : chaque étape a ses <b>prérequis</b> (une base avant une tour…) et sa <b>recette</b> de matériaux.</li>
        <li>Touche une étape ouverte pour y envoyer tes matériaux. Posés, ils ne craignent plus les raids, seulement le sabotage.</li>
        <li>Les grandes étapes ✦ demandent en plus le <b>sacrifice</b> d'une carte du marché.</li>
        <li>Chaque étape rapporte des PV. Le premier à achever sa merveille gagne +{RULES.firstWonderPv} PV. Son rival n'a plus que les {RULES.graceTurnsPerPlayer} tours de préparatifs pour avancer la sienne.</li>
      </ul>
    ),
  },
  {
    icon: '🧱',
    title: 'Les matériaux',
    body: (
      <>
        <div className="rl-res">
          {RESOURCES.map((r) => (
            <span key={r}><b><ResIcon r={r} big /></b>{RES_LABEL[r]}<small>Âge {ROMAN[RULES.unlockAge[r]]}</small></span>
          ))}
        </div>
        <ul>
          <li>Chaque matériau n'existe qu'à partir de son Âge : aucune merveille ne s'achève avant l'Âge {ROMAN[3]}.</li>
          <li>Ton stock est limité à {RULES.stockCap} matériaux. Au-delà, le surplus est perdu.</li>
          <li>Les cartes de Production rapportent des matériaux ou des pièces à chaque tour.</li>
        </ul>
      </>
    ),
  },
  {
    icon: '⚔️',
    title: "L'armée",
    art: <Mini family="MILITARY" label="Militaire" />,
    body: (
      <ul>
        <li>Un seul jeton pour deux armées : chaque point de Force le pousse vers ton camp. C'est la colonne de gauche.</li>
        <li>À {loot1.at} cases d'avance, ton rival perd {loot1.coins} pièces ; à {loot2.at}, il en perd {loot2.coins}. À {RULES.militaryVictory}, tu gagnes.</li>
        <li>En fin d'Âge, l'armée la plus forte lance un <b>Assaut</b> : {RULES.assaultPv.join(', ')} PV selon l'Âge, et des matériaux pillés.</li>
        <li><b>Raid</b> : certaines cartes détruisent des matériaux dans le stock adverse. <b>Sabotage</b> (1 fois par Âge) : sacrifie {RULES.sabotageForceCost} de Force pour détruire jusqu'à {RULES.sabotageDamage} matériaux sur son chantier.</li>
      </ul>
    ),
  },
  {
    icon: '🔬',
    title: 'La science',
    art: <Mini family="SCIENTIFIC" label="Science" />,
    body: (
      <>
        <p className="rl-symbols">{SCIENCE_SYMBOLS.map((s) => <Ico key={s} name={s} fallback={SYMBOL_ICON[s]} />)}</p>
        <ul>
          <li>Les cartes de Science portent un symbole. Réunis les {RULES.scienceVictory} différents pour gagner aussitôt.</li>
          <li>Un symbole en double n'est jamais perdu : il te fait choisir une <b>découverte</b> parmi celles exposées, un bonus permanent.</li>
          <li>Au décompte, chaque symbole différent vaut {RULES.pvPerSymbol} PV. Touche la colonne de droite pour voir les découvertes.</li>
        </ul>
      </>
    ),
  },
  {
    icon: '🏆',
    title: 'Le décompte',
    art: <Mini family="PRESTIGE" label="Monument" />,
    body: (
      <ul>
        <li><b>Merveille</b> : les PV de chaque étape achevée, et +{RULES.firstWonderPv} pour la première achevée.</li>
        <li><b>Monuments</b> : ces cartes ne font rien en partie, elles rapportent leurs PV à la fin.</li>
        <li><b>Armée</b> : les PV gagnés par tes Assauts.</li>
        <li><b>Science</b> : {RULES.pvPerSymbol} PV par symbole différent.</li>
        <li><b>Trésor</b> : 1 PV pour {RULES.coinsPerPv} pièces.</li>
      </ul>
    ),
  },
];

// Règles en parchemins superposés (JONATHAN 19/12) : une feuille de parchemin par chapitre, chacune avec son onglet de tissu
// cousu sur son bord gauche. Toucher un onglet remonte sa feuille sur la pile (animation) ; les autres restent dessous,
// seul leur onglet dépasse. Une feuille ne montre que son propre chapitre.
const TAB_TONES = ['vert', 'bleu', 'ocre'];
const TILTS = [-0.6, 0.5, -0.3, 0.7, -0.8, 0.3, -0.5, 0.6];

export function Rules({ onClose }: { onClose: () => void }) {
  // ordre de la pile, du dessous au dessus ; le premier chapitre est posé sur les autres
  const [order, setOrder] = useState<number[]>(() => CHAPTERS.map((_, k) => CHAPTERS.length - 1 - k));
  const i = order[order.length - 1];
  const go = (k: number) => setOrder((o) => (o[o.length - 1] === k ? o : [...o.filter((x) => x !== k), k]));
  return (
    <div className="rules-book rules-pile" role="dialog" aria-label="Règles du jeu">
      <div className="rb-scene">
        <div className="rb-pile" role="tablist" aria-label="Chapitres">
          {CHAPTERS.map((c, k) => {
            const top = k === i;
            return (
              <article key={c.title} className={`rb-sheet ${top ? 'dessus' : 'dessous'}`}
                style={{ '--k': k, '--z': order.indexOf(k), '--tilt': `${top ? TILTS[k] : TILTS[k] * 0.6}deg` } as CSSProperties}>
                <button role="tab" aria-selected={top} className={`rb-tab ${top ? 'on' : TAB_TONES[k % 3]}`} onClick={() => go(k)}>
                  <span aria-hidden><IconText text={c.icon} /></span>
                  <span>{c.title}</span>
                </button>
                <div className="rb-paper" aria-hidden={!top}>
                  {top && (
                    <>
                      <h2 className="rb-title"><IconText text={c.icon} /> {c.title}</h2>
                      <div className="rb-text">
                        {c.body}
                        {c.art && <div className="rb-art">{c.art}</div>}
                      </div>
                      {k > 0 && <button className="rb-turn prev" onClick={() => go(k - 1)}>‹ {CHAPTERS[k - 1].title}</button>}
                      {k < CHAPTERS.length - 1 && <button className="rb-turn next" onClick={() => go(k + 1)}>{CHAPTERS[k + 1].title} ›</button>}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        <button className="rb-close" onClick={onClose}>‹ Retour</button>
      </div>
    </div>
  );
}
