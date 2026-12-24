/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'module';
import { nodeModulesDirFrom } from './scripts/node-modules-dir.mjs';
import { uiSdkModules } from './scripts/lib/ui-sdk-modules.mjs';
import { TOKEN_DIR } from './design-system/src/lib/tokens-node.mjs';
const dirname = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

/** #282 — see scripts/node-modules-dir.mjs, where this is explained and tested. */
const nodeModulesDir = () => nodeModulesDirFrom((id) => require.resolve(id));

// This is Storybook's and Vitest's Vite config: the repo builds no root app.
// Conditionally load vitest plugins only when the packages are available
// This allows Storybook to load vite.config.js without requiring vitest addon
let storybookTest, playwright;
try {
  const vitestAddon = require('@storybook/addon-vitest/vitest-plugin');
  storybookTest = vitestAddon.storybookTest;
  const playwrightModule = require('@vitest/browser-playwright');
  playwright = playwrightModule.playwright;
} catch (e) {
  // Vitest addon not available, skip test configuration
  storybookTest = null;
  playwright = null;
}

// A point of the story frame, in the page's own coordinates. From the frame's box, so a scrolled page or a scaled frame does not move it.
const pointInFrame = async (context, x, y) => {
  const frame = await context.frame();
  const box = await (await frame.frameElement()).boundingBox();
  const scale = box.width / await frame.evaluate(() => window.innerWidth);
  return { x: box.x + x * scale, y: box.y + y * scale };
};

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom', 'motion'],
    alias: {
      '@': path.resolve(__dirname, './design-system/src'),
      '@plus-ds': path.resolve(__dirname, './design-system/src'),
      '~': path.resolve(__dirname, './node_modules')
    }
  },
  server: {
    fs: {
      // #282. This repo does its work in git worktrees under `.claude/worktrees/`,
      // which carry no `node_modules` of their own — Node resolves every
      // dependency UPWARD to the primary checkout's, which is OUTSIDE the Vite
      // root. Vite will not serve a file outside the allow list, and Vitest's
      // browser tester asks for its setup file by ABSOLUTE PATH: it prefixes
      // `/@fs/` only for a Windows drive letter (`/^\w:/.test(filepath)` in
      // @vitest/browser's tester), so on macOS the request is
      // `http://localhost:PORT/Users/…/node_modules/…/setup-file.js` and 404s.
      //
      // The cost was the whole gate: all 388 story files aborted before a single
      // test ran, so `check:storybook` — 1137 tests and the a11y ratchet — could
      // only ever be exercised in CI or by hand in the primary checkout.
      //
      // This one entry covers the browser test server too. @vitest/browser
      // rebuilds `server` for a browser project, but it SPREADS what is already
      // there before appending its own paths, so the entry survives. Measured
      // with the caches cleared each time: with it, 10 tests pass; without it,
      // `no tests` and a 404 for the setup file.
      //
      // `nodeModulesDir()` and not its parent: `npm run storybook` binds
      // `--host 0.0.0.0`, and allowing the checkout above would put every
      // untracked file in the primary checkout on the LAN.
      allow: [dirname, nodeModulesDir()].filter(Boolean)
    }
  },
  build: {
    sourcemap: true,
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        // Vendor splitting, so Storybook's build has no single oversized chunk.
        // manualChunks is deprecated in Vite 8 — migrate to codeSplitting when stable.
        manualChunks(id) {
          if (!id) return undefined;

          if (id.includes('node_modules')) {
            // `motion` is a thin entry over framer-motion, motion-dom and motion-utils.
            if (/\/(framer-)?motion(-dom|-utils)?\//.test(id)) {
              return 'vendor-motion';
            }
            if (id.includes('/highcharts') || id.includes('/highcharts-react-official')) {
              return 'vendor-charts';
            }
            return 'vendor-core';
          }
          return undefined;
        }
      }
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        loadPaths: [
          path.resolve(dirname, TOKEN_DIR),
          path.resolve(dirname, 'design-system/src/styles')
        ],
        silenceDeprecations: ['import', 'legacy-js-api']
      }
    }
  },
  ...(storybookTest && playwright ? {
    test: {
      projects: [{
        extends: true,
        // Pin the setup graph's dependencies (see #157).
        //
        // The browser-mode Vite server pre-bundles whatever its pre-run scan can
        // reach statically, then discovers the rest at runtime. A dependency
        // discovered mid-run forces a re-optimization, which reloads the page —
        // Vitest's own browser provider warns that this "may cause tests to fail,
        // lead to flaky behavior" and prescribes exactly this field. A test file
        // whose setup import is in flight when the reload lands aborts with a
        // spurious error naming .storybook/vitest.setup.ts, which is the shape the
        // flake took: 7 of 382 files, one run in three, on a cold dep cache.
        //
        // `axe-core` and `storybook/test` are the two that were resolving at
        // runtime — addon-a11y reaches axe through a dynamic `import("axe-core")`,
        // so no static scan can see it. The rest are the setup file's own imports,
        // pinned so the first optimize pass is the only one.
        //
        // `framer-motion` (now `motion/react`) and `react-router-dom` were added
        // after the flake came back on 2026-08-29 and took three PRs red at once, each naming a
        // DIFFERENT innocent story file. The log says what the comment above
        // predicted it would:
        //
        //     [vite] (client) ✨ new dependencies optimized: framer-motion, react-router-dom
        //     [vitest] Vite unexpectedly reloaded a test.
        //     [vite] (client) ✨ optimized dependencies changed. reloading
        //
        // NEITHER IS IMPORTED BY ANYTHING UNDER THE STORY GLOBS — searched across
        // `design-system/src` and `.storybook`, statically, and there is no hit.
        // That is not a contradiction, it is the mechanism: a dependency no static
        // scan can reach is precisely the one that arrives mid-run. `include`
        // forces it into the first pass anyway, which is the whole point of the
        // field, and pre-bundling a package the suite may never execute costs one
        // optimize pass and nothing else.
        //
        // To check: delete node_modules/.cache/storybook, run the suite, and read
        // `optimized` in .cache/storybook/*/sb-vitest/deps/_metadata.json. Every
        // name below must be there. If a new dependency starts arriving at runtime,
        // Vitest prints "Vite unexpectedly reloaded a test" — add it here.
        optimizeDeps: {
          include: [
            '@storybook/addon-a11y/preview',
            '@storybook/addon-vitest/internal/setup-file',
            '@storybook/addon-vitest/internal/test-utils',
            '@storybook/react-vite',
            // Every ui-sdk module the source imports, read from it at load. A
            // new import changes this list, which makes Vite rebuild its cache
            // before the run; off the list, a warm cache finds it mid-run.
            ...uiSdkModules(dirname),
            'axe-core',
            'motion/react',
            'prop-types',
            'react-dom/client',
            'react-dom/test-utils',
            'react-router-dom',
            'storybook/internal/preview/runtime',
            'storybook/preview-api',
            'storybook/test'
          ]
        },
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({
            configDir: path.join(dirname, '.storybook')
          })],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{
              browser: 'chromium'
            }],
            // Runner-side commands a story's `play:` can reach through
            // `window.__vitest_browser_runner__.commands.triggerCommand`, for
            // what the page cannot do to itself.
            commands: {
              // There is deliberately no reduced-motion, color-scheme, contrast
              // or forced-colors command. Emulating a media feature changes the
              // whole page, which other story files share: a reduced-motion
              // setting left on drew another file's timed bars full, and forced
              // colors made later files fail axe color-contrast. Stories read
              // those rules from the stylesheet instead
              // (storybook-docs/lib/reduced-motion.js,
              // storybook-docs/lib/color-preferences.js, and the Focus
              // visibility stories for forced colors).
              // A real mouse drag between two CSS selectors in the story frame,
              // which is what native drag-and-drop needs (a synthetic pointer
              // sequence never starts one). MotionTransitions' reorder stories use it.
              dragAndDrop: async (context, from, to) => {
                const frame = await context.frame();
                await frame.dragAndDrop(from, to);
              },
              // A real key, to what has focus, and a real press at a point of the
              // story frame. What an overlay does with either depends on focus and
              // on what the browser finds on top, which a synthetic event skips.
              pressKey: async (context, key) => {
                await context.page.keyboard.press(key);
              },
              pressAt: async (context, x, y) => {
                const at = await pointInFrame(context, x, y);
                await context.page.mouse.click(at.x, at.y);
                // Off the frame, so the mouse hovers nothing in the next story.
                await context.page.mouse.move(-1, -1);
              },
              dragTo: async (context, x, y, toX, toY) => {
                const from = await pointInFrame(context, x, y);
                const to = await pointInFrame(context, toX, toY);
                await context.page.mouse.move(from.x, from.y);
                await context.page.mouse.down();
                await context.page.mouse.move(to.x, to.y, { steps: 5 });
                await context.page.mouse.up();
                await context.page.mouse.move(-1, -1);
              },
              // Two presses in one place, `gap` ms from the start of one to the start of the next: a mouse's, a finger's or a key's.
              pressTwice: async (context, how, gap, x, y) => {
                const { mouse, keyboard } = context.page;
                const at = await pointInFrame(context, x, y);
                const session = how === 'tap' && await context.page.context().newCDPSession(context.page);
                await (session ? session.send('Emulation.setTouchEmulationEnabled', { enabled: true }) : mouse.move(at.x, at.y));
                const press = async () => {
                  if (how === 'key') return keyboard.press('Enter');
                  if (how === 'space') return keyboard.press('Space');
                  if (how === 'mouse') return mouse.down().then(() => mouse.up());
                  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
                  return session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                };
                const start = Date.now();
                await press();
                await new Promise((resolve) => { setTimeout(resolve, start + gap - Date.now()); });
                await press();
                if (session) {
                  await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
                  await session.detach();
                } else {
                  await mouse.move(-1, -1);
                }
              },
              // Holds a key down, repeating as a keyboard does.
              holdKey: async (context, key, ms, repeats = 0) => {
                const { keyboard } = context.page;
                const end = Date.now() + ms;
                for (let sent = 0; Date.now() < end || sent <= repeats; sent += 1) {
                  await keyboard.down(key);
                  await new Promise((resolve) => { setTimeout(resolve, 40); });
                }
                await keyboard.up(key);
              },
              // A finger's tap, which some layers hear only once it lifts.
              tapAt: async (context, x, y) => {
                const session = await context.page.context().newCDPSession(context.page);
                const at = await pointInFrame(context, x, y);
                await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
                await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
                await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
                await session.detach();
              },
              // A picture of the story frame, as a base64 PNG: what is really drawn, which no computed style says.
              pictureOfFrame: async (context) => {
                const frame = await (await context.frame()).frameElement();
                return (await context.page.screenshot({ clip: await frame.boundingBox(), scale: 'css' })).toString('base64');
              },
              // A real wheel, which scrolls what the browser finds under the mouse.
              wheelAt: async (context, x, y, deltaX, deltaY) => {
                const at = await pointInFrame(context, x, y);
                await context.page.mouse.move(at.x, at.y);
                await context.page.mouse.wheel(deltaX, deltaY);
                await context.page.mouse.move(-1, -1);
              },
              // What Chromium tells a screen reader about the focused element,
              // then about each element around it.
              readFocused: async (context) => {
                const session = await context.page.context().newCDPSession(context.page);
                const { result } = await session.send('Runtime.evaluate', {
                  expression: '(() => { let el = document.activeElement; while (el?.contentDocument) el = el.contentDocument.activeElement; return el; })()'
                });
                const { nodes } = await session.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: true });
                await session.detach();
                const byId = new Map(nodes.map((node) => [node.nodeId, node]));
                const chain = [];
                for (let node = nodes[0]; node; node = byId.get(node.parentId)) {
                  if (!node.ignored) chain.push({ role: node.role?.value ?? '', name: node.name?.value ?? '', description: node.description?.value ?? '' });
                }
                return chain;
              }
            }
          },
          // No `setupFiles`: since Storybook 11 the addon applies .storybook/preview
          // and the registered addons' previews itself, and throws if a setup file
          // calls setProjectAnnotations. It injects its own setup file.
        }
      }]
    }
  } : {})
});
