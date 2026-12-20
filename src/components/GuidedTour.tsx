// Première partie guidée : une vraie partie contre l'IA, avec un guide qui montre chaque partie de l'écran
// au moment où elle sert. Le moteur et les données ne changent pas : la partie est seulement préparée
// (terre Littorale, le Phare, le joueur commence) et l'interface affiche des bulles par-dessus.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { BIOMES } from '../data/biomes';
import { aiName } from '../data/names';
import { getWonder } from '../data/wonders';
import { awaitingSacrifice, bagTotal, buyPrice, choosePrologue, createGame, isUnlocked, stockCap } from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { RESOURCES, type GameState } from '../types/game';
import { IconText } from './ResIcon';

/** Mémorise que la partie guidée a été jouée (ou passée) : l'accueil ne la met plus en avant. */
export const TUTORIAL_KEY = 'cm-tutorial-v05';
export const tutorialDone = () => !!localStorage.getItem(TUTORIAL_KEY);
export const markTutorialDone = () => localStorage.setItem(TUTORIAL_KEY, '1');

const GUIDED_BIOME = 'littoral';
const GUIDED_WONDER = 'phare';

/**
 * Prépare la partie guidée : toujours la même (graine fixe), sur la terre Littorale avec le Phare,
 * et c'est le joueur qui ouvre la partie. On cherche la première graine qui donne ces conditions.
 */
export function guidedGame(name: string): GameState {
  for (let seed = 1; seed < 500; seed++) {
    let g = createGame([{ name, biome: GUIDED_BIOME }, { name: aiName(seed), isAI: true }], seed);
    if (!g.prologue[0].wonders.includes(GUIDED_WONDER)) continue;
    g = choosePrologue(g, 1, g.prologue[1].wonders[0], g.prologue[1].origins[0]);
    g = choosePrologue(g, 0, GUIDED_WONDER, g.prologue[0].origins[0]);
    if (g.order[0] === 0) return g;
  }
  // Repli (ne devrait pas arriver) : une partie ordinaire sur le Littoral.
  let g = createGame([{ name, biome: GUIDED_BIOME }, { name: aiName(1), isAI: true }], 1);
  g = choosePrologue(g, 1, g.prologue[1].wonders[0], g.prologue[1].origins[0]);
  return choosePrologue(g, 0, g.prologue[0].wonders[0], g.prologue[0].origins[0]);
}

/** Ce que le guide sait de l'écran à cet instant. */
export interface GuideContext {
  game: GameState;
  /** Carte du marché dont la fiche est ouverte. */
  selected: number | null;
  /** Un matériau est choisi à l'achat pour ce tour. */
  buying: boolean;
  /** La fiche ouverte propose de sacrifier la carte pour achever une grande étape. */
  sacrificeOffered: boolean;
  /** Une autre fenêtre est ouverte (menu, cité, science, inauguration) : le guide se tait. */
  busy: boolean;
}

interface Tip {
  id: string;
  /** Le conseil s'affiche quand la condition est vraie et qu'il n'a pas encore été lu. */
  when: (c: GuideContext) => boolean;
  /** Élément de l'écran à éclairer (sélecteur CSS) ; sans cible, la bulle est au centre. */
  target?: string;
  /** Bulle en haut de l'écran (quand la cible couvre presque tout, comme la fiche d'une carte). */
  top?: boolean;
  title: string;
  text: (c: GuideContext) => string;
  /**
   * Conseil d'action : il ne bloque pas l'écran, il montre quoi toucher et disparaît quand c'est fait
   * (sa condition devient fausse). Les autres conseils attendent « Compris » et mettent le rival en pause.
   */
  action?: boolean;
  /** Dernier conseil : la partie guidée est considérée comme faite. */
  last?: boolean;
}

const me = (c: GuideContext) => c.game.players[0];
const ai = (c: GuideContext) => c.game.players[1];
const playing = (c: GuideContext) => c.game.phase === 'play';
const myTurn = (c: GuideContext) => playing(c) && c.game.current === 0;
const wonderName = (c: GuideContext) => getWonder(me(c).wonderId).name;
const canBuy = (c: GuideContext) => {
  const g = c.game;
  const p = me(c);
  return bagTotal(p.stock) < stockCap(g, p) && RESOURCES.some((r) => isUnlocked(g, r) && p.coins >= buyPrice(g, p, r));
};
const [loot1, loot2] = RULES.militaryLoot;

const TIPS: Tip[] = [
  {
    id: 'bienvenue',
    when: (c) => c.game.phase === 'ageIntro' && c.game.age === 1,
    title: 'Ta première partie',
    text: (c) =>
      `Je t'accompagne pendant cette partie contre ${ai(c).name}. Tu es sur la terre ${BIOMES[me(c).biome].name} et tu bâtis ${wonderName(c)}. ` +
      `Ton but : achever ta merveille avant ton rival. Deux raccourcis mènent aussi à la victoire : réunir les ${RULES.scienceVictory} symboles scientifiques, ou prendre ${RULES.militaryVictory} points de Force d'avance.`,
  },
  {
    id: 'revenu',
    when: (c) => myTurn(c) && me(c).turnsPlayed === 0,
    target: '.purse',
    title: 'Ta bourse',
    text: () => `Au début de chacun de tes tours, le souverain te verse ${RULES.salary} pièces, et tes bâtiments produisent leurs matériaux. Tes pièces sont ici.`,
  },
  {
    id: 'stock',
    when: (c) => myTurn(c) && me(c).turnsPlayed === 0,
    target: '.stock',
    title: 'Tes matériaux',
    text: (c) =>
      `Ton stock : Bois, Argile et Pierre pour l'instant (le Verre arrive à l'Âge II, le Marbre à l'Âge III). Tu peux en garder ${stockCap(c.game, me(c))} au plus. ` +
      'Le chiffre sous chaque tuile est son prix : une fois par tour, tu peux en acheter un.',
  },
  {
    id: 'merveille',
    when: (c) => myTurn(c) && me(c).turnsPlayed === 0,
    target: '.wonder-tag',
    title: 'Ta merveille',
    text: (c) =>
      `${wonderName(c)} se bâtit bloc par bloc, de la base au sommet (${getWonder(me(c).wonderId).steps.length} étapes). ` +
      'Quand tu joues une carte, les matériaux de ton stock se posent tout seuls sur le prochain bloc. Touche ce nom pour voir ta cité et tes cartes.',
  },
  {
    id: 'marche',
    action: true,
    when: (c) => myTurn(c) && me(c).turnsPlayed === 0 && c.selected === null,
    target: '.fan',
    title: 'À toi de jouer',
    text: () =>
      'Voici les cartes que tu peux prendre : les autres sont encore recouvertes dans le marché, au-dessus. Chaque tour, tu prends une seule carte. Touche-en une pour voir ce que tu peux en faire.',
  },
  {
    id: 'fiche',
    action: true,
    top: true,
    when: (c) => myTurn(c) && me(c).turnsPlayed === 0 && c.selected !== null,
    target: '.sheet',
    title: 'Trois choix',
    text: () =>
      'Construis la carte en payant son coût, vends-la contre des pièces, ou garde-la en réserve, cachée. Pour commencer, une carte qui produit des matériaux à chaque tour est un bon choix. Une autre carte te tente ? Touche « Choisir une autre carte ».',
  },
  {
    id: 'rival',
    when: (c) => playing(c) && c.game.current === 1 && ai(c).turnsPlayed === 0,
    target: '.rival-badge',
    title: 'Le tour de ton rival',
    text: (c) =>
      `${ai(c).name} joue maintenant. Sa carte s'éclaire dans le marché, puis le résumé de son tour s'inscrit dans le ciel. Son blason, ici, montre où en est sa merveille : touche-le pour visiter sa cité.`,
  },
  {
    id: 'journal',
    when: (c) => myTurn(c) && me(c).turnsPlayed === 1,
    target: '.dock-journal',
    title: 'Le journal',
    text: () => 'Tout ce qui se passe s’écrit ici. Touche le journal (ou ton médaillon, en haut à gauche) pour tout relire, ouvrir les règles ou les réglages.',
  },
  {
    id: 'achat',
    action: true,
    when: (c) => myTurn(c) && me(c).turnsPlayed === 1 && c.selected === null && !c.buying && canBuy(c),
    target: '.stock',
    title: 'Acheter un matériau',
    text: () => 'Essaie : touche une tuile de ton stock pour acheter un matériau. L’achat part avec la carte que tu joues ensuite, et il ira directement sur ton chantier.',
  },
  {
    id: 'etape',
    when: (c) => me(c).doneSteps.length > 0 && !me(c).wonderDone,
    target: '.wonder-tag',
    title: 'Première étape bâtie',
    text: () =>
      'Chaque étape achevée rapporte des points de victoire (PV) et ouvre celles qui reposent dessus. Le compteur, ici, montre combien d’étapes sont bâties.',
  },
  {
    id: 'sacrifice',
    action: true,
    top: true,
    when: (c) => c.sacrificeOffered,
    target: '.sheet',
    title: 'Une grande étape',
    text: () =>
      'Les grandes étapes ✦ demandent, en plus de leurs matériaux, le sacrifice d’une carte. Ici, tes matériaux suffisent : « Sacrifier sous la merveille » pose cette carte sous ton chantier (elle est perdue) et achève l’étape.',
  },
  {
    id: 'sacrifice-attente',
    when: (c) => myTurn(c) && c.selected === null && awaitingSacrifice(c.game, me(c)) !== null,
    target: '.wonder-tag',
    title: 'Une grande étape',
    text: () =>
      'Les matériaux de cette grande étape ✦ sont posés : il ne manque que le sacrifice d’une carte. Touche une carte du marché, puis « Sacrifier sous la merveille ».',
  },
  {
    id: 'reserve',
    when: (c) => !!me(c).reserved,
    target: '.reserve-card',
    title: 'Ta réserve',
    text: () => 'Ta carte en réserve attend ici, cachée à ton rival. Un prochain tour, sa fiche te proposera de la jouer ou de la vendre. Une seule réserve par Âge.',
  },
  {
    id: 'armee',
    when: (c) => playing(c) && (me(c).force > 0 || ai(c).force > 0),
    target: '.mtrack',
    title: 'La piste militaire',
    text: () =>
      `Un seul jeton pour deux armées : chaque point de Force le pousse vers ton bout (en haut) ou vers celui de ton rival. ` +
      `À ${loot1.at} cases d'avance, l'autre perd ${loot1.coins} pièces ; à ${loot2.at}, ${loot2.coins}. À ${RULES.militaryVictory}, la partie est gagnée. À chaque fin d’Âge, l’armée la plus forte remporte un assaut.`,
  },
  {
    id: 'science',
    when: (c) => playing(c) && (me(c).symbols.length > 0 || ai(c).symbols.length > 0),
    target: '.scol',
    title: 'La science',
    text: () =>
      `Ici, tes symboles scientifiques (en or) et ceux de ton rival (en rouille). ${RULES.scienceVictory} symboles différents donnent la victoire. ` +
      'Un symbole que tu as déjà n’est pas perdu : il te fait choisir une découverte, un bonus permanent. Touche la colonne pour les consulter.',
  },
  {
    id: 'inauguration',
    when: (c) => c.game.graceTurnsLeft !== null && c.game.phase !== 'finished',
    title: 'L’inauguration approche',
    text: () =>
      `Une merveille est achevée ! On prépare son inauguration pendant ${RULES.graceTurnsPerPlayer} tours chacun. Le jour où elle s’illumine, la partie s’arrête et on compte les points de victoire.`,
  },
  {
    id: 'age2',
    when: (c) => c.game.phase === 'ageIntro' && c.game.age === 2,
    title: 'Un nouvel Âge',
    text: () =>
      'Le marché est redistribué avec les cartes de l’Âge II, plus puissantes, et le Verre arrive. Chaque Âge apporte aussi un événement qui change une règle : lis-le avant de commencer.',
  },
  {
    id: 'fin',
    last: true,
    when: (c) => myTurn(c) && c.game.age >= 2,
    target: '.medallion-btn',
    title: 'À toi de jouer',
    text: () =>
      'Tu connais l’essentiel : je te laisse finir la partie. Les règles complètes sont dans le menu, sous ton médaillon. Bonne construction !',
  },
];

/** Espaces insécables de la typographie française : jamais de « » ni de : seuls en début de ligne. */
const nbsp = (t: string) => t.replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1');

/** Le conseil à montrer maintenant, ou null. */
export function activeTip(c: GuideContext, seen: string[]): Tip | null {
  if (c.busy || c.game.phase === 'finished') return null;
  return TIPS.find((t) => !seen.includes(t.id) && t.when(c)) ?? null;
}

/** Bulle du guide, avec l'élément concerné éclairé. */
export function GuideBubble({ tip, ctx, onSeen, onSkip }: { tip: Tip; ctx: GuideContext; onSeen: () => void; onSkip: () => void }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' });

  // La cible peut bouger (marché mis à l'échelle, fiche qui s'ouvre) : on la remesure à chaque image tant que la bulle est là.
  useLayoutEffect(() => {
    let raf = 0;
    let last = '';
    const measure = () => {
      const el = tip.target ? document.querySelector(tip.target) : null;
      const r = el?.getBoundingClientRect() ?? null;
      const key = r ? `${r.x | 0},${r.y | 0},${r.width | 0},${r.height | 0}` : 'none';
      if (key !== last) {
        last = key;
        setRect(r && r.width > 0 ? r : null);
      }
      raf = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(raf);
  }, [tip.target]);

  // Place la bulle à côté de la cible, du côté où elle tient ; sinon au centre (ou en haut).
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const bw = b.offsetWidth;
    const bh = b.offsetHeight;
    const m = 12;
    const clampX = (x: number) => Math.max(m + 20, Math.min(W - bw - m - 20, x));
    const clampY = (y: number) => Math.max(m, Math.min(H - bh - m, y));
    if (tip.top || !rect) {
      setPos({ left: (W - bw) / 2, top: tip.top ? m : (H - bh) / 2 });
      return;
    }
    const cy = rect.top + rect.height / 2;
    const cx = rect.left + rect.width / 2;
    if (rect.right + m + bw < W - 28) setPos({ left: rect.right + m, top: clampY(cy - bh / 2) });
    else if (rect.left - m - bw > 28) setPos({ left: rect.left - m - bw, top: clampY(cy - bh / 2) });
    else if (rect.top - m - bh > m) setPos({ left: clampX(cx - bw / 2), top: rect.top - m - bh });
    else if (rect.bottom + m + bh < H - m) setPos({ left: clampX(cx - bw / 2), top: rect.bottom + m });
    else setPos({ left: (W - bw) / 2, top: m });
  }, [rect, tip.id, tip.top]);

  const pad = 6;
  const hole = rect && { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 };
  return (
    <div className={`guide ${tip.action ? 'guide-action' : 'guide-info'}`} role="dialog" aria-live="polite" aria-label={tip.title}>
      {/* Conseil d'information : l'écran est voilé (sauf la cible) et attend « Compris ». */}
      {!tip.action && (hole ? <div className="guide-veil-hole" style={hole} aria-hidden /> : <div className="guide-veil" aria-hidden />)}
      {tip.action && hole && <div className="guide-ring" style={hole} aria-hidden />}
      <div ref={box} className="guide-bubble" style={pos}>
        <span className="guide-title">{tip.title}</span>
        <p><IconText text={nbsp(tip.text(ctx))} /></p>
        <div className="guide-row">
          <button className="guide-skip" onClick={onSkip}>Arrêter le guide</button>
          {!tip.action ? (
            <button className="primary guide-ok" onClick={onSeen}>{tip.last ? 'Merci !' : 'Compris'}</button>
          ) : (
            <button className="guide-later" onClick={onSeen}>Plus tard</button>
          )}
        </div>
      </div>
    </div>
  );
}
