// Réglages : rythme du rival, bandeau de tour, marché par défaut, taille de l'interface, animations, tutoriel, nom de l'architecte.
import { useState } from 'react';
import { loadSettings, saveSettings, UI_SCALE_WORKS, UI_SCALES, uiScaleApplied, type Settings, type UiScale } from '../ui/settings';
import { loadArchitect } from './Pregame';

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
/** `canReload` : hors partie (accueil), on recharge la page si le navigateur n'applique pas la taille tout de suite.
 *  En partie, on ne recharge pas (la partie contre l'IA n'est pas gardée) : la taille viendra au prochain lancement. */
export function SettingsRows({ canReload = false }: { canReload?: boolean }) {
  const [s, setS] = useState<Settings>(loadSettings);
  const [market, setMarket] = useState(localStorage.getItem(MARKET_KEY) === 'tiroir' ? 'tiroir' : 'fixe');
  const [name, setName] = useState(loadArchitect().name);
  const [tuto, setTuto] = useState(false);
  const [scaleLater, setScaleLater] = useState(false);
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
    {UI_SCALE_WORKS && <Choice
      label="Taille de l'interface"
      value={String(s.uiScale)}
      options={UI_SCALES.map((k) => [String(k), `${Math.round(k * 100)} %`] as [string, string])}
      onChange={(v) => {
        const k = Number(v) as UiScale;
        set({ uiScale: k });
        setTimeout(() => {
          if (uiScaleApplied(k)) return setScaleLater(false);
          if (canReload) location.reload();
          else setScaleLater(true);
        }, 400);
      }}
    />}
    {scaleLater && <p className="st-note">La nouvelle taille s'appliquera au prochain lancement du jeu.</p>}
    <Choice label="Animations" value={s.calm ? 'calme' : 'pleines'} options={[['pleines', 'Toutes'], ['calme', 'Réduites']]} onChange={(v) => set({ calm: v === 'calme' })} />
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
        <SettingsRows canReload />
      </div>
    </div>
  );
}
