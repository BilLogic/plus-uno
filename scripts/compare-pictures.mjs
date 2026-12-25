#!/usr/bin/env node
/**
 * `npm run compare:pictures` — what a change does to the screen, story by story.
 *
 * Takes a picture of every story before and after, on the same machine and in the same
 * browser, and keeps the pairs that differ. It judges nothing: a visible change is Bill's
 * call, and this is the list of what to show him. A pull request that says it changes
 * nothing on screen can be held to it, which no other check does.
 *
 * There is no folder of approved pictures to keep up to date. In a batch, "before" is built
 * from the commit on `main` it started from. On your own machine it is the published
 * Storybook, unless `--before` says otherwise; that one leaves out the test stories, so they
 * are listed as new.
 *
 * A picture is kept once two in a row are identical, so a story still loading is waited
 * for. A story that differs is taken up to five more times on each side, freshly loaded, and
 * counts as the same when any picture from before matches any from after: a few stories end
 * in one of two states by chance. It is listed as changed only when each side agrees with
 * itself on every retake; otherwise it is listed as unsteady: look at it by eye.
 *
 * A match allows what no eye sees, since the same page is not always drawn to the same bit:
 * any color off by 2 of 255, up to 64 pixels off by 8, and up to 8 pixels off by more.
 *
 * Usage:
 *   npm run compare:pictures                      main's Storybook against dist/storybook
 *   npm run compare:pictures -- --before <dir|url> --after <dir|url> --filter Tag --width 768
 *
 * `--shard 1/3` takes one part of the stories.
 *
 * Writes `dist/pictures/index.html`, the pictures beside it, and `changed.json`.
 * Exits 1 only when it could not compare: a story that would not load, or none at all.
 */

import fs from 'node:fs';
import path from 'node:path';

import { defaultConcurrency, openStorybook, storySlug } from './redline-stories.mjs';
import { isEntry } from './lib/findings.mjs';
import { selectStories, shardOf } from './lib/redline/runner.mjs';
import { settle } from './lib/redline/settle.mjs';
import { walkStories } from './lib/story-walk.mjs';

const MAIN = 'https://plus-uno.netlify.app/storybook';

const isUrl = (where) => /^https?:/.test(where);
const open = (where) => openStorybook(isUrl(where) ? { url: where } : { dir: where, url: null });

/**
 * How many pixels may be off by more than each amount, in any channel: the noise at the
 * edge of a letter or a curve. A whole area off by 3 is a new color, and is over the limit.
 */
const NOISE = [
  { by: 2, pixels: 64 },
  { by: 8, pixels: 8 },
];

/**
 * How often a story that differs is taken again, round by round: the first two rounds clear
 * most of them. Past `FEW` stories after those, the change is broad and two retakes do.
 */
const ROUNDS = [1, 1, 3];
const FEW = 40;

/** Pages open at once. A page mostly waits for its story, so twice the usual number halves the walk. */
const PAGES = 2 * defaultConcurrency();

/** The same random numbers on every load: a new tag's color is drawn at random. */
const sameDice = () => {
  let seed = 1;
  Math.random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
};

/** Whether fewer pixels are off than `noise` allows, in two pictures of one size. Runs in the page. */
const withinNoise = async ({ pictures, noise }) => {
  const [a, b] = await Promise.all(
    pictures.map(async (base64) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, image.width, image.height).data;
    }),
  );
  const off = noise.map(() => 0);
  for (let i = 0; i < a.length; i += 4) {
    const most = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    if (!most) continue;
    for (let n = 0; n < noise.length; n += 1) {
      if (most > noise[n].by && (off[n] += 1) > noise[n].pixels) return false;
    }
  }
  return true;
};

/** The width and height a PNG gives in its first bytes. */
const sizeOf = (png) => png.toString('hex', 16, 24);

/**
 * Whether two pictures look the same to a person, asked of a blank page that can decode
 * them. Each pair is looked at once, however many rounds ask about it.
 */
export const lookAlike = (page) => {
  const known = new WeakMap();
  return async (a, b) => {
    if (a.equals(b)) return true;
    if (sizeOf(a) !== sizeOf(b)) return false;
    if (!known.has(a)) known.set(a, new WeakMap());
    const answers = known.get(a);
    if (!answers.has(b)) {
      answers.set(b, await page.evaluate(withinNoise, { pictures: [a, b].map((png) => png.toString('base64')), noise: NOISE }));
    }
    return answers.get(b);
  };
};

const shoot = (page) => page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });

/** A flow page shows its screens in frames, each loading only once it is scrolled near. Brings in every one. */
async function loadFrames(page) {
  const frames = await page.$$('[data-scaled-screen-frame]');
  for (const frame of frames) {
    await frame.scrollIntoViewIfNeeded();
    // Its spinner goes when the frame has loaded, which leaves the frame alone in the box.
    await page
      .waitForFunction((box) => box.childElementCount === 1 && box.firstElementChild.matches('iframe'), frame, { timeout: 15_000 })
      .catch(() => {});
  }
  for (const inner of page.frames().slice(1)) await inner.evaluate(settle).catch(() => {});
  if (frames.length) await page.evaluate(() => window.scrollTo(0, 0));
}

/** The story's picture once two in a row are identical, or its last one, marked as moving. */
async function picture(page) {
  await loadFrames(page);
  let last = await shoot(page);
  for (let tries = 0; tries < 6; tries += 1) {
    await page.waitForTimeout(150);
    const now = await shoot(page);
    if (now.equals(last)) return { png: now, steady: true };
    last = now;
  }
  return { png: last, steady: false };
}

/**
 * Story ids sorted into what the two sides say about them.
 *
 * @typedef {{png: Buffer, steady: boolean}} Picture
 * @param {Map<string, Picture[]>} before
 * @param {Map<string, Picture[]>} after
 * @param {(a: Buffer, b: Buffer) => boolean | Promise<boolean>} [alike]
 */
export async function sort(before, after, alike = (a, b) => a.equals(b)) {
  const matches = async (some, others) => {
    for (const a of some) for (const b of others) if (await alike(a.png, b.png)) return true;
    return false;
  };
  /** Held still each time, and every retake agrees with the last. */
  const settled = async (takes) => {
    if (!takes.every((take) => take.steady)) return false;
    for (const take of takes.slice(1, -1)) if (!(await matches([take], takes.slice(-1)))) return false;
    return true;
  };
  const out = { changed: [], unsteady: [], added: [], removed: [], same: 0 };
  for (const id of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const [was, is] = [before.get(id), after.get(id)];
    if (!was) out.added.push(id);
    else if (!is) out.removed.push(id);
    else if (await matches(was, is)) out.same += 1;
    else if ((await settled(was)) && (await settled(is))) out.changed.push(id);
    else out.unsteady.push(id);
  }
  return out;
}

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The page of pairs. Plain HTML: it is opened from a downloaded folder, not from Storybook. */
export function pageOf({ changed, unsteady, added, removed, same }, titles) {
  const name = (id) => escape(titles.get(id) ?? id);
  const pair = (id) => `<section><h2>${name(id)}</h2><div>
<figure><figcaption>Before</figcaption><img loading="lazy" src="${storySlug(id)}-before.png" alt=""></figure>
<figure><figcaption>After</figcaption><img loading="lazy" src="${storySlug(id)}-after.png" alt=""></figure></div></section>`;
  const list = (heading, ids) => (ids.length ? `<h2>${heading}</h2><ul>${ids.map((id) => `<li>${name(id)}</li>`).join('')}</ul>` : '');
  return `<!doctype html><meta charset="utf-8"><title>What changed on screen</title>
<style>body{font:16px/1.5 system-ui;margin:24px}section{border-top:1px solid #ccc;padding:16px 0}div{display:flex;gap:16px}figure{flex:1;margin:0;min-width:0}img{max-width:100%;border:1px solid #ddd}</style>
<h1>${changed.length} stories look different</h1><p>${same} look the same.</p>
${list('Different from one take to the next, so look by eye', unsteady)}${list('New', added)}${list('Gone', removed)}${changed.map(pair).join('\n')}\n`;
}

async function main() {
  const argv = process.argv.slice(2);
  const after = (flag, otherwise) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : otherwise);
  const out = path.resolve(after('--out', 'dist/pictures'));
  const width = Number(after('--width', '1280'));
  const filter = after('--filter', null);
  const started = Date.now();

  const sides = await Promise.all([open(after('--before', MAIN)), open(after('--after', 'dist/storybook'))]);
  const inShard = shardOf(after('--shard', '1/1'));
  const stories = sides.map(({ index }) => selectStories(index, { filter }).filter(inShard));
  const runs = sides.map(() => ({ pictures: new Map(), errors: new Map() }));
  /** Takes every wanted story on both sides, `times` each, and adds the pictures to `runs`. */
  const take = async (wanted, { times = 1, fresh = false } = {}) => {
    for (const [i, { base }] of sides.entries()) {
      const { pictures, errors } = runs[i];
      const list = stories[i].filter(wanted);
      const visit = async (page, { id }) => {
        const one = await picture(page);
        pictures.set(id, [...(pictures.get(id) ?? []), one]);
      };
      const prepare = (page) => page.addInitScript(sameDice);
      const walk = await walkStories(Array(times).fill(list).flat(), { base, width, concurrency: PAGES, fresh, prepare, visit });
      for (const [id, message] of walk.errors) errors.set(id, message);
    }
  };
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const alike = lookAlike(await browser.newPage());
  const compared = () => sort(runs[0].pictures, runs[1].pictures, alike);
  await take(() => true);
  let sorted = await compared();
  for (const [round, times] of ROUNDS.entries()) {
    const suspects = new Set([...sorted.changed, ...sorted.unsteady]);
    if (!suspects.size || (round >= 2 && suspects.size > FEW)) break;
    await take(({ id }) => suspects.has(id), { times, fresh: true });
    sorted = await compared();
  }
  await Promise.all(sides.map(({ close }) => close()));

  await browser.close();
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const id of sorted.changed) {
    fs.writeFileSync(path.join(out, `${storySlug(id)}-before.png`), runs[0].pictures.get(id).at(-1).png);
    fs.writeFileSync(path.join(out, `${storySlug(id)}-after.png`), runs[1].pictures.get(id).at(-1).png);
  }
  const titles = new Map(stories.flat().map((s) => [s.id, `${s.title}: ${s.name}`]));
  fs.writeFileSync(path.join(out, 'index.html'), pageOf(sorted, titles));
  fs.writeFileSync(path.join(out, 'changed.json'), `${JSON.stringify(sorted, null, 2)}\n`);

  const lines = [
    `${sorted.changed.length} stories look different, ${sorted.same} look the same, ${sorted.added.length} are new, ${sorted.removed.length} are gone. ${sorted.unsteady.length} came out different from one take to the next, so look at them by eye.`,
    ...sorted.unsteady.map((id) => `- by eye: ${titles.get(id)}`),
    ...sorted.changed.map((id) => `- ${titles.get(id)}`),
  ];
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## What changed on screen\n\n${lines.join('\n')}\n`);
  console.log(`[pictures] ${((Date.now() - started) / 1000).toFixed(0)}s -> ${path.relative(process.cwd(), out)}/index.html`);

  const failed = runs.flatMap(({ errors }) => [...errors]);
  for (const [id, message] of failed) console.error(`  ✗ ${id} was not compared: ${message}`);
  if (failed.length || !(sorted.same + sorted.changed.length + sorted.unsteady.length)) {
    console.error('✗ the comparison is not complete.');
    return 1;
  }
  return 0;
}

if (isEntry(import.meta.url)) process.exit(await main());
