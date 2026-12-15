import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

/** The calendar-sync prototype, on the design system's aliases. */
export default defineConfig({
    root: __dirname,
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(root, 'design-system/src'),
            react: path.resolve(root, 'node_modules/react'),
            'react-dom': path.resolve(root, 'node_modules/react-dom'),
        },
    },
    server: { port: 3001, host: true, strictPort: false },
    css: {
        preprocessorOptions: {
            scss: {
                api: 'modern-compiler',
                silenceDeprecations: ['import', 'legacy-js-api'],
                loadPaths: [
                    path.resolve(root, 'design-system/src/tokens'),
                    path.resolve(root, 'design-system/src/styles'),
                ],
            },
        },
    },
});
