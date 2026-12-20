// Portrait rond d'un architecte (médaillons de l'accueil et de l'écran de jeu). Sans portrait peint : l'initiale de son nom.
import { portraitMini } from '../data/architectArt';

export function Portrait({ index, name, className = '' }: { index: number; name: string; className?: string }) {
  const src = portraitMini(index);
  return (
    <span className={`portrait ${src ? 'painted' : ''} ${className}`} aria-hidden>
      {src ? <img src={src} alt="" draggable={false} /> : name.slice(0, 1)}
    </span>
  );
}
