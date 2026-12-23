// The throwaway pages, bundled in development mode so React and ui-sdk warnings show.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { TOKEN_DIR } from '../../../design-system/src/lib/tokens-node.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const src = path.join(repo, 'design-system/src');
process.env.NODE_ENV = 'development';

export default defineConfig({
    root: here,
    base: './',
    mode: 'development',
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"development"' },
    plugins: [react()],
    resolve: { dedupe: ['react', 'react-dom', 'motion'], alias: { '@': src, '@plus-ds': src, '~': path.join(repo, 'node_modules') } },
    css: { preprocessorOptions: { scss: {
        loadPaths: [path.join(src, 'components'), path.resolve(repo, TOKEN_DIR), path.join(src, 'styles')],
        silenceDeprecations: ['legacy-js-api', 'import', 'global-builtin', 'if-function'],
    } } },
    build: { outDir: process.env.PAGES_OUT || path.join(here, 'dist'), emptyOutDir: true, minify: false, sourcemap: false, chunkSizeWarningLimit: 1e6 },
});
