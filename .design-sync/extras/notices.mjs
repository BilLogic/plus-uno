// The licence notices of the packages inside the bundle. Minifying strips them, and MIT and
// Apache-2.0 both require them to travel with the code.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const MARK = 'node_modules/';

/** The package folder a module belongs to, or null for the repo's own code. */
function packageDir(id) {
  const at = id.lastIndexOf(MARK);
  if (at < 0) return null;
  const parts = id.slice(at + MARK.length).split('/');
  return id.slice(0, at + MARK.length) + parts.slice(0, parts[0].startsWith('@') ? 2 : 1).join('/');
}

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

/** For a package that ships no licence file: the standard text where it is MIT. */
function fallback(license, author) {
  if (license !== 'MIT') throw new Error(`no licence text for a bundled ${license} package`);
  const who = typeof author === 'string' ? author : author?.name;
  return `MIT License${who ? `\nCopyright (c) ${who}` : ''}\n(the package ships no licence file)\n\n${MIT}`;
}

/** One comment block naming every package in `moduleIds`, with its licence text (each text once). */
export function notices(moduleIds) {
  const dirs = [...new Set(moduleIds.map((id) => packageDir(id.replace(/^\0/, '').split('?')[0])).filter(Boolean))];
  const texts = new Map();
  for (const dir of dirs) {
    if (!existsSync(join(dir, 'package.json'))) continue;
    const { name, version, license, author } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const files = readdirSync(dir).filter((f) => /^(licen[cs]e|notice|copying)/i.test(f)).sort();
    const text = files.map((f) => readFileSync(join(dir, f), 'utf8').trim()).join('\n\n')
      || `No licence file in the package. package.json says: ${license}`;
    texts.set(text, [...(texts.get(text) || []), `${name} ${version} (${license})`]);
  }
  const blocks = [...texts].map(([text, names]) => `${names.sort().join('\n')}\n\n${text}`).sort();
  return `/*!\nThird-party code in this file\n\n${blocks.join('\n\n----\n\n').replaceAll('*/', '* /')}\n*/\n`;
}
