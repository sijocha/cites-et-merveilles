// Réglages : rythme du rival, bandeau de tour, marché par défaut, animations, tutoriel, nom de l'architecte.
import { useState } from 'react';
import { loadSettings, saveSettings, type Settings } from '../ui/settings';
import { loadArchitect } from './Pregame';
import { disablePush, enablePush, pushState, type PushState } from '../online/push';

const MARKET_KEY = 'cm-marche';
const TUTORIAL_KEY = 'cm-tutorial-v05';
const ARCHITECT_KEY = 'cm-architecte';

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="st-row">
      <span className="st-label">{label}</span>
      <div className="st-seg" role="radiogroup" aria-label={label}>
        {options.map(([v, t]) => (
          <button key={v} role="radio" aria-checked={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

/** Les lignes de réglages seules : posées dans la fenêtre des réglages, ou comme une feuille du menu de partie. */
export function SettingsRows() {
  const [s, setS] = useState<Settings>(loadSettings);
  const [market, setMarket] = useState(localStorage.getItem(MARKET_KEY) === 'tiroir' ? 'tiroir' : 'fixe');
  const [name, setName] = useState(loadArchitect().name);
  const [tuto, setTuto] = useState(false);
  const [push, setPush] = useState<PushState>(pushState);
  const set = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch };
    setS(next);
    saveSettings(next);
  };
  return (
    <>
    <Choice label="Rythme du rival (IA)" value={s.aiSpeed} options={[['lent', 'Posé'], ['normal', 'Normal'], ['rapide', 'Rapide']]} onChange={(aiSpeed) => set({ aiSpeed })} />
    <Choice label="Résumé du tour adverse" value={s.turnBanner} options={[['long', '6 s'], ['court', '3 s'], ['aucun', 'Aucun']]} onChange={(turnBanner) => set({ turnBanner })} />
    <Choice
      label="Disposition du marché"
      value={market}
      options={[['fixe', 'Affichée'], ['tiroir', 'Masquée']]}
      onChange={(v) => {
        localStorage.setItem(MARKET_KEY, v);
        setMarket(v);
      }}
    />
    <Choice label="Animations" value={s.calm ? 'calme' : 'pleines'} options={[['pleines', 'Toutes'], ['calme', 'Réduites']]} onChange={(v) => set({ calm: v === 'calme' })} />
    {push === 'on' || push === 'off' ? (
      <Choice
        label="Notifications de jeu"
        value={push}
        options={[['on', 'Activées'], ['off', 'Coupées']]}
        onChange={(v) => {
          setPush(v);
          void (v === 'on' ? enablePush() : disablePush()).then(setPush, () => setPush(pushState()));
        }}
      />
    ) : (
      <div className="st-row">
        <span className="st-label">Notifications de jeu</span>
        <span className="st-note">
          {push === 'blocked'
            ? 'Bloquées : autorise-les dans le navigateur'
            : 'Indisponibles (iPhone : installe le jeu)'}
        </span>
      </div>
    )}
    <div className="st-row">
      <span className="st-label">Nom de l'architecte</span>
      <input
        className="st-input"
        value={name === 'Toi' ? '' : name}
        placeholder="Ton nom"
        maxLength={18}
        onChange={(e) => {
          setName(e.target.value);
          localStorage.setItem(ARCHITECT_KEY, JSON.stringify({ ...loadArchitect(), name: e.target.value.trim() || 'Toi' }));
        }}
      />
    </div>
    <div className="st-row">
      <span className="st-label">Tutoriel</span>
      <button className={`st-ink ${tuto ? 'on' : ''}`} disabled={tuto} onClick={() => { localStorage.removeItem(TUTORIAL_KEY); setTuto(true); }}>
        {tuto ? 'Il s’affichera à la prochaine partie ✓' : 'Le revoir à la prochaine partie'}
      </button>
    </div>
    </>
  );
}

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="menu-backdrop st-backdrop" onClick={onClose}>
      <div className="settings" role="dialog" aria-label="Réglages" onClick={(e) => e.stopPropagation()}>
        <header className="st-head">
          <button className="st-back" onClick={onClose}>‹ Retour</button>
          <h1>Réglages</h1>
        </header>
        <SettingsRows />
      </div>
    </div>
  );
}
