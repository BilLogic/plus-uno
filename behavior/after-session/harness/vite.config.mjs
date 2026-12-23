// npx vite --config behavior/after-session/harness/vite.config.mjs
import path from 'node:path';
import react from '@vitejs/plugin-react';

export default {
    root: import.meta.dirname,
    base: './',
    plugins: [react()],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, '../../../design-system/src') } },
    server: { port: 6007, fs: { allow: [path.resolve(import.meta.dirname, '../../..')] } },
};
