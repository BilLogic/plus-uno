// What a person who installed `@plus-uno/cli` can follow: pack it, unpack it outside the
// repo, then open every link, path and command in the guidance it carries, in the files
// and in the answers its lookup gives. The repo is only read to say what the package lacks.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { pathToFileURL } from 'node:url';

import { withCliDistLock } from './lib/cli-dist-lock.mjs';
import { REPO_ROOT } from './lib/corpus.mjs';
import { storybookId, storyNameFromExport } from './lib/storybook-id.mjs';
import { scanStorybookPages } from './lib/storybook-pages.mjs';
import { filesOnDisk } from './lib/tracked-sources.mjs';

const REPO_URL = /^https:\/\/github\.com\/BilLogic\/plus-uno\/(blob|tree)\/([^/]+)\/([^#]+)/;
const STORYBOOK = 'https://plus-uno.netlify.app/storybook/';
/** Names the reader's own project has too, so a page that says them is not sending anyone to this repo. */
const READERS_OWN = new Set(['package.json', 'tsconfig.json', 'README.md']);
/** ui-sdk's own words, shipped as they are: written for a project that has ui-sdk installed. */
const UI_SDKS_OWN = 'ui-sdk-core/';
const REPO_COMMAND = /^\s*(?:\$ )?(?:npm run |npm ci\b|npm diff |node (?:--test )?scripts\/|bash (?:skills|scripts)\/|cd design-system\b)/;
const SAYS_IT_IS_FOR_A_CLONE = /Written for a clone of https:\/\/github\.com\/BilLogic\/plus-uno/;

const git = (...args) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

let scratch;
let dist;
let lookup;
let render;
let inRepo;
let storybookIds;

before(async () => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'plus-uno-cli-links-'));
  withCliDistLock(() => execFileSync('npm', ['pack', '--pack-destination', scratch], { cwd: path.join(REPO_ROOT, 'packages/cli'), stdio: 'ignore' }));
  const tarball = fs.readdirSync(scratch).find((f) => f.endsWith('.tgz'));
  execFileSync('tar', ['-xzf', path.join(scratch, tarball), '-C', scratch]);
  dist = path.join(scratch, 'package/dist');
  const packed = (file) => import(pathToFileURL(path.join(dist, file)).href);
  const module = await packed('scripts/lib/ds-lookup.mjs');
  lookup = module.createLookup(dist, { readPaths: false });
  render = module.render;

  const tracked = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter(Boolean);
  inRepo = new Set(tracked);
  for (const file of tracked) for (let dir = path.posix.dirname(file); dir !== '.'; dir = path.posix.dirname(dir)) inRepo.add(dir);

  storybookIds = new Set();
  for (const page of scanStorybookPages(REPO_ROOT)) {
    if (!page.title) continue;
    storybookIds.add(storybookId(page.title, 'Docs'));
    if (!page.storiesFile) continue;
    for (const m of fs.readFileSync(path.join(REPO_ROOT, page.storiesFile), 'utf8').matchAll(/^export const (\w+)/gm)) storybookIds.add(storybookId(page.title, storyNameFromExport(m[1])));
  }
}, { timeout: 300_000 });

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const withoutComments = (text) => text.replace(/<!--[\s\S]*?-->/g, '');
const anchorsOf = (text) => {
  const slug = (s) => s.replace(/\s*\{#[^}]+\}\s*$/, '').replace(/[`*]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
  return new Set([...text.matchAll(/^#{1,6}\s+(.+)$/gm)].flatMap(([, h]) => [slug(h), ...(h.match(/\{#([^}]+)\}/)?.slice(1) ?? [])]));
};

/** A link's target, up to the parenthesis that closes it: a name in this repo may hold spaces or a pair of parentheses. */
const TARGETS = /\]\(((?:[^()\n]|\([^()\n]*\))+)\)|\b(?:href|src)="([^"]+)"/g;
/** The destination alone, without a title or the angle brackets that let it hold spaces. */
const destinationOf = (inside) => {
  const bare = inside.trim().replace(/\s+"[^"]*"$/, '');
  return bare.startsWith('<') && bare.endsWith('>') ? { target: bare.slice(1, -1) } : { target: bare, isBroken: /\s/.test(bare) };
};

/** Everything in `text`, read at `from` inside `root`, that a reader could not follow. */
function deadEnds(text, from, root) {
  const dead = [];
  const has = (rel) => fs.existsSync(path.join(root, rel));
  const visible = withoutComments(text);
  const prose = visible.replace(/^(```|~~~)[\s\S]*?^\1/gm, '');

  const follow = (target) => {
    const [, kind, , file] = target.match(REPO_URL) ?? [];
    if (kind) {
      const rel = decodeURIComponent(file).replace(/\/$/, '');
      if (!inRepo.has(rel)) return 'names a file the repo does not have';
      const isFolder = fs.statSync(path.join(REPO_ROOT, rel)).isDirectory();
      return isFolder === (kind === 'tree') ? null : 'opens a folder as a file, or a file as a folder';
    }
    if (target.startsWith(STORYBOOK)) {
      const id = target.match(/[?&]path=\/(?:docs|story)\/([\w-]+)/)?.[1];
      return !id || storybookIds.has(id) ? null : 'names a Storybook page that does not exist';
    }
    if (/^(?:https?:|mailto:)/.test(target)) return null;
    if (target.startsWith('?')) return 'only works inside Storybook';
    const [file2, anchor] = target.split('#');
    const at = file2 ? path.posix.join(path.posix.dirname(from), decodeURIComponent(file2)) : from;
    if (at.startsWith('../') || !has(at)) return 'is not in the package';
    if (anchor && at.endsWith('.md')) {
      const page = file2 ? fs.readFileSync(path.join(root, at), 'utf8') : text;
      if (!anchorsOf(page).has(anchor)) return 'names a heading the page does not have';
    }
    return null;
  };

  for (const m of prose.matchAll(TARGETS)) {
    const { target, isBroken } = m[1] ? destinationOf(m[1]) : { target: m[2] };
    // An `href` from a site's root is a route in example code, not a page here.
    if (m[2]?.startsWith('/')) continue;
    const why = isBroken ? 'is no link in Markdown: its target holds a space' : follow(target);
    if (why) dead.push(`${from}: link ${target} ${why}`);
  }
  if (from.startsWith(UI_SDKS_OWN)) return dead;

  // A code span that is a link's own label is followed by the link.
  const unlinked = prose.replace(/\[(?:`[^`]*`|[^[\]`])*\]\((?:[^()\n]|\([^()\n]*\))*\)/g, '');
  for (const [, code] of unlinked.matchAll(/`([^`\n]+)`/g)) {
    const file = code.replace(/#.*$/, '').replace(/\/$/, '');
    // A bare word (`skills`) is a word, whatever folder shares its name.
    if (!/[/.]/.test(code) || READERS_OWN.has(file) || has(file)) continue;
    const beside = path.posix.join(path.posix.dirname(from), file);
    if (has(beside)) continue;
    if (inRepo.has(file) || inRepo.has(beside)) dead.push(`${from}: \`${code}\` is in the repo and not in the package`);
    else if (/^\.(?:claude|cursor|github|storybook)\//.test(file) && !SAYS_IT_IS_FOR_A_CLONE.test(text)) dead.push(`${from}: \`${code}\` is a place only this repo has`);
  }

  const commands = [
    ...[...unlinked.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]),
    ...[...visible.matchAll(/^(```|~~~)[^\n]*\n([\s\S]*?)^\1/gm)].flatMap((m) => m[2].split('\n')),
  ].filter((c) => REPO_COMMAND.test(c));
  if (commands.length && !SAYS_IT_IS_FOR_A_CLONE.test(text)) dead.push(`${from}: \`${commands[0].trim()}\` runs only in the repo, and the page does not say so`);
  return dead;
}

const report = (dead) => `${dead.length} dead end(s):\n${dead.slice(0, 40).map((d) => `  - ${d}`).join('\n')}`;

test('every link, path and command in the packed pages leads somewhere', () => {
  const root = path.join(scratch, 'package');
  const pages = filesOnDisk(root, []).filter((f) => f.endsWith('.md'));
  assert.ok(pages.length > 150 && pages.includes('README.md') && pages.includes('dist/design-system/guidelines/overview.md'), `read ${pages.length} pages`);
  assert.doesNotMatch(fs.readFileSync(path.join(dist, 'docs/engineering/ui-sdk.md'), 'utf8'), /Updating ui-sdk/, 'the section for maintainers stays home, and so does the pointer to it');
  const dead = pages.flatMap((page) => {
    const text = fs.readFileSync(path.join(root, page), 'utf8');
    // `dist/` is laid out as the repo's root, so a path from the repo's root is read from there.
    return page.startsWith('dist/') ? deadEnds(text, page.slice('dist/'.length), dist) : deadEnds(text, page, root);
  });
  assert.equal(dead.length, 0, report(dead));
});

test('every link, path and command in an answer of the packed lookup leads somewhere', () => {
  const index = JSON.parse(fs.readFileSync(path.join(dist, 'design-system/agent-views/ds-index.json'), 'utf8'));
  const asks = [
    ...Object.keys(index.topics).map((t) => ['guide', `${t} --full`]),
    ...Object.keys(index.rules).map((r) => ['guide', r]),
    ...index.flows.map((f) => ['guide', f.type === 'screen' ? `screen ${f.id}` : `flow ${f.name.toLowerCase()}`]),
    ...['', 'flows', 'screens', 'ui-sdk', 'ui-sdk testing', 'ui-sdk kept', 'patterns', 'containers'].map((t) => ['guide', t]),
    ...index.entries.flatMap((e) => [['get', e.name], ['get', e.name, 'behavior']]),
  ];
  /** Every call an answer tells the reader to make, by who says it. */
  const calls = new Map();
  const dead = asks.flatMap(([op, name, section]) => {
    const answer = op === 'get' ? lookup.get([name], section) : lookup.guide(name);
    assert.notEqual(answer.status, 'unknown', `${op} ${name}`);
    const text = render(op, answer);
    const from = answer.path && !/^https:/.test(answer.path) ? answer.path.replace(/#.*$/, '') : 'answer.md';
    const at = op === 'get' ? (index.entries.find((e) => e.name === name).doc ?? from) : from;
    const head = op === 'guide' && answer.path && !/^https:/.test(answer.path) && !fs.existsSync(path.join(dist, from)) ? [`${name}: opens on (${answer.path}), which is not in the package`] : [];
    // ui-sdk's own text follows PLUS's rules in one answer; it is held to its links alone, as its files are.
    const plus = text.split("\n# ui-sdk's own skill\n")[0];
    const own = name === 'ui-sdk testing' ? '' : plus;
    for (const [, asked] of text.matchAll(/\bds_guide\("([^"<]+)"\)/g)) calls.set(asked, `ds ${op} ${name}`);
    return [...head, ...deadEnds(own, at, dist).map((d) => `ds ${op} ${name}: ${d}`)];
  });
  assert.equal(dead.length, 0, report([...new Set(dead)]));
  assert.ok(calls.size > 50, `answers name ${calls.size} calls`);
  const unanswered = [...calls].filter(([asked]) => lookup.guide(asked).status === 'unknown').map(([asked, by]) => `${by} says ds_guide("${asked}"), which has no answer`);
  assert.equal(unanswered.length, 0, report(unanswered));
});

test('a finding of the packed `ds check` says where to read its rule', () => {
  const { findings } = lookup.check({ code: "export const A = () => <i className=\"fa-light fa-x\" style={{ color: '#ff0000' }} />;", path: 'a.jsx' });
  assert.ok(findings.length >= 2);
  for (const { rule, see } of findings) {
    const asked = see.match(/^ds_guide\("([^"]+)"\)$/)?.[1];
    assert.ok(asked, `${rule} sends the reader to ${see}`);
    assert.ok(lookup.guide(asked).text, `ds guide ${asked} answers`);
  }
});

test('a page packed for a release links to that release', async () => {
  const { packedText } = await import('./lib/packed-links.mjs');
  const page = (text) => packedText(text, { from: 'design-system/guidelines/overview.md', root: REPO_ROOT, ships: (rel) => rel === 'design-system/agent-views/foundations/Spacing.md', ref: 'v1.2.3' });
  assert.equal(page('[setup](../../docs/engineering/setup.md#aliases)'), '[setup](https://github.com/BilLogic/plus-uno/blob/v1.2.3/docs/engineering/setup.md#aliases)');
  assert.equal(page('`docs/adr/`'), '[`docs/adr/`](https://github.com/BilLogic/plus-uno/tree/v1.2.3/docs/adr)');
  assert.equal(page('[`Spacing.mdx`](../src/styles/Spacing.mdx)'), '[`Spacing.mdx`](../agent-views/foundations/Spacing.md)', 'a page that ships as a copy opens the copy');
  assert.equal(page('[a guide](../../docs/a guide (old).md)'), '[a guide](../../docs/a%20guide%20(old).md)', 'a space is written so Markdown reads the link');
  assert.equal(page('[a guide](<../../docs/a guide.md> "Title")'), '[a guide](../../docs/a%20guide.md "Title")');
  assert.equal(page('`figma/mcp-guide.md`'), '[`figma/mcp-guide.md`](https://github.com/BilLogic/plus-uno/blob/v1.2.3/design-system/guidelines/figma/mcp-guide.md)', 'a path beside the page');
  assert.equal(page('Run `npm run ds -- get Button`.'), 'Run `npx @plus-uno/cli get Button`.');
});

test('the follower notices a new link the package cannot open', () => {
  const page = 'design-system/guidelines/overview.md';
  const found = (line) => deadEnds(`# A page\n\n${line}\n`, page, dist);
  assert.deepEqual(found('See [tokens](../agent-views/tokens/tokens.md) and `docs/engineering/ui-sdk.md`.'), []);
  assert.deepEqual(found('Run `npx @plus-uno/cli find Button`.'), []);
  assert.deepEqual(found('See [tokens](<../agent-views/tokens/tokens.md> "Tokens").'), []);
  for (const line of [
    'See [setup](../agent-views/flows/Screens/Login/Before you start.md).',
    'See [setup](../agent-views/flows/Screens/Login/Before%20you%20leave.md).',
    'See [setup](<../agent-views/flows/Screens/Login/Before you leave.md>).',
    'Read `documentation-ia.md` first.',
    'Read `../../docs/engineering/setup.md` first.',
    'See [setup](../../docs/engineering/setup.md).',
    'See [tokens](../agent-views/tokens/tokens.md#no-such-heading).',
    'See [Disabled](?path=/docs/patterns-states-disabled--docs).',
    'See [gone](https://github.com/BilLogic/plus-uno/blob/main/docs/no-such-page.md).',
    // Built from parts: `check:storybook-links` reads this file too, and would take it for a real link.
    `See [gone](${STORYBOOK}?path=/docs/${'no-such-page'}--docs).`,
    'Read `docs/engineering/setup.md` first.',
    'Look in `docs/adr/`.',
    'Open `.claude/skills/ui-sdk/package/SKILL.md`.',
    'Then run `npm run regenerate`.',
    '```bash\nnpm run generate:agent\n```',
  ]) assert.equal(found(line).length, 1, `not noticed: ${line}`);
});
