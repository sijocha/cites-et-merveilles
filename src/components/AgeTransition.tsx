// Écran de passage d'Âge : bilan de l'Âge écoulé, événement du nouvel Âge.
import { BIOMES } from '../data/biomes';
import { getEvent } from '../data/events';
import { getWonder } from '../data/wonders';
import { AGE_NAME, ROMAN } from '../ui/labels';
import type { GameState } from '../types/game';

export function AgeTransition({ game, onStart }: { game: GameState; onStart: () => void }) {
  const event = getEvent(game.eventId);
  const wonder = getWonder(game.wonderId);
  const firstName = game.players[game.order[0]].name;
  // Ce qui s'est passé à la fin de l'Âge précédent (Assaut).
  const recap = game.age > 1 ? game.log.filter((l) => /Assaut|Trêve|forces égales/.test(l.text)).slice(-1) : [];

  return (
    <div className="modal">
      <div className="modal-box age">
        <div className="age-number">Âge {ROMAN[game.age]}</div>
        <h2>{AGE_NAME[game.age]}</h2>

        {game.age === 1 && (
          <p className="intro">
            Deux empires se disputent le biome <b>{BIOMES[game.biome].name}</b>. Le premier à achever <b>{wonder.name}</b> la rendra unique.
            <br />
            <small>{BIOMES[game.biome].description}</small>
          </p>
        )}

        {recap.map((l, i) => (
          <p key={i} className="recap">⚔️ {l.text}</p>
        ))}

        <div className="event">
          <span className="event-label">Événement de l'Âge</span>
          <strong>{event.name}</strong>
          <em>{event.story}</em>
          <span>{event.description}</span>
        </div>

        <p className="first">{firstName === 'Toi' ? 'Tu ouvres cet Âge.' : `${firstName} ouvre cet Âge.`}</p>
        <button className="primary" onClick={onStart}>Commencer l'Âge {ROMAN[game.age]}</button>
      </div>
    </div>
  );
}
