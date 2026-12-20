// Face peinte d'une carte : illustration pleine carte, surcouche de lisibilité, puis le texte écrit par le jeu
// (coût dans la pastille, nom sur la plaque d'ardoise, icône dans le médaillon, effet sur le parchemin).
import { getCard } from '../data/cards';
import { cardArtFor } from '../data/cardArt';
import { cardGlyph, describeCard, FAMILY_CLASS, FAMILY_LABEL, ROMAN } from '../ui/labels';
import { IconText } from './ResIcon';

interface Props {
  cardId: string;
  /** Coût affiché (après réductions) ; à défaut, le coût imprimé. */
  cost?: number;
  affordable?: boolean;
}

export function CardFace({ cardId, cost, affordable = true }: Props) {
  const card = getCard(cardId);
  const art = cardArtFor(card.id);
  if (!art) return null;
  const effect = describeCard(card.id);
  // Dans le médaillon, le symbole seul (les nombres sont écrits sur le parchemin).
  const glyph = cardGlyph(card.id).replace(/[+\d]|\s?PV/g, '').trim();
  return (
    <div className={`card-face ${FAMILY_CLASS[card.family]}`} aria-label={`${card.name} : ${effect}`}>
      <img className="cf-illu" src={art.illu} alt="" draggable={false} />
      <img className="cf-overlay" src={art.overlay} alt="" draggable={false} />
      <span className={`cf-cost ${affordable ? '' : 'ko'}`}>{cost ?? card.coinCost}</span>
      <span className="cf-name" style={{ fontSize: `${Math.min(5.2, (5.2 * 16.5) / card.name.length).toFixed(2)}cqw` }}>{card.name}</span>
      {glyph && <span className="cf-glyph"><IconText text={glyph} /></span>}
      <span className="cf-text">
        <span className="cf-effect" style={effect.length > 34 ? { fontSize: `${Math.max(4.4, 6.2 - (effect.length - 34) * 0.06).toFixed(2)}cqw` } : undefined}><IconText text={effect} /></span>
        {card.chainFrom && <span className="cf-chain">Gratuite avec {card.chainFrom}</span>}
        <span className="cf-family">{FAMILY_LABEL[card.family]} · Âge {ROMAN[card.age]}</span>
      </span>
    </div>
  );
}

/** Vignette d'une carte (illustration du thème + médaillon de famille), pour les listes et les petits emplacements. */
export function CardThumb({ cardId, className = '' }: { cardId: string; className?: string }) {
  const card = getCard(cardId);
  const art = cardArtFor(card.id);
  if (!art) return null;
  return (
    <span className={`card-thumb ${FAMILY_CLASS[card.family]} ${className}`} aria-hidden="true">
      <img className="ct-art" src={art.mini} alt="" draggable={false} />
      {art.medallion && <img className="ct-med" src={art.medallion} alt="" draggable={false} />}
    </span>
  );
}
