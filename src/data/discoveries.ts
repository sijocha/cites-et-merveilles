// Découvertes : quand un empire réunit deux fois le même symbole scientifique, il choisit une découverte
// parmi celles qui sont exposées. Chacune est un bonus permanent, décrit avec les briques d'effets.
import type { DiscoveryDef } from '../types/game';

export const DISCOVERIES: DiscoveryDef[] = [
  { id: 'architecture', name: 'Architecture', icon: '📐', description: 'Tes grandes étapes ✦ s’achèvent sans sacrifier de carte.', effects: [{ kind: 'noSacrifice' }] },
  { id: 'commerce', name: 'Routes commerciales', icon: '🐪', description: 'Acheter un matériau coûte 1 pièce de moins.', effects: [{ kind: 'buyDiscount', amount: 1 }] },
  { id: 'verrerie', name: 'Secret du verre', icon: '💠', description: '+1 Verre par tour dès l’Âge II.', effects: [{ kind: 'income', bag: { verre: 1 }, fromAge: 2 }] },
  { id: 'marbrerie', name: 'Taille du marbre', icon: '⚪', description: '+1 Marbre par tour à l’Âge III.', effects: [{ kind: 'income', bag: { marbre: 1 }, fromAge: 3 }] },
  { id: 'monnaie', name: 'Frappe de la monnaie', icon: '🪙', description: '+1 pièce par tour.', effects: [{ kind: 'income', coins: 1 }] },
  { id: 'entrepots', name: 'Greniers voûtés', icon: '🏚️', description: 'Ton stock contient 5 matériaux de plus. +2 Pierre tout de suite.', effects: [{ kind: 'stockCap', amount: 5 }, { kind: 'resources', bag: { pierre: 2 } }] },
  { id: 'tactique', name: 'Tactique', icon: '🛡️', description: '+3 Force tout de suite.', effects: [{ kind: 'force', amount: 3 }] },
  { id: 'urbanisme', name: 'Urbanisme', icon: '🏘️', description: 'Les cartes de production coûtent 1 pièce de moins.', effects: [{ kind: 'familyDiscount', family: 'INFRASTRUCTURE', amount: 1 }] },
];

export const DISCOVERY_OFFER = 4;

export const getDiscovery = (id: string): DiscoveryDef => {
  const d = DISCOVERIES.find((x) => x.id === id);
  if (!d) throw new Error(`Découverte inconnue : ${id}`);
  return d;
};
