// Écran de passage d'Âge : bilan de l'Âge écoulé, nouveau matériau, forme du marché, événement.
import { getEvent } from '../data/events';
import { LAYOUTS } from '../data/layouts';
import { RULES } from '../engine/rules';
import { AGE_NAME, RES_LABEL, ROMAN } from '../ui/labels';
import { RESOURCES, type GameState } from '../types/game';
import { ResIcon } from './ResIcon';

export function AgeTransition({ game, onStart }: { game: GameState; onStart: () => void }) {
  const event = getEvent(game.eventId);
  const layout = LAYOUTS[game.age].find((l) => l.name === game.layoutName);
  const first = game.players[game.order[0]];
  const recap = game.age > 1 ? game.log.filter((l) => /Assaut|Trêve|forces égales/.test(l.text)).slice(-1) : [];
  const unlocked = RESOURCES.filter((r) => RULES.unlockAge[r] === game.age);

  return (
    <div className="modal">
      <div className="modal-box age">
        <div className="age-col">
        <div className="age-number">Âge {ROMAN[game.age]}</div>
        <h2>{AGE_NAME[game.age]}</h2>

        {recap.map((l, i) => (
          <p key={i} className="recap">⚔️ {l.text}</p>
        ))}

        <p className="intro">
          {game.age === 1 ? 'Matériaux disponibles : ' : 'Nouveau matériau : '}
          <b>{unlocked.map((r, i) => <span key={r}>{i > 0 && ', '}<ResIcon r={r} /> {RES_LABEL[r]}</span>)}</b>
        </p>

        {layout && (
          <p className="intro">
            Le marché prend la forme de <b>{layout.name}</b> : {layout.description.toLowerCase()}
          </p>
        )}

        </div>
        <div className="age-col">
        <div className="event">
          <span className="event-label">Événement de l'Âge</span>
          <strong>{event.name}</strong>
          <em>{event.story}</em>
          <span>{event.description}</span>
        </div>

        <p className="first">{first.isAI ? `${first.name} ouvre cet Âge.` : 'Tu ouvres cet Âge.'} Ordre : A, B, B, A…</p>
        <button className="primary" onClick={onStart}>Commencer l'Âge {ROMAN[game.age]}</button>
        </div>
      </div>
    </div>
  );
}
