#!/usr/bin/env node
/**
 * Re-captures Claude Design boards from a built Storybook. It only reads and writes
 * local files; publishing the results to a design document is a separate step.
 *
 * A board is re-captured when it holds a `<div class="ship">` copy and its story is
 * known, either named in the board ("copy of the Storybook story <id>") or listed in
 * recapture-design-boards.stories.json. Part boards hold several frames; each listed
 * frame is replaced by the element in its story whose words match it. A frame with
 * no match, or with more than one piece in it, stays as it was. Words cannot tell two states
 * of one component apart, so compare every replaced frame before publishing and set
 * a wrong one to null in the list. Everything else is listed as handwork.
 * Boards named Copy-* hold design alternatives and are left alone.
 *
 *   1. npm run build-storybook
 *   2. Save the document's project/*.dc.html files into <boards>. Keep that folder:
 *      it is the way back.
 *   3. node scripts/recapture-design-boards.mjs --boards <boards> --out <out> \
 *        --icons <fontawesome-free 7.2.0 folder> [--compare] [--only <text>]
 *
 * --compare writes old | new | story screenshots to <out>/compare.
 * --manifest <list_files.json> names files saved under other names, by sha256.
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: args } = parseArgs({
  options: {
    ...Object.fromEntries(['boards', 'out', 'icons', 'storybook', 'manifest', 'only'].map((k) => [k, { type: 'string' }])),
    compare: { type: 'boolean' },
  },
});
for (const key of ['boards', 'out', 'icons']) {
  if (!args[key]) { console.error(`Missing --${key}`); process.exit(2); }
}
const storybookDir = resolve(args.storybook || 'dist/storybook');
const outDir = resolve(args.out);
mkdirSync(outDir, { recursive: true });

const SHIP_OPEN = /<div class="ship"[^>]*>/g;
const STORY_NOTE = /copy of the Storybook story ([a-z0-9-]+--[a-z0-9-]+)/;
// The one stylesheet whose rules are scoped to the copy.
const SHIP_STYLE = /<style>(?:(?!<\/style>)[\s\S])*?:where\(\.ship[\s\S]*?<\/style>/;

const STORIES = JSON.parse(readFileSync(new URL('./recapture-design-boards.stories.json', import.meta.url), 'utf8'));
const FRESH = /\n\/\* fresh:start \*\/[\s\S]*?\/\* fresh:end \*\//;
/** How alike two frames' words must be before one replaces the other. */
const MATCH = 0.9;

function boardNames() {
  const names = new Map();
  if (!args.manifest) return names;
  const { files } = JSON.parse(readFileSync(args.manifest, 'utf8'));
  for (const file of files) {
    if (file.sha256) names.set(file.sha256, basename(file.path.replace(/<\/?untrusted[^>]*>/g, '')));
  }
  return names;
}

function classify(name, html) {
  const ships = html.match(SHIP_OPEN)?.length ?? 0;
  const story = html.match(STORY_NOTE)?.[1];
  if (name.startsWith('Copy-')) return { kind: 'left alone (Copy board)' };
  if (ships === 0) return { kind: 'handwork: no story copy' };
  const listed = STORIES[name.replace(/(\.dc)?\.html$/, '')];
  if (ships > 1) {
    return listed && SHIP_STYLE.test(html)
      ? { kind: 'script: part board', stories: listed, frames: ships }
      : { kind: 'handwork: part board, frames name no story', frames: ships };
  }
  if (!SHIP_STYLE.test(html) || !(story || listed)) return { kind: 'handwork: copy without a story name' };
  return { kind: 'script', story: story || listed[0] };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
function serve() {
  const server = createServer((req, res) => {
    const file = join(storybookDir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(storybookDir) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

function iconSvgs() {
  const icons = {};
  for (const style of ['solid', 'regular', 'brands']) {
    const dir = join(resolve(args.icons), 'svgs', style);
    for (const file of readdirSync(dir)) {
      const svg = readFileSync(join(dir, file), 'utf8');
      const viewBox = svg.match(/viewBox="([^"]+)"/)[1];
      const path = svg.match(/ d="([^"]+)"/)[1];
      icons[`${style}/${file.replace('.svg', '')}`] = { viewBox, path };
    }
  }
  return icons;
}

/** Runs in the page: returns the story's markup and the CSS rules it uses. */
async function captureInPage({ icons, targets, scopeClass, match }) {
  const words = (el) => {
    const copy = el.cloneNode(true);
    copy.querySelectorAll('style,svg,script,.plus-browser-frame__chrome,[data-slot="page-view-title"]').forEach((n) => n.remove());
    return copy.innerHTML.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split(/\s+/).filter(Boolean);
  };
  // Shared words in order, as a share of both lengths.
  const alike = (a, b) => {
    const row = new Array(b.length + 1).fill(0);
    for (const word of a) {
      for (let j = 0, corner = 0; j < b.length; j += 1) {
        const above = row[j + 1];
        row[j + 1] = word === b[j] ? corner + 1 : Math.max(above, row[j]);
        corner = above;
      }
    }
    return (2 * row[b.length]) / (a.length + b.length || 1);
  };
  const picked = targets?.map(({ cls, text }) => {
    let best = { score: 0 };
    for (const el of document.querySelectorAll(`.${cls}`)) {
      const score = alike(text, words(el));
      if (score > best.score) best = { el, score };
    }
    return best.score >= match ? best : { score: best.score };
  });

  const roots = picked ? picked.map((p) => p.el).filter(Boolean) : [...document.body.children].filter((el) =>
    !el.matches('script,style,link,template,#storybook-docs,#plus-docs-fab-root,[class^="sb-"]')
    && !el.querySelector('filter[id^="storybook-a11y"]'));
  const all = [...new Set(roots.flatMap((el) => [el, ...el.querySelectorAll('*')]))];

  // A board shows the page alone, without the preview's browser bar.
  for (const el of all) {
    if (el.matches('.plus-browser-frame__chrome, [data-slot="page-view-title"]')) el.remove();
  }

  for (const el of all.filter((node) => node.isConnected)) {
    if (el instanceof HTMLInputElement) {
      if (el.type === 'checkbox' || el.type === 'radio') el.toggleAttribute('checked', el.checked);
      else el.setAttribute('value', el.value);
    }
    if (el instanceof HTMLTextAreaElement) el.textContent = el.value;
    if (el instanceof HTMLOptionElement) el.toggleAttribute('selected', el.selected);
    if (el instanceof HTMLImageElement && el.src && !el.src.startsWith('data:')) {
      const blob = await (await fetch(el.src)).blob();
      el.setAttribute('src', await new Promise((done) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result);
        reader.readAsDataURL(blob);
      }));
    }
  }

  // Boards carry no icon font, so each icon is drawn as inline SVG.
  const missingIcons = [];
  for (const el of all) {
    if (el.tagName !== 'I' || el.querySelector('svg')) continue;
    const classes = [...el.classList];
    const style = classes.includes('fa-brands') ? 'brands' : classes.includes('fa-regular') || classes.includes('far') ? 'regular' : 'solid';
    const size = parseFloat(getComputedStyle(el).fontSize);
    const found = classes.filter((c) => c.startsWith('fa-')).map((c) => c.slice(3))
      .find((n) => icons[`${style}/${n}`] || icons[`solid/${n}`]);
    if (!found) { if (classes.some((c) => c.startsWith('fa-'))) missingIcons.push(el.className); continue; }
    const icon = icons[`${style}/${found}`] || icons[`solid/${found}`];
    const [, , width, height] = icon.viewBox.split(' ').map(Number);
    el.setAttribute('style', `${el.getAttribute('style') || ''};display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;line-height:1;font-style:normal`);
    el.innerHTML = `<svg viewBox="${icon.viewBox}" width="${(size * width) / height}" height="${size}" fill="currentColor" aria-hidden="true" style="flex:none;overflow:visible;display:block"><path d="${icon.path}"></path></svg>`;
  }

  // A static copy opens no popover, so one that is open becomes a plain element,
  // stacked over the page as the browser's top layer had it.
  for (const el of all) {
    if (!el.matches('[popover]:popover-open')) continue;
    el.removeAttribute('popover');
    el.style.zIndex = '2147483647';
  }

  // The same empty values turn up in inline styles; those take what the page computes.
  for (const el of all.filter((node) => node.isConnected)) {
    const style = el.getAttribute('style');
    if (!style || !/(?<![\w-])[a-z-]+: ;/.test(style)) continue;
    const computed = getComputedStyle(el);
    el.setAttribute('style', style.replace(/(?<![\w-])([a-z-]+): ;/g, (_, name) => `${name}: ${computed.getPropertyValue(name)};`));
  }

  const captured = new Set(all);
  captured.add(document.documentElement);
  captured.add(document.body);
  for (const el of roots) for (let up = el.parentElement; up; up = up.parentElement) captured.add(up);
  // A state or pseudo-element is dropped before matching; where it was the whole
  // compound selector, `*` takes its place.
  const state = /::?(-webkit-|-moz-)[a-z-]+(\([^)]*\))?|::(before|after|placeholder|selection|marker|backdrop|first-line|first-letter)|:(before|after|hover|focus-visible|focus-within|focus|active|visited|target)(?![a-z-])/g;
  const bare = (selector) => selector.replace(state, (...found) => {
    const [at, whole] = found.slice(-2);
    return at === 0 || /[\s>+~(,]/.test(whole[at - 1]) ? '*' : '';
  });
  const used = (selector) => {
    try { return [...document.querySelectorAll(bare(selector) || '*')].some((el) => captured.has(el)); }
    catch { return true; }
  };
  const scope = (selector) => {
    const rooted = selector.replace(/^(:root|html body|html|body)(?![a-z-])/, `.ship${scopeClass}`);
    return rooted !== selector ? rooted : `:where(.ship${scopeClass}) ${selector}`;
  };
  const splitList = (text) => {
    const parts = []; let depth = 0; let last = 0;
    for (let i = 0; i < text.length; i += 1) {
      if ('(['.includes(text[i])) depth += 1;
      else if (')]'.includes(text[i])) depth -= 1;
      else if (text[i] === ',' && depth === 0) { parts.push(text.slice(last, i)); last = i + 1; }
    }
    parts.push(text.slice(last));
    return parts.map((p) => p.trim());
  };

  // Where a `var()` shorthand is partly overridden, the browser hands back empty
  // values (`padding-inline-start: ;`). Those rules are copied from the source.
  const scratch = new CSSStyleSheet();
  const asSelector = (prelude) => {
    try { scratch.replaceSync(`${prelude}{}`); return scratch.cssRules[0]?.selectorText; } catch { return undefined; }
  };
  const sourceBlocks = (css) => {
    const blocks = new Map();
    const open = []; // one entry for each block the reader is inside
    let text = '';
    for (const [token] of css.matchAll(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]|[^{};"'/]+|\//g)) {
      if (token.startsWith('/*')) continue;
      if (token === '{') {
        const prelude = text.trim();
        const skip = open.at(-1)?.skip || /^@(-webkit-)?(keyframes|font-face)/.test(prelude);
        const selector = skip || prelude.startsWith('@') ? undefined : asSelector(prelude);
        const block = { skip, declarations: '' };
        if (selector) blocks.set(selector, [...(blocks.get(selector) ?? []), block]);
        open.push(block);
        text = '';
      } else if (token === '}' || token === ';') {
        if (open.length && text.trim()) open.at(-1).declarations += `${text.trim()};`;
        if (token === '}') open.pop();
        text = '';
      } else text += token;
    }
    return blocks;
  };
  const EMPTY = /(?<![\w-])[a-z-]+: ;/;
  let authored = new Map();
  const seen = new Map();
  const declarations = (rule) => {
    const nth = seen.get(rule.selectorText) ?? 0;
    seen.set(rule.selectorText, nth + 1);
    if (!EMPTY.test(rule.style.cssText)) return rule.style.cssText;
    const block = authored.get(rule.selectorText)?.[nth];
    return block ? block.declarations : rule.style.cssText;
  };

  const keyframes = new Map();
  const walk = (rules) => [...rules].map((rule) => {
    if (rule instanceof CSSStyleRule) {
      const body = declarations(rule);
      const kept = splitList(rule.selectorText).filter(used);
      if (!kept.length) return '';
      const nested = rule.cssRules?.length ? [...rule.cssRules].map((r) => r.cssText).join('\n') : '';
      return `${kept.map(scope).join(',')}{ ${body} ${nested} }`;
    }
    if (rule instanceof CSSKeyframesRule) { keyframes.set(rule.name, rule.cssText); return ''; }
    if (rule instanceof CSSFontFaceRule) return '';
    if (rule instanceof CSSImportRule) return rule.styleSheet ? walk(rule.styleSheet.cssRules) : '';
    if (rule.cssRules) {
      const inner = walk(rule.cssRules);
      return inner ? `${rule.cssText.slice(0, rule.cssText.indexOf('{'))}{${inner}\n}` : '';
    }
    return rule.cssText;
  }).filter(Boolean).join('\n');

  const rules = [];
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
    let list;
    try { list = [...sheet.cssRules]; } catch { continue; } // cross-origin sheet
    const source = sheet.href ? await (await fetch(sheet.href)).text() : sheet.ownerNode?.textContent ?? '';
    authored = sourceBlocks(source);
    seen.clear();
    rules.push(...list.map((rule) => walk([rule])).filter(Boolean));
  }
  const css = rules.join('\n');
  for (const [name, text] of keyframes) {
    if (new RegExp(`(^|[^a-z0-9-])${name}([^a-z0-9-]|$)`, 'i').test(css)) rules.push(text);
  }

  const html = picked ? '' : roots.map((el) => (el.id === 'storybook-root' ? el.innerHTML : el.outerHTML)).join('');
  const frames = picked?.map(({ el, score }) => ({ html: el?.outerHTML, score }));
  return { html, frames, rules, missingIcons };
}

async function openStory(browser, origin, story, size) {
  const page = await browser.newPage({ viewport: size, reducedMotion: 'reduce' });
  await page.goto(`${origin}/iframe.html?id=${story}&viewMode=story`, { waitUntil: 'load' });
  await page.waitForFunction(() => {
    const render = window.__STORYBOOK_PREVIEW__?.currentRender;
    return ['completed', 'finished', 'afterEach', 'errored', 'aborted'].includes(render?.phase)
      || document.body.classList.contains('sb-show-errordisplay') || document.body.classList.contains('sb-show-nopreview');
  }, null, { timeout: 30000 });
  const failed = await page.evaluate(() =>
    document.body.matches('.sb-show-errordisplay, .sb-show-nopreview') || window.__STORYBOOK_PREVIEW__.currentRender.phase === 'errored');
  if (failed) { await page.close(); throw new Error('the story did not render (renamed or broken)'); }
  await page.waitForTimeout(1200);
  return page;
}

/**
 * A Modal body keeps room for a scrollbar that the app measures and a copy
 * cannot, so the copy keeps none and the body lines up with the footer.
 */
const bodyFit = (ship) => `${ship} .plus-dialog:not(.plus-dialog-body-only) .plus-dialog-body{scrollbar-gutter:auto;padding-inline-end:var(--modal-pad)}`;

/** Where the element opening at `start` closes: the index after its end tag. */
function elementEnd(html, start) {
  const name = html.slice(start).match(/^<([a-z][\w-]*)/)[1];
  const tags = new RegExp(`<(/?)${name}\\b[^>]*?(/?)>`, 'g');
  tags.lastIndex = start;
  let depth = 0;
  do {
    const tag = tags.exec(html);
    if (!tag) throw new Error(`no end tag for <${name}>`);
    depth += tag[1] ? -1 : tag[2] ? 0 : 1;
  } while (depth > 0);
  return tags.lastIndex;
}

function splice(html, capture) {
  const open = new RegExp(SHIP_OPEN.source).exec(html);
  const start = open.index + open[0].length;
  const end = elementEnd(html, open.index) - '</div>'.length;
  // The board runtime reads {{ }} as a template.
  const body = capture.html.replaceAll('{{', '{&#123;');
  const style = `<style>\nhtml,body{margin:0}\n.ship{position:relative;width:100%;height:100vh;overflow:hidden}\n${capture.rules.join('\n').replaceAll('{{', '{ {')}\n.ship i[class*="fa-"]::before,.ship i[class*="fa-"]::after{content:none!important}\n.ship .plus-browser-frame{border:0;border-radius:0;box-shadow:none}\n${bodyFit('.ship')}\n</style>`;
  return (html.slice(0, start) + `\n${body}\n` + html.slice(end)).replace(SHIP_STYLE, () => style);
}

/** Each frame of a part board: where its component sits, and the words it shows. */
function partFrames(html) {
  return [...html.matchAll(SHIP_OPEN)].map((ship) => {
    const find = /<([a-z][\w-]*)\b[^>]*?\sclass="(plus-[\w-]+)/g;
    find.lastIndex = ship.index + ship[0].length;
    const root = find.exec(html);
    const end = elementEnd(html, root.index);
    const source = html.slice(root.index, end);
    const text = source.replace(/<(style|svg|script)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split(/\s+/).filter(Boolean);
    const open = ship[0];
    // Anything beside the component would lose its styles with the old rules, so only
    // a frame that holds the component alone, in plain wrappers, can be replaced.
    const around = html.slice(ship.index + open.length, root.index) + html.slice(end, elementEnd(html, ship.index));
    const alone = around.replace(/<div(?![^>]*\sclass=)[^>]*>|<\/div>|\s+/g, '') === '';
    return { open, openAt: ship.index, start: root.index, end, cls: root[2], text, alone, fresh: /class="ship fresh"/.test(open) };
  });
}

/**
 * Replaces the matched frames. The old stylesheet keeps styling the other frames, so
 * each half is scoped to its own class.
 */
async function capturePart(browser, origin, board) {
  const frames = partFrames(board.html.replaceAll('class="ship fresh"', 'class="ship"'));
  const before = partFrames(board.html);
  const results = [];
  const rules = new Set();
  const missingIcons = [];
  for (const story of new Set(board.stories.filter(Boolean))) {
    const wanted = frames.map((frame, i) => ({ ...frame, i })).filter((frame) => board.stories[frame.i] === story && frame.alone);
    if (!wanted.length) continue;
    let page;
    try {
      page = await openStory(browser, origin, story, { width: 1440, height: 945 });
      const capture = await page.evaluate(captureInPage, { icons: board.icons, targets: wanted, scopeClass: '.fresh', match: MATCH });
      capture.frames.forEach((frame, n) => { results[wanted[n].i] = { ...frame, story }; });
      if (capture.frames.some((frame) => frame.html)) capture.rules.forEach((rule) => rules.add(rule));
      missingIcons.push(...capture.missingIcons);
    } catch (error) {
      wanted.forEach((frame) => { results[frame.i] = { story, error: error.message.split('\n')[0] }; });
    }
    await page?.close().catch(() => {});
  }
  const lost = before.some((frame, i) => frame.fresh && !results[i]?.html);
  if (lost) throw new Error('a frame rebuilt earlier no longer matches; start from the saved original');
  let next = board.html;
  // Back to front, so earlier positions stay valid.
  for (let i = before.length - 1; i >= 0; i -= 1) {
    if (!results[i]?.html) continue;
    const { openAt, open, start, end } = before[i];
    next = next.slice(0, start) + results[i].html.replaceAll('{{', '{&#123;') + next.slice(end);
    next = next.slice(0, openAt) + open.replace(/class="ship( fresh)?"/, 'class="ship fresh"') + next.slice(openAt + open.length);
  }
  const done = results.filter((r) => r?.html).length;
  if (done) {
    const block = `\n/* fresh:start */\n${[...rules].join('\n').replaceAll('{{', '{ {')}\n${bodyFit('.ship.fresh')}\n/* fresh:end */`;
    next = next.replace(SHIP_STYLE, (style) => {
      const old = style.replace(FRESH, '').replaceAll(':where(.ship) ', ':where(.ship:not(.fresh)) ');
      return `${old.slice(0, old.lastIndexOf('</style>'))}${block.slice(1)}\n</style>`;
    });
  }
  const left = frames.map((_, i) => i).filter((i) => !results[i]?.html)
    .map((i) => ({ frame: i + 1, story: board.stories[i], severalPieces: !frames[i].alone || undefined, score: results[i]?.score && Number(results[i].score.toFixed(2)) }));
  return { next, done, left, missingIcons };
}

/** The shipped half of a board as a plain page, without the board runtime. */
function standalone(html) {
  const styles = html.slice(html.indexOf('<helmet>') + 8, html.indexOf('</helmet>'));
  const open = new RegExp(SHIP_OPEN.source).exec(html);
  const end = elementEnd(html, open.index);
  return `<!doctype html><html><head><meta charset="utf-8">${styles}</head><body>${html.slice(open.index, end)}</body></html>`;
}

/** Part boards are sheets of frames, so old and new are shown whole, side by side. */
async function compareSheet(browser, name, before, after) {
  const shot = async (content) => {
    const page = await browser.newPage({ viewport: { width: 1300, height: 900 }, reducedMotion: 'reduce' });
    const head = content.slice(content.indexOf('<helmet>') + 8, content.indexOf('</helmet>'));
    const body = content.slice(content.indexOf('</helmet>') + 9, content.indexOf('<script type="text/x-dc"'));
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8">${head}<style>.ship{height:auto!important}</style></head><body>${body}</body></html>`, { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const png = await page.screenshot({ fullPage: true });
    await page.close();
    return png;
  };
  const shots = [await shot(before), await shot(after)];
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  await page.setContent(`<body style="margin:0;display:flex;align-items:flex-start;gap:10px;font:14px sans-serif">${shots.map((png, i) =>
    `<figure style="margin:0;width:745px">${['Board now', 'Re-captured'][i]}<img style="width:100%;display:block;border:1px solid #999" src="data:image/png;base64,${png.toString('base64')}"></figure>`).join('')}</body>`);
  mkdirSync(join(outDir, 'compare'), { recursive: true });
  await page.screenshot({ path: join(outDir, 'compare', `${name}.png`), fullPage: true });
  await page.close();
}

async function compare(browser, name, before, after, story, size) {
  const shot = async (content) => {
    const page = await browser.newPage({ viewport: size, reducedMotion: 'reduce' });
    await page.setContent(standalone(content), { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const png = await page.screenshot();
    await page.close();
    return png;
  };
  const shots = [await shot(before), await shot(after), await story.screenshot()];
  const page = await browser.newPage({ viewport: { width: 1500, height: Math.ceil((size.height * 490) / size.width) + 24 } });
  await page.setContent(`<body style="margin:0;display:flex;gap:10px;font:14px sans-serif">${shots.map((png, i) =>
    `<figure style="margin:0;width:490px">${['Board now', 'Re-captured', 'Storybook'][i]}<img style="width:100%;display:block;border:1px solid #999" src="data:image/png;base64,${png.toString('base64')}"></figure>`).join('')}</body>`);
  mkdirSync(join(outDir, 'compare'), { recursive: true });
  await page.screenshot({ path: join(outDir, 'compare', `${name}.png`), fullPage: true });
  await page.close();
}

const names = boardNames();
const boards = readdirSync(args.boards).filter((f) => f.endsWith('.html')).map((file) => {
  const bytes = readFileSync(join(args.boards, file));
  const name = names.get(createHash('sha256').update(bytes).digest('hex')) || file;
  const html = bytes.toString('utf8');
  return { name: name.replace(/\.dc\.html$|\.html$/, ''), file: name, html, ...classify(name, html) };
}).sort((a, b) => a.name.localeCompare(b.name));

const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const icons = iconSvgs();
const report = [];

for (const board of boards) {
  const { name, file, html, kind, story } = board;
  const row = { board: name, kind, story, frames: board.frames };
  const chosen = !args.only || name.includes(args.only);
  if (kind === 'script: part board' && chosen) {
    try {
      const { next, done, left, missingIcons } = await capturePart(browser, origin, { ...board, icons });
      if (done) writeFileSync(join(outDir, file), next);
      Object.assign(row, { written: done > 0, rebuilt: done, left, missingIcons: missingIcons.length ? missingIcons : undefined });
      if (args.compare && done) await compareSheet(browser, name, html, next);
    } catch (error) {
      row.kind = 'handwork: capture failed';
      row.error = error.message.split('\n')[0];
    }
  }
  if (kind === 'script' && chosen) {
    const preview = html.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/);
    const size = preview ? { width: Number(preview[1]), height: Number(preview[2]) } : { width: 1440, height: 900 };
    let page;
    try {
      page = await openStory(browser, origin, story, size);
      // Shoot first: capture rewrites icons in the page.
      const capture = await page.evaluate(captureInPage, { icons, scopeClass: '' });
      const next = splice(html, capture);
      writeFileSync(join(outDir, file), next);
      row.written = true;
      row.missingIcons = capture.missingIcons.length ? capture.missingIcons : undefined;
      if (args.compare) {
        const fresh = await openStory(browser, origin, story, size);
        await compare(browser, name, html, next, fresh, size);
        await fresh.close();
      }
    } catch (error) {
      row.kind = 'handwork: capture failed';
      row.error = error.message.split('\n')[0];
    }
    await page?.close().catch(() => {});
  }
  report.push(row);
}

await browser.close();
server.close();
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
const tally = report.reduce((sum, row) => ({ ...sum, [row.kind]: (sum[row.kind] || 0) + 1 }), {});
console.log(tally);
console.log(`${report.filter((r) => r.written).length} written to ${outDir}`);
