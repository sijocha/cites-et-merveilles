// Interface mobile en paysage (DOM) : ta cité à gauche, la cité rivale à droite, le marché au centre. La scène PixiJS remplacera la merveille dessinée en blocs à l'étape suivante.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { OnlineGame, OnlineList } from './online/OnlineGame';
import { Hotseat } from './components/Hotseat';
import { Rules } from './components/Rules';
import { SettingsPanel, SettingsRows } from './components/SettingsPanel';
import { AI_DELAYS, BANNER_MS, useSettings } from './ui/settings';
import { savedGames } from './online/client';
import { AI_STRATEGIES, AI_STRATEGY_LABEL, chooseAction, type AIStrategy } from './ai/simpleAI';
import { BIOMES } from './data/biomes';
import { getCard } from './data/cards';
import { getEvent } from './data/events';
import { getWonder } from './data/wonders';
import { autoPlace, availableSteps, awaitingSacrifice, bagTotal, beginAge, buyPrice, isUnlocked, stockCap, submitAction, suggestedStep } from './engine/gameEngine';
import { getDiscovery } from './data/discoveries';
import { getOrigin } from './data/origins';
import { DiscoveriesModal } from './components/Discoveries';
import { RULES } from './engine/rules';
import { ActionSheet } from './components/ActionSheet';
import { AgeTransition } from './components/AgeTransition';
import { Weather, WeatherBackdrop, useGameWeather, useHomeWeather } from './components/Weather';
import { EndGameModal } from './components/EndGameModal';
import { Market, MarketFan } from './components/Market';
import { biomeBackground, loadArchitect, Pregame, type PlayMode } from './components/Pregame';
import { Portrait } from './components/Portrait';
import { LAND_TINT, bannerStyle, lookOf, type Look } from './data/architectArt';
import { RivalCity } from './components/RivalCity';
import { MilitaryTrack, ScienceColumn } from './components/TelemetrySidebars';
import { Tutorial } from './components/Tutorial';
import { TurnSummary, type JournalEntry } from './components/TurnSummary';
import { WonderView } from './components/WonderView';
import { UiIcon, type UiIconName } from './ui/UiIcon';
import PAPER_ART from './assets/ui/feuille_essai.webp';
import WOOD_PANEL from './assets/ui/panneau_bois.webp';
import LOGO from './assets/ui/logo.webp';
import TAB_GREEN from './assets/ui/onglet_vert.webp';
import TAB_RUST from './assets/ui/onglet_rouille.webp';
import MASK_JOURNAL from './assets/ui/masque_feuille.png';
import MASK_UNDER from './assets/ui/masque_feuille_dessous.png';
import EDGE_JOURNAL from './assets/ui/bord_feuille.webp';
import { CardThumb } from './components/CardFace';
import { WonderReveal } from './components/WonderReveal';
import { COIN_ART } from './data/coinArt';
import { isInstalled, isIOS, useFullscreen, useInstallPrompt } from './pwa';
import { actionLabel, COIN, describeCard, fmtBag, RES_ICON, RES_LABEL, ROMAN } from './ui/labels';
import { RESOURCES, type GameState, type PlayerState, type Resource, type TurnAction, type TurnReport } from './types/game';
import { Ico, IconText, ResIcon } from './components/ResIcon';
import { ICON_ART } from './data/iconArt';

const TUTORIAL_KEY = 'cm-tutorial-v05';
const MARKET_KEY = 'cm-marche';
const FAN_KEY = 'cm-eventail';

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  // Lien d'invitation (?partie=CODE) : on arrive directement sur « Rejoindre une partie ».
  const invited = new URLSearchParams(location.search).get('partie')?.toUpperCase() ?? '';
  const [mode, setMode] = useState<PlayMode | 'liste' | null>(invited ? 'rejoindre' : null);
  const [onlineCode, setOnlineCode] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<AIStrategy>('balanced');

  const start = (g: GameState) => {
    setStrategy(AI_STRATEGIES[Math.floor(Math.random() * AI_STRATEGIES.length)]);
    setGame(g);
  };
  const home = () => {
    setGame(null);
    setMode(null);
    setOnlineCode(null);
    if (location.search) history.replaceState(null, '', location.pathname);
  };

  const screen = onlineCode ? (
    <OnlineGame key={onlineCode} code={onlineCode} onHome={home} />
  ) : game ? (
    <GameScreen game={game} strategy={strategy} onChange={setGame} onQuit={home} />
  ) : mode === 'local2' ? (
    <Hotseat onHome={home} />
  ) : mode === 'liste' ? (
    <OnlineList onOpen={setOnlineCode} onHome={home} />
  ) : mode ? (
    <Pregame mode={mode} joinCode={invited} onStart={start} onOnline={setOnlineCode} onHome={home} />
  ) : (
    <Home onPlay={setMode} />
  );
  return (
    <>
      {screen}
      <RotateHint />
    </>
  );
}

/** Safari sur iPhone ne bloque pas l'orientation : en portrait, on demande de tourner le téléphone. */
function RotateHint() {
  const fs = useFullscreen();
  return (
    <div className="rotate-hint" role="alert">
      <svg width="96" height="96" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="42" y="18" width="36" height="64" rx="6" strokeDasharray="4 4" opacity=".5" />
        <rect x="28" y="62" width="64" height="36" rx="6" />
        <path d="M88 30 a30 30 0 0 1 10 26" strokeLinecap="round" />
        <path d="M92 52 l6 5 l4 -7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h2>Tourne ton téléphone</h2>
      <p>Cités &amp; Merveilles se joue à l'horizontale : ta cité à gauche, celle de ton rival à droite, le marché entre les deux.</p>
      {fs.supported && !fs.active && !isInstalled() && (
        <button className="primary rotate-fs" onClick={fs.toggle}>⛶ Plein écran en paysage</button>
      )}
      <small>La partie reprend dès que l'écran est en paysage.</small>
    </div>
  );
}

/** Accueil : installer le jeu (Android / Chrome) et passer en plein écran. Sur iPhone, voir la marche à suivre. */
function InstallButtons() {
  const { canInstall, install } = useInstallPrompt();
  const fs = useFullscreen();
  if (isInstalled()) return null;
  return (
    <>
      {canInstall && <button className="install" onClick={install}><UiIcon name="install" /> Installer le jeu</button>}
      {fs.supported && !fs.active && <button className="install" onClick={fs.toggle}><UiIcon name="fullscreen" /> Plein écran</button>}
    </>
  );
}

/** Menu ouvert en touchant son médaillon : reprendre, journal des actions, plein écran, tutoriel, quitter. */
type MenuPage = 'journal' | 'reglages';

// Icônes peintes du menu de partie (planche ui/peint/17_icones_menu.jpg) ; retombe sur l'icône au trait.
const MENU_ICO: Partial<Record<UiIconName, string>> = { resume: 'menu_reprendre', journal: 'menu_journal', city: 'menu_cite', fullscreen: 'menu_plein_ecran', windowed: 'menu_fenetre', rules: 'menu_regles', settings: 'menu_reglages', leave: 'menu_quitter' };
function MenuIco({ name }: { name: UiIconName }) {
  const n = MENU_ICO[name];
  return n && ICON_ART[n] ? <Ico name={n} className="menu-ico" /> : <UiIcon name={name} />;
}

function GameMenu({ journal, onClose, onQuit, onCity }: { journal: JournalEntry[]; onClose: () => void; onQuit: () => void; onCity: () => void }) {
  const fs = useFullscreen();
  const [confirm, setConfirm] = useState(false);
  const [rules, setRules] = useState(false);
  // Feuilles du menu empilées (JONATHAN 19/12) : l'onglet choisi pose sa feuille par-dessus les autres, qui restent dessous.
  const [pile, setPile] = useState<MenuPage[]>(['reglages', 'journal']);
  const top = pile[pile.length - 1];
  const show = (p: MenuPage) => setPile((s) => (s[s.length - 1] === p ? s : [...s.filter((x) => x !== p), p]));
  if (rules) return <Rules onClose={() => setRules(false)} />;
  // Entre-deux voulu par JONATHAN (17/12) : la mise en page de la v2 (liste à gauche, journal sur parchemin à droite)
  // habillée des matières peintes du livre : bureau de bois sculpté, onglets de tissu qui sortent de sous la feuille,
  // parchemin taché avec marque-page rouille. Pas de livre ouvert.
  const mat = { '--wood': `url(${WOOD_PANEL})`, '--tab-green': `url(${TAB_GREEN})`, '--tab-rust': `url(${TAB_RUST})`, '--paper-img': `url(${PAPER_ART})`, '--m-journal': `url(${MASK_JOURNAL})`, '--m-under': `url(${MASK_UNDER})`, '--e-journal': `url(${EDGE_JOURNAL})` } as CSSProperties;
  const items: [UiIconName, string, () => void, MenuPage?][] = [
    ['journal', 'Journal des actions', () => show('journal'), 'journal'],
    ['city', 'Ma cité et mes cartes', onCity],
    ...(fs.supported && !(isInstalled() && !fs.active) ? [[fs.active ? 'windowed' : 'fullscreen', fs.active ? 'Quitter le plein écran' : 'Plein écran', fs.toggle] as [UiIconName, string, () => void]] : []),
    ['rules', 'Règles du jeu', () => setRules(true)],
    ['settings', 'Réglages', () => show('reglages'), 'reglages'],
  ];
  return (
    <div className="menu-backdrop desk-backdrop" onClick={onClose}>
      <div className="desk gm-desk" role="dialog" aria-label="Menu" onClick={(e) => e.stopPropagation()} style={mat}>
        <nav className="desk-tabs">
          <button className="ftab rust" onClick={onClose}><MenuIco name="resume" /><span>Reprendre la partie</span></button>
          {items.map(([icon, label, go, page]) => <button key={label} className={`ftab ${page && page === top ? 'on' : ''}`} aria-pressed={page ? page === top : undefined} onClick={go}><MenuIco name={icon} /><span>{label}</span></button>)}
          {confirm ? (
            <div className="desk-confirm">
              <span>Quitter ? La partie sera perdue.</span>
              <button className="ftab rust small" onClick={onQuit}><span>Oui, quitter</span></button>
              <button className="ftab small" onClick={() => setConfirm(false)}><span>Non</span></button>
            </div>
          ) : (
            <button className="ftab" onClick={() => setConfirm(true)}><MenuIco name="leave" /><span>Quitter la partie</span></button>
          )}
        </nav>
        <div className="desk-sheets">
          <span className="psheet under" aria-hidden />
          {pile.map((p, i) => {
            const onTop = i === pile.length - 1;
            return (
              <section key={p} className={`psheet page-${p} ${onTop ? 'dessus' : 'dessous'}`} aria-hidden={!onTop} style={{ '--depth': pile.length - 1 - i } as CSSProperties}
                aria-label={p === 'journal' ? 'Journal des actions' : 'Réglages'}>
                {p === 'journal' ? (
                  <>
                    <h2 className="ink-title">Journal des actions</h2>
                    {journal.length ? (
                      <ol className="ink-list">{journal.map((e) => <li key={e.id}><TurnSummary entry={e} compact /></li>)}</ol>
                    ) : (
                      <p className="ink-empty">Aucune action pour l’instant.</p>
                    )}
                  </>
                ) : (
                  <>
                    <h2 className="ink-title">Réglages</h2>
                    <div className="settings st-embed"><SettingsRows /></div>
                  </>
                )}
              </section>
            );
          })}
          <i className="ribbon" aria-hidden />
        </div>
      </div>
    </div>
  );
}

/** Accueil : le paysage peint en fond, les modes de jeu en cartes. Seul le jeu contre l'IA est ouvert pour l'instant. */
function Home({ onPlay }: { onPlay: (m: PlayMode | 'liste') => void }) {
  const arch = loadArchitect();
  const [settings, setSettings] = useState(false);
  const [rules, setRules] = useState(false);
  const weather = useHomeWeather();
  const { calm } = useSettings();
  if (settings) return <SettingsPanel onClose={() => setSettings(false)} />;
  if (rules) return <Rules onClose={() => setRules(false)} />;
  const n = savedGames().filter((g) => g.status !== 'finished').length;
  // Icônes peintes (planches Gemini) plutôt que les icônes au trait ; « Créer une partie » vient en premier (JONATHAN 17/12).
  const modes: [string, string, string, PlayMode | 'liste'][] = [
    ['parchemin', 'Créer une partie', 'Inviter un ami en ligne', 'creer'],
    ['evenement', 'Rejoindre une partie', 'Avec un code ou un lien', 'rejoindre'],
    ['astrolabe', 'Mes parties en ligne', n ? `${n} partie(s) en cours` : 'Tes parties en cours', 'liste'],
    ['marche', 'À deux sur ce téléphone', 'On se passe le téléphone', 'local2'],
  ];
  const card = ([icon, title, text, m]: (typeof modes)[number]) => (
    <button key={title} className="mode online" onClick={() => onPlay(m)}>
      <Ico name={icon} className="mode-icon" />
      <strong>{title}</strong>
      <span>{text}</span>
    </button>
  );
  return (
    <main className="app home2" style={biomeBackground('littoral')}>
      <WeatherBackdrop theme={weather} />
      <div className="home2-shade" aria-hidden />
      <Weather theme={weather} part="under" />
      {/* Rayons de lumière derrière le logo : quelques bandes floues qui respirent lentement (opacité + transform seulement). */}
      <div className={`home2-rays${calm ? ' calme' : ''}`} aria-hidden><i /><i /><i /><i /><i /></div>
      <header className="home2-title">
        <h1><img src={LOGO} alt="Cités & Merveilles" draggable={false} /></h1>
      </header>
      <small className="home2-version">v0.5</small>
      <section className="modes" aria-label="Modes de jeu">
        {card(modes[0])}
        <div className="mode main">
          <Ico name="force" className="mode-icon" />
          <strong>Contre l'IA</strong>
          <span>Un architecte rival, en 20 à 30 minutes.</span>
          <button className="primary flip" onClick={() => onPlay('rapide')}><span>Partie rapide</span></button>
          <button className="mode-alt flip" onClick={() => onPlay('complete')} title="Tu choisis ta terre entre deux"><span>Partie complète</span></button>
        </div>
        {modes.slice(1).map(card)}
      </section>
      <footer className="home2-foot">
        <span className="home2-arch">
          <Portrait index={arch.portrait} name={arch.name} />
          <span className="ha-name"><strong>{arch.name}</strong></span>
          <span className="ban" style={bannerStyle(arch.banner)} aria-hidden><i /></span>
        </span>
        <span className="home2-tools">
          <InstallButtons />
          <button className="install" onClick={() => setRules(true)}><UiIcon name="rules" /> Règles</button>
          <button className="install flip" onClick={() => setSettings(true)}><span><UiIcon name="settings" /> Réglages</span></button>
        </span>
      </footer>
      {isIOS() && !isInstalled() && (
        <small className="ios-hint home2-ios">Pour jouer sans les barres de Safari : Partager, puis « Sur l'écran d'accueil ».</small>
      )}
          </main>
  );
}

function reportText(r: TurnReport, name: string, isMe: boolean): string {
  const card = r.action === 'reserve' && !isMe ? 'une carte' : `« ${getCard(r.cardId).name} »`;
  const parts = [`${name} : ${card} ${actionLabel(r.action)}`];
  if (r.bought) parts.push(`achète 1 ${RES_ICON[r.bought]}`);
  if (r.playedReservedId) parts.push(`construit « ${getCard(r.playedReservedId).name} » depuis la réserve`);
  if (r.soldReserved) parts.push('vend sa réserve');
  if (r.placed) parts.push(`pose ${r.placed} matériau(x) sur le chantier`);
  if (r.newSteps) parts.push(`🏛️ ${r.newSteps} étape(s) achevée(s) !`);
  if (r.discovery) parts.push(`💡 découverte : ${getDiscovery(r.discovery).name}`);
  if (r.loot) parts.push(`⚔️ l'armée fait perdre ${r.loot} pièce(s)`);
  if (r.raid) parts.push(`🔥 raid : ${r.raid.destroyed} ${RES_ICON[r.raid.target]} détruit(s)`);
  if (r.sabotage) parts.push('💥 sabote le chantier adverse');
  return parts.join(' · ');
}

/** En ligne : les coups partent vers l'arbitre, l'état revient par `game`. */
export interface OnlinePlay {
  send: (a: TurnAction) => Promise<void>;
  begin: () => void;
}

export function GameScreen({ game, strategy, onChange, onQuit, initialSelect = null, initialVisit = false, online }: { game: GameState; strategy: AIStrategy; onChange: (g: GameState) => void; onQuit: () => void; initialSelect?: number | null; initialVisit?: 0 | 1 | false; online?: OnlinePlay }) {
  const [selected, setSelected] = useState<number | null>(initialSelect);
  // Achat d'1 matériau pour ce tour, choisi en touchant la barre du bas ; il part avec l'action de la carte.
  const [buyPick, setBuyPick] = useState<{ turn: number; r: Resource } | null>(null);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [rivalTurn, setRivalTurn] = useState<JournalEntry | null>(null);
  const [visit, setVisit] = useState<0 | 1 | null>(initialVisit === false ? null : initialVisit);
  const [science, setScience] = useState(false);
  const [focusPick, setFocus] = useState<number | null>(null);
  const [aiPick, setAiPick] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [menu, setMenu] = useState(false);
  // Les cartes prenables restent toujours en éventail en bas ; la disposition complète du marché (cartes visibles,
  // cachées, recouvertes) s'affiche ou se masque juste au-dessus, posée sur la scène sans fenêtre (choix gardé).
  const [layoutShown, setLayoutState] = useState(() => localStorage.getItem(MARKET_KEY) !== 'tiroir');
  const setLayout = (v: boolean) => {
    localStorage.setItem(MARKET_KEY, v ? 'fixe' : 'tiroir');
    setLayoutState(v);
  };
  // Les cartes prenables (l'éventail du bas) peuvent aussi se masquer, pour regarder la scène (choix gardé).
  const [fanShown, setFanState] = useState(() => localStorage.getItem(FAN_KEY) !== 'masque');
  const setFan = (v: boolean) => {
    localStorage.setItem(FAN_KEY, v ? 'visible' : 'masque');
    setFanState(v);
  };
  const [tutorial, setTutorial] = useState(() => !localStorage.getItem(TUTORIAL_KEY));
  const prefs = useSettings();
  const me = game.players[0];
  const ai = game.players[1];
  const weather = useGameWeather(me.biome, game.age);
  const playing = game.phase === 'play';
  const myTurn = playing && game.current === 0;

  const logSeen = useRef(game.log.length);
  const reportSeen = useRef(game.lastReport);
  const record = (g: GameState) => {
    const r = g.lastReport;
    const since = logSeen.current;
    logSeen.current = g.log.length;
    if (!r || r === reportSeen.current) return;
    reportSeen.current = r;
    const text = reportText(r, g.players[r.player].name, r.player === 0);
    // Les grands moments du moteur (Assaut, fin d'Âge, inauguration) rejoignent le journal entre les tours.
    const events = g.log.slice(since).filter((l) => /^(Assaut|Fin de l'Âge|Inauguration|Âge )/.test(l.text));
    const seq = Date.now();
    const entry: JournalEntry = { kind: 'turn', id: seq, age: g.age, name: g.players[r.player].name, isMe: r.player === 0, report: r, text };
    const extra: JournalEntry[] = events.map((l, i) => ({ kind: 'event', id: seq + 1 + i, age: g.age, text: l.text }));
    setJournal((j) => [...extra.reverse(), entry, ...j].slice(0, 60));
    setRivalTurn(r.player === 1 ? entry : null);
  };

  // L'IA désigne d'abord sa carte, puis joue : on voit ce qu'elle prend et ce qu'elle en fait.
  useEffect(() => {
    if (online || !playing || game.current !== 1 || tutorial || visit !== null || science || menu) return;
    const action = chooseAction(game, 1, strategy);
    const [pickMs, playMs] = AI_DELAYS[prefs.aiSpeed];
    const t1 = setTimeout(() => setAiPick(action.slot), pickMs);
    const t2 = setTimeout(() => {
      setAiPick(null);
      const next = submitAction(game, 1, action);
      record(next);
      onChange(next);
    }, playMs);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [game, strategy, tutorial, visit, science, menu]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dernière pierre : un bandeau annonce l'inauguration. Le jour où la merveille s'illumine, la partie s'achève.
  useEffect(() => {
    if (game.players[0].wonderDone && game.phase !== 'finished')
      setToast(`Dernière pierre posée ! ${getWonder(game.players[0].wonderId).name} sera inaugurée dans ${RULES.graceTurnsPerPlayer} tours.`);
  }, [game.players[0].wonderDone]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (game.phase === 'finished' && game.result?.kind === 'points' && game.players.some((p) => p.wonderDone)) setReveal(true);
  }, [game.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le résumé du tour du rival reste 6 s (barre qui se vide), ou jusqu'à ce que tu touches une carte.
  useEffect(() => {
    if (!rivalTurn) return;
    const t = setTimeout(() => setRivalTurn(null), BANNER_MS[prefs.turnBanner]);
    return () => clearTimeout(t);
  }, [rivalTurn]);
  useEffect(() => {
    if (selected !== null) setRivalTurn(null);
  }, [selected]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // En ligne, chaque nouvel état reçu de l'arbitre alimente le journal et le résumé du tour.
  useEffect(() => {
    if (online) record(game);
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = (action: TurnAction) => {
    if (online) {
      setSelected(null);
      setBuyPick(null);
      online.send(action).catch((e: Error) => setToast(`⚠️ ${e.message}`));
      return;
    }
    const next = submitAction(game, 0, action);
    setSelected(null);
    setBuyPick(null);
    record(next);
    onChange(next);
  };

  const income = myTurn ? game.incomeThisTurn : null;
  const myPicksLeft = game.order.slice(game.pick).filter((p) => p === 0).length;
  const wonder = getWonder(me.wonderId);
  const open = availableSteps(me);
  const waiting = awaitingSacrifice(game, me);
  const focus = focusPick !== null && open.includes(focusPick) ? focusPick : suggestedStep(game, me);
  const canPlace = focus === null ? 0 : bagTotal(autoPlace(me, focus));
  const cap = stockCap(game, me);
  const buy = buyPick && buyPick.turn === game.turn && myTurn ? buyPick.r : undefined;

  const rivalWonder = getWonder(ai.wonderId);
  const myLook = lookOf(me.name);
  const rivalLook = lookOf(ai.name, myLook);
  const rivalPulse = ai.doneSteps.length;

  // Écran de jeu plein écran : le paysage et ta merveille couvrent tout l'écran, les informations sont posées sur les bords.
  return (
    <main className={`app game stage-mode ${layoutShown ? 'layout-shown' : ''}`}>
      <section className="city mine" aria-label="Ta cité">
        <WonderView player={me} focus={focus} waiting={waiting} onFocus={setFocus} stage />
      </section>
      <div className="stage-shade" aria-hidden />
      <Weather theme={weather} intensity={0.75} pulse={me.doneSteps.length} />

      <header className="hud-top">
        <button className="medallion-btn" onClick={() => setMenu(true)} aria-label="Ouvrir le menu" aria-haspopup="dialog">
          <Medallion player={me} label={me.name} look={myLook} />
          <span className="menu-mark" aria-hidden>☰</span>
        </button>
        <div className="hud-center">
          <button className="age-ribbon" title={getEvent(game.eventId).description} onClick={() => setToast(`✨ ${getEvent(game.eventId).name} : ${getEvent(game.eventId).description}`)}>
            Âge {ROMAN[game.age]} · {game.layoutName} · {myPicksLeft} tour(s)
          </button>
          {game.graceTurnsLeft !== null && game.phase !== 'finished' ? (
            <div className="hud-sub grace">
              <IconText text="🕯️" /> {me.firstWonder ? 'Inauguration' : `${ai.name} prépare son inauguration`} dans {game.graceTurnsLeft} tour(s)
            </div>
          ) : income ? (
            <div className="hud-sub income">
              Ce tour : +{income.coins} {COIN} <IconText text={fmtBag(income.resources)} />
              {canPlace > 0 && <> · {canPlace} matériau(x) à poser</>}
            </div>
          ) : null}
        </div>
        <button key={`rb-${rivalPulse}`} className={`rival-badge ${rivalPulse ? 'pulse' : ''}`} onClick={() => setVisit(1)} aria-label={`Voir la cité de ${ai.name}`} title={`${ai.name} · ${online ? 'en ligne' : AI_STRATEGY_LABEL[strategy]} · ${BIOMES[ai.biome].name}`}>
          <span className="rb-head">
            <Portrait index={rivalLook.portrait} name={ai.name} className="rb-portrait" />
            <span className={`ban ${me.biome === ai.biome ? 'edged' : ''}`} style={bannerStyle(rivalLook.banner, LAND_TINT[ai.biome])} aria-hidden><i /></span>
            <strong>{ai.name}</strong>
            <span className="rb-see" aria-hidden><UiIcon name="eye" /></span>
          </span>
          <span className="rb-wonder">{rivalWonder.name.replace(/^(Les|Le|La|L’|L') ?/, '')} · {ai.doneSteps.length}/{rivalWonder.steps.length}</span>
        </button>
      </header>

      <MilitaryTrack me={me} ai={ai} />
      <ScienceColumn me={me} ai={ai} onOpen={() => setScience(true)} />
      <button className="wonder-tag" onClick={() => setVisit(0)} title="Voir ma cité et mes cartes">
        <strong>{wonder.name}</strong> <span>{me.doneSteps.length}/{wonder.steps.length}</span>
      </button>

      {layoutShown && (
        <section className="market-layout" aria-label="Disposition du marché">
          <Market game={game} me={me} myTurn={myTurn} selected={selected} aiPick={aiPick} onSelect={setSelected} />
        </section>
      )}
      <section className="fan-drawer" aria-label="Cartes à prendre">
        <div className="fan-tabs">
          <button className="fan-tab" onClick={() => setFan(!fanShown)} aria-pressed={!fanShown} title="Afficher ou masquer les cartes à prendre">
            <span className="mh-toggle">{fanShown ? '▼' : '▲'}</span> {fanShown ? 'Masquer les cartes' : 'Voir les cartes'}
          </button>
          <button className="fan-tab" onClick={() => setLayout(!layoutShown)} aria-pressed={!layoutShown} title="Afficher ou masquer toute la disposition du marché">
            <span className="mh-toggle">{layoutShown ? '▼' : '▲'}</span> {layoutShown ? 'Masquer le tas de cartes' : 'Voir le tas de cartes'}
          </button>
        </div>
        {fanShown && <MarketFan game={game} me={me} myTurn={myTurn} selected={selected} aiPick={aiPick} onSelect={setSelected} />}
      </section>

      <footer className="dock">
        <div className={`purse ${COIN_ART.face ? 'painted' : ''}`} title="Ta bourse">
          {COIN_ART.face && <img className="purse-coin" src={COIN_ART.face} alt="" draggable={false} />}
          <span className="purse-n">{me.coins}</span>
          {buy && <span className="purse-buy">−{buyPrice(game, me, buy)}</span>}
          {!COIN_ART.face && <span>{COIN}</span>}
        </div>
        <div className="stock" title="Ton stock de matériaux">
          {RESOURCES.filter((r) => isUnlocked(game, r)).map((r) => {
            const price = buyPrice(game, me, r);
            const on = buy === r;
            const can = myTurn && game.phase !== 'finished' && (on || me.coins >= price);
            return (
              <button
                key={r}
                className={`res ${r} ${on ? 'buying' : ''} ${can ? 'buyable' : ''}`}
                aria-disabled={!can}
                aria-pressed={on}
                title={`${RES_LABEL[r]} · acheter 1 pour ${price} pièces (une fois par tour)`}
                onClick={() => can && setBuyPick(on ? null : { turn: game.turn, r })}
              >
                <span className="res-icon"><ResIcon r={r} /></span>
                <b>{me.stock[r]}{on && <em>+1</em>}</b>
                {myTurn && <small className="res-price">{on ? '✓' : price}</small>}
              </button>
            );
          })}
          <small className="cap">{bagTotal(me.stock)}/{cap}</small>
        </div>
        <button
          className={`reserve-card ${me.reserved ? 'full' : ''}`}
          onClick={() => me.reserved && setToast(`🂠 Ta réserve : ${getCard(me.reserved).name} · ${describeCard(me.reserved)}`)}
          title={me.reserved ? `Ta réserve : ${getCard(me.reserved).name}` : 'Réserve vide'}
        >
          {me.reserved ? (
            <>
              <CardThumb cardId={me.reserved} className="rc-thumb" />
              <span className="rc-name">{getCard(me.reserved).name}</span>
            </>
          ) : <span>réserve vide</span>}
        </button>
        <div className="effects">
          <span className="effect" title={`${BIOMES[me.biome].name} : ${BIOMES[me.biome].description}`} onClick={() => setToast(`🌍 ${BIOMES[me.biome].name} : ${BIOMES[me.biome].description}`)}>🌍</span>
          <span className="effect" title={getOrigin(me.originId).name} onClick={() => setToast(`🎖️ ${getOrigin(me.originId).name} : ${getOrigin(me.originId).description}`)}>🎖️</span>
          {me.discoveries.map((d) => (
            <span key={d} className="effect" title={getDiscovery(d).name} onClick={() => setScience(true)}>💡</span>
          ))}
        </div>
      </footer>
      <button className="dock-journal" onClick={() => setMenu(true)} aria-label="Journal des actions">
        <UiIcon name="journal" className="dj-ico" />
        <span className="dj-text">{journal[0]?.text ?? 'Le journal des actions s’écrira ici.'}</span>
      </button>

      {selected !== null && myTurn && (
        <ActionSheet key={`${game.turn}-${selected}`} game={game} p={0} slot={selected} focus={focus} buy={buy} onPlay={play} onClose={() => setSelected(null)} />
      )}
      {rivalTurn && !toast && prefs.turnBanner !== 'aucun' && (
        <button key={rivalTurn.id} className="turn-card" style={{ '--tc-ms': `${BANNER_MS[prefs.turnBanner]}ms` } as CSSProperties} onClick={() => setRivalTurn(null)} aria-label="Résumé du tour du rival (toucher pour fermer)">
          <span className="tc-head">Tour de {ai.name}</span>
          <TurnSummary entry={rivalTurn} />
          <i className="tc-timer" style={{ animationDuration: `${BANNER_MS[prefs.turnBanner]}ms` }} />
        </button>
      )}
      {toast && <div className="ai-toast" onClick={() => setToast(null)}><IconText text={toast} /></div>}
      {menu && <GameMenu journal={journal} onClose={() => setMenu(false)} onQuit={onQuit} onCity={() => { setMenu(false); setVisit(0); }} />}
      {reveal && <WonderReveal player={me.wonderDone ? me : ai} isMe={me.wonderDone} first={(me.wonderDone ? me : ai).firstWonder} onClose={() => setReveal(false)} />}
      {science && <DiscoveriesModal game={game} onClose={() => setScience(false)} />}
      {visit !== null && <RivalCity me={me} rival={ai} start={visit} onClose={() => setVisit(null)} />}
      {game.phase === 'ageIntro' && !tutorial && <AgeTransition game={game} onStart={() => (online ? online.begin() : onChange(beginAge(game)))} />}
      {tutorial && (
        <Tutorial
          onDone={() => {
            localStorage.setItem(TUTORIAL_KEY, '1');
            setTutorial(false);
          }}
        />
      )}
      {game.phase === 'finished' && game.result && !reveal && <EndGameModal game={game} onRestart={onQuit} />}
    </main>
  );
}

/** Médaillon du joueur : son portrait peint et sa bannière, teinte aux couleurs de sa terre. */
function Medallion({ player, label, look }: { player: PlayerState; label: string; look: Look }) {
  return (
    <div className="medallion">
      <Portrait index={look.portrait} name={player.name} />
      <span className="ban" style={bannerStyle(look.banner, LAND_TINT[player.biome])} aria-hidden><i /></span>
      <span className="who">
        <strong>{label}</strong>
        <small>{BIOMES[player.biome].name}</small>
      </span>
    </div>
  );
}
