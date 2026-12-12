// La merveille dessinée comme un plan : chaque étape a sa place (pied gauche, pied droit, buste…).
// Les étapes ouvertes montrent leur recette et les matériaux déjà posés ; on touche un bloc pour le viser.
// Quand la merveille a ses calques peints, on montre la peinture qui grandit bloc par bloc (le bloc visé
// en fantôme) et les chantiers ouverts dessous ; sinon, le plan en blocs. Si le biome du joueur a son décor
// peint, la merveille s'y pose (ciel, décor, débarcadère, merveille, promontoire, en légère parallaxe).
import type { CSSProperties } from 'react';
import { biomeArt } from '../data/biomeArt';
import { wonderArt, type PlacedLayer } from '../data/wonderArt';
import { getWonder } from '../data/wonders';
import { availableSteps, remainingNeed } from '../engine/gameEngine';
import { RES_ICON, RES_LABEL } from '../ui/labels';
import { RESOURCES, type PlayerState } from '../types/game';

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
}

export function WonderView({ player, focus = null, waiting = null, onFocus, compact = false, overview = false, stage = false }: Props) {
  if (!player.wonderId) return null;
  const wonder = getWonder(player.wonderId);
  const open = availableSteps(player);
  const art = wonderArt(wonder.id, player.doneSteps, wonder.steps.length, overview || compact ? null : focus);
  const label = `${wonder.name} : ${player.doneSteps.length} étapes sur ${wonder.steps.length}`;
  const hint = !compact && !overview && onFocus && focus !== null && !player.wonderDone && (
    <div className="site-hint">
      {waiting === focus
        ? `✦ « ${wonder.steps[focus].name} » est remplie : sacrifie une carte du marché pour l'achever`
        : `Chantier visé : « ${wonder.steps[focus].name} », il manque ${RESOURCES.filter((r) => remainingNeed(player, focus)[r])
            .map((r) => `${remainingNeed(player, focus)[r]} ${RES_ICON[r]}`)
            .join(' ')}${wonder.steps[focus].major ? ' puis un sacrifice ✦' : ''}.${art ? '' : ' Touche un autre bloc ouvert pour changer.'}`}
    </div>
  );

  if (art) {
    const layer = (l: PlacedLayer, ghost = false) => (
      <img
        key={(ghost ? 'g-' : '') + l.key}
        className={`layer ${ghost ? 'ghost' : ''} ${ghost && waiting === focus ? 'waiting' : ''}`}
        src={l.src}
        alt=""
        draggable={false}
        style={{ left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%`, height: `${l.height}%` }}
      />
    );
    const biome = compact ? null : biomeArt(player.biome);
    const inBiome = (l: PlacedLayer, ghost = false) => {
      const at = biome!.placeWonder(l.box);
      return (
        <img
          key={(ghost ? 'g-' : '') + l.key}
          className={`layer ${ghost ? 'ghost' : ''} ${ghost && waiting === focus ? 'waiting' : ''}`}
          src={l.src}
          alt=""
          draggable={false}
          style={{ left: `${at.left}%`, top: `${at.top}%`, width: `${at.width}%`, height: `${at.height}%` }}
        />
      );
    };
    const decor = (l: { key: string; src: string; left: number; top: number; width: number; height: number }) => (
      <img key={l.key} className="decor" src={l.src} alt="" draggable={false}
        style={{ left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%`, height: `${l.height}%` }} />
    );
    // Vue d'ensemble : la scène se cadre sur la merveille entière (bâtie et à venir), pas seulement sur sa base.
    const frame = { '--bar': biome?.ratio, '--fx': biome?.focusX } as Record<string, number | undefined>;
    if (biome && (overview || stage)) {
      // Cadrage stable : l'emprise de la merveille achevée (bâtie + à venir), pour que la scène ne saute pas à chaque étape.
      const whole = stage || overview ? wonderArt(wonder.id, player.doneSteps, wonder.steps.length, 'reste') : art;
      const boxes = whole ? [...whole.layers, ...whole.ghost].map((l) => biome.placeWonder(l.box)) : [];
      if (boxes.length) {
        const x0 = Math.min(...boxes.map((b) => b.left)), x1 = Math.max(...boxes.map((b) => b.left + b.width));
        const y0 = Math.min(...boxes.map((b) => b.top)), y1 = Math.max(...boxes.map((b) => b.top + b.height));
        frame['--fx'] = (x0 + x1) / 200;
        frame['--fy'] = (y0 + y1) / 200;
      }
    }
    return (
      <div className={`wonder-view painted ${compact ? 'compact' : ''} ${overview ? 'overview' : ''} ${stage ? 'stage' : ''}`} role="img" aria-label={label}>
        {biome ? (
          <div className={`scene-box biome b-${player.biome} ${overview || stage ? 'contain' : ''}`} style={frame as CSSProperties}>
            <div className="biome-stage">
              <div className="plane far">{biome.back.filter((l) => l.key === 'ciel').map(decor)}</div>
              <div className="plane mid">
                {biome.back.filter((l) => l.key !== 'ciel').map(decor)}
                {art.layers.map((l) => inBiome(l))}
                {art.ghost.map((l) => inBiome(l, true))}
              </div>
              <div className="plane near">{biome.front.map(decor)}</div>
            </div>
            <div className="biome-mist" />
          </div>
        ) : (
          <div className="scene-box">
            <div className="scene" style={{ '--ar': art.ratio } as CSSProperties}>
              {art.layers.map((l) => layer(l))}
              {art.ghost.map((l) => layer(l, true))}
            </div>
          </div>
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
                          {RES_ICON[r]}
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
                        {RES_ICON[r]}
                      </span>
                    )),
                  )}
                </span>
              )}
              {state === 'locked' && (
                <span className="recipe">{RESOURCES.filter((r) => step.recipe[r]).map((r) => `${step.recipe[r]}${RES_ICON[r]}`).join(' ')}</span>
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
