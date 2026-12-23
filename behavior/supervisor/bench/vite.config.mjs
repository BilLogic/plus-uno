// Builds the throwaway page with the repo's own Vite settings (aliases, SCSS paths), minus the test project.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import base from '../../../vite.config.js';

// React's and ui-sdk's own warnings only print in development.
process.env.NODE_ENV = 'development';
const here = path.dirname(fileURLToPath(import.meta.url));
const { test, build, ...rest } = base;
export default {
    ...rest,
    logLevel: 'error',
    css: { preprocessorOptions: { scss: { ...base.css.preprocessorOptions.scss, quietDeps: true, silenceDeprecations: ['import', 'legacy-js-api', 'global-builtin', 'color-functions', 'if-function'] } } },
    mode: 'development',
    root: here,
    base: './',
    publicDir: false,
    build: { outDir: process.env.BENCH_OUT ?? path.join(here, '../.bench-dist'), emptyOutDir: true, minify: false, sourcemap: false, chunkSizeWarningLimit: 9000 },
};
