import type { GameState } from '../types/game';
import { RULES } from '../engine/rules';
import { IconText } from './ResIcon';

const ROWS = [
  ['wonder', 'Étapes de merveille'],
  ['first', 'Première merveille'],
  ['prestige', 'Prestige'],
  ['military', 'Assauts'],
  ['science', 'Science'],
  ['coins', 'Trésor (pièces et matériaux)'],
  ['total', 'Total'],
] as const;

export function EndGameModal({ game, onRestart }: { game: GameState; onRestart: () => void }) {
  const result = game.result!;
  const kind = {
    military: `Suprématie militaire : ${RULES.militaryVictory} cases d’avance sur la piste`,
    science: `Découverte scientifique : ${RULES.scienceVictory} symboles`,
    points: game.players.some((p) => p.wonderDone) ? 'La merveille est inaugurée : décompte aux points' : 'Décompte aux points',
  }[result.kind];
  return (
    <div className="modal">
      <div className="modal-box">
        <h2>{result.winner === 0 ? <><IconText text="🏆" /> Victoire !</> : 'Défaite'}</h2>
        <p>{kind}</p>
        <table>
          <thead>
            <tr><th></th><th>{game.players[0].name}</th><th>{game.players[1].name}</th></tr>
          </thead>
          <tbody>
            {ROWS.map(([k, label]) => (
              <tr key={k} className={k === 'total' ? 'total' : ''}>
                <td>{label}</td>
                <td>{result.scores[0][k]}</td>
                <td>{result.scores[1][k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="primary" onClick={onRestart}>Rejouer</button>
      </div>
    </div>
  );
}
