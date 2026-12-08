// Prologue « parcours de l'architecte », en trois temps comme une mise en place :
// 1. ta terre (biome tiré au sort), 2. ta merveille (présentée en échafaudages), 3. ton origine.
import { useState } from 'react';
import { BIOMES } from '../data/biomes';
import { getOrigin } from '../data/origins';
import { getWonder } from '../data/wonders';
import { RULES } from '../engine/rules';
import { RES_ICON, RES_LABEL } from '../ui/labels';
import { RESOURCES, type GameState } from '../types/game';

export function Prologue({ game, onChoose }: { game: GameState; onChoose: (wonderId: string, originId: string) => void }) {
  const me = game.players[0];
  const rival = game.players[1];
  const choice = game.prologue[0];
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [wonder, setWonder] = useState(choice.wonders[0]);
  const [origin, setOrigin] = useState(choice.origins[0]);

  return (
    <main className="app prologue">
      <div className="pro-steps" aria-label={`Étape ${stage + 1} sur 3`}>
        {['Ta terre', 'Ta merveille', 'Ton origine'].map((t, i) => (
          <span key={t} className={i === stage ? 'on' : i < stage ? 'done' : ''}>{t}</span>
        ))}
      </div>

      {stage === 0 && (
        <>
          <p className="age-number">Prologue</p>
          <h1>Le parcours de l'architecte</h1>
          <p className="intro">
            Le souverain t'a confié son empire et sa bourse : {RULES.salary} pièces par tour pour bâtir. Tu pars de rien.
          </p>
          <section className="pro-block biome-card">
            <span className="pro-label">Ta terre, tirée au sort</span>
            <strong>{BIOMES[me.biome].name}</strong>
            <span>{BIOMES[me.biome].description}</span>
            <small>Ton rival règne sur un biome {BIOMES[rival.biome].name.toLowerCase()} : {BIOMES[rival.biome].description}</small>
          </section>
          <button className="primary big" onClick={() => setStage(1)}>Choisir ma merveille</button>
        </>
      )}

      {stage === 1 && (
        <>
          <h1>Quelle merveille bâtiras-tu ?</h1>
          <div className="wonder-tabs" role="tablist">
            {choice.wonders.map((id) => (
              <button key={id} role="tab" aria-selected={wonder === id} className={wonder === id ? 'on' : ''} onClick={() => setWonder(id)}>
                {getWonder(id).name}
              </button>
            ))}
          </div>
          <WonderShowcase wonderId={wonder} />
          <button className="primary big" onClick={() => setStage(2)}>Bâtir {getWonder(wonder).name}</button>
          <button className="link" onClick={() => setStage(0)}>Retour</button>
        </>
      )}

      {stage === 2 && (
        <>
          <h1>D'où viens-tu ?</h1>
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
          <button className="primary big" onClick={() => onChoose(wonder, origin)}>Prendre mes fonctions</button>
          <button className="link" onClick={() => setStage(1)}>Retour</button>
        </>
      )}
    </main>
  );
}

/** Présentation d'une merveille : le plan de l'architecte, tracé à l'encre. La merveille achevée ne se voit qu'une fois bâtie. */
export function WonderShowcase({ wonderId }: { wonderId: string }) {
  const w = getWonder(wonderId);
  const rows = Math.max(...w.steps.map((s) => s.cell[1])) + 1;
  const totals = RESOURCES.map((r) => [r, w.steps.reduce((s, st) => s + (st.recipe[r] ?? 0), 0)] as const).filter(([, n]) => n);
  const pv = w.steps.reduce((s, st) => s + st.pv, 0);
  return (
    <section className="showcase" key={wonderId}>
      <div className="blueprint">
        <div className="bp-title">
          <span>Plan de l'architecte</span>
          <strong>{w.name}</strong>
        </div>
        <div className="bp-plan" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
          {w.steps.map((st, i) => {
            const [col, row, span] = st.cell;
            return (
              <div
                key={i}
                className={`bp-block ${st.major ? 'major' : ''}`}
                style={{ gridColumn: `${col + 1} / span ${span}`, gridRow: rows - row, animationDelay: `${i * 120}ms` }}
              >
                <span className="bp-num">{i + 1}</span>
                <span className="bp-name">{st.major && '✦ '}{st.name}</span>
                <span className="bp-pv">{st.pv} PV</span>
              </div>
            );
          })}
        </div>
        <div className="bp-legend">
          <span>✦ grande étape : sceller par le sacrifice d'une carte</span>
          <span className="bp-compass" aria-hidden>✣</span>
        </div>
      </div>
      <p className="showcase-story">{w.story}</p>
      <ul className="showcase-facts">
        <li><b>{w.steps.length}</b> étapes, à monter dans l'ordre du plan</li>
        <li><b>{w.steps.filter((s) => s.major).length}</b> grandes étapes ✦</li>
        <li><b>{pv} PV</b> une fois achevée, +{RULES.firstWonderPv} si tu es le premier</li>
        <li>À quoi ressemblera-t-elle ? Tu ne le sauras qu'en la bâtissant.</li>
      </ul>
      <p className="showcase-res">
        Matériaux : {totals.map(([r, n]) => <span key={r} title={RES_LABEL[r]}>{n} {RES_ICON[r]}</span>)}
      </p>
    </section>
  );
}
