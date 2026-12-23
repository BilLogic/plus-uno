import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { TOKEN_DIR } from '../../../design-system/src/lib/tokens-node.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const mode = process.env.BENCH_MODE ?? 'development';
const repo = path.resolve(here, '../../..');

export default defineConfig({
    root: here,
    base: './',
    plugins: [react()],
    resolve: { dedupe: ['react', 'react-dom', 'motion'], alias: { '@': path.join(repo, 'design-system/src'), '@plus-ds': path.join(repo, 'design-system/src'), '~': path.join(repo, 'node_modules') } },
    css: { preprocessorOptions: { scss: { api: 'modern-compiler', loadPaths: [path.resolve(repo, TOKEN_DIR), path.join(repo, 'design-system/src/styles')], silenceDeprecations: ['import', 'legacy-js-api'] } } },
    // A development build, so React's and ui-sdk's warnings are heard. BENCH_MODE=production times what tutors get.
    mode,
    define: { 'process.env.NODE_ENV': JSON.stringify(mode) },
    build: { outDir: process.env.BENCH_OUT ?? path.join(here, 'dist'), emptyOutDir: true, minify: false, sourcemap: false, chunkSizeWarningLimit: 20000 },
});
