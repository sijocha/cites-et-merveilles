import type { GameState } from '../types/game';

const ROWS = [
  ['wonder', 'Segments de merveille'],
  ['unique', 'Merveille unique'],
  ['prestige', 'Prestige'],
  ['military', 'Assauts'],
  ['science', 'Science'],
  ['coins', 'Pièces'],
  ['total', 'Total'],
] as const;

export function EndGameModal({ game, onRestart }: { game: GameState; onRestart: () => void }) {
  const result = game.result!;
  const kind = { military: 'Suprématie militaire : 15 de Force', science: 'Découverte scientifique : 5 symboles', points: 'Décompte aux points' }[result.kind];
  return (
    <div className="modal">
      <div className="modal-box">
        <h2>{result.winner === 0 ? '🏆 Victoire !' : 'Défaite'}</h2>
        <p>{kind}</p>
        <table>
          <thead>
            <tr><th></th><th>Toi</th><th>IA</th></tr>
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
