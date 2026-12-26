// Builds the input the /design-sync converter reads. The DS ships source only, so this compiles
// the component barrel to one ESM file (React external) and assembles one stylesheet:
// Google Fonts import + Font Awesome + the compiled component CSS. Run from the repo root.
import { build, esmExternalRequirePlugin } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ds = resolve(root, 'design-system');
const out = resolve(ds, 'dist/design-sync'); // gitignored (dist/)
rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, 'fonts'), { recursive: true });

await build({
  configFile: false,
  root,
  logLevel: 'warn',
  // React stays external, including the require("react") some bundled dependencies make.
  plugins: [esmExternalRequirePlugin({ external: [/^react($|\/)/, /^react-dom($|\/)/] }), react({ include: /\.(jsx?|tsx?)$/ })],
  resolve: { alias: { '@': resolve(ds, 'src') }, dedupe: ['react', 'react-dom', 'motion'] },
  define: { 'process.env.NODE_ENV': '"production"' },
  oxc: { include: /\.(jsx?|tsx?)$/, lang: 'jsx' },
  css: { preprocessorOptions: { scss: { loadPaths: [resolve(ds, 'src/tokens'), resolve(ds, 'src/styles')], silenceDeprecations: ['import', 'legacy-js-api'] } } },
  build: {
    outDir: out,
    emptyOutDir: false,
    minify: false,
    copyPublicDir: false,
    lib: { entry: resolve(ds, 'src/components/index.js'), formats: ['es'], fileName: () => 'index.js' },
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
    componentCss.replace(/@charset "UTF-8";\n?/g, ''),
  ].join('\n'),
);
// Type entry: the converter discovers components from .d.ts exports, and the DS ships none.
// Props come from config dtsPropsFor. dist/types is the first place it looks under dist/.
const { names } = await exportNames(resolve(out, 'index.js'));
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
