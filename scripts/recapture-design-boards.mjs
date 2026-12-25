#!/usr/bin/env node
/**
 * Re-captures Claude Design boards from a built Storybook. It only reads and writes
 * local files; publishing the results to a design document is a separate step.
 *
 * A board is re-captured when it holds one `<div class="ship">` and names its story
 * ("copy of the Storybook story <id>"). Everything else is listed as handwork.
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
const SHIP_STYLE = /<style>\s*html,body\{margin:0\}\s*\.ship\{[\s\S]*?<\/style>/;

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
  if (ships > 1) return { kind: 'handwork: part board, frames name no story', frames: ships };
  if (!story || !SHIP_STYLE.test(html)) return { kind: 'handwork: copy without a story name' };
  return { kind: 'script', story };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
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
async function captureInPage(icons) {
  const roots = [...document.body.children].filter((el) =>
    !el.matches('script,style,link,template,#storybook-docs,#plus-docs-fab-root,[class^="sb-"]'));
  const all = roots.flatMap((el) => [el, ...el.querySelectorAll('*')]);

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

  const captured = new Set(all);
  captured.add(document.documentElement);
  captured.add(document.body);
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
    const rooted = selector.replace(/^(:root|html body|html|body)(?![a-z-])/, '.ship');
    return rooted !== selector ? rooted : `:where(.ship) ${selector}`;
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

  const keyframes = new Map();
  const walk = (rules) => [...rules].map((rule) => {
    if (rule instanceof CSSStyleRule) {
      const kept = splitList(rule.selectorText).filter(used);
      if (!kept.length) return '';
      const nested = rule.cssRules?.length ? [...rule.cssRules].map((r) => r.cssText).join('\n') : '';
      return `${kept.map(scope).join(',')}{ ${rule.style.cssText} ${nested} }`;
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

  const sheets = [...document.styleSheets, ...document.adoptedStyleSheets];
  let css = sheets.map((sheet) => {
    try { return walk(sheet.cssRules); } catch { return ''; } // cross-origin sheet
  }).filter(Boolean).join('\n');
  for (const [name, text] of keyframes) {
    if (new RegExp(`(^|[^a-z0-9-])${name}([^a-z0-9-]|$)`, 'i').test(css)) css += `\n${text}`;
  }

  const html = roots.map((el) => (el.id === 'storybook-root' ? el.innerHTML : el.outerHTML)).join('');
  return { html, css, missingIcons };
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

function splice(html, capture) {
  const open = new RegExp(SHIP_OPEN.source).exec(html);
  const start = open.index + open[0].length;
  const end = html.lastIndexOf('</div>', html.indexOf('</sc-if>', start));
  // The board runtime reads {{ }} as a template.
  const body = capture.html.replaceAll('{{', '{&#123;');
  const style = `<style>\nhtml,body{margin:0}\n.ship{position:relative;width:100%;height:100vh;overflow:hidden}\n${capture.css.replaceAll('{{', '{ {')}\n.ship i[class*="fa-"]::before,.ship i[class*="fa-"]::after{content:none!important}\n.ship .plus-browser-frame{border:0;border-radius:0;box-shadow:none}\n</style>`;
  return (html.slice(0, start) + `\n${body}\n` + html.slice(end)).replace(SHIP_STYLE, () => style);
}

/** The shipped half of a board as a plain page, without the board runtime. */
function standalone(html) {
  const styles = html.slice(html.indexOf('<helmet>') + 8, html.indexOf('</helmet>'));
  const open = new RegExp(SHIP_OPEN.source).exec(html);
  const end = html.indexOf('</sc-if>', open.index);
  return `<!doctype html><html><head><meta charset="utf-8">${styles}</head><body>${html.slice(open.index, end)}</body></html>`;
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
  if (kind === 'script' && (!args.only || name.includes(args.only))) {
    const preview = html.match(/"\$preview":\{"width":(\d+),"height":(\d+)\}/);
    const size = preview ? { width: Number(preview[1]), height: Number(preview[2]) } : { width: 1440, height: 900 };
    let page;
    try {
      page = await openStory(browser, origin, story, size);
      // Shoot first: capture rewrites icons in the page.
      const capture = await page.evaluate(captureInPage, icons);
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
