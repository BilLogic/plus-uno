// The page's asset tiles (logo, illustrations, banners, icons). The converter writes none of them, so this
// puts them back into the page's index after a sync. Run from anywhere; see README.md in this folder.
//   node .design-sync/extras/art.mjs <dir>                         <dir> holds design-system.json from the page
//   node .design-sync/extras/art.mjs <dir> --uploaded <key>=<blob>:<size> ...   after uploading what it listed
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const images = resolve(here, '../../design-system/src/assets/images');
const manifestFile = resolve(here, 'art.json');
const types = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const from = ' From design-system/src/assets/images in plus-uno. In code, use `window.PlusDS.art` with the path under that folder.';

// Certificate frames are left out on purpose, and so is home/.
const groups = [
  { id: 'Logos', name: 'Logos', tile: 'l', files: [resolve(here, 'plus-mark.png')],
    readme: 'The PLUS mark, drawn from the `Logo` component. In a product, use `<Logo />` and not this picture.' },
  { id: 'Illustrations', name: 'Illustrations', tile: 'm', dirs: ['illustrations/scenes', 'kit'],
    readme: `Scenes for empty, error, sign-in and completion moments, and the two kit drawings.${from}` },
  { id: 'Lessons', name: 'Lesson banners', tile: 'm', dirs: ['lessons/banners'], readme: `One banner per lesson.${from}` },
  { id: 'Onboarding', name: 'Onboarding banners', tile: 'm', dirs: ['onboarding/banners'], readme: `One banner per onboarding module.${from}` },
  { id: 'Badges', name: 'Badges', tile: 's', dirs: ['certificates/badges'],
    readme: `The eleven badge drawings, without their shields. Draw a badge with \`window.PlusDS.BadgeArt\`, which adds the tinted shield and the locked state; the Badges component card shows them all.${from}` },
  { id: 'Icons', name: 'Icons and avatars', tile: 's', dirs: ['icons', 'avatars'],
    readme: `Calendar provider icons and the placeholder avatars. Interface icons are Font Awesome, through \`Icon\`.${from}` },
];

/** The bytes to upload. The page drops <style> from an SVG, so a fill set there is moved onto the shapes. */
export function prepare(file) {
  if (extname(file) !== '.svg') return readFileSync(file);
  let svg = readFileSync(file, 'utf8');
  const style = svg.match(/<style>([\s\S]*?)<\/style>/);
  if (!style) return Buffer.from(svg);
  const rule = style[1].trim().match(/^\.([\w-]+)\{fill:var\(--[\w-]+,\s*(#[0-9a-fA-F]{3,8})\)\}$/);
  if (!rule) throw new Error(`${file}: a <style> this script cannot inline; the page would drop it`);
  svg = svg.replace(style[0], '').replaceAll(`class="${rule[1]}"`, `fill="${rule[2]}"`);
  return Buffer.from(svg);
}

export function listArt() {
  return groups.map((g) => ({
    ...g,
    files: (g.files ?? g.dirs.flatMap((d) => readdirSync(resolve(images, d)).filter((n) => types[extname(n)]).sort().map((n) => resolve(images, d, n)))),
  }));
}

/** Returns the index with the art groups set, and the files that have no current upload. */
export function mergeArt(index, manifest) {
  const missing = [];
  const assetGroups = { ...index.assetGroups };
  for (const g of listArt()) {
    const files = {};
    for (const file of g.files) {
      const name = basename(file);
      const key = `${g.id}/${name}`;
      const bytes = prepare(file);
      const known = manifest[key];
      if (known?.sha256 !== createHash('sha256').update(bytes).digest('hex')) missing.push({ key, name, bytes });
      else files[name] = { name, blob: known.blob, size: known.size, type: types[extname(name)] };
    }
    assetGroups[g.id] = { name: g.name, tile: g.tile, order: Object.keys(files), files };
  }
  const ids = groups.map((g) => g.id);
  return { index: { ...index, assetGroups, groups: [...ids, ...(index.groups ?? []).filter((n) => !ids.includes(n))] }, missing };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir, flag, ...uploaded] = process.argv.slice(2);
  if (!dir || (flag && flag !== '--uploaded')) throw new Error('usage: node .design-sync/extras/art.mjs <dir> [--uploaded <key>=<blob>:<size> ...]');
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  const indexFile = resolve(dir, 'design-system.json');
  const before = JSON.parse(readFileSync(indexFile, 'utf8'));
  if (uploaded.length) {
    const byKey = new Map(mergeArt(before, manifest).missing.map((m) => [m.key, m.bytes]));
    for (const arg of uploaded) {
      const [, key, blob, size] = arg.match(/^(.+)=([0-9a-f]+):(\d+)$/) ?? [];
      if (!byKey.has(key)) throw new Error(`not a listed upload: ${arg}`);
      manifest[key] = { blob, size: Number(size), sha256: createHash('sha256').update(byKey.get(key)).digest('hex') };
    }
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  }
  const { index, missing } = mergeArt(before, manifest);
  writeFileSync(indexFile, `${JSON.stringify(index, null, 2)}\n`);
  for (const g of groups) {
    mkdirSync(resolve(dir, 'assets', g.id), { recursive: true });
    writeFileSync(resolve(dir, 'assets', g.id, 'README.md'), `${g.readme}\n`);
  }
  rmSync(resolve(dir, 'upload'), { recursive: true, force: true });
  for (const { key, name, bytes } of missing) {
    mkdirSync(resolve(dir, 'upload', dirname(key)), { recursive: true });
    writeFileSync(resolve(dir, 'upload', dirname(key), name), bytes);
  }
  console.log(`${listArt().reduce((n, g) => n + g.files.length, 0) - missing.length} tiles set in ${indexFile}`);
  if (missing.length) console.log(`Upload these from ${resolve(dir, 'upload')}, then run again with --uploaded:\n${missing.map((m) => `  ${m.key}`).join('\n')}`);
}
