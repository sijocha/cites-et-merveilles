// Règles du jeu, consultables à tout moment (menu de partie et accueil) : huit chapitres courts en onglets,
// chacun tient dans l'écran sans défilement. Les nombres viennent de RULES : la page suit les réglages.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { CARD_BACK } from '../data/cardArt';
import { CARDS } from '../data/cards';
import { COIN_ART } from '../data/coinArt';
import { RULES } from '../engine/rules';
import { RES_LABEL, ROMAN, SYMBOL_ICON } from '../ui/labels';
import { RESOURCES, SCIENCE_SYMBOLS, type Family } from '../types/game';

import { CardFace } from './CardFace';
import { Ico, IconText, ResIcon } from './ResIcon';

const plans = import.meta.glob<string>('../assets/plans/*.webp', { eager: true, query: '?url', import: 'default' });
const planOf = (m: string) => plans[`../assets/plans/${m}_peint.webp`] ?? plans[`../assets/plans/${m}.webp`];
const PLAN = planOf('phare');
/** Un plan de merveille glissé sous la feuille, comme sur un bureau encombré ; il s'agrandit d'un toucher. */
const planDeco = (m: string, cls: string, nom: string): Deco[] => {
  const src = planOf(m);
  return src ? [{ kind: 'sous', className: `rl-sous-plan ${cls}`, label: `Agrandir le plan : ${nom}`, node: <img src={src} alt="" />, zoom: <img className="rl-zoom-plan" src={src} alt={`Plan : ${nom}`} /> }] : [];
};
const PIECES: Deco[] = COIN_ART.bigPile ? [{ kind: 'epingle', className: 'rl-pin-pieces', label: 'Pièces', node: <img src={COIN_ART.bigPile} alt="" /> }] : [];

/** Une carte d'exemple par famille (la première de l'Âge I), montrée glissée sous le parchemin. */
const sample = (family: Family) => (CARDS.find((c) => c.family === family && c.age === 1) ?? CARDS.find((c) => c.family === family))!.id;

/** Ce qui se pose sur une feuille hors du texte : une image à cheval sur le bord, ou des cartes glissées sous le papier.
 *  `zoom` : ce qui s'affiche en grand au premier plan quand on la touche. */
type Deco = { kind: 'epingle' | 'sous' | 'plan'; className: string; node: ReactNode; zoom?: ReactNode; label: string };
const cardDeco = (family: Family, label: string, cls = ''): Deco => ({
  kind: 'sous', className: `rl-sous ${cls}`, label, node: <CardFace cardId={sample(family)} />, zoom: <CardFace cardId={sample(family)} />,
});

const [loot1, loot2] = RULES.militaryLoot;

const CHAPTERS: { icon: string; title: string; layout?: string; decos?: Deco[]; body: ReactNode }[] = [
  {
    icon: '🏛️',
    title: 'Le but',
    layout: 'l-marge',
    decos: [...planDeco('colosse', 'rl-plan-a', 'le Colosse'), ...planDeco('jardins', 'rl-plan-b', 'les Jardins')],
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
    decos: PIECES,
    body: (
      <ol>
        <li><b>Revenus</b> : le souverain te verse {RULES.salary} pièces, et tes bâtiments produisent.</li>
        <li><b>Achat</b> (facultatif) : 1 matériau, pour {RULES.buyPrice} pièces ({RULES.buyPrice + RULES.rareSurcharge.marbre} pour le Marbre).</li>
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
    decos: [
      ...(CARD_BACK ? [{ kind: 'sous' as const, className: 'rl-sous rl-dos', label: 'Agrandir le dos de carte', node: <img src={CARD_BACK} alt="" />, zoom: <img className="rl-zoom-dos" src={CARD_BACK} alt="Dos de carte" /> }] : []),
      cardDeco('INFRASTRUCTURE', 'Agrandir la carte de Production', 'rl-sous-2'),
      ...PIECES.map((d) => ({ ...d, className: 'rl-pin-pieces rl-pieces-bas' })),
    ],
    body: (
      <>
        <p>Chaque Âge, les cartes sont posées en rangées qui se chevauchent, certaines face cachée.</p>
        <ul>
          <li>Seules les cartes que <b>rien ne recouvre</b> sont prenables : elles ont une bordure dorée.</li>
          <li>Une carte cachée se retourne dès qu'elle est libérée. Prendre une carte peut donc en offrir une meilleure à ton rival.</li>
          <li><b>Chaînage</b> : une carte « Gratuite avec … » ne coûte rien si tu as déjà bâti la carte nommée.</li>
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
    layout: 'l-gauche',
    decos: PLAN ? [{ kind: 'plan', className: 'rl-grand-plan', label: 'Agrandir le plan', node: <img src={PLAN} alt="" />, zoom: <img className="rl-zoom-plan" src={PLAN} alt="Plan du Phare" /> }] : [],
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
    layout: 'l-planche',
    // Planche d'anatomie : les matériaux posés à même le parchemin, légendés à l'encre, mêlés au texte.
    decos: RESOURCES.map((r, k) => ({
      kind: 'epingle' as const, className: `rl-mat rl-mat-${k}`, label: RES_LABEL[r],
      node: <ResIcon r={r} big />,
    })),
    body: (
      <>
        <ul>
          <li>Chaque matériau n'existe qu'à partir de son Âge : aucune merveille ne s'achève avant l'Âge {ROMAN[3]}.</li>
          <li>Ta production remplit ton stock jusqu'à {RULES.stockCap} matériaux, le surplus est perdu. Acheter reste toujours possible.</li>
          <li>Les cartes de Production rapportent des matériaux ou des pièces à chaque tour.</li>
        </ul>
      </>
    ),
  },
  {
    icon: '⚔️',
    title: "L'armée",
    decos: [cardDeco('MILITARY', 'Agrandir la carte Militaire')],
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
    decos: [cardDeco('SCIENTIFIC', 'Agrandir la carte de Science')],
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
    decos: [cardDeco('PRESTIGE', 'Agrandir la carte Monument'), ...PIECES.map((d) => ({ ...d, className: 'rl-pin-pieces rl-pieces-bas' }))],
    body: (
      <ul>
        <li><b>Merveille</b> : les PV de chaque étape achevée, et +{RULES.firstWonderPv} pour la première achevée.</li>
        <li><b>Monuments</b> : ces cartes ne font rien en partie, elles rapportent leurs PV à la fin.</li>
        <li><b>Armée</b> : les PV gagnés par tes Assauts.</li>
        <li><b>Science</b> : {RULES.pvPerSymbol} PV par symbole différent.</li>
        <li><b>Trésor</b> : pièces et matériaux restants comptent ensemble, 1 PV pour {RULES.coinsPerPv}.</li>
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
  const [zoom, setZoom] = useState<ReactNode>(null);
  const go = (k: number) => setOrder((o) => (o[o.length - 1] === k ? o : [...o.filter((x) => x !== k), k]));
  return (
    <div className="rules-book rules-pile" role="dialog" aria-label="Règles du jeu">
      <div className="rb-scene">
        <div className="rb-pile" role="tablist" aria-label="Chapitres">
          {CHAPTERS.map((c, k) => {
            const top = k === i;
            return (
              <article key={c.title} className={`rb-sheet ${top ? 'dessus' : 'dessous'} ${c.layout ?? ''}`}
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
                      </div>
                      {k > 0 && <button className="rb-turn prev" onClick={() => go(k - 1)}>‹ {CHAPTERS[k - 1].title}</button>}
                      {k < CHAPTERS.length - 1 && <button className="rb-turn next" onClick={() => go(k + 1)}>{CHAPTERS[k + 1].title} ›</button>}
                    </>
                  )}
                </div>
                {top && c.decos?.map((d, j) => d.zoom ? (
                  <button key={j} className={`rl-deco rl-k-${d.kind} ${d.className}`} aria-label={d.label} onClick={() => setZoom(d.zoom)}>{d.node}</button>
                ) : (
                  <span key={j} className={`rl-deco rl-k-${d.kind} ${d.className}`} aria-hidden>{d.node}</span>
                ))}
              </article>
            );
          })}
        </div>
        <button className="rb-close" onClick={onClose}>‹ Retour</button>
      </div>
      {zoom && (
          <button className="rb-zoom" aria-label="Rétrécir" onClick={() => setZoom(null)}>
            <span className="rb-zoom-in">{zoom}</span>
          </button>
        )}
    </div>
  );
}
