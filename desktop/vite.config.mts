import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';

const desktop = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(desktop, '../web');

export default defineConfig({
  root: path.join(desktop, 'renderer'),
  base: '/',
  publicDir: false,
  // Shared screens live outside the desktop project. Scan the web source too,
  // otherwise Tailwind omits their gradients, compass layout and breakpoints.
  css: { postcss: { plugins: [tailwindcss({ base: web })] } },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      { find: './RewardedWebAd', replacement: path.join(desktop, 'renderer/RewardedAdUnavailable.tsx') },
    ],
  },
  define: {
    // Only explicitly public values enter the renderer. Backend selection stays
    // in the main process, where requests are restricted to /api/ paths.
    'process.env.NEXT_PUBLIC_API_URL': JSON.stringify('deen://app'),
    'process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID': JSON.stringify(''),
    'process.env.NEXT_PUBLIC_GAM_REWARDED_AD_UNIT_PATH': JSON.stringify(''),
    'process.env.NEXT_PUBLIC_ADSENSE_SLOT': JSON.stringify(''),
  },
  plugins: [
    react(),
    {
      name: 'desktop-assets',
      async closeBundle() {
        const output = path.join(desktop, 'renderer-dist');
        for (const asset of ['images', 'deen-islam-app-icon.png', 'favicon.svg']) {
          await fs.cp(path.join(web, 'public', asset), path.join(output, asset), { recursive: true });
        }
      },
    },
  ],
  build: {
    outDir: path.join(desktop, 'renderer-dist'),
    emptyOutDir: true,
    target: 'chrome140',
    chunkSizeWarningLimit: 2500,
  },
});
