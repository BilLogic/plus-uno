// Prints the coverage grid from the tags in probes/*.mjs: which attack each component went through. node coverage.mjs
import { readFileSync, readdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
const here = dirname(fileURLToPath(import.meta.url));
export const COMPONENTS = ['Card', 'Frame', 'Modal', 'Page', 'Panel', 'Popup', 'Section', 'Breadcrumb', 'CommandMenu', 'Link', 'NavigationMenu', 'Pagination', 'Sidebar', 'Tabs', 'Banner', 'Dialog', 'EmptyState', 'Flag', 'InlineMessage', 'NotificationItem', 'SectionMessage', 'Spotlight', 'Tooltip'];
export const grid = () => { const seen = Object.fromEntries(COMPONENTS.map((name) => [name, new Set()])); for (const file of readdirSync(resolve(here, 'probes'))) for (const [, name, axes] of readFileSync(resolve(here, 'probes', file), 'utf8').matchAll(/['`](?:\$\{\{.*?\}\[page\]\}|(\w+)):([\d,]+)['`]/g)) axes.split(',').forEach((axis) => seen[name]?.add(Number(axis))); return seen; };
if (process.argv[1].endsWith('coverage.mjs')) for (const [name, axes] of Object.entries(grid())) console.log(name.padEnd(18), Array.from({ length: 10 }, (_, i) => (axes.has(i + 1) ? String(i + 1).padStart(3) : '  .')).join(''));
