// Parcours avant la partie, en quatre étapes visibles : ton architecte, ta terre (au dé), ton origine, ta merveille.
// Décision de JONATHAN (11/12) : l'origine se choisit AVANT de découvrir les merveilles proposées.
// Partie rapide contre l'IA : le dé impose la terre. Partie complète : le dé propose deux terres, tu choisis.
// Chaque écran tient dans 844 × 390, sans défilement.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BIOMES, BIOME_IDS } from '../data/biomes';
import { biomeArt } from '../data/biomeArt';
import { aiName } from '../data/names';
import { BANNER_COUNT, LAND_TINT, PORTRAIT_COUNT, bannerStyle, portraitMini, portraitSrc, rememberLook } from '../data/architectArt';
import { getOrigin } from '../data/origins';
import { getWonder } from '../data/wonders';
import { choosePrologue, createGame } from '../engine/gameEngine';
import { RULES } from '../engine/rules';
import { RES_LABEL } from '../ui/labels';
import { RESOURCES, type BiomeId, type GameState } from '../types/game';
import { choosePrologueOnline, createOnline, fetchOnline, inviteLink, joinOnline, watchOnline } from '../online/client';
import { ResIcon } from './ResIcon';
import qrcode from 'qrcode-generator';

/** rapide / complete : contre l'IA. creer / rejoindre : en ligne contre un ami. */
export type PlayMode = 'rapide' | 'complete' | 'creer' | 'rejoindre' | 'local2';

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

/** À deux sur ce téléphone : chaque joueur passe par les mêmes écrans ; `seatName` s'affiche en tête, `guest` = second joueur. */
export interface LocalHooks {
  seatName?: string;
  guest?: boolean;
  onLand?: (arch: Architect, biome: BiomeId) => void;
  onPick?: (origin: string, wonder: string) => void;
}

export function Pregame({ mode, joinCode = '', resume, onStart, onOnline, onHome, local }: { mode: PlayMode; joinCode?: string; resume?: { code: string; game: GameState }; onStart: (g: GameState) => void; onOnline: (code: string) => void; onHome: () => void; local?: LocalHooks }) {
  const online = mode === 'creer' || mode === 'rejoindre';
  const dieMode = mode === 'rapide' ? 'rapide' : 'complete';
  const [stage, setStage] = useState(resume ? 2 : 0);
  const [code, setCode] = useState(resume?.code ?? joinCode);
  const [lobby, setLobby] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [arch, setArch] = useState<Architect>(() => (local?.guest ? { name: 'Toi', portrait: 1, banner: 1 } : loadArchitect()));
  const [face, setFace] = useState<number | null>(null);
  // Rangée de portraits qui défile au doigt : le portrait choisi est amené à l'écran à l'ouverture.
  const portraitRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    portraitRow.current?.querySelector<HTMLElement>('.pg-portrait.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, []);
  const [rolling, setRolling] = useState(false);
  const [biome, setBiome] = useState<BiomeId | null>(null);
  const [game, setGame] = useState<GameState | null>(resume?.game ?? null);
  const [origin, setOrigin] = useState<string | null>(resume?.game.prologue[0].origins[0] ?? null);
  const [wonder, setWonder] = useState<string | null>(resume?.game.prologue[0].wonders[0] ?? null);

  const offered: BiomeId[] = face === null ? [] : dieMode === 'rapide' ? [BIOME_IDS[face - 1]] : PAIRS[face - 1];

  // Le dé roule un instant, puis s'arrête. En partie rapide, 5 et 6 se relancent (4 terres).
  const roll = () => {
    setRolling(true);
    setBiome(null);
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      const f = 1 + Math.floor(Math.random() * 6);
      setFace(f);
      if (n >= 12 && (dieMode === 'complete' || f <= 4)) {
        clearInterval(t);
        setRolling(false);
        if (dieMode === 'rapide') setBiome(BIOME_IDS[f - 1]);
      }
    }, 90);
  };
  useEffect(() => {
    if (stage === 1 && face === null) roll();
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const toTerre = () => {
    const a = { ...arch, name: arch.name.trim() || 'Toi' };
    setArch(a);
    if (!local?.guest) localStorage.setItem(ARCHITECT_KEY, JSON.stringify(a));
    rememberLook(a.name, a);
    setStage(1);
  };

  // La terre fixée, la partie est créée : les origines et les merveilles proposées sont tirées.
  const enterPrologue = (g: GameState) => {
    setGame(g);
    setOrigin(g.prologue[0].origins[0]);
    setWonder(g.prologue[0].wonders[0]);
    setStage(2);
  };
  // En ligne, l'arbitre crée la partie : l'hôte attend son ami dans le salon, l'invité arrive directement au prologue.
  const toOrigineOnline = async () => {
    if (!biome) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'creer') {
        const v = await createOnline(arch.name, biome);
        setLobby(v.code);
      } else {
        const v = await joinOnline(code, arch.name, biome);
        if (v.state?.phase === 'prologue' && !v.state.prologue[0].chosen) enterPrologue(v.state);
        else onOnline(v.code);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  // Salon : dès que l'ami a rejoint, la partie existe et le prologue commence.
  useEffect(() => {
    if (!lobby) return;
    let done = false;
    const check = async () => {
      if (done) return;
      const v = await fetchOnline(lobby).catch(() => null);
      if (v?.state && !done) {
        done = true;
        setLobby(null);
        enterPrologue(v.state);
      }
    };
    const stop = watchOnline(lobby, check);
    const t = setInterval(check, 8000); // filet de sécurité si le temps réel décroche
    return () => {
      done = true;
      stop();
      clearInterval(t);
    };
  }, [lobby]); // eslint-disable-line react-hooks/exhaustive-deps
  const finishOnline = async () => {
    if (!game || !wonder || !origin) return;
    setBusy(true);
    setError(null);
    try {
      const v = await choosePrologueOnline(lobbyCode(), origin, wonder);
      onOnline(v.code);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const [madeCode, setMadeCode] = useState('');
  const lobbyCode = () => madeCode || code;
  useEffect(() => {
    if (lobby) setMadeCode(lobby);
  }, [lobby]);

  const toOrigine = () => {
    if (online) return void toOrigineOnline();
    if (!biome) return;
    if (local?.onLand) return local.onLand(arch, biome);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    let g = createGame([{ name: arch.name, biome }, { name: aiName(seed), isAI: true }], seed);
    const ai = g.prologue[1];
    g = choosePrologue(g, 1, ai.wonders[seed % 2], ai.origins[(seed >>> 1) % 2]);
    enterPrologue(g);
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
      {local?.seatName && <span className="pg-seat">{local.seatName}</span>}

      {stage === 0 && (
        <section className="pg-body pg-arch">
          <figure className="pg-portrait-big">
            {portraitSrc(arch.portrait) ? (
              <img key={arch.portrait} className="pg-bust" src={portraitSrc(arch.portrait)} alt="" draggable={false} />
            ) : (
              <span className="pg-bust empty">Portrait {arch.portrait + 1}<br />à venir</span>
            )}
            <span key={`b${arch.banner}`} className="pg-banner pg-id-banner" style={bannerStyle(arch.banner)} aria-hidden><i /></span>
            <figcaption>{arch.name.trim() && arch.name !== 'Toi' ? arch.name : 'Ton nom'}</figcaption>
          </figure>
          <div className="pg-arch-right">
            {mode === 'rejoindre' && (
              <label className="pg-name pg-code" aria-label="Code de la partie">
                <input value={code} placeholder="Code de la partie (ex. K7M2Q)" maxLength={6} autoCapitalize="characters" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
              </label>
            )}
            <label className="pg-name" aria-label="Nom de l'architecte">
              <input value={arch.name === 'Toi' ? '' : arch.name} placeholder="Écris ici le nom de ton architecte" maxLength={18} onChange={(e) => setArch({ ...arch, name: e.target.value })} />
            </label>
            <h2>Ton portrait</h2>
            <div className="pg-grid pg-portraits" ref={portraitRow}>
              {Array.from({ length: PORTRAIT_COUNT }, (_, i) => (
                <button key={i} className={`pg-portrait ${arch.portrait === i ? 'on' : ''} ${portraitMini(i) ? 'painted' : ''}`} onClick={() => setArch({ ...arch, portrait: i })} aria-label={`Portrait ${i + 1}`} aria-pressed={arch.portrait === i}>
                  {portraitMini(i) ? <img src={portraitMini(i)} alt="" draggable={false} /> : 'à venir'}
                </button>
              ))}
            </div>
            <h2>Ta bannière <small>le fond prendra la couleur de ta terre</small></h2>
            <div className="pg-grid">
              {Array.from({ length: BANNER_COUNT }, (_, i) => (
                <button key={i} className={`pg-banner ${arch.banner === i ? 'on' : ''}`} style={bannerStyle(i)} onClick={() => setArch({ ...arch, banner: i })} aria-label={`Bannière ${i + 1}`} aria-pressed={arch.banner === i}>
                  <i aria-hidden />
                </button>
              ))}
            </div>
          </div>
          <footer className="pg-foot">
            <button className="pg-back" onClick={onHome}>‹ Accueil</button>
            <button className="primary pg-next" onClick={toTerre} disabled={mode === 'rejoindre' && code.length < 5}>Choisir ma terre ›</button>
          </footer>
        </section>
      )}

      {stage === 1 && (
        <section className="pg-body pg-terre">
          <p className="pg-lead">
            {rolling
              ? 'Le dé roule…'
              : dieMode === 'rapide'
                ? 'Partie rapide : le dé t’attribue ta terre.'
                : `Le dé a fait ${face} : deux terres te sont offertes. Choisis celle où tu bâtiras.`}
          </p>
          <div className={`pg-lands n${dieMode === 'rapide' ? 1 : 2}`}>
            {(rolling ? [] : offered).map((id, i) => (
              <button
                key={id}
                className={`pg-land ${biome === id ? 'on' : ''}`}
                style={{ ...biomeBackground(id), order: i * 2 }}
                onClick={() => setBiome(id)}
                disabled={dieMode === 'rapide'}
              >
                <span className="pg-land-text">
                  <span className="pg-banner pg-land-banner" style={bannerStyle(arch.banner, LAND_TINT[id])} aria-hidden><i /></span>
                  <strong>{BIOMES[id].name}</strong>
                  <span>{BIOMES[id].description}</span>
                </span>
              </button>
            ))}
            <div className="pg-die-box" style={{ order: 1 }}>
              <Die face={face ?? 1} rolling={rolling} />
              {!rolling && face !== null && dieMode === 'complete' && <small>Faces : une paire de terres chacune</small>}
            </div>
          </div>
          <footer className="pg-foot">
            <button className="pg-back" onClick={() => setStage(0)}>‹ Retour</button>
            {error && <span className="pg-error">{error}</span>}
            <button className="primary pg-next" disabled={!biome || rolling || busy} onClick={toOrigine}>
              {busy ? 'Connexion…' : !biome ? 'Choisis ta terre' : mode === 'creer' ? 'Créer la partie ›' : mode === 'rejoindre' ? `Rejoindre ${code} ›` : `Bâtir en terre ${BIOMES[biome].name.toLowerCase()} ›`}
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
            {online || resume ? <span /> : <button className="pg-back" onClick={() => { setGame(null); setStage(1); }}>‹ Retour</button>}
            <button className="primary pg-next" disabled={!origin} onClick={() => setStage(3)}>Voir les merveilles ›</button>
          </footer>
        </section>
      )}

      {stage === 3 && game && wonder && (
        <section className="pg-body pg-merveille">
          {/* Les plans peints empilés : chaque drapeau dépasse de sous la pile, le plan choisi vient se poser dessus. */}
          <div className="pg-plans" role="radiogroup" aria-label="Deux plans t'attendent">
            {/* Chaque plan porte son drapeau cousu sur son bord gauche (comme les règles) : toucher un drapeau pose son plan dessus. */}
            <div className="pg-plan-stack">
              {game.prologue[0].wonders.map((id, k) => (
                <Papyrus key={id} wonderId={id} on={wonder === id} tilt={k ? 1 : -1} k={k} onPick={() => setWonder(id)} />
              ))}
            </div>
          </div>
          <WonderLegend wonderId={wonder} />
          <footer className="pg-foot">
            <button className="pg-back" onClick={() => setStage(2)}>‹ Retour</button>
            {error && <span className="pg-error">{error}</span>}
            <button className="primary pg-next" disabled={busy} onClick={() => (online ? void finishOnline() : local?.onPick ? local.onPick(origin!, wonder) : onStart(choosePrologue(game, 0, wonder, origin!)))}>
              {busy ? 'Envoi…' : `Bâtir ${getWonder(wonder).name.replace(/^(Le|La|Les) /, (m) => m.toLowerCase())}`}
            </button>
          </footer>
        </section>
      )}
      {lobby && <Lobby code={lobby} biome={biome ?? undefined} onHome={onHome} />}
    </main>
  );
}

/** Salon de l'hôte : le code court à dicter, le lien à partager ou copier, le QR code à scanner, et l'attente de l'ami. */
export function Lobby({ code, biome, onHome }: { code: string; biome?: BiomeId; onHome: () => void }) {
  const [copied, setCopied] = useState<'lien' | 'code' | null>(null);
  const arch = loadArchitect();
  const link = inviteLink(code);
  const text = `Viens bâtir ta merveille contre moi dans Cités & Merveilles ! Code ${code}`;
  const copy = async (what: 'lien' | 'code') => {
    await navigator.clipboard?.writeText(what === 'lien' ? link : code).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  };
  const share = async () => {
    if (navigator.share) await navigator.share({ title: 'Cités & Merveilles', text, url: link }).catch(() => {});
    else await copy('lien');
  };
  return (
    <section className="pg-lobby" role="dialog" aria-label="Salon de la partie" style={biomeBackground(biome ?? 'littoral')}>
      <div className="lb-shade" aria-hidden />
      <div className="lb-board">
        <div className="lb-left">
          <h2>Ta partie est prête</h2>
          <p className="lb-lead">Donne ce code à ton ami :</p>
          <button className="lb-code" onClick={() => copy('code')} aria-label={`Code ${code}, toucher pour copier`}>
            {code.split('').map((c, i) => <span key={i}>{c}</span>)}
          </button>
          <small className="lb-hint">{copied === 'code' ? 'Code copié ✓' : 'Touche le code pour le copier'}</small>
          <div className="lb-actions">
            <button className="primary" onClick={share}>Partager le lien</button>
            <button className="lb-copy" onClick={() => copy('lien')}>{copied === 'lien' ? 'Lien copié ✓' : 'Copier le lien'}</button>
          </div>
          <p className="lb-wait">
            <span className="lb-me">
              {portraitMini(arch.portrait) ? <img src={portraitMini(arch.portrait)} alt="" /> : <b>{arch.name.slice(0, 1)}</b>}
            </span>
            <span className="lb-vs">contre</span>
            <span className="lb-rival" aria-hidden>?</span>
            <span className="lb-wait-text">En attente de ton rival<span className="lb-dots" aria-hidden><i>.</i><i>.</i><i>.</i></span></span>
          </p>
        </div>
        <figure className="lb-qr">
          <QrCode text={link} />
          <figcaption>À scanner avec le téléphone de ton ami</figcaption>
        </figure>
      </div>
      <small className="lb-foot">Tu peux fermer l'appli : la partie t'attend dans « Mes parties en ligne ».</small>
      <button className="pg-back lb-back" onClick={onHome}>‹ Accueil</button>
    </section>
  );
}

/** QR code dessiné à l'encre en SVG (un seul tracé), avec sa marge claire pour rester lisible par les appareils photo. */
function QrCode({ text }: { text: string }) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return (
    <svg className="qr" viewBox={`0 0 ${n + 8} ${n + 8}`} role="img" aria-label="QR code du lien d'invitation" shapeRendering="crispEdges">
      <rect width={n + 8} height={n + 8} fill="#f1e6cc" />
      <path d={d} fill="#2a1c10" />
    </svg>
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
    // Dé taillé dans l'os, points gravés à l'encre rouille (dans l'esprit peint du jeu, plus de dé plat).
    <svg className={`die ${rolling ? 'rolling' : ''}`} viewBox="0 0 100 100" role="img" aria-label={rolling ? 'Le dé roule' : `Dé : ${face}`}>
      <defs>
        <radialGradient id="die-face" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#f6ecd6" />
          <stop offset="0.6" stopColor="#e2d2ae" />
          <stop offset="1" stopColor="#b9a47c" />
        </radialGradient>
        <radialGradient id="die-pip" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#4a1d10" />
          <stop offset="1" stopColor="#8a3e26" />
        </radialGradient>
      </defs>
      <rect x="10" y="12" width="82" height="82" rx="18" fill="#6b5536" />
      <rect x="8" y="8" width="82" height="82" rx="18" fill="url(#die-face)" stroke="#5a4128" strokeWidth="1.5" />
      <path d="M22 13 Q49 9 76 13" stroke="#fffaf0" strokeOpacity="0.7" strokeWidth="2" fill="none" strokeLinecap="round" />
      {pips[face].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x - 1} cy={y - 1} r="8.5" fill="#fffaf0" opacity="0.55" />
          <circle cx={x - 1} cy={y - 1} r="7.5" fill="url(#die-pip)" />
        </g>
      ))}
    </svg>
  );
}

/** Plan de l'architecte peint sur parchemin (Gemini, pastilles d'étapes incluses) ; à défaut, l'élévation du gabarit 3D. */
function Papyrus({ wonderId, on, tilt, k, onPick }: { wonderId: string; on: boolean; tilt: number; k: number; onPick: () => void }) {
  const w = getWonder(wonderId);
  const painted = plans[`../assets/plans/${wonderId}_peint.webp`];
  const src = painted ?? planOf(wonderId);
  const [ratio, setRatio] = useState(0.75);
  return (
    <figure className={`papyrus ${painted ? 'peint' : ''} ${on ? 'on' : ''}`} style={{ '--tilt': tilt } as CSSProperties}>
      <div className="papyrus-feuille" style={{ aspectRatio: ratio }}>
        <button role="radio" aria-checked={on} className={`pg-plan-flag ${on ? 'on' : k ? 'bleu' : 'vert'}`} style={{ '--k': k } as CSSProperties} onClick={onPick}>
          {w.name}
        </button>
        {src ? (
          <img src={src} alt={`Plan de ${w.name} vu de face`} draggable={false}
            onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); }} />
        ) : <div className="papyrus-empty">Plan à venir</div>}
      </div>
    </figure>
  );
}

function WonderLegend({ wonderId }: { wonderId: string }) {
  const w = getWonder(wonderId);
  const pv = w.steps.reduce((s, st) => s + st.pv, 0);
  const totals = RESOURCES.map((r) => [r, w.steps.reduce((s, st) => s + (st.recipe[r] ?? 0), 0)] as const).filter(([, n]) => n);
  return (
    <section className="pg-legend" aria-label="Étapes de la merveille">
      <h2 className="pg-legend-name">{w.name}</h2>
      <h3>{w.steps.length} étapes · {pv} PV <small>+{RULES.firstWonderPv} si tu es le premier</small></h3>
      <ol>
        {w.steps.map((st, i) => (
          <li key={i}>
            <span><em>{i + 1}.</em> {st.major && '✦ '}{st.name}</span>
            <b>{st.pv} PV</b>
          </li>
        ))}
      </ol>
      <p className="pg-res">
        {totals.map(([r, n]) => <span key={r} title={RES_LABEL[r]}>{n} <ResIcon r={r} /></span>)}
      </p>
      <small className="pg-hint">✦ grande étape : scellée par le sacrifice d'une carte</small>
    </section>
  );
}
