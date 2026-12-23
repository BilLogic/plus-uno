// The throwaway nesting pages, served in development mode so ui-sdk's warnings show.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
// LAB_SRC points the lab at another copy of the source, to try a fix without touching the product.
const src = process.env.LAB_SRC ?? resolve(root, 'design-system/src');

export default defineConfig({
    root: here,
    cacheDir: resolve(root, 'node_modules/.vite-behavior-containers'),
    plugins: [react()],
    resolve: { alias: { '@': src }, dedupe: ['react', 'react-dom'] },
    css: { preprocessorOptions: { scss: { loadPaths: [resolve(src, 'components'), resolve(src, 'styles'), resolve(src, 'tokens')], silenceDeprecations: ['import', 'global-builtin'], quietDeps: true } } },
    server: { port: Number(process.env.LAB_PORT ?? 4391), strictPort: true, hmr: false, watch: null, fs: { allow: [root] }, warmup: { clientFiles: ['./main.jsx'] } },
    logLevel: 'warn',
});
