import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  const base = env.VITE_BASE_PATH || '/';
  const isCapacitorBuild = mode === 'capacitor' || env.VITE_CAPACITOR === 'true';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        disable: isCapacitorBuild,
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          name: 'MathQuest Collège',
          short_name: 'MathQuest',
          description:
            'Application d’entraînement interactif en mathématiques pour le collège (cycle 4 : 5e, 4e, 3e)',
          lang: 'fr',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'any',
          theme_color: '#4f46e5',
          background_color: '#f8fafc',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff2}'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(rawId: string) {
            const id = rawId.replace(/\\/g, '/');
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('/node_modules/katex/')) {
              return 'vendor-katex';
            }
            if (
              id.includes('/node_modules/lucide-react/') ||
              id.includes('/node_modules/canvas-confetti/')
            ) {
              return 'vendor-ui';
            }
            if (
              /\/src\/modules\/(vocab-operations|priorites-operatoires|calcul-reflechi-divisibilite|nombres-relatifs|fractions-comparaisons|puissances-calcul-litteral)\//.test(
                id,
              )
            ) {
              return 'modules-calcul';
            }
            if (
              /\/src\/modules\/(reperage-symetrie-centrale|angles-parallelisme|triangles-parallelogrammes|solides-volumes)\//.test(
                id,
              )
            ) {
              return 'modules-geo';
            }
            if (
              /\/src\/modules\/(proportionnalite-pourcentages|premieres-fonctions|statistiques-probabilites|pensee-informatique)\//.test(
                id,
              )
            ) {
              return 'modules-data-code';
            }
            return undefined;
          },
        },
      },
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
