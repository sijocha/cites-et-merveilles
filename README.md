# Cités & Merveilles

Jeu de stratégie mobile en tour par tour (téléphone en paysage), duel de 20 à 25 minutes : draft de cartes, cités à biomes et merveilles modulaires.

Règles de référence : **Règles v0.5** (document du projet). Toutes les valeurs sont provisoires et se règlent par simulation.

## Démarrer

```bash
npm install
npm run dev        # serveur local (http://localhost:5173)
npm test           # tests du moteur
npm run simulate -- 2000   # 2000 parties IA contre IA, statistiques d'équilibrage
npm run build      # vérification TypeScript + build de production
```

## Organisation

| Dossier | Rôle |
| --- | --- |
| `src/types/game.ts` | Types du jeu, bibliothèque d'effets (`Effect`) et de score (`Scoring`) |
| `src/data/` | Catalogue : 60 cartes, 4 biomes partagés, 4 merveilles (gabarit 40 ressources / 21 Blocs / 20 PV), 8 événements d’Âge |
| `src/engine/rules.ts` | Constantes des règles (revenu, plafond, seuils, Assauts…) |
| `src/engine/gameEngine.ts` | Moteur pur et déterministe (graine) : `createGame`, `submitAction`, `legalActions`, `computeScore` |
| `src/ai/simpleAI.ts` | IA à heuristiques (4 stratégies), adversaire solo et joueur de simulation |
| `scripts/simulate.ts` | Simulateur d'équilibrage |
| `src/App.tsx`, `src/components/` | Interface mobile en paysage : cité rivale en miniature à gauche, ta cité au centre, marché à droite, piste militaire horizontale, passage d’Âge, tutoriel |

Le moteur n'a aucune dépendance au navigateur : le même code servira dans une Edge Function Supabase pour le multijoueur.

## Ajouter une merveille

Ajouter une entrée dans `src/data/wonders.ts` en n'utilisant que les effets de `Effect`. Le test « gabarit commun » vérifie le budget, puis `npm run simulate` vérifie l'équilibre (cible : merveille achevée vers le tour 16–20, victoires militaires et scientifiques entre 10 et 25 %).

## Déploiement

Chaque push sur `main` lance les tests, le build et la publication sur GitHub Pages (Settings → Pages → Source : GitHub Actions).

## Feuille de route

1. ~~Règles v0.2~~ · 2. ~~Catalogue v0~~ · 3. ~~Dépôt + moteur pur~~ · 4. Réglage par simulation · 5. Interface mobile complète · 6. Scène PixiJS + manifest d'assets · 7. Supabase (invité/compte, RLS, Realtime) · 8. PWA
