// Page d'aperçu (en dev : /apercu.html) : chaque merveille peinte, étape par étape, pour vérifier les calques.
// Coche ou décoche une étape ; le bloc visé s'affiche en fantôme. Pas incluse dans la version publiée.
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { WonderView } from './components/WonderView';
import { hasWonderArt } from './data/wonderArt';
import { WONDERS } from './data/wonders';
import { createGame, emptyBag } from './engine/gameEngine';
import type { PlayerState } from './types/game';
import './styles.css';

const base = createGame([{ name: 'Toi' }, { name: 'Rival', isAI: true }], 1).players[0];

function Apercu() {
  const params = new URLSearchParams(location.search);
  const [id, setId] = useState(params.get('merveille') ?? WONDERS[0].id);
  const [done, setDone] = useState<number[]>(params.get('etapes')?.split(',').filter(Boolean).map(Number) ?? []);
  const [focus, setFocus] = useState<number | null>(params.get('vise') ? Number(params.get('vise')) : null);
  const wonder = WONDERS.find((w) => w.id === id)!;
  const player: PlayerState = { ...base, wonderId: id, sites: wonder.steps.map(() => emptyBag()), doneSteps: done, wonderDone: done.length === wonder.steps.length };
  return (
    <main style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 12, padding: 12, height: '100dvh', boxSizing: 'border-box' }}>
      <section className="city mine" style={{ height: 300, gridArea: "auto" }}>
        <div className="wonder-title"><strong>{wonder.name}</strong><span>{done.length}/{wonder.steps.length}</span></div>
        <WonderView player={player} focus={focus} onFocus={setFocus} />
      </section>
      <div style={{ fontSize: 14 }}>
        <p>
          {WONDERS.map((w) => (
            <button key={w.id} className={w.id === id ? 'primary' : ''} onClick={() => { setId(w.id); setDone([]); setFocus(null); }}>
              {w.name}{hasWonderArt(w.id) ? '' : ' (plan)'}
            </button>
          ))}
        </p>
        {wonder.steps.map((s, i) => (
          <label key={i} style={{ display: 'block' }}>
            <input type="checkbox" checked={done.includes(i)} onChange={() => setDone(done.includes(i) ? done.filter((x) => x !== i) : [...done, i])} /> {i} · {s.name}
          </label>
        ))}
        <p><button onClick={() => setDone(wonder.steps.map((_, i) => i))}>Tout construire</button> <button onClick={() => setDone([])}>Tout retirer</button></p>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Apercu /></StrictMode>);
