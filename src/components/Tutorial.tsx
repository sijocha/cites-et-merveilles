// Mini-tutoriel affiché lors de la première partie.
import { useState } from 'react';

const STEPS = [
  { title: 'Ton but', text: 'Trois chemins mènent à la victoire : achever la merveille du biome avant ton rival, réunir les 5 symboles scientifiques, ou atteindre 15 de Force. Sinon, on compte les points à la fin.' },
  { title: 'Le marché', text: 'Au centre, 3 colonnes de cartes. Seule la carte du bas de chaque colonne est accessible. Les cartes au-dessus sont parfois visibles, parfois cachées : prendre une carte en révèle une autre… pour toi ou pour ton rival.' },
  { title: 'Ton tour', text: 'Tu reçois 3 pièces et la production de tes bâtiments. Choisis une carte puis : construis-la, recycle-la contre des pièces ou un Bloc, ou garde-la en réserve secrète.' },
  { title: 'La merveille', text: "Verse tes ressources dans ta merveille : c'est irréversible, mais elles sont à l'abri du pillage. Les Blocs 🧱 sont rares : ce sont eux qui fixent le rythme." },
  { title: "L'armée", text: "À la fin de chaque Âge, l'armée la plus forte attaque l'autre cité : elle gagne des points et pille des ressources. Tu peux aussi sacrifier de la Force pour saboter la merveille adverse." },
];

export function Tutorial({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  return (
    <div className="modal">
      <div className="modal-box tutorial">
        <small>{i + 1} / {STEPS.length}</small>
        <h2>{step.title}</h2>
        <p>{step.text}</p>
        <div className="row">
          <button className="link" onClick={onDone}>Passer</button>
          <button className="primary" onClick={() => (i + 1 < STEPS.length ? setI(i + 1) : onDone())}>
            {i + 1 < STEPS.length ? 'Suivant' : "C'est parti"}
          </button>
        </div>
      </div>
    </div>
  );
}
