// La merveille dessinée comme un plan : chaque étape a sa place (pied gauche, pied droit, buste…).
// Les étapes ouvertes montrent leur recette et les matériaux déjà posés ; on touche un bloc pour le viser.
// Quand la merveille a ses calques peints, on montre la peinture qui grandit bloc par bloc (le bloc visé
// en fantôme) et les chantiers ouverts dessous ; sinon, le plan en blocs. Si le biome du joueur a son décor
// peint, la merveille s'y pose (ciel, décor, débarcadère, merveille, promontoire, en légère parallaxe).
// Quand la paire biome × merveille a sa scène (sceneArt), la merveille est ancrée dans l'image : on part de
// l'esplanade aménagée peinte dans le paysage, les blocs prennent la lumière du biome, le bloc visé apparaît
// en construction (échafaudage) et, la merveille achevée, l'image complète de l'ambiance prend le relais.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { biomeArt } from '../data/biomeArt';
import { sceneArt } from '../data/sceneArt';
import { chantierUrl, wonderArt, type PlacedLayer } from '../data/wonderArt';
import { getWonder } from '../data/wonders';
import { availableSteps, remainingNeed } from '../engine/gameEngine';
import { RES_LABEL } from '../ui/labels';
import { RESOURCES, type PlayerState } from '../types/game';
import { ResIcon } from './ResIcon';

interface Props {
  player: PlayerState;
  focus?: number | null;
  waiting?: number | null;
  onFocus?: (step: number) => void;
  /** Vue réduite (cité rivale) : les blocs sans texte. */
  compact?: boolean;
  /** Vue d'ensemble (cité rivale en grand) : tout le décor visible, la merveille entière, seulement la partie bâtie (cadrage sur l'enveloppe entière). */
  overview?: boolean;
  /** Scène plein écran (écran de jeu) : le paysage couvre tout, cadré sur l'emprise complète de la merveille. */
  stage?: boolean;
  /** Inauguration : la merveille achevée se révèle bloc par bloc, de la base au sommet, puis s'illumine. */
  inaugurate?: boolean;
}

/** Les étapes qui viennent d'être achevées (pour les faire se poser avec poussière et lumière), pendant 2,4 s. */
function useFreshSteps(wonderId: string, done: number[]): number[] {
  const prev = useRef<{ id: string; done: number[] }>({ id: wonderId, done });
  const [fresh, setFresh] = useState<number[]>([]);
  useEffect(() => {
    const before = prev.current;
    prev.current = { id: wonderId, done };
    if (before.id !== wonderId) return;
    const added = done.filter((s) => !before.done.includes(s));
    if (!added.length) return;
    setFresh(added);
    const t = setTimeout(() => setFresh([]), 2400);
    return () => clearTimeout(t);
  }, [wonderId, done.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  return fresh;
}

export function WonderView({ player, focus = null, waiting = null, onFocus, compact = false, overview = false, stage = false, inaugurate = false }: Props) {
  const fresh = useFreshSteps(player.wonderId ?? '', player.doneSteps);
  if (!player.wonderId) return null;
  const wonder = getWonder(player.wonderId);
  const open = availableSteps(player);
  const art = wonderArt(wonder.id, player.doneSteps, wonder.steps.length, overview || compact ? null : focus);
  const label = `${wonder.name} : ${player.doneSteps.length} étapes sur ${wonder.steps.length}`;
  const hint = !compact && !overview && onFocus && focus !== null && !player.wonderDone && (
    <div className="site-hint">
      {waiting === focus ? (
        <>« {wonder.steps[focus].name} » est remplie : sacrifie une carte du marché pour l'achever</>
      ) : (
        <>
          <span className="sh-lead">Chantier visé : « {wonder.steps[focus].name} »</span>
          <span className="sh-need">
            il manque
            {RESOURCES.filter((r) => remainingNeed(player, focus)[r]).map((r) => (
              <span key={r} className="sh-res"><b>{remainingNeed(player, focus)[r]}</b><ResIcon r={r} /></span>
            ))}
            {wonder.steps[focus].major && <> puis un sacrifice</>}
            {art ? '' : ' · touche un autre bloc ouvert pour changer'}
          </span>
        </>
      )}
    </div>
  );

  if (art) {
    // Le bloc visé : sa version en construction si elle existe, sinon le fantôme qui respire.
    const ghostSrc = (l: PlacedLayer) => scene?.chantier(l.key) ?? chantierUrl(wonder.id, l.key);
    const ghostClass = (l: PlacedLayer) => `${ghostSrc(l) ? 'chantier' : 'ghost'} ${waiting === focus ? 'waiting' : ''}`;
    const layer = (l: PlacedLayer, ghost = false) => (
      <img
        key={(ghost ? 'g-' : '') + l.key}
        className={`layer ${ghost ? ghostClass(l) : ''} ${!ghost && l.step !== null && fresh.includes(l.step) ? 'fresh' : ''}`}
        src={ghost ? ghostSrc(l) ?? l.src : l.src}
        alt=""
        draggable={false}
        style={{ left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%`, height: `${l.height}%` }}
      />
    );
    // Ordre de révélation à l'inauguration : de la base (bas de l'image) vers le sommet.
    const sorted = [...art.layers].sort((a, b) => b.box[1] + b.box[3] - (a.box[1] + a.box[3]));
    const order = (l: PlacedLayer) => Math.max(0, sorted.indexOf(l));
    const biome = compact ? null : biomeArt(player.biome);
    const scene = biome ? sceneArt(player.biome, wonder.id) : null;
    const placeWonder = scene ? scene.placeWonder : biome?.placeWonder;
    const built = player.doneSteps.length >= wonder.steps.length;
    // Poussière et éclat au pied de chaque bloc qui vient de se poser.
    const dust = (l: PlacedLayer) => {
      const at = placeWonder ? placeWonder(l.box) : l;
      return (
        <span key={'d-' + l.key} className="dust" style={{ left: `${at.left + at.width / 2}%`, top: `${at.top + at.height * 0.92}%`, width: `${at.width * 0.9}%` }} aria-hidden>
          {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--k': i } as CSSProperties} />)}
        </span>
      );
    };
    const freshLayers = art.layers.filter((l) => l.step !== null && fresh.includes(l.step));
    const inBiome = (l: PlacedLayer, ghost = false) => {
      const at = placeWonder!(l.box);
      return (
        <img
          key={(ghost ? 'g-' : '') + l.key}
          className={`layer ${ghost ? ghostClass(l) : ''} ${!ghost && l.step !== null && fresh.includes(l.step) ? 'fresh' : ''}`}
          src={ghost ? ghostSrc(l) ?? l.src : (scene?.layer(l.key) ?? l.src)}
          alt=""
          draggable={false}
          style={{ left: `${at.left}%`, top: `${at.top}%`, width: `${at.width}%`, height: `${at.height}%`, ...(inaugurate ? { animationDelay: `${0.5 + order(l) * 0.38}s` } : {}) }}
        />
      );
    };
    const decor = (l: { key: string; src: string; left: number; top: number; width: number; height: number }) => (
      <img key={l.key} className="decor" src={l.src} alt="" draggable={false}
        style={{ left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%`, height: `${l.height}%` }} />
    );
    // Vue d'ensemble : la scène se cadre sur la merveille entière (bâtie et à venir), pas seulement sur sa base.
    const frame = { '--bar': biome?.ratio, '--fx': biome?.focusX } as Record<string, number | undefined>;
    let union: { x0: number; x1: number; y0: number; y1: number } | null = null;
    if (biome && (overview || stage)) {
      // Cadrage stable : l'emprise de la merveille achevée (bâtie + à venir), pour que la scène ne saute pas à chaque étape.
      const whole = stage || overview ? wonderArt(wonder.id, player.doneSteps, wonder.steps.length, 'reste') : art;
      const boxes = whole ? [...whole.layers, ...whole.ghost].map((l) => placeWonder!(l.box)) : [];
      if (boxes.length) {
        const x0 = Math.min(...boxes.map((b) => b.left)), x1 = Math.max(...boxes.map((b) => b.left + b.width));
        const y0 = Math.min(...boxes.map((b) => b.top)), y1 = Math.max(...boxes.map((b) => b.top + b.height));
        frame['--fx'] = (x0 + x1) / 200;
        frame['--fy'] = (y0 + y1) / 200;
        union = { x0, x1, y0, y1 };
      }
    }
    return (
      <div className={`wonder-view painted ${compact ? 'compact' : ''} ${overview ? 'overview' : ''} ${stage ? 'stage' : ''} ${inaugurate ? 'inaugurate' : ''}`} role="img" aria-label={label}>
        {biome ? (
          <div className={`scene-box biome b-${player.biome} ${overview || stage ? 'contain' : ''}`} style={frame as CSSProperties}>
            <div className={`biome-stage ${fresh.length && !inaugurate ? 'settle' : ''}`}>
              <div className="plane far">{biome.back.filter((l) => l.key === 'ciel').map(decor)}</div>
              <div className="plane mid">
                {biome.back.filter((l) => l.key !== 'ciel').map(decor)}
                {/* L'esplanade peinte dans le paysage remplace le socle des calques. */}
                {scene && decor({ key: 'esplanade', ...scene.esplanade })}
                {(scene ? art.layers.filter((l) => !l.key.startsWith('00_')) : art.layers).map((l) => inBiome(l))}
                {scene?.finale && built && (
                  <img className="decor scene-finale" src={scene.finale.src} alt="" draggable={false}
                    style={{ left: `${scene.finale.left}%`, top: `${scene.finale.top}%`, width: `${scene.finale.width}%`, height: `${scene.finale.height}%`,
                      ...(inaugurate ? { animationDelay: `${0.8 + sorted.length * 0.38}s` } : {}) }} />
                )}
                {/* 20/12 : plus de chantier ni de fantôme du bloc visé sur l'écran de jeu, seulement ce qui est bâti. */}
                {!stage && art.ghost.map((l) => inBiome(l, true))}
                {freshLayers.map(dust)}
                {inaugurate && union && (
                  <div className="inaug-glow" style={{ left: `${union.x0}%`, top: `${union.y0}%`, width: `${union.x1 - union.x0}%`, height: `${union.y1 - union.y0}%`, animationDelay: `${0.8 + sorted.length * 0.38}s` }} />
                )}
              </div>
              <div className="plane near">{biome.front.map(decor)}</div>
            </div>
            <div className="biome-mist" />
          </div>
        ) : (
          <div className="scene-box">
            <div className="scene" style={{ '--ar': art.ratio } as CSSProperties}>
              {art.layers.map((l) => layer(l))}
              {!stage && art.ghost.map((l) => layer(l, true))}
              {freshLayers.map(dust)}
            </div>
          </div>
        )}
        {stage && fresh.length > 0 && (
          <div className="step-banner" key={fresh.join(',')}>✦ « {wonder.steps[fresh[0]].name} » achevée{fresh.length > 1 ? ` (+${fresh.length - 1})` : ''} ✦</div>
        )}
        {!compact && !overview && open.length > 0 && !player.wonderDone && (
          <div className="sites" aria-label="Chantiers ouverts">
            {open.map((i) => {
              const step = wonder.steps[i];
              const site = player.sites[i];
              return (
                <button
                  key={i}
                  type="button"
                  className={`site ${step.major ? 'major' : ''} ${focus === i ? 'focus' : ''} ${waiting === i ? 'waiting' : ''}`}
                  disabled={!onFocus}
                  onClick={() => onFocus?.(i)}
                  title={`${step.name} · ${step.pv} PV`}
                >
                  <span className="site-name">{step.major && '✦ '}{step.name}</span>
                  <span className="slots">
                    {RESOURCES.flatMap((r) =>
                      Array.from({ length: step.recipe[r] ?? 0 }, (_, k) => (
                        <span key={r + k} className={`slot ${k < site[r] ? 'full' : ''}`} title={RES_LABEL[r]}>
                          <ResIcon r={r} />
                        </span>
                      )),
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {hint}
      </div>
    );
  }

  const rows = Math.max(...wonder.steps.map((s) => s.cell[1])) + 1;
  return (
    <div className={`wonder-view ${compact ? 'compact' : ''}`} aria-label={label}>
      <div className="plan" style={{ gridTemplateRows: `repeat(${rows}, auto)` }}>
        {wonder.steps.map((step, i) => {
          const done = player.doneSteps.includes(i);
          const isOpen = open.includes(i);
          const state = done ? 'built' : isOpen ? 'open' : 'locked';
          const [col, row, span] = step.cell;
          const style = { gridColumn: `${col + 1} / span ${span}`, gridRow: rows - row };
          const site = player.sites[i];
          return (
            <button
              key={i}
              type="button"
              className={`block ${state} ${step.major ? 'major' : ''} ${focus === i ? 'focus' : ''} ${waiting === i ? 'waiting' : ''}`}
              style={style}
              disabled={!isOpen || !onFocus}
              onClick={() => onFocus?.(i)}
            >
              {!compact && <>
              <span className="block-name">{step.major && '✦ '}{step.name}</span>
              {state === 'open' && (
                <span className="slots">
                  {RESOURCES.flatMap((r) =>
                    Array.from({ length: step.recipe[r] ?? 0 }, (_, k) => (
                      <span key={r + k} className={`slot ${k < site[r] ? 'full' : ''}`} title={RES_LABEL[r]}>
                        <ResIcon r={r} />
                      </span>
                    )),
                  )}
                </span>
              )}
              {state === 'locked' && (
                <span className="recipe">{RESOURCES.filter((r) => step.recipe[r]).map((r) => <span key={r}>{step.recipe[r]}<ResIcon r={r} /></span>)}</span>
              )}
              <span className="block-pv">{step.pv} PV</span>
              </>}
            </button>
          );
        })}
      </div>
      {hint}
    </div>
  );
}
