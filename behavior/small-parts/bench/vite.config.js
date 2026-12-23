import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { TOKEN_DIR } from '../../../design-system/src/lib/tokens-node.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const src = path.resolve(root, 'design-system/src');

export default defineConfig({
    root: here,
    base: './',
    plugins: [react()],
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"development"' },
    // ui-sdk's own warnings exist only in its development build.
    resolve: { conditions: ['development', 'module', 'browser'], dedupe: ['react', 'react-dom', 'motion'], alias: { '@': src } },
    css: { preprocessorOptions: { scss: { includePaths: [path.resolve(src, 'components'), path.resolve(root, TOKEN_DIR), path.resolve(src, 'styles')], quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'if-function'] } } },
    build: { outDir: process.env.BENCH_OUT, emptyOutDir: true, minify: false, chunkSizeWarningLimit: 20000 },
});
