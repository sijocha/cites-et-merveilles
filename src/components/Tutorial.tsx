// Mini-tutoriel affiché lors de la première partie.
import { useState } from 'react';

const STEPS = [
  { title: 'Ton but', text: 'Bâtis ta merveille, étape par étape, avant ton rival. Deux autres chemins mènent à la victoire immédiate : réunir les 5 symboles scientifiques, ou atteindre 15 de Force. Sinon, on compte les points à la fin de l’Âge III.' },
  { title: 'Ton tour', text: 'Le souverain te verse 3 pièces, tes bâtiments produisent leurs matériaux. Tu peux acheter 1 matériau, puis tu prends une carte libre du marché : construis-la, vends-la, ou mets-la en réserve.' },
  { title: 'Le marché', text: 'Les cartes se chevauchent. Seules celles que rien ne recouvre sont prenables (bordure dorée). Une carte cachée se retourne quand elle se libère : prendre une carte en offre parfois une meilleure à ton rival.' },
  { title: 'Le chantier', text: 'Chaque étape de ta merveille a sa recette. Pose tes matériaux sur le chantier : ils y sont à l’abri des raids. Les grandes étapes ✦ demandent en plus le sacrifice d’une carte du marché.' },
  { title: 'Les matériaux', text: 'Bois, Argile et Pierre dès l’Âge I. Le Verre arrive à l’Âge II, le Marbre à l’Âge III : aucune merveille ne s’achève avant la fin.' },
  { title: 'La convoitise', text: 'Les raids détruisent des matériaux dans le stock adverse. À la fin de chaque Âge, l’armée la plus forte pille la cité rivale. Avec 4 de Force, tu peux saboter son chantier.' },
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
