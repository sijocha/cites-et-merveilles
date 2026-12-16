// Ambiances météo animées, posées sur le paysage peint (accueil et écran de jeu).
// Trois matières par météo : une lumière (CSS), des nappes de brume (CSS) et des particules (canvas).
// Purement décoratif : aucun toucher n'est capté (pointer-events: none), aucune règle n'est lue.
// Animations réduites (réglage « calme » ou prefers-reduced-motion) : lumière et brume figées, pas de particules.
import { useEffect, useRef, useState } from 'react';
import type { BiomeId } from '../types/game';
import { GAME_WEATHER_MS, HOME_WEATHER_MS, WEATHERS, WEATHER_BY_BIOME, WEATHER_IDS, type WeatherId } from '../data/weather';
import { biomeBackground } from './Pregame';
import { useSettings } from '../ui/settings';

const pick = <T,>(list: T[], not?: T): T => {
  const pool = list.length > 1 && not !== undefined ? list.filter((x) => x !== not) : list;
  return pool[Math.floor(Math.random() * pool.length)];
};

/** `?meteo=givre` dans l'adresse impose une météo (pour la regarder de près). */
const forced = (): WeatherId | null => {
  const m = new URLSearchParams(location.search).get('meteo');
  return m && m in WEATHERS ? (m as WeatherId) : null;
};

/** Accueil : une météo au hasard, puis une autre toutes les ~24 s. */
export function useHomeWeather(): WeatherId {
  const [w, setW] = useState<WeatherId>(() => forced() ?? pick(WEATHER_IDS));
  useEffect(() => {
    if (forced()) return;
    const t = window.setInterval(() => setW((cur) => pick(WEATHER_IDS, cur)), HOME_WEATHER_MS);
    return () => window.clearInterval(t);
  }, []);
  return w;
}

/** En partie : la météo suit la terre du joueur, change à chaque Âge et de temps en temps. */
export function useGameWeather(biome: BiomeId, age: number): WeatherId {
  const pool = WEATHER_BY_BIOME[biome];
  const [w, setW] = useState<WeatherId>(() => forced() ?? (age <= 1 ? pool[0] : pick(pool)));
  const first = useRef(true);
  useEffect(() => {
    if (first.current || forced()) { first.current = false; return; }
    setW((cur) => pick(pool, cur));
  }, [age, biome]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (forced()) return;
    const t = window.setInterval(() => setW((cur) => pick(pool, cur)), GAME_WEATHER_MS);
    return () => window.clearInterval(t);
  }, [pool]);
  return w;
}

/** Garde l'ancienne météo le temps du fondu enchaîné. */
function useCrossfade(theme: WeatherId): { id: WeatherId; out: boolean }[] {
  const [list, setList] = useState([{ id: theme, out: false }]);
  useEffect(() => {
    setList((l) => (l[l.length - 1].id === theme ? l : [...l.filter((x) => x.id !== theme).map((x) => ({ ...x, out: true })), { id: theme, out: false }]));
    const t = window.setTimeout(() => setList((l) => l.filter((x) => !x.out)), 3200);
    return () => window.clearTimeout(t);
  }, [theme]);
  return list;
}

/** Paysage de la terre qui accompagne la météo (accueil seulement), en fondu enchaîné. */
export function WeatherBackdrop({ theme }: { theme: WeatherId }) {
  const list = useCrossfade(theme);
  return (
    <div className="wx-backdrop" aria-hidden>
      {list.map((x) => (
        <div key={x.id} className={`wx-backdrop-img ${x.out ? 'out' : ''}`} style={biomeBackground(WEATHERS[x.id].biome)} />
      ))}
    </div>
  );
}

/**
 * La météo elle-même. `part` sépare l'atmosphère (lumière, brume : « under », sous l'interface)
 * des particules et du bord d'écran (« over », par-dessus l'interface, comme sur la vitre). `intensity` règle la densité (1 sur l'accueil, moins en partie pour ne pas gêner la lecture).
 * `pulse` : changer sa valeur déclenche une bourrasque (par exemple quand une étape de la merveille est achevée).
 */
export function Weather({ theme, intensity = 1, pulse, part = 'all' }: { theme: WeatherId; intensity?: number; pulse?: number; part?: 'all' | 'under' | 'over' }) {
  const list = useCrossfade(theme);
  const { calm } = useSettings();
  const reduced = calm || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <div className="wx" aria-hidden>
      {list.map((x) => (
        <div key={x.id} className={`wx-layer wx-${x.id} ${x.out ? 'out' : ''}`}>
          {part !== 'over' && (
            <>
              <div className="wx-light" />
              <div className="wx-fog a" />
              <div className="wx-fog b" />
            </>
          )}
          {part !== 'under' && !reduced && <ParticleCanvas theme={x.id} intensity={intensity} pulse={x.out ? undefined : pulse} />}
          {part !== 'under' && <div className="wx-edge" />}
        </div>
      ))}
    </div>
  );
}

// ---------- Particules ----------

interface P {
  x: number; y: number; vx: number; vy: number;
  s: number; a: number; life: number; age: number;
  rot: number; vr: number; k: number; ph: number;
}

interface Ctx { w: number; h: number; t: number; wind: number; scale: number }

interface ThemeFx {
  /** Nombre de particules visées pour 844 × 390 à l'intensité 1. */
  count: number;
  spawn: (c: Ctx, initial: boolean) => P;
  step: (p: P, dt: number, c: Ctx) => void;
  draw: (g: CanvasRenderingContext2D, p: P, c: Ctx, sprites: Sprites) => void;
  /** Force du vent (−1..1+) selon le temps : les bourrasques. */
  wind?: (t: number) => number;
  /** Bourrasque : particules ajoutées d'un coup. */
  burst?: (c: Ctx) => P[];
  /** Effets sur la vitre (gouttes, givre) : dessinés à part, persistants. */
  glass?: { every: number; spawn: (c: Ctx) => P; step: (p: P, dt: number) => void; draw: (g: CanvasRenderingContext2D, p: P) => void };
  additive?: boolean;
}

type Sprites = Record<string, HTMLCanvasElement>;

const R = (a: number, b: number) => a + Math.random() * (b - a);
const base = (o: Partial<P>): P => ({ x: 0, y: 0, vx: 0, vy: 0, s: 1, a: 1, life: 10, age: 0, rot: 0, vr: 0, k: 0, ph: R(0, 6.28), ...o });

function glow(color: string, size = 64, core = 0.15): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, color);
  grad.addColorStop(core, color);
  grad.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function makeSprites(): Sprites {
  return {
    ember: glow('rgba(255,150,60,1)', 48, 0.12),
    emberHot: glow('rgba(255,220,140,1)', 48, 0.1),
    snow: glow('rgba(245,250,255,1)', 32, 0.35),
    mote: glow('rgba(255,226,150,1)', 48, 0.08),
    fog: glow('rgba(225,232,228,0.55)', 256, 0),
    fogWarm: glow('rgba(230,200,150,0.5)', 256, 0),
    spray: glow('rgba(225,240,245,1)', 24, 0.3),
  };
}

const drawSprite = (g: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, size: number, alpha: number) => {
  if (alpha <= 0.003) return;
  g.globalAlpha = Math.min(1, alpha);
  g.drawImage(img, x - size / 2, y - size / 2, size, size);
};

// Enveloppe d'apparition / disparition sur la durée de vie.
const env = (p: P, fadeIn = 0.15, fadeOut = 0.25) => {
  const u = p.age / p.life;
  return Math.max(0, Math.min(1, u / fadeIn, (1 - u) / fadeOut));
};

const FX: Record<WeatherId, ThemeFx> = {
  // Braises qui montent d'un brasier invisible, cendres grises qui retombent.
  braises: {
    count: 90,
    additive: true,
    wind: (t) => 0.25 + 0.35 * Math.sin(t * 0.21) + 0.2 * Math.sin(t * 0.73),
    spawn: (c, initial) => {
      const ash = Math.random() < 0.35;
      if (ash) return base({ k: 1, x: R(-40, c.w), y: initial ? R(0, c.h) : -10, vx: R(5, 20), vy: R(12, 30), s: R(1.5, 3.5) * c.scale, a: R(0.25, 0.55), life: R(10, 18), vr: R(-2, 2) });
      return base({ k: 0, x: R(0, c.w), y: initial ? R(c.h * 0.3, c.h) : c.h + 10, vx: R(-8, 8), vy: -R(25, 70), s: R(5, 13) * c.scale, a: R(0.55, 1), life: R(4, 9) });
    },
    step: (p, dt, c) => {
      if (p.k === 0) {
        p.vx += (Math.sin(c.t * 1.7 + p.ph) * 30 + c.wind * 40 - p.vx) * dt * 0.8;
        p.vy -= 4 * dt;
      } else {
        p.vx += (c.wind * 35 - p.vx) * dt * 0.5;
        p.rot += p.vr * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    },
    draw: (g, p, c, sp) => {
      if (p.k === 0) {
        const flick = 0.65 + 0.35 * Math.sin(c.t * 9 + p.ph * 3);
        const e = env(p, 0.1, 0.5);
        drawSprite(g, sp.ember, p.x, p.y, p.s * 2.2, p.a * e * flick * 0.7);
        drawSprite(g, sp.emberHot, p.x, p.y, p.s * 0.7, p.a * e * flick);
      } else {
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = p.a * env(p);
        g.fillStyle = '#b9b0a6';
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        g.restore();
        g.globalCompositeOperation = 'lighter';
      }
    },
    burst: (c) => Array.from({ length: 28 }, () => base({ k: 0, x: R(c.w * 0.2, c.w * 0.7), y: c.h + 5, vx: R(-40, 40), vy: -R(90, 160), s: R(6, 14) * c.scale, a: 1, life: R(2.5, 5) })),
  },

  // Neige fine et cristaux qui scintillent ; le givre gagne les bords de l'écran (CSS).
  givre: {
    count: 110,
    wind: (t) => 0.3 * Math.sin(t * 0.13) + 0.25 * Math.sin(t * 0.47 + 1),
    spawn: (c, initial) => {
      const depth = Math.random();
      if (Math.random() < 0.06) return base({ k: 1, x: R(0, c.w), y: R(0, c.h * 0.8), s: R(5, 10) * c.scale, a: R(0.5, 0.9), life: R(1.2, 2.5) });
      return base({ k: 0, x: R(-30, c.w + 30), y: initial ? R(0, c.h) : -10, vy: (12 + depth * 38) * c.scale, s: (1.5 + depth * depth * 6) * c.scale, a: 0.35 + depth * 0.5, life: R(12, 25), ph: R(0, 6.28) });
    },
    step: (p, dt, c) => {
      if (p.k === 1) return;
      p.x += (Math.sin(c.t * 0.9 + p.ph) * 14 + c.wind * 60) * dt * (p.s / 4);
      p.y += p.vy * dt;
    },
    draw: (g, p, _c, sp) => {
      if (p.k === 0) { drawSprite(g, sp.snow, p.x, p.y, p.s * 2, p.a * env(p, 0.05, 0.1)); return; }
      // Cristal : une petite étoile à quatre branches qui s'allume et s'éteint.
      const u = Math.sin((p.age / p.life) * Math.PI);
      g.globalAlpha = p.a * u;
      g.strokeStyle = '#eef8ff';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(p.x - p.s * u, p.y); g.lineTo(p.x + p.s * u, p.y);
      g.moveTo(p.x, p.y - p.s * u); g.lineTo(p.x, p.y + p.s * u);
      g.stroke();
      drawSprite(g, sp.snow, p.x, p.y, p.s * 0.8, u);
    },
    burst: (c) => Array.from({ length: 40 }, () => base({ k: 0, x: -20, y: R(0, c.h), vy: R(10, 40), vx: 0, s: R(2, 6) * c.scale, a: 0.8, life: R(3, 6), ph: R(0, 6) })),
  },

  // Vent chargé de sable : traînées horizontales, grains rapides, rafales.
  vent: {
    count: 90,
    wind: (t) => 0.65 + 0.35 * Math.sin(t * 0.35) * Math.sin(t * 0.11 + 2),
    spawn: (c, initial) => {
      const streak = Math.random() < 0.3;
      const y = R(-10, c.h * 1.05);
      if (streak) return base({ k: 1, x: initial ? R(0, c.w) : R(-260, -60), y, vx: R(380, 620) * c.scale, s: R(80, 240) * c.scale, a: R(0.18, 0.4), life: R(1.5, 3) });
      return base({ k: 0, x: initial ? R(0, c.w) : R(-40, -5), y, vx: R(260, 520) * c.scale, s: R(1, 2.6) * c.scale, a: R(0.5, 0.95), life: R(2, 4) });
    },
    step: (p, dt, c) => {
      const gust = 0.45 + c.wind;
      p.x += p.vx * gust * dt;
      p.y += Math.sin(c.t * 2.2 + p.ph + p.x * 0.01) * 22 * dt;
    },
    draw: (g, p) => {
      const e = env(p, 0.15, 0.3);
      if (p.k === 0) {
        g.globalAlpha = p.a * e;
        g.fillStyle = '#e8cf9f';
        g.fillRect(p.x, p.y, p.s * 2.5, p.s);
        return;
      }
      const grad = g.createLinearGradient(p.x - p.s, 0, p.x, 0);
      grad.addColorStop(0, 'rgba(240,220,180,0)');
      grad.addColorStop(1, 'rgba(245,228,195,1)');
      g.globalAlpha = p.a * e;
      g.strokeStyle = grad;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(p.x - p.s, p.y + 4 * Math.sin(p.ph));
      g.quadraticCurveTo(p.x - p.s / 2, p.y - 6, p.x, p.y);
      g.stroke();
    },
    burst: (c) => Array.from({ length: 50 }, () => base({ k: Math.random() < 0.4 ? 1 : 0, x: R(-300, 0), y: R(0, c.h), vx: R(500, 800) * c.scale, s: R(1, 160) * c.scale, a: R(0.15, 0.5), life: R(1.5, 2.5) })),
  },

  // Embruns : des vagues de gouttelettes balayent l'écran, quelques gouttes se posent sur la vitre et sèchent en laissant du sel.
  embruns: {
    count: 95,
    wind: (t) => 0.5 + 0.5 * Math.max(0, Math.sin(t * 0.5)) ** 3,
    spawn: (c, initial) => base({ k: 0, x: initial ? R(0, c.w) : R(-30, -5), y: R(c.h * 0.2, c.h * 1.1), vx: R(160, 320) * c.scale, vy: -R(20, 90) * c.scale, s: R(2, 5) * c.scale, a: R(0.5, 0.9), life: R(1.5, 3.5) }),
    step: (p, dt, c) => {
      p.vy += 60 * dt;
      p.x += p.vx * (0.5 + c.wind) * dt;
      p.y += p.vy * dt;
    },
    draw: (g, p, c, sp) => {
      // Gouttelette étirée dans le sens de sa course.
      const a = p.a * env(p, 0.1, 0.3);
      const k = 0.022 * (0.5 + c.wind);
      g.globalAlpha = a * 0.3;
      g.strokeStyle = '#e6f3f6';
      g.lineWidth = p.s * 0.6;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x - p.vx * k, p.y - p.vy * k); g.lineTo(p.x, p.y); g.stroke();
      drawSprite(g, sp.spray, p.x, p.y, p.s * 2, a);
    },
    burst: (c) => Array.from({ length: 70 }, () => base({ k: 0, x: R(-80, c.w * 0.3), y: R(c.h * 0.5, c.h * 1.1), vx: R(220, 420) * c.scale, vy: -R(80, 200) * c.scale, s: R(2, 5) * c.scale, a: 0.75, life: R(1.5, 3) })),
    glass: {
      every: 0.4,
      spawn: (c) => base({ x: R(0, c.w), y: R(0, c.h), s: R(2.5, 8) * c.scale, a: R(0.5, 0.9), life: R(5, 11), vy: 0 }),
      step: (p, dt) => {
        // Les plus grosses gouttes finissent par glisser.
        if (p.s > 6 && p.age > 1.5) { p.vy = Math.min(p.vy + 6 * dt, 18); p.y += p.vy * dt; }
      },
      draw: (g, p) => {
        const u = p.age / p.life;
        const grow = Math.min(1, p.age / 0.35);
        const r = p.s * grow;
        if (u < 0.8) {
          // Goutte : bord sombre en bas, reflet clair en haut à gauche (la lumière vient d'en haut à gauche).
          const a = p.a * Math.min(1, (0.8 - u) / 0.2);
          g.globalAlpha = a * 0.35;
          g.fillStyle = '#cfe3ea';
          g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill();
          g.globalAlpha = a * 0.55;
          g.strokeStyle = '#0d1a20';
          g.lineWidth = Math.max(0.8, r * 0.18);
          g.beginPath(); g.arc(p.x, p.y, r * 0.9, 0.2, Math.PI - 0.2); g.stroke();
          g.globalAlpha = a * 0.9;
          g.fillStyle = '#ffffff';
          g.beginPath(); g.arc(p.x - r * 0.35, p.y - r * 0.4, Math.max(0.6, r * 0.22), 0, 6.283); g.fill();
        }
        if (u > 0.55) {
          // Le sel qui reste quand la goutte a séché.
          g.globalAlpha = 0.35 * Math.min(1, (u - 0.55) / 0.15) * Math.min(1, (1 - u) / 0.2);
          g.strokeStyle = '#f4f1ea';
          g.lineWidth = 0.8;
          g.setLineDash([1.5, 2]);
          g.beginPath(); g.arc(p.x, p.y, p.s * 0.95, 0, 6.283); g.stroke();
          g.setLineDash([]);
        }
      },
    },
  },

  // Brume du fleuve : grandes nappes qui dérivent au ras de l'eau, poussières dorées dans les rayons.
  brume: {
    count: 34,
    wind: (t) => 0.15 * Math.sin(t * 0.07),
    spawn: (c, initial) => {
      if (Math.random() < 0.55) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        return base({ k: 0, x: initial ? R(-100, c.w + 100) : dir > 0 ? -250 * c.scale : c.w + 250 * c.scale, y: R(c.h * 0.35, c.h * 1.05), vx: dir * R(6, 18) * c.scale, s: R(260, 520) * c.scale, a: R(0.25, 0.55), life: R(30, 60), ph: Math.random() });
      }
      return base({ k: 1, x: R(0, c.w), y: R(c.h * 0.1, c.h * 0.85), vx: R(-6, 6), vy: R(-8, 3), s: R(4, 9) * c.scale, a: R(0.4, 0.9), life: R(6, 12) });
    },
    step: (p, dt, c) => {
      p.x += (p.vx + c.wind * 20) * dt;
      p.y += (p.vy + Math.sin(c.t * 0.6 + p.ph * 6) * (p.k ? 6 : 1.5)) * dt;
    },
    draw: (g, p, c, sp) => {
      if (p.k === 0) {
        g.globalCompositeOperation = 'source-over';
        drawSprite(g, p.ph > 0.7 ? sp.fogWarm : sp.fog, p.x, p.y, p.s, p.a * env(p, 0.2, 0.2));
        return;
      }
      g.globalCompositeOperation = 'lighter';
      drawSprite(g, sp.mote, p.x, p.y, p.s, p.a * env(p) * (0.5 + 0.5 * Math.sin(c.t * 2.5 + p.ph * 5)));
    },
    burst: (c) => Array.from({ length: 4 }, (_, i) => base({ k: 0, x: (c.w * (i + 0.5)) / 4, y: c.h * R(0.7, 1), vx: R(-10, 10), s: R(380, 600) * c.scale, a: 0.5, life: R(10, 16), ph: 0.2 })),
  },
};

function ParticleCanvas({ theme, intensity, pulse }: { theme: WeatherId; intensity: number; pulse?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<(() => void) | null>(null);
  const lastPulse = useRef(pulse);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const fx = FX[theme];
    const sprites = makeSprites();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const c: Ctx = { w: 1, h: 1, t: R(0, 100), wind: 0, scale: 1 };
    let parts: P[] = [];
    let glass: P[] = [];
    let glassClock = 0;
    let target = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      c.w = Math.max(1, r.width);
      c.h = Math.max(1, r.height);
      c.scale = Math.min(1.6, Math.max(0.7, c.h / 390));
      canvas.width = Math.round(c.w * dpr);
      canvas.height = Math.round(c.h * dpr);
      target = Math.round(fx.count * intensity * Math.min(1.8, (c.w * c.h) / (844 * 390)));
    };
    resize();
    parts = Array.from({ length: target }, () => fx.spawn(c, true)).map((p) => ({ ...p, age: R(0, p.life * 0.7) }));
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    burstRef.current = () => fx.burst && parts.push(...fx.burst(c));

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      c.t += dt;
      c.wind = fx.wind ? fx.wind(c.t) : 0;

      // Renouvellement : chaque particule morte ou sortie est remplacée.
      parts = parts.filter((p) => {
        p.age += dt;
        return p.age < p.life && p.x > -600 && p.x < c.w + 600 && p.y > -80 && p.y < c.h + 80;
      });
      while (parts.length < target) parts.push(fx.spawn(c, false));
      for (const p of parts) fx.step(p, dt, c);

      if (fx.glass) {
        glassClock += dt * intensity;
        if (glassClock > fx.glass.every && glass.length < 26 * intensity) { glassClock = 0; glass.push(fx.glass.spawn(c)); }
        glass = glass.filter((p) => (p.age += dt) < p.life);
        for (const p of glass) fx.glass.step(p, dt);
      }

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, c.w, c.h);
      g.globalCompositeOperation = fx.additive ? 'lighter' : 'source-over';
      for (const p of parts) fx.draw(g, p, c, sprites);
      g.globalCompositeOperation = 'source-over';
      if (fx.glass) for (const p of glass) fx.glass.draw(g, p);
      g.globalAlpha = 1;
    };
    const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);
    if (!document.hidden) start();
    return () => {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      burstRef.current = null;
    };
  }, [theme, intensity]);

  useEffect(() => {
    if (pulse !== undefined && pulse !== lastPulse.current) burstRef.current?.();
    lastPulse.current = pulse;
  }, [pulse]);

  return <canvas ref={ref} className="wx-canvas" />;
}
