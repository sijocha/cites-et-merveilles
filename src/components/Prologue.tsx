// Prologue « parcours de l'architecte » : ton biome (tiré au hasard), ta merveille parmi 2, ton origine parmi 2.
import { useState } from 'react';
import { BIOMES } from '../data/biomes';
import { getOrigin } from '../data/origins';
import { getWonder } from '../data/wonders';
import { RES_ICON } from '../ui/labels';
import { RESOURCES, type GameState } from '../types/game';
import { RULES } from '../engine/rules';

export function Prologue({ game, onChoose }: { game: GameState; onChoose: (wonderId: string, originId: string) => void }) {
  const me = game.players[0];
  const rival = game.players[1];
  const choice = game.prologue[0];
  const [wonder, setWonder] = useState(choice.wonders[0]);
  const [origin, setOrigin] = useState(choice.origins[0]);
  return (
    <main className="app prologue">
      <p className="age-number">Prologue</p>
      <h1>Le parcours de l'architecte</h1>
      <p className="intro">
        Le souverain t'a confié son empire et sa bourse : {RULES.salary} pièces par tour pour bâtir. Tu pars de rien.
      </p>

      <section className="pro-block biome-card">
        <span className="pro-label">Ton biome, tiré au sort</span>
        <strong>{BIOMES[me.biome].name}</strong>
        <span>{BIOMES[me.biome].description}</span>
        <small>Ton rival règne sur un biome {BIOMES[rival.biome].name.toLowerCase()} : {BIOMES[rival.biome].description}</small>
      </section>

      <section className="pro-block">
        <span className="pro-label">Quelle merveille bâtiras-tu ?</span>
        <div className="pro-options">
          {choice.wonders.map((id) => {
            const w = getWonder(id);
            const total = RESOURCES.map((r) => [r, w.steps.reduce((s, st) => s + (st.recipe[r] ?? 0), 0)] as const).filter(([, n]) => n);
            return (
              <button key={id} className={`pro-option ${wonder === id ? 'on' : ''}`} onClick={() => setWonder(id)}>
                <strong>{w.name}</strong>
                <span>{w.steps.length} étapes, dont {w.steps.filter((s) => s.major).length} grandes ✦</span>
                <span>{total.map(([r, n]) => `${n}${RES_ICON[r]}`).join(' ')}</span>
                <small>{w.description}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="pro-block">
        <span className="pro-label">D'où viens-tu ?</span>
        <div className="pro-options">
          {choice.origins.map((id) => {
            const o = getOrigin(id);
            return (
              <button key={id} className={`pro-option ${origin === id ? 'on' : ''}`} onClick={() => setOrigin(id)}>
                <strong>{o.name}</strong>
                <em>{o.story}</em>
                <span>{o.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <button className="primary big" onClick={() => onChoose(wonder, origin)}>Prendre mes fonctions</button>
    </main>
  );
}
