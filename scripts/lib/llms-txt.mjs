/**
 * The llms.txt site: an index and one markdown twin per barrel name, pattern and token
 * role, written from the same facts the lookup reads (`ds-facts.mjs`), never by hand.
 *
 *   buildSite(facts, patterns)         Map of relative path -> markdown
 *   verifySite(files, facts, patterns) the reasons a file set cannot ship
 *   tokenRoles(facts)                  the roles a twin is written for
 *
 * `patterns` maps a pattern name to its generated agent view. Twins sit under `llms/`
 * beside the index, filed by kind: components, containers, exports, patterns, tokens.
 */

export const SITE_URL = 'https://plus-uno.netlify.app/storybook/';
export const HOSTED_LOOKUP = 'https://plus-uno.netlify.app/mcp/ds';

/** Bytes: the index is read whole by an agent, a twin is read on demand. */
export const CEILINGS = { index: 60_000, twin: 100_000 };

const KIND_DIR = { component: 'components', container: 'containers', export: 'exports' };
const BANNER = /^<!--.*?-->\s*/s;

/** Roles in name order: the first word after `--` of every token a consumer may read. */
export function tokenRoles(facts) {
  const tokens = facts.manifests.tokens.tokens.filter((t) => t.tier !== 'primitive' && !/^Legacy\b/.test(t.group));
  return [...new Set(tokens.map((t) => t.name.slice(2).split('-')[0]))].sort();
}

/** The first sentence, cut at a word: enough to tell a name's purpose in the index. */
const brief = (s) => {
  const first = String(s ?? '').split(/(?<=\.)\s/)[0].replace(/\s+/g, ' ');
  return first.length > 90 ? `${first.slice(0, 90).replace(/\s\S*$/, '')}...` : first;
};

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

function propsTable(props) {
  if (!props?.length) return [];
  const rows = props.map((p) => {
    const type = p.values?.length ? `${p.type} (${p.values.join(', ')})` : p.type;
    return `| ${p.name} | ${cell(type)} | ${p.required ? 'yes' : 'no'} | ${cell(p.default)} | ${cell(p.description)} |`;
  });
  return ['', '## Props', '', '| Prop | Type | Required | Default | Description |', '| --- | --- | --- | --- | --- |', ...rows];
}

function nameTwin(a) {
  const lines = [`# ${a.name}`, ''];
  if (a.summary) lines.push(a.summary, '');
  lines.push(`Kind: ${a.kind}`);
  if (a.group) lines.push(`Group: ${a.group}`);
  if (a.import) lines.push('', '```js', a.import, '```');
  if (a.aliasOf) lines.push('', `An alias of ${a.aliasOf}.`);
  if (a.aliases?.length) lines.push('', `Also asked for as: ${a.aliases.join(', ')}.`);
  if (a.source) lines.push('', `Source: ${a.source}`);
  lines.push(...propsTable(a.props));
  lines.push('', lookupLine(a.name));
  return `${lines.join('\n')}\n`;
}

const lookupLine = (name) => `For anything this page does not answer: \`npm run ds -- get ${name}\`, or the hosted lookup at ${HOSTED_LOOKUP}.`;

function tokenTwin(role, tokens) {
  const rows = tokens.map((t) => `| ${t.name} | ${cell(t.tier)} | ${cell(t.value)} | ${cell(t.intent)} |`);
  return `${[`# Tokens: ${role}`, '', `Every \`--${role}-*\` token a consumer reads.`, '', '| Token | Tier | Value | Intent |', '| --- | --- | --- | --- |', ...rows, '', lookupLine(`--${role}`).replace('get', 'tokens')].join('\n')}\n`;
}

function indexFile(sections) {
  const lines = [
    '# PLUS design system',
    '',
    '> The React components, containers, patterns and tokens every PLUS prototype is built from. A name not listed here does not exist in the system: propose it rather than write it.',
    '',
    '## Reaching the lookup',
    '',
    'Each page below answers one name. For anything it does not answer, ask the lookup:',
    '',
    '- In the repository: `npm run ds -- <find|get|tokens|guide|check>`.',
    `- Hosted, read-only, behind a key: ${HOSTED_LOOKUP}.`,
  ];
  for (const [title, entries] of sections) {
    lines.push('', `## ${title}`, '', ...entries.map(([name, path, note]) => `- [${name}](${SITE_URL}${path})${note ? `: ${note}` : ''}`));
  }
  return `${lines.join('\n')}\n`;
}

/** @returns {Map<string, string>} */
export function buildSite(facts, patterns) {
  const files = new Map();
  const sections = { components: [], containers: [], exports: [], patterns: [], tokens: [] };
  const names = [...new Set(Object.values(facts.barrels).flatMap((s) => [...s]))].sort();
  for (const name of names) {
    const a = facts.lookup(name);
    const dir = KIND_DIR[a.kind] ?? 'exports';
    const path = `llms/${dir}/${name}.md`;
    files.set(path, nameTwin(a));
    sections[dir].push([name, path, dir === 'exports' ? null : brief(a.summary)]);
  }
  for (const [name, md] of [...patterns].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const path = `llms/patterns/${name}.md`;
    files.set(path, `${md.replace(BANNER, '').trimEnd()}\n`);
    sections.patterns.push([name, path]);
  }
  for (const role of tokenRoles(facts)) {
    const path = `llms/tokens/${role}.md`;
    const tokens = facts.manifests.tokens.tokens.filter((t) => t.tier !== 'primitive' && t.name.slice(2).split('-')[0] === role);
    files.set(path, tokenTwin(role, tokens));
    sections.tokens.push([`--${role}`, path]);
  }
  files.set('llms.txt', indexFile([['Components', sections.components], ['Containers', sections.containers], ['Patterns', sections.patterns], ['Token roles', sections.tokens], ['Other exports', sections.exports]]));
  return files;
}

/** One reason per way the file set falls short: required file, missing or empty twin, size. */
export function verifySite(files, facts, patterns) {
  const problems = [];
  const index = files.get('llms.txt');
  if (index === undefined) problems.push('llms.txt is missing.');
  else if (Buffer.byteLength(index) > CEILINGS.index) problems.push(`llms.txt is over its ${CEILINGS.index}-byte ceiling.`);
  const need = [];
  for (const name of new Set(Object.values(facts.barrels).flatMap((s) => [...s]))) {
    need.push([name, `llms/${KIND_DIR[facts.lookup(name).kind] ?? 'exports'}/${name}.md`]);
  }
  for (const name of patterns.keys()) need.push([name, `llms/patterns/${name}.md`]);
  for (const role of tokenRoles(facts)) need.push([`--${role}`, `llms/tokens/${role}.md`]);
  for (const [name, path] of need) {
    const twin = files.get(path);
    if (twin === undefined) problems.push(`${name} has no twin: ${path} is missing.`);
    else if (!twin.trim()) problems.push(`${name}: ${path} is empty.`);
    else if (Buffer.byteLength(twin) > CEILINGS.twin) problems.push(`${name}: ${path} is over its ${CEILINGS.twin}-byte ceiling.`);
    else if (index !== undefined && !index.includes(`${SITE_URL}${path}`)) problems.push(`${name}: llms.txt does not link ${path}.`);
  }
  return problems;
}
