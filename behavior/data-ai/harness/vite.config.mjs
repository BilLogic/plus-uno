import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { TOKEN_DIR } from '../../../design-system/src/lib/tokens-node.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const src = path.join(repo, 'design-system/src');

/** The aliases and Sass settings of `.storybook/main.js`, in a development build so React and ui-sdk still warn. */
export default {
    root: here,
    base: './',
    mode: 'development',
    logLevel: 'error',
    publicDir: false,
    plugins: [react()],
    define: { 'process.env.NODE_ENV': '"development"' },
    resolve: { alias: { '@': src }, dedupe: ['react', 'react-dom'] },
    css: {
        preprocessorOptions: {
            scss: {
                loadPaths: [path.join(src, 'components'), path.join(repo, TOKEN_DIR), path.join(src, 'styles')],
                logger: { warn() {} },
                silenceDeprecations: ['import', 'global-builtin'],
            },
        },
    },
    build: { minify: false, emptyOutDir: true, chunkSizeWarningLimit: 1e6 },
};
