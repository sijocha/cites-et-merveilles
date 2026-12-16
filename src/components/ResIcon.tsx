import { EMOJI_ICON, ICON_ART } from '../data/iconArt';
import { RES_ART } from '../data/resourceArt';
import type { Resource } from '../types/game';
import { RES_ICON, RES_LABEL } from '../ui/labels';

/** Matériau peint ; `big` pour les grands formats (Règles). Retombe sur l'emoji si l'image manque. */
export function ResIcon({ r, big, className = '' }: { r: Resource; big?: boolean; className?: string }) {
  const src = big ? RES_ART[r].big : RES_ART[r].mini;
  if (!src) return <>{RES_ICON[r]}</>;
  return <img className={`res-img ${big ? 'big' : ''} ${className}`} src={src} alt={RES_LABEL[r]} draggable={false} />;
}

/** Icône au trait (masque teinté par la couleur du texte). Retombe sur `fallback` si l'icône manque. */
export function Ico({ name, fallback = '', className = '' }: { name: string; fallback?: string; className?: string }) {
  const src = ICON_ART[name];
  if (!src) return <>{fallback}</>;
  return <span className={`ico ${className}`} role="img" aria-label={name} style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }} />;
}

const bare = (e: string) => e.replace(/\uFE0F/g, '');
const BY_EMOJI = new Map(Object.entries(RES_ICON).map(([r, e]) => [bare(e), r as Resource]));
const UI_ICON = new Map(Object.entries(EMOJI_ICON).filter(([, n]) => ICON_ART[n]).map(([e, n]) => [bare(e), n]));
const SPLIT = new RegExp(`(${[...BY_EMOJI.keys(), ...UI_ICON.keys()].join('|')})\\uFE0F?`, 'u');

/** Texte où les emojis de matériaux et d'interface sont remplacés par leurs versions peintes. */
export function IconText({ text }: { text: string }) {
  if (!SPLIT.test(text)) return <>{text}</>;
  return (
    <>
      {text.split(SPLIT).map((part, i) => {
        if (i % 2 === 0) return part;
        const r = BY_EMOJI.get(part);
        return r ? <ResIcon key={i} r={r} /> : <Ico key={i} name={UI_ICON.get(part)!} fallback={part} />;
      })}
    </>
  );
}
