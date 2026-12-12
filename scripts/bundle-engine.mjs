// Empaquette le moteur (pur) en un seul module ESM pour la fonction Supabase : supabase/functions/cites/engine.js.
// À relancer après toute modification du moteur ou des données de jeu : node scripts/bundle-engine.mjs
import { build } from 'esbuild';
await build({
  entryPoints: ['src/engine/serverEntry.ts'],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  outfile: 'supabase/functions/cites/engine.js',
  banner: { js: '// Fichier généré par scripts/bundle-engine.mjs : ne pas modifier à la main.' },
  logLevel: 'info',
});
