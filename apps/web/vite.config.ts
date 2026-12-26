/**
 * @file   apps/web/vite.config.ts
 * @module web
 * @brief  Vite config for the player client; bound to 127.0.0.1:5410 (08 §1.1).
 *
 * Responsibility: run the React dev server on the project's reserved port, proxy /api,
 *                 /ws, the development routes /dev, the embed loader and the handoff redirect to the
 *                 server on 3910 (a browser-test run passes its own port and server in
 *                 SMG_VITE_PORT and SMG_VITE_SERVER, 09 §1.1), write the build badge's values
 *                 into the page (./buildBadge), and the kit's build stamp (game and commit) for its
 *                 measuring tools, keep HMR local, and send
 *                 the server's embed allowlist as `frame-ancestors`, as the server does in production. The code
 *                 is written for modern browsers only (the ES2023 lib of the tsconfig; this config
 *                 sets no `build.target`); the kit's themeInit() serves the early
 *                 theme script; the built files carry no developer comments
 *                 (./productionFiles, O128). As the Vitest project config it lets tests read
 *                 the motion file and the design tokens, the kit's and the game's (Vitest
 *                 skips CSS by default).
 * Depends on:     vite, @vitejs/plugin-react, @seasonal/kit/vite, ./buildBadge,
 *                 ./productionFiles
 * Spec:           Bingo 08 §1.1
 */
/// <reference types="vitest/config" />
import { buildStamp, themeInit } from '@seasonal/kit/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

import { buildBadge } from './buildBadge.js';
import { productionFiles } from './productionFiles.js';

// `pnpm dev`'s port and server; Playwright's run sets its own (e2e/testStack).
const PORT = Number(process.env['SMG_VITE_PORT'] ?? 5410);
const SERVER = process.env['SMG_VITE_SERVER'] ?? 'http://127.0.0.1:3910';

// Development only: the dev server's pages may be framed only by the sites on the server's
// embed allowlist (07 §1); without an answer, by none but itself (fail closed).
function frameAncestors(): Plugin {
  const allowlist = async (): Promise<string> => {
    try {
      const r = await fetch(`${SERVER}/api/v1/public/embed-config`);
      const config = (await r.json()) as { origins?: unknown };
      const origins = Array.isArray(config.origins) ? config.origins : [];
      return origins
        .filter((o): o is string => typeof o === 'string' && /^https?:\/\/[\w.:-]+$/.test(o))
        .join(' ');
    } catch {
      return '';
    }
  };
  return {
    name: 'smg-frame-ancestors',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        // Only pages can be framed; modules and assets pass untouched.
        if (!(request.headers.accept ?? '').includes('text/html')) {
          next();
          return;
        }
        void allowlist().then((origins) => {
          response.setHeader('content-security-policy', `frame-ancestors 'self' ${origins}`.trim());
          next();
        });
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  // Relative asset paths: one build serves at "/" or under "/games/mini-games/" (09 §1).
  base: './',
  plugins: [
    react(),
    themeInit(),
    frameAncestors(),
    buildBadge(command === 'serve'),
    // The build's game and commit, which sk-play and sk-compare read before they measure.
    buildStamp('mini-games'),
    productionFiles(),
  ],
  server: {
    host: '127.0.0.1',
    port: PORT,
    strictPort: true,
    // The real game talks to the server through the client origin, so the session cookie
    // is first-party and the WebSocket Origin check sees this port (03 §3, 06 §2).
    proxy: {
      '/api': { target: SERVER, changeOrigin: false },
      '/ws': { target: SERVER, ws: true, changeOrigin: false },
      // Development routes (Quick Test); the server registers them only with SMG_DEV=1.
      '/dev': { target: SERVER, changeOrigin: false },
      // The loader host pages include, and the one-time handoff redirect (07 §1).
      '/embed.js': { target: SERVER, changeOrigin: false },
      '/auth/handoff': { target: SERVER, changeOrigin: false },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: PORT,
    strictPort: true,
  },
  test: {
    // Tests read these as raw text (reduced motion, token contrast); other CSS is skipped.
    css: { include: [/motion\.css/, /tokens\.css/] },
    // Rendering a whole arena in jsdom takes 0.3 s alone but up to 10 s inside "pnpm verify",
    // beside the simulations and the databases; the 5 s default then failed tests that pass.
    testTimeout: 20_000,
  },
}));
