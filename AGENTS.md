# Contexte pour les agents IA

- Règles de référence : Règles v0.5 (biome distinct par joueur, merveille en plan avec prérequis et recettes, piste militaire en tir à la corde, découvertes scientifiques, 24 cartes par Âge, 5 matériaux débloqués par Âge, marché en rangées superposées). Ne jamais coder une valeur de règle en dur : elle va dans `src/engine/rules.ts` ou dans `src/data/`.
- Le moteur (`src/engine/`) doit rester pur, déterministe (RNG à graine dans l'état, jamais `Math.random`) et sans dépendance au DOM.
- Toute nouvelle carte ou merveille utilise les briques `Effect` / `Scoring` existantes ; un nouvel effet demande un test.
- Avant de proposer un changement d'équilibrage : `npm run simulate -- 2000` avant/après.
- Supabase (à venir) : la main et la réserve secrète vont dans une table séparée lisible par son seul propriétaire (RLS filtre des lignes, pas des colonnes).
- Interface : téléphone en PAYSAGE, format de conception 844 × 390 (zones sûres : encoche ~47 px de chaque côté, barre d’accueil ~21 px en bas, via `env(safe-area-inset-*)`). Ta cité à gauche, cité rivale à droite, marché au centre (5 rangées au plus). En portrait, écran « Tourne ton téléphone ». Tablette plus tard.
