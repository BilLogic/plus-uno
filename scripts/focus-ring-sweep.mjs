#!/usr/bin/env node
/**
 * `npm run sweep:focus-rings` — focuses the controls in the app screen stories
 * (Screens and Flows) of a built Storybook, the way a keyboard does, and reads the pixels where its ring should
 * be. A side that is not the ring's color is cut: by a parent, a scrolling area,
 * a neighbor on top or the screen edge (#4325).
 *
 *   npm run build-storybook && npm run sweep:focus-rings
 *   npm run sweep:focus-rings -- --filter Flows/ --widths 375 --shard 1/3
 *
 * Report only until a sample shows how often it is right: it exits 1 on a cut
 * only with `--fail`. A ring that has to stay cut is listed with its reason in
 * `focus-ring-sweep.accept.json`. It leaves out component and pattern stories
 * (`--all` reads them too), a range's thumb, controls reached only after a
 * press, a control that does not fit the screen, and more than three controls
 * of one look in a story.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';
import { PNG } from 'pngjs';

import { renderFinished, switchStory } from './lib/redline/load.mjs';
import { selectStories } from './lib/redline/runner.mjs';
import { startStaticServer } from './redline-stories.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? fallback : process.argv[at + 1];
};

const dir = arg('dir', path.join(root, 'dist/storybook'));
const out = arg('out', path.join(root, 'dist/focus-rings.json'));
const filter = arg('filter', null);
const widths = arg('widths', '1440,375').split(',').map(Number);
const [shard, shards] = arg('shard', '1/1').split('/').map(Number);
const workers = Number(arg('workers', 4));
const accept = JSON.parse(fs.readFileSync(path.join(root, 'scripts/focus-ring-sweep.accept.json'), 'utf8')).rings;

/** Runs in the page: the controls to focus, at most three of each look, tagged by index. */
const tagControls = () => {
  const seen = new Map();
  let count = 0;
  const all = document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]');
  for (const element of all) {
    element.removeAttribute('data-ring-stop');
    // A range's ring is on its thumb, a pseudo-element with no box to read: its own story checks it.
    if (element.matches(':disabled, input[type="range"]') || element.closest('[inert]')) continue;
    if (!element.checkVisibility({ visibilityProperty: true })) continue;
    const look = `${element.tagName} ${element.className} ${element.parentElement?.className}`;
    seen.set(look, (seen.get(look) ?? 0) + 1);
    if (seen.get(look) > 3) continue;
    element.setAttribute('data-ring-stop', String(count));
    count += 1;
    if (count === 80) break;
  }
  return count;
};

/** Runs in the page: focuses one control and says where its ring should be, or null. */
const focusStop = async (index) => {
  const element = document.querySelector(`[data-ring-stop="${index}"]`);
  if (!element) return null;
  element.focus({ focusVisible: true });
  if (document.activeElement !== element) return null;
  const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
  await Promise.race([Promise.allSettled(finite.map((a) => a.finished)), new Promise((r) => { setTimeout(r, 600); })]);
  await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });

  // The ring is on the control, or on the box that draws it for the control.
  const outlined = (node) => {
    const style = getComputedStyle(node);
    return style.outlineStyle !== 'none' && style.outlineStyle !== 'auto' && parseFloat(style.outlineWidth) > 0;
  };
  const near = [element];
  for (let node = element.parentElement, i = 0; node && i < 3; node = node.parentElement, i += 1) near.push(node);
  if (element.nextElementSibling) near.push(element.nextElementSibling, ...element.nextElementSibling.querySelectorAll('*'));
  near.push(...element.querySelectorAll('*'));
  const host = near.find(outlined);
  if (!host) return null;

  const style = getComputedStyle(host);
  const offset = parseFloat(style.outlineOffset);
  const width = parseFloat(style.outlineWidth);
  // The focus scroll can leave the ring a few pixels past a page that still has room to scroll.
  const reachOf = offset + width;
  const first = host.getBoundingClientRect();
  const past = (low, high, size) => (high + reachOf > size ? high + reachOf - size : Math.min(0, low - reachOf));
  window.scrollBy(past(first.left, first.right, window.innerWidth), past(first.top, first.bottom, window.innerHeight));
  await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
  const box = host.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const rgb = style.outlineColor.match(/[\d.]+/g)?.map(Number);
  if (!rgb || rgb[3] === 0) return null;
  const middle = offset + width / 2;
  const corner = (name) => Math.min(parseFloat(style[`border${name}Radius`]) || 0, box.width / 2, box.height / 2);
  // Points along the straight part of each side; a round end has only its middle.
  const along = (start, length, from, to) => (length - from - to < 4
    ? [start + length / 2]
    : [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((f) => start + from + 1 + f * (length - from - to - 2)));
  const points = [
    ...along(box.left, box.width, corner('TopLeft'), corner('TopRight')).map((x) => ({ side: 'top', x, y: box.top - middle })),
    ...along(box.left, box.width, corner('BottomLeft'), corner('BottomRight')).map((x) => ({ side: 'bottom', x, y: box.bottom + middle })),
    ...along(box.top, box.height, corner('TopLeft'), corner('BottomLeft')).map((y) => ({ side: 'left', x: box.left - middle, y })),
    ...along(box.top, box.height, corner('TopRight'), corner('BottomRight')).map((y) => ({ side: 'right', x: box.right + middle, y })),
  ];
  // A control that does not fit the screen is a layout fault, `page-fits`' to find, not a cut ring.
  const fits = box.left >= -0.5 && box.top >= -0.5 && box.right <= window.innerWidth + 0.5 && box.bottom <= window.innerHeight + 0.5;
  const name = (node) => `${node.tagName.toLowerCase()}${typeof node.className === 'string' && node.className.trim() ? `.${node.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`;
  const clipper = (side) => {
    let { position } = style;
    const reach = offset + width;
    const ring = { left: box.left - reach, top: box.top - reach, right: box.right + reach, bottom: box.bottom + reach };
    for (let node = host.parentElement; node && node !== document.body; node = node.parentElement) {
      if (position === 'fixed') break;
      const s = getComputedStyle(node);
      if (position === 'absolute' && s.position === 'static' && s.transform === 'none') continue;
      const outer = node.getBoundingClientRect();
      const x = side === 'left' || side === 'right';
      const clips = (x ? s.overflowX : s.overflowY) !== 'visible' || s.clipPath !== 'none';
      const past = side === 'left' || side === 'top' ? ring[side] < outer[side] - 0.5 : ring[side] > outer[side] + 0.5;
      if (clips && past) return node;
      position = s.position;
    }
    return null;
  };
  for (const point of points) {
    const offScreen = point.x < 0 || point.y < 0 || point.x >= window.innerWidth || point.y >= window.innerHeight;
    if (offScreen) point.cause = 'screen edge';
    else {
      const parent = clipper(point.side);
      const top = document.elementFromPoint(point.x, point.y);
      if (parent) point.cause = `clipped by ${name(parent)}`;
      else if (top && !top.contains(host) && !host.contains(top)) point.cause = `covered by ${name(top)}`;
      else point.cause = 'not painted';
    }
  }
  return { control: name(element), label: (element.getAttribute('aria-label') || element.textContent || element.getAttribute('placeholder') || '').trim().slice(0, 40), color: rgb.slice(0, 3), points: fits ? points : points.filter((p) => p.cause !== 'screen edge') };
};

/** The sides of the ring whose pixels are not the ring's color, with why. */
const cutSides = async (page, stop) => {
  const view = page.viewportSize();
  const inside = stop.points.filter((p) => p.cause !== 'screen edge');
  let image = null;
  let origin = null;
  if (inside.length) {
    const x = Math.max(0, Math.floor(Math.min(...inside.map((p) => p.x)) - 2));
    const y = Math.max(0, Math.floor(Math.min(...inside.map((p) => p.y)) - 2));
    const width = Math.min(view.width, Math.ceil(Math.max(...inside.map((p) => p.x)) + 3)) - x;
    const height = Math.min(view.height, Math.ceil(Math.max(...inside.map((p) => p.y)) + 3)) - y;
    image = PNG.sync.read(await page.screenshot({ clip: { x, y, width, height }, caret: 'hide' }));
    origin = { x, y };
    if (process.env.RING_DEBUG && stop.control.includes(process.env.RING_DEBUG)) fs.writeFileSync(`/tmp/ring-${stop.points.length}.png`, PNG.sync.write(image));
  }
  const painted = (p) => {
    if (p.cause === 'screen edge') return false;
    const px = Math.floor((p.x - origin.x) * 2);
    const py = Math.floor((p.y - origin.y) * 2);
    // A pixel either way, for a box that sits between pixels.
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const at = (image.width * (py + dy) + (px + dx)) * 4;
        if (stop.color.every((c, i) => Math.abs((image.data[at + i] ?? -999) - c) <= 40)) return true;
      }
    }
    return false;
  };
  const sides = {};
  for (const point of stop.points) {
    const side = (sides[point.side] ??= { all: 0, missed: [] });
    side.all += 1;
    if (!painted(point)) side.missed.push(point.cause);
  }
  // One stray point is a tick or a caret crossing the ring; a side with a single point has no spare.
  return Object.entries(sides)
    .filter(([, side]) => side.missed.length > (side.all > 1 ? 1 : 0))
    .map(([side, { missed }]) => ({ side, cause: missed[0] }));
};

const main = async () => {
  const server = await startStaticServer(dir);
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const stories = selectStories(index, { filter })
    .filter((story) => filter || process.argv.includes('--all') || /^(Screens|Flows)\//.test(story.title))
    .filter((_, i) => i % shards === shard - 1);
  let browser = await chromium.launch();
  const hits = [];
  const errors = [];
  let stops = 0;
  const started = Date.now();
  for (const width of widths) {
    let next = 0;
    let relaunch = null;
    await Promise.all(Array.from({ length: workers }, async () => {
      let page = null;
      let used = 0;
      while (next < stories.length) {
        const story = stories[next];
        next += 1;
        try {
          if (!page || used === 100) {
            await page?.close();
            page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
            await page.goto(`${server.base}/iframe.html?id=${story.id}&viewMode=story`);
            await page.waitForFunction(renderFinished, null, { timeout: 30_000 });
            await page.waitForSelector('#storybook-root *, body.sb-show-main *', { state: 'attached', timeout: 30_000 });
            used = 0;
          } else {
            await page.evaluate(switchStory, { storyId: story.id, timeoutMs: 30_000 });
          }
          used += 1;
          await page.waitForFunction(renderFinished, null, { timeout: 30_000 });
          await page.keyboard.press('Shift');
          const count = await page.evaluate(tagControls);
          for (let i = 0; i < count; i += 1) {
            const stop = await page.evaluate(focusStop, i);
            if (!stop) continue;
            stops += 1;
            for (const cut of await cutSides(page, stop)) {
              hits.push({ story: story.id, width, control: stop.control, label: stop.label, ...cut });
            }
          }
        } catch (error) {
          errors.push({ story: story.id, width, message: String(error.message).split('\n')[0] });
          await page?.close().catch(() => {});
          page = null;
          // Some stories take the browser down with them: the rest still need reading.
          if (!browser.isConnected()) {
            relaunch ??= chromium.launch().then((next) => { browser = next; relaunch = null; });
            await relaunch;
          }
        }
      }
      await page?.close();
    }));
  }
  await browser.close();
  await server.close();

  const accepted = (hit) => accept.some((ring) => hit.control.includes(ring.control) && hit.cause.includes(ring.cause) && (!ring.label || hit.label.startsWith(ring.label)));
  const cuts = hits.filter((hit) => !accepted(hit));
  const byCause = {};
  for (const hit of cuts) {
    const key = `${hit.control} | ${hit.cause}`;
    byCause[key] ??= { stops: new Set(), sides: new Set(), example: `${hit.story} @${hit.width} "${hit.label}"` };
    byCause[key].stops.add(`${hit.story} ${hit.width} ${hit.label}`);
    byCause[key].sides.add(hit.side);
  }
  const causes = Object.entries(byCause)
    .map(([key, c]) => ({ key, stops: c.stops.size, sides: [...c.sides].join(' '), example: c.example }))
    .sort((a, b) => b.stops - a.stops);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify({ causes, hits, errors }, null, 1)}\n`);
  for (const cause of causes) console.log(`${String(cause.stops).padStart(5)}  ${cause.key}  [${cause.sides}]  e.g. ${cause.example}`);
  console.log(`${stories.length} stories at ${widths.join(' and ')}, ${stops} rings read, ${causes.reduce((n, c) => n + c.stops, 0)} cut, ${errors.length} errors, ${Math.round((Date.now() - started) / 1000)}s`);
  process.exit(errors.length || (cuts.length && process.argv.includes('--fail')) ? 1 : 0);
};

main();
