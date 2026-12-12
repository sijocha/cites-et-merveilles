// Parcours avant la partie, en quatre étapes visibles : ton architecte, ta terre (au dé), ton origine, ta merveille.
// Décision de JONATHAN (11/12) : l'origine se choisit AVANT de découvrir les merveilles proposées.
// Partie rapide contre l'IA : le dé impose la terre. Partie complète : le dé propose deux terres, tu choisis.
// Chaque écran tient dans 844 × 390, sans défilement.
import { useEffect, useState, type CSSProperties } from 'react';
import { BIOMES, BIOME_IDS } from '../data/biomes';
import { biomeArt } from '../data/biomeArt';
import { aiName } from '../data/names';
import { getOrigin } from '../data/origins';
import { getWonder } from '../data/wonders';
import { choosePrologue, createGame } from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { RES_ICON, RES_LABEL } from '../ui/labels';
import { RESOURCES, type BiomeId, type GameState } from '../types/game';

export type PlayMode = 'rapide' | 'complete';

const ARCHITECT_KEY = 'cm-architecte';
export interface Architect {
  name: string;
  portrait: number;
  banner: number;
}
export const loadArchitect = (): Architect => {
  try {
    return { name: 'Toi', portrait: 0, banner: 0, ...JSON.parse(localStorage.getItem(ARCHITECT_KEY) ?? '{}') };
  } catch {
    return { name: 'Toi', portrait: 0, banner: 0 };
  }
};

/** Les six paires de terres possibles : chaque face du dé en désigne une (partie complète). */
const PAIRS: [BiomeId, BiomeId][] = BIOME_IDS.flatMap((a, i) => BIOME_IDS.slice(i + 1).map((b) => [a, b] as [BiomeId, BiomeId]));

const plans = import.meta.glob<string>('../assets/plans/*.webp', { eager: true, query: '?url', import: 'default' });
const planOf = (id: string) => plans[`../assets/plans/${id}.webp`];

/** Fond peint d'une terre : son ciel et son décor. */
export function biomeBackground(id: BiomeId): CSSProperties {
  const art = biomeArt(id);
  if (!art) return {};
  const sky = art.back.find((l) => l.key === 'ciel')?.src;
  const decor = art.back.find((l) => l.key === 'decor')?.src;
  return { backgroundImage: [decor, sky].filter(Boolean).map((u) => `url(${u})`).join(', '), backgroundSize: 'cover', backgroundPosition: 'center bottom, center' };
}

const STEPS = ['Architecte', 'Ta terre', 'Ton origine', 'Ta merveille'];

export function Pregame({ mode, onStart, onHome }: { mode: PlayMode; onStart: (g: GameState) => void; onHome: () => void }) {
  const [stage, setStage] = useState(0);
  const [arch, setArch] = useState<Architect>(loadArchitect);
  const [face, setFace] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [biome, setBiome] = useState<BiomeId | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [origin, setOrigin] = useState<string | null>(null);
  const [wonder, setWonder] = useState<string | null>(null);

  const offered: BiomeId[] = face === null ? [] : mode === 'rapide' ? [BIOME_IDS[face - 1]] : PAIRS[face - 1];

  // Le dé roule un instant, puis s'arrête. En partie rapide, 5 et 6 se relancent (4 terres).
  const roll = () => {
    setRolling(true);
    setBiome(null);
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      const f = 1 + Math.floor(Math.random() * 6);
      setFace(f);
      if (n >= 12 && (mode === 'complete' || f <= 4)) {
        clearInterval(t);
        setRolling(false);
        if (mode === 'rapide') setBiome(BIOME_IDS[f - 1]);
      }
    }, 90);
  };
  useEffect(() => {
    if (stage === 1 && face === null) roll();
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const toTerre = () => {
    const a = { ...arch, name: arch.name.trim() || 'Toi' };
    setArch(a);
    localStorage.setItem(ARCHITECT_KEY, JSON.stringify(a));
    setStage(1);
  };

  // La terre fixée, la partie est créée : les origines et les merveilles proposées sont tirées.
  const toOrigine = () => {
    if (!biome) return;
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    let g = createGame([{ name: arch.name, biome }, { name: aiName(seed), isAI: true }], seed);
    const ai = g.prologue[1];
    g = choosePrologue(g, 1, ai.wonders[seed % 2], ai.origins[(seed >> 1) % 2]);
    setGame(g);
    setOrigin(g.prologue[0].origins[0]);
    setWonder(g.prologue[0].wonders[0]);
    setStage(2);
  };

  const nav = (
    <nav className="pg-steps" aria-label={`Étape ${stage + 1} sur 4`}>
      {STEPS.map((t, i) => (
        <span key={t} className={i === stage ? 'on' : i < stage ? 'done' : ''}>
          {i + 1} · {t}
        </span>
      ))}
    </nav>
  );

  return (
    <main className="app pregame">
      {nav}

      {stage === 0 && (
        <section className="pg-body pg-arch">
          <div className="pg-portrait-big" aria-hidden>
            <span>Portrait {arch.portrait + 1}<br />à venir</span>
          </div>
          <div className="pg-arch-right">
            <label className="pg-name">
              Nom de l'architecte
              <input value={arch.name === 'Toi' ? '' : arch.name} placeholder="Ton nom" maxLength={18} onChange={(e) => setArch({ ...arch, name: e.target.value })} />
            </label>
            <h2>Ton portrait</h2>
            <div className="pg-grid">
              {Array.from({ length: 8 }, (_, i) => (
                <button key={i} className={`pg-portrait ${arch.portrait === i ? 'on' : ''}`} onClick={() => setArch({ ...arch, portrait: i })} aria-label={`Portrait ${i + 1}`}>
                  à venir
                </button>
              ))}
            </div>
            <h2>Ta bannière <small>le fond prendra la couleur de ta terre</small></h2>
            <div className="pg-grid">
              {Array.from({ length: 8 }, (_, i) => (
                <button key={i} className={`pg-banner shape-${i % 3} ${arch.banner === i ? 'on' : ''}`} onClick={() => setArch({ ...arch, banner: i })} aria-label={`Bannière ${i + 1}`}>
                  à venir
                </button>
              ))}
            </div>
          </div>
          <footer className="pg-foot">
            <button className="pg-back" onClick={onHome}>‹ Accueil</button>
            <button className="primary pg-next" onClick={toTerre}>Choisir ma terre ›</button>
          </footer>
        </section>
      )}

      {stage === 1 && (
        <section className="pg-body pg-terre">
          <p className="pg-lead">
            {rolling
              ? 'Le dé roule…'
              : mode === 'rapide'
                ? 'Partie rapide : le dé t’attribue ta terre.'
                : `Le dé a fait ${face} : deux terres te sont offertes. Choisis celle où tu bâtiras.`}
          </p>
          <div className={`pg-lands n${mode === 'rapide' ? 1 : 2}`}>
            {(rolling ? [] : offered).map((id, i) => (
              <button
                key={id}
                className={`pg-land ${biome === id ? 'on' : ''}`}
                style={{ ...biomeBackground(id), order: i * 2 }}
                onClick={() => setBiome(id)}
                disabled={mode === 'rapide'}
              >
                <span className="pg-land-text">
                  <strong>{BIOMES[id].name}</strong>
                  <span>{BIOMES[id].description}</span>
                </span>
              </button>
            ))}
            <div className="pg-die-box" style={{ order: 1 }}>
              <Die face={face ?? 1} rolling={rolling} />
              {!rolling && face !== null && mode === 'complete' && <small>Faces : une paire de terres chacune</small>}
            </div>
          </div>
          <footer className="pg-foot">
            <button className="pg-back" onClick={() => setStage(0)}>‹ Retour</button>
            <button className="primary pg-next" disabled={!biome || rolling} onClick={toOrigine}>
              {biome ? `Bâtir en terre ${BIOMES[biome].name.toLowerCase()} ›` : 'Choisis ta terre'}
            </button>
          </footer>
        </section>
      )}

      {stage === 2 && game && (
        <section className="pg-body pg-origine">
          <p className="pg-lead">D'où viens-tu ? Tu ne connais pas encore les merveilles qu'on te proposera.</p>
          <div className="pg-origins">
            {game.prologue[0].origins.map((id) => {
              const o = getOrigin(id);
              return (
                <button key={id} className={`pg-origin ${origin === id ? 'on' : ''}`} onClick={() => setOrigin(id)}>
                  <span className="pg-origin-art" aria-hidden>Illustration<br />à venir</span>
                  <span className="pg-origin-text">
                    <strong>{o.name}</strong>
                    <em>{o.story}</em>
                    <span>{o.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <footer className="pg-foot">
            <button className="pg-back" onClick={() => { setGame(null); setStage(1); }}>‹ Retour</button>
            <button className="primary pg-next" disabled={!origin} onClick={() => setStage(3)}>Voir les merveilles ›</button>
          </footer>
        </section>
      )}

      {stage === 3 && game && wonder && (
        <section className="pg-body pg-merveille">
          <div className="pg-wonder-tabs">
            <span className="pg-hint">Deux plans t'attendent :</span>
            {game.prologue[0].wonders.map((id) => (
              <button key={id} className={wonder === id ? 'on' : ''} onClick={() => setWonder(id)}>{getWonder(id).name}</button>
            ))}
            <p className="pg-hint">La merveille achevée ne se révèle qu'une fois bâtie.</p>
          </div>
          <Papyrus wonderId={wonder} />
          <WonderLegend wonderId={wonder} />
          <footer className="pg-foot">
            <button className="pg-back" onClick={() => setStage(2)}>‹ Retour</button>
            <button className="primary pg-next" onClick={() => onStart(choosePrologue(game, 0, wonder, origin!))}>
              Bâtir {getWonder(wonder).name.replace(/^(Le|La|Les) /, (m) => m.toLowerCase())}
            </button>
          </footer>
        </section>
      )}
    </main>
  );
}

/** Dé à six faces, dessiné ; il tremble pendant qu'il roule. */
function Die({ face, rolling }: { face: number; rolling: boolean }) {
  const pips: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [[30, 30], [70, 70]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[30, 30], [70, 30], [30, 70], [70, 70]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]],
  };
  return (
    <svg className={`die ${rolling ? 'rolling' : ''}`} viewBox="0 0 100 100" role="img" aria-label={rolling ? 'Le dé roule' : `Dé : ${face}`}>
      <rect x="8" y="8" width="84" height="84" rx="14" fill="#efe4cc" stroke="#6b5a40" strokeWidth="3" />
      {pips[face].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill="#9c4a30" />)}
    </svg>
  );
}

/** Plan de l'architecte sur papyrus : l'élévation de face tirée du gabarit 3D. */
function Papyrus({ wonderId }: { wonderId: string }) {
  const w = getWonder(wonderId);
  const src = planOf(wonderId);
  return (
    <figure className="papyrus" key={wonderId}>
      <figcaption>
        <span>Plan de l'architecte · élévation</span>
        <strong>{w.name}</strong>
      </figcaption>
      {src ? <img src={src} alt={`Plan de ${w.name} vu de face`} draggable={false} /> : <div className="papyrus-empty">Plan à venir</div>}
    </figure>
  );
}

function WonderLegend({ wonderId }: { wonderId: string }) {
  const w = getWonder(wonderId);
  const pv = w.steps.reduce((s, st) => s + st.pv, 0);
  const totals = RESOURCES.map((r) => [r, w.steps.reduce((s, st) => s + (st.recipe[r] ?? 0), 0)] as const).filter(([, n]) => n);
  return (
    <section className="pg-legend" aria-label="Étapes de la merveille">
      <h2>{w.steps.length} étapes · {pv} PV <small>+{RULES.firstWonderPv} si tu es le premier</small></h2>
      <ol>
        {w.steps.map((st, i) => (
          <li key={i}>
            <span>{st.major && '✦ '}{st.name}</span>
            <b>{st.pv} PV</b>
          </li>
        ))}
      </ol>
      <p className="pg-res">
        {totals.map(([r, n]) => <span key={r} title={RES_LABEL[r]}>{n} {RES_ICON[r]}</span>)}
      </p>
      <small className="pg-hint">✦ grande étape : scellée par le sacrifice d'une carte</small>
    </section>
  );
}
