// Builds the input the /design-sync converter reads. The DS ships source only, so this compiles
// the component barrel to one ESM file (React external) and assembles one stylesheet:
// Google Fonts import + Font Awesome + the compiled component CSS. Run from the repo root.
import { build, esmExternalRequirePlugin } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { throughCanvasWrappers } from './extras/canvas-css.mjs';
import { notices } from './extras/notices.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ds = resolve(root, 'design-system');
const out = resolve(ds, 'dist/design-sync'); // gitignored (dist/)
rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, 'fonts'), { recursive: true });

// PLUS_NO_CHARTS=1 leaves Highcharts out, for a copy that goes to people its licence does not cover.
const noCharts = process.env.PLUS_NO_CHARTS === '1';
const stub = (file) => resolve(root, '.design-sync/extras/no-charts', file);
const packaged = [];

await build({
  configFile: false,
  root,
  logLevel: 'warn',
  // React stays external, including the require("react") some bundled dependencies make.
  plugins: [
    esmExternalRequirePlugin({ external: [/^react($|\/)/, /^react-dom($|\/)/] }),
    react({ include: /\.(jsx?|tsx?)$/ }),
    {
      name: 'plus-notices',
      generateBundle(_, bundle) {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === 'chunk') packaged.push(...Object.entries(chunk.modules).filter(([, m]) => m.renderedLength).map(([id]) => id));
        }
      },
    },
  ],
  resolve: { alias: [
    { find: /^storybook\/test$/, replacement: resolve(root, '.design-sync/extras/storybook-test.js') },
    { find: /^storybook\/internal\/csf$/, replacement: resolve(root, '.design-sync/extras/storybook-csf-stub.js') },
    { find: /^.*\/(PartPage|ScreenPage|FlowPage)\.jsx$/, replacement: resolve(root, '.design-sync/extras/docs-page-stub.jsx') },
    ...(noCharts ? [
      { find: /^(.*\/)?PlusChart(\.jsx)?$/, replacement: stub('PlusChart.jsx') },
      { find: /^(.*\/)?highchartsModules(\.js)?$/, replacement: stub('highcharts.js') },
    ] : []),
    { find: '@', replacement: resolve(ds, 'src') },
  ], dedupe: ['react', 'react-dom', 'motion'] },
  define: { 'process.env.NODE_ENV': '"production"' },
  oxc: { include: /\.(jsx?|tsx?)$/, lang: 'jsx' },
  css: { preprocessorOptions: { scss: { loadPaths: [resolve(ds, 'src/tokens'), resolve(ds, 'src/styles')], silenceDeprecations: ['import', 'legacy-js-api'] } } },
  build: {
    outDir: out,
    emptyOutDir: false,
    minify: false,
    copyPublicDir: false,
    lib: { entry: resolve(root, '.design-sync/entry.js'), formats: ['es'], fileName: () => 'index.js' },
    rolldownOptions: {
      moduleTypes: { '.js': 'jsx' },
      output: { codeSplitting: false },
    },
  },
});

// Stylesheet: the CSS Vite compiles from the barrel's own imports, the same set Storybook loads.
// (design-system/stylesheet/plus-ds.css misses the sheets only a component's own module imports.)
const compiled = readdirSync(out).filter((f) => f.endsWith('.css'));
if (compiled.length !== 1) throw new Error(`expected one compiled stylesheet, got ${compiled.join(', ')}`);
const componentCss = readFileSync(resolve(out, compiled[0]), 'utf8');
rmSync(resolve(out, compiled[0]));
const fa = resolve(root, '.ds-sync/node_modules/@fortawesome/fontawesome-free');
for (const f of readdirSync(resolve(fa, 'webfonts'))) copyFileSync(resolve(fa, 'webfonts', f), resolve(out, 'fonts', f));
const googleFonts = readFileSync(resolve(root, '.storybook/preview-head.html'), 'utf8')
  .match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/)[0];
writeFileSync(
  resolve(out, 'plus-ds.bundle.css'),
  [
    `@import url("${googleFonts}");`,
    readFileSync(resolve(fa, 'css/all.min.css'), 'utf8').replaceAll('../webfonts/', './fonts/'),
    throughCanvasWrappers(componentCss.replace(/@charset "UTF-8";\n?/g, '')).css,
  ].join('\n'),
);
// Shrink the bundle (the page takes 6 MB): re-encode the art, add the React 18 shim, minify.
const lib = resolve(out, 'index.js');
const { names } = await exportNames(lib);
const code = await shrinkImages(readFileSync(lib, 'utf8'));
const shim = readFileSync(resolve(root, '.design-sync/react18-host.js'), 'utf8');
const esbuild = createRequire(resolve(root, '.ds-sync/package.json'))('esbuild');
writeFileSync(lib, (await esbuild.transform(`${shim}\n${code}`, { minify: true, format: 'esm', legalComments: 'none' })).code);
// finish.mjs puts these back on the converter's output, which strips comments.
if (noCharts && packaged.some((id) => /node_modules\/highcharts/.test(id))) throw new Error('PLUS_NO_CHARTS build still holds Highcharts');
writeFileSync(resolve(out, 'THIRD-PARTY-NOTICES.js'), notices(packaged));
writeScreenList();
console.log(`library ${(statSync(lib).size / 1e6).toFixed(1)} MB`);

// Type entry: the converter discovers components from .d.ts exports, and the DS ships none.
// Props come from config dtsPropsFor. dist/types is the first place it looks under dist/.
const types = resolve(ds, 'dist/types');
rmSync(types, { recursive: true, force: true });
mkdirSync(types, { recursive: true });
const components = names.filter((n) => /^[A-Z][A-Za-z0-9]*$/.test(n) && /[a-z]/.test(n) && !n.endsWith('Context'));
writeFileSync(
  resolve(types, 'index.d.ts'),
  `import * as React from 'react';\n${components.map((n) => `export declare function ${n === 'Object' ? '_Object' : n}(props: any): React.ReactElement;${n === 'Object' ? '\nexport { _Object as Object };' : ''}`).join('\n')}\n`,
);
console.log('built', out, `${components.length} components`);

async function exportNames(file) {
  const src = readFileSync(file, 'utf8');
  const block = src.slice(src.lastIndexOf('\nexport {'));
  const list = block.slice(block.indexOf('{') + 1, block.indexOf('}'));
  return { names: list.split(',').map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean) };
}

// Traced illustrations are megabytes of SVG paths. Redraw every large picture as a 360px WebP.
// An SVG stays an SVG around that WebP: Illustration fetches its scene and inlines the text as
// markup, so a bare WebP there is printed on the page as binary characters.
async function shrinkImages(src) {
  const found = [...new Set(src.match(/data:image\/(?:svg\+xml|webp|png|jpeg)[;,][^"\n]{30000,}(?=")/g) || [])];
  if (!found.length) return src;
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let result = src;
  for (const literal of found) {
    const uri = JSON.parse(`"${literal}"`);
    const small = await page.evaluate(async (from) => {
      const img = new Image();
      img.src = from;
      await img.decode();
      const scale = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const webp = canvas.toDataURL('image/webp', 0.72);
      if (!from.startsWith('data:image/svg+xml')) return webp;
      const box = `width='${canvas.width}' height='${canvas.height}'`;
      return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${canvas.width} ${canvas.height}' ${box}%3E%3Cimage ${box} href='${webp}'/%3E%3C/svg%3E`;
    }, uri);
    if (small.length < literal.length) result = result.split(literal).join(small);
  }
  await browser.close();
  return result;
}

// The README header lists what `screens` holds, read from the story files.
function writeScreenList() {
  const found = {};
  const dir = resolve(ds, 'src/screens');
  for (const f of readdirSync(dir, { recursive: true }).filter((n) => n.endsWith('.stories.jsx')).sort()) {
    const text = readFileSync(resolve(dir, f), 'utf8');
    const title = text.match(/title:\s*'Screens\/([^']+)'/)?.[1];
    if (!title) continue;
    const states = text.split(/^export const /m).slice(1)
      .filter((block) => !/tags:\s*(TEST\b|\[[^\]]*'test-only')|render: render\w*Docs|<(PartPage|ScreenPage)\b/.test(block.split(/^(?:const|function|\/\*\*)/m)[0]))
      .map((block) => block.match(/^\w+/)[0])
      .filter((n) => !/^Test|^[A-Z0-9_]+$|PageStory$/.test(n));
    if (!states.length) continue;
    found[title] = [...new Set([...(found[title] || []), ...states])];
  }
  const list = Object.entries(found).sort().map(([t, s]) => `- \`${t}\`: ${s.join(', ')}`).join('\n');
  const file = resolve(root, '.design-sync/conventions.md');
  const [head, , tail = ''] = readFileSync(file, 'utf8').split(/(<!-- screens:start -->[\s\S]*?<!-- screens:end -->)/);
  writeFileSync(file, `${head}<!-- screens:start -->\n${list}\n<!-- screens:end -->${tail}`);
}
