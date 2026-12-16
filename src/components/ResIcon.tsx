import { RES_ART } from '../data/resourceArt';
import type { Resource } from '../types/game';
import { RES_ICON, RES_LABEL } from '../ui/labels';

/** Matériau peint ; `big` pour les grands formats (Règles). Retombe sur l'emoji si l'image manque. */
export function ResIcon({ r, big, className = '' }: { r: Resource; big?: boolean; className?: string }) {
  const src = big ? RES_ART[r].big : RES_ART[r].mini;
  if (!src) return <>{RES_ICON[r]}</>;
  return <img className={`res-img ${big ? 'big' : ''} ${className}`} src={src} alt={RES_LABEL[r]} draggable={false} />;
}

const BY_EMOJI = new Map(Object.entries(RES_ICON).map(([r, e]) => [e, r as Resource]));
const SPLIT = new RegExp(`(${Object.values(RES_ICON).join('|')})`, 'u');

/** Texte où les emojis de matériaux sont remplacés par les matériaux peints. */
export function IconText({ text }: { text: string }) {
  if (!SPLIT.test(text)) return <>{text}</>;
  return (
    <>
      {text.split(SPLIT).map((part, i) => {
        const r = BY_EMOJI.get(part);
        return r ? <ResIcon key={i} r={r} /> : part;
      })}
    </>
  );
}
