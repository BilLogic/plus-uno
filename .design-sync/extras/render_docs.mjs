// Writes every Storybook docs page, as rendered, to one markdown text file each.
// Reading the rendered page takes in code-built tables and every tab, which
// reading the MDX source cannot.
// Usage: node .design-sync/extras/render_docs.mjs <built storybook dir> <out dir>
import fs from 'fs';
import http from 'http';
import path from 'path';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2).map((p) => path.resolve(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const file = path.join(site, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;

// Runs in the page: the docs body as a list of markdown blocks.
function read() {
    const SKIP = '.sb-story, .docs-story, script, style, svg, [aria-hidden="true"], .toc-wrapper, .sbdocs-toc';
    const blocks = [];
    const clean = (s) => s.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    const push = (s) => { const t = clean(s); if (t && !/^(## )?on this page$/i.test(t)) blocks.push(t); };
    const isBlock = (el) => !['inline', 'inline-block', 'inline-flex', 'contents'].includes(getComputedStyle(el).display);
    const walk = (el) => {
        if (el.matches(SKIP) || getComputedStyle(el).display === 'none') return;
        const tag = el.tagName;
        if (tag === 'TABLE') {
            const rows = [...el.querySelectorAll('tr')].map((tr) => `| ${[...tr.children].map((c) => clean(c.innerText).replace(/\n/g, ' ').replace(/\|/g, '\\|')).join(' | ')} |`);
            if (rows.length > 1) rows.splice(1, 0, `|${' --- |'.repeat(el.querySelector('tr').children.length)}`);
            push(rows.join('\n'));
        } else if (/^H[1-6]$/.test(tag)) {
            push(`${'#'.repeat(Number(tag[1]))} ${el.innerText}`);
        } else if (tag === 'PRE') {
            push(`\`\`\`\n${el.innerText.trim()}\n\`\`\``);
        } else if (tag === 'LI' && !el.querySelector('ul, ol, table, pre')) {
            push(`- ${el.innerText.replace(/\n/g, ' ')}`);
        } else if (![...el.querySelectorAll('*')].some((c) => !c.closest('svg') && isBlock(c))) {
            push(el.innerText);
        } else {
            for (const node of el.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) push(node.textContent);
                else if (node.nodeType === Node.ELEMENT_NODE) walk(node);
            }
        }
    };
    const root = document.querySelector('#storybook-docs');
    if (root) walk(root);
    return blocks;
}

const index = JSON.parse(fs.readFileSync(path.join(site, 'index.json'), 'utf8'));
const queue = Object.values(index.entries).filter((e) => e.type === 'docs' && e.importPath.endsWith('.mdx'));
const total = queue.length;
const failed = [];
const titles = [];
fs.mkdirSync(out, { recursive: true });
let browser;
try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ channel: 'chrome' }); }

// Code boxes are filled a moment after they appear; reading early leaves them empty.
const codeFilled = (page) => page.waitForFunction(() => [...document.querySelectorAll('#storybook-docs pre')]
    .every((p) => p.closest('.docs-story, .sb-story') || !p.checkVisibility() || p.innerText.trim()), null, { timeout: 8000 }).catch(() => {});

async function render(page, entry) {
    await page.goto(`${base}/iframe.html?viewMode=docs&id=${entry.id}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForSelector('#storybook-docs h1, #storybook-docs p', { timeout: 60000 });
    await page.waitForTimeout(800);
    await codeFilled(page);
    const blocks = await page.evaluate(read);
    const seen = new Set(blocks);
    const tabs = page.locator('#storybook-docs [role=tablist]:not(.docs-story [role=tablist]) [role=tab]');
    for (let i = 0; i < await tabs.count(); i += 1) {
        const tab = tabs.nth(i);
        const name = (await tab.innerText().catch(() => '')).trim();
        try { await tab.click({ timeout: 1500 }); } catch { continue; }
        await page.waitForTimeout(250);
        await codeFilled(page);
        const added = (await page.evaluate(read)).filter((b) => !seen.has(b));
        added.forEach((b) => seen.add(b));
        if (added.length) blocks.push(`## Tab: ${name}`, ...added);
    }
    // .txt, not .md: a Design System page makes a section of every .md file it holds.
    const name = `${entry.id.replace(/--docs$/, '')}.txt`;
    titles.push(`- ${entry.title}: \`${name}\``);
    fs.writeFileSync(path.join(out, name),
        `<!-- ${entry.title} -->\n\n${blocks.join('\n\n')}\n`);
}

async function worker() {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    for (let entry; (entry = queue.shift());) {
        try { await render(page, entry); } catch {
            try { await render(page, entry); } catch (err) { failed.push(`${entry.id}: ${err.message.split('\n')[0]}`); }
        }
    }
    await page.close();
}

await Promise.all([1, 2, 3].map(worker));
await browser.close();
server.close();
// The one .md file: the guidance section that sends the design agent to the pages.
fs.writeFileSync(path.join(out, 'full-pages.md'),
    '# Full design system pages\n\nThe guides here are a short digest. Each component and foundation also has its whole docs page, with states, anatomy and tables, in `guidelines/pages/`. Find the file in `guidelines/pages/index.txt` and read it before building with that part.\n');
fs.writeFileSync(path.join(out, 'index.txt'),
    `# Every design system page\n\nEach file is one Storybook docs page in full: rules, states, anatomy, tables. Read the page for what you are building.\n\n${titles.sort().join('\n')}\n`);
console.log(`${total - failed.length}/${total} pages written`);
failed.forEach((f) => console.log('FAILED', f));
