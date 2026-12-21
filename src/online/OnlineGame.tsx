// Partie en ligne : suit la partie chez l'arbitre (temps réel + relecture de sécurité) et affiche, selon l'avancée,
// le salon (en attente de l'ami), le prologue (origine puis merveille), l'attente du choix du rival, puis l'écran de jeu.
import { useEffect, useRef, useState } from 'react';
import { GameScreen } from '../App';
import { Lobby, Pregame, biomeBackground } from '../components/Pregame';
import { actOnline, beginAgeOnline, fetchOnline, forget, savedGames, watchOnline, type OnlineView } from './client';
import type { TurnAction } from '../types/game';

export function OnlineGame({ code, onHome }: { code: string; onHome: () => void }) {
  const [view, setView] = useState<OnlineView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const version = useRef(-1);

  const apply = (v: OnlineView) => {
    if (v.version < version.current) return; // une réponse plus ancienne arrive en retard : on l'ignore
    version.current = v.version;
    setView(v);
  };
  const refresh = () =>
    fetchOnline(code)
      .then((v) => {
        setError(null);
        apply(v);
      })
      .catch((e: Error) => setError(e.message));

  useEffect(() => {
    refresh();
    const stop = watchOnline(code, (v) => v > version.current && refresh());
    // Filet de sécurité : relecture régulière, et au retour sur l'appli.
    const t = setInterval(refresh, 15000);
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view) {
    return (
      <main className="app online-wait" style={biomeBackground('littoral')}>
        <div className="ow-box">
          <p>{error ? `⚠️ ${error}` : 'Connexion à la partie…'}</p>
          {error && <button onClick={refresh}>Réessayer</button>}
          <button className="pg-back" onClick={onHome}>‹ Accueil</button>
        </div>
      </main>
    );
  }
  const g = view.state;
  if (!g) {
    return (
      <main className="app pregame">
        <Lobby code={code} onHome={onHome} />
      </main>
    );
  }
  if (g.phase === 'prologue' && !g.prologue[0].chosen) {
    return <Pregame mode={view.seat === 0 ? 'creer' : 'rejoindre'} resume={{ code, game: g }} onStart={() => {}} onOnline={() => refresh()} onHome={onHome} />;
  }
  if (g.phase === 'prologue') {
    return (
      <main className="app online-wait" style={biomeBackground(g.players[0].biome)}>
        <div className="ow-box">
          <h2>Partie {code}</h2>
          <p>⏳ {g.players[1].name} choisit son origine et sa merveille…</p>
          <small>Tu peux fermer l'appli : la partie t'attend dans « Mes parties en ligne ».</small>
          <button className="pg-back" onClick={onHome}>‹ Accueil</button>
        </div>
      </main>
    );
  }
  const online = {
    send: async (a: TurnAction) => apply(await actOnline(code, a)),
    begin: () => void beginAgeOnline(code).then(apply).catch((e: Error) => setError(e.message)),
  };
  return <GameScreen game={g} strategy="balanced" onChange={() => {}} onQuit={onHome} online={online} />;
}

/** Mes parties en ligne : celles de ce téléphone, la plus récente d'abord. */
export function OnlineList({ onOpen, onHome }: { onOpen: (code: string) => void; onHome: () => void }) {
  const [list, setList] = useState(savedGames);
  // Fondu en haut et en bas quand la liste est coupée (pas de barre de défilement) : seulement du côté où il reste des parties.
  const ulRef = useRef<HTMLUListElement>(null);
  const [cut, setCut] = useState({ top: false, bottom: false });
  const measure = () => {
    const u = ulRef.current;
    if (!u) return;
    const next = { top: u.scrollTop > 2, bottom: u.scrollTop + u.clientHeight < u.scrollHeight - 2 };
    setCut((c) => (c.top === next.top && c.bottom === next.bottom ? c : next));
  };
  useEffect(measure, [list]);
  const label = { waiting: 'en attente de ton ami', prologue: 'choix des merveilles', playing: 'en cours', finished: 'terminée' } as const;
  return (
    <main className="app online-list" style={biomeBackground('littoral')}>
      <div className="ol-box">
        <h1>Mes parties en ligne</h1>
        {list.length === 0 && <p className="ol-empty">Aucune partie pour l'instant. Crée une partie et invite un ami, ou rejoins-en une avec son code.</p>}
        <ul ref={ulRef} onScroll={measure} className={`${cut.top ? 'cut-top' : ''} ${cut.bottom ? 'cut-bottom' : ''}`}>
          {list.map((g) => (
            <li key={g.code}>
              <button className="ol-open" onClick={() => onOpen(g.code)}>
                <strong>{g.rival ? `Contre ${g.rival}` : 'Partie sans rival'}</strong>
                <span>Code {g.code} · {g.status ? label[g.status] : '—'}</span>
              </button>
              <button className="ol-forget" title="Retirer de la liste" aria-label={`Retirer la partie ${g.code} de la liste`} onClick={() => { forget(g.code); setList(savedGames()); }}>
                {/* Croix tracée au pinceau, à l'encre crème. */}
                <svg viewBox="0 0 24 24" aria-hidden><path d="M6.2 5.6c3.6 3.9 7.4 8.4 11.9 12.6M17.6 5.4c-3.8 3.5-7.6 8-11.5 12.9" /></svg>
              </button>
            </li>
          ))}
        </ul>
        <button className="pg-back" onClick={onHome}>‹ Accueil</button>
      </div>
    </main>
  );
}
