// Face peinte d'une carte : illustration pleine carte, surcouche de lisibilité, puis le texte écrit par le jeu
// (coût dans la pastille, nom sur la plaque d'ardoise, icône dans le médaillon, effet sur le parchemin).
import { getCard } from '../data/cards';
import { cardArt } from '../data/cardArt';
import { cardGlyph, describeCard, FAMILY_CLASS, FAMILY_LABEL, ROMAN } from '../ui/labels';

interface Props {
  cardId: string;
  /** Coût affiché (après réductions) ; à défaut, le coût imprimé. */
  cost?: number;
  affordable?: boolean;
}

export function CardFace({ cardId, cost, affordable = true }: Props) {
  const card = getCard(cardId);
  const art = cardArt(card.family);
  if (!art) return null;
  const effect = describeCard(card.id);
  return (
    <div className={`card-face ${FAMILY_CLASS[card.family]}`} aria-label={`${card.name} : ${effect}`}>
      <img className="cf-illu" src={art.illu} alt="" draggable={false} />
      <img className="cf-overlay" src={art.overlay} alt="" draggable={false} />
      <span className={`cf-cost ${affordable ? '' : 'ko'}`}>{cost ?? card.coinCost}</span>
      <span className="cf-name">{card.name}</span>
      <span className="cf-glyph">{cardGlyph(card.id)}</span>
      <span className="cf-text">
        <span className="cf-effect">{effect}</span>
        <span className="cf-family">{FAMILY_LABEL[card.family]} · Âge {ROMAN[card.age]}</span>
      </span>
    </div>
  );
}
