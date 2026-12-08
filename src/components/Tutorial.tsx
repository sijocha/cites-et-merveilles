// Mini-tutoriel affiché lors de la première partie.
import { useState } from 'react';

const STEPS = [
  { title: 'Ton but', text: 'Bâtis ta merveille avant ton rival. Deux autres chemins mènent à la victoire immédiate : réunir les 5 symboles scientifiques, ou prendre 10 cases d’avance sur la piste militaire. Quand une merveille est achevée, on prépare son inauguration pendant 2 tours chacun ; le jour où elle s’illumine devant le peuple, la partie s’arrête et on compte les points de victoire (PV).' },
  { title: 'Ton tour', text: 'Le souverain te verse 2 pièces, tes bâtiments produisent. Tu peux acheter 1 matériau, puis tu prends une seule carte libre du marché : construis-la, vends-la, ou mets-la en réserve.' },
  { title: 'Le marché', text: 'Les cartes se chevauchent. Seules celles que rien ne recouvre sont prenables (bordure dorée). Une carte cachée se retourne quand elle se libère : prendre une carte en offre parfois une meilleure à ton rival.' },
  { title: 'La merveille', text: 'Ta merveille se bâtit comme un plan : un pied, puis l’autre, une jambe… Touche un bloc ouvert pour y envoyer tes matériaux. Les grandes étapes ✦ demandent en plus le sacrifice d’une carte du marché.' },
  { title: 'Les matériaux', text: 'Bois, Argile et Pierre dès l’Âge I. Le Verre arrive à l’Âge II, le Marbre à l’Âge III : aucune merveille ne s’achève avant la fin.' },
  { title: 'L’armée', text: 'Un seul jeton pour deux armées : chaque point de Force le pousse vers la cité de ton rival, tout à droite. À 4 cases d’avance, il perd 3 pièces ; à 7, il en perd 5. À 10, tu gagnes. Les raids détruisent des matériaux dans son stock, le sabotage s’attaque à son chantier.' },
  { title: 'La science', text: 'Un symbole que tu as déjà n’est jamais perdu : il te fait choisir une découverte, un bonus permanent. Les deux pistes de science sont en haut, de part et d’autre de la piste militaire : touche-les pour consulter les découvertes.' },
  { title: 'Les Monuments', text: 'Les cartes Monument ne font rien pendant la partie : elles rapportent des points de victoire au décompte final. Ce sont les mêmes PV que ceux de ta merveille.' },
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
