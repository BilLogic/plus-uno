// Run on the converter's output folder before it is uploaded (or on the downloaded files, to republish):
//   node .design-sync/finish.mjs <folder that holds components/bundle.js>
// The converter writes the bundle out unminified, which takes it past the page's 6 MB limit.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = createRequire(resolve(root, '.ds-sync/package.json'))('esbuild');
if (!process.argv[2]) throw new Error('usage: node .design-sync/finish.mjs <output folder>');
const file = resolve(process.argv[2], 'components/bundle.js');
const src = readFileSync(file, 'utf8');
const header = src.match(/^\/\* @ds-bundle:[\s\S]*?\*\/\n/)?.[0] ?? '';
const { code } = await esbuild.transform(src.slice(header.length), { minify: true, legalComments: 'none' });
writeFileSync(file, header + code);
const size = statSync(file).size;
console.log(`components/bundle.js ${(statSync(file).size / 1e6).toFixed(2)} MB`);
if (size > 6e6) console.warn('Still over 6 MB. Publish it anyway and report the size: the art (.design-sync/build-lib.mjs, shrinkImages) is the first thing to cut.');
