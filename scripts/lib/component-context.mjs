/**
 * Reverse edges from authored Container slots and Pattern pages. Shared by generation and lookup.
 * An AI UI page served to agents (the `manifest` tag) governs components the way a pattern does, so it reads as one here.
 */
import fs from 'node:fs';
import path from 'node:path';
import { scanStorybookPages } from './storybook-pages.mjs';
import { pageText, readDocsPage, sectionText } from './docs-page.mjs';
import { agentFilePath, servesAgentFile } from './docs-agent-file.mjs';

export const CONTEXT_PAGES = 'design-system/agent-views/context-pages.json';

/**
 * The names a container's Slots table lists as places to put content: the
 * backticked names in its first column, in order. A Planned row is skipped, and
 * so is a name the container's record types as a setting (an enum, a string, a
 * boolean) rather than as content (a node, or a list of them).
 */
const HOLDS_CONTENT = /\b(node|element|arrayOf)\b/;
export function extractContainerSlots(slotsText, record) {
  const typeOf = new Map((record?.props ?? []).map((prop) => [prop.name, prop.type ?? '']));
  const slots = [];
  for (const line of (slotsText ?? '').split('\n')) {
    if (!line.startsWith('|') || line.includes('---')) continue;
    const [, first = '', second = ''] = line.split('|').map((cell) => cell.trim());
    if (/^slot\b/i.test(first) || /\bPlanned\b/.test(second)) continue;
    for (const [, name] of first.replace(/\([^)]*\)/g, '').matchAll(/`([A-Za-z][\w]*)`/g)) {
      if (typeOf.has(name) && !HOLDS_CONTENT.test(typeOf.get(name))) continue;
      if (!slots.includes(name)) slots.push(name);
    }
  }
  return slots;
}

export function componentContext(root, records, { source = false } = {}) {
  const names = records.map((r) => r.name);
  const inventoryPath = path.join(root, CONTEXT_PAGES);
  const inventory = !source && fs.existsSync(inventoryPath)
    ? JSON.parse(fs.readFileSync(inventoryPath, 'utf8'))
    : scanStorybookPages(root).filter((p) => p.file.endsWith('.mdx') && (['Containers', 'Patterns'].includes(p.categoryRoot) || (p.categoryRoot === 'AI UI' && servesAgentFile(p))))
      .map(({ file, title, categoryRoot, componentSource, componentName }) => ({ file, title, categoryRoot, componentSource, componentName }));
  const pages = inventory
    .map((p) => {
      const page = readDocsPage(fs.readFileSync(path.join(root, p.file), 'utf8'), { root, file: p.file });
      const record = records.find((r) => r.source === p.componentSource || r.name === p.componentName);
      const source = record?.source;
      const dir = source && path.posix.dirname(source);
      // A container page in its own folder owns that folder's index.md, whether or not a component of its name is the source (Popup's is a component).
      const ownFolder = p.categoryRoot === 'Containers' && p.file.startsWith('design-system/src/components/containers/') ? `${path.posix.dirname(p.file)}/index.md` : null;
      const doc = ownFolder ?? (source
        ? `${dir}/${path.posix.basename(dir) === path.posix.basename(source, '.jsx') ? 'index' : record.name}.md`
        : agentFilePath(p.file, p.categoryRoot));
      const text = pageText(page);
      const slots = sectionText(page, 'Slots') ?? '';
      const references = (body) => names.filter((name) => {
        const words = name.replace(/([a-z])([A-Z])/g, '$1 $2');
        return new RegExp(`\\b(?:${name}|${words}|${name.startsWith('Pattern') ? name.slice(7) : words})\\b`, 'i').test(body);
      });
      return {
        kind: p.categoryRoot === 'Containers' ? 'container' : 'pattern', intro: page.intro,
        name: p.title.split('/').at(-1), doc, text, slots, component: record?.name,
        slotNames: p.categoryRoot === 'Containers' ? extractContainerSlots(slots, record ?? records.find((r) => r.name === p.title.split('/').at(-1))) : [],
        rules: (page.rules ?? []).map((r) => r.sentence),
        slotComponent: record?.name ?? records.find((r) => r.name === p.title.split('/').at(-1))?.name,
        components: references(p.categoryRoot === 'Containers' ? [slots, sectionText(page, 'Parts'), sectionText(page, 'Best practices')].filter(Boolean).join('\n') : text),
      };
    });
  const edges = Object.fromEntries(names.map((name) => [name, {
    usedIn: pages.filter((p) => p.kind === 'container' && p.name !== 'Overview' && p.components.includes(name)),
    governedBy: pages.filter((p) => p.kind === 'pattern' && p.name !== 'Overview' && p.components.includes(name)),
  }]));
  return { inventory, pages, edges, records };
}

/** Keep whole entries and point to the remaining count instead of cutting a path. */
export function contextList(entries, limit = 360) {
  let text = '';
  for (const [i, entry] of entries.entries()) {
    const next = text ? `${text}; ${entry}` : entry;
    if (next.length > limit - 16) return `${text}${text ? '; ' : ''}+${entries.length - i} more`;
    text = next;
  }
  return text;
}

/** The `ds guide` topic a page's name reads as: "AI suggests, you decide" is `ai-suggests-you-decide`. */
export const guideSlug = (name) => name.toLowerCase().replace(/,/g, '').replace(/ /g, '-');

export const contextLabel = (p) => `${p.name} (\`ds guide ${guideSlug(p.name)}\`)`;

export function contextLines(edges = {}, limit = 360) {
  return {
    usedIn: contextList((edges.usedIn ?? []).map(contextLabel), limit),
    governedBy: contextList((edges.governedBy ?? []).map(contextLabel), limit),
  };
}

/** Regenerated JSDoc tags stay beside existing slot descriptions; they are omitted from prop facts. */
export function slotContextSource(source, container, context) {
  const record = context.records.find((r) => r.name === container.slotComponent);
  const at = source.indexOf(`${record?.implementedAs ?? container.slotComponent}.propTypes`);
  if (at === -1) return source;
  const end = source.indexOf('\n};', at);
  if (end === -1) return source;
  const props = source.slice(at, end).replace(/([ \t]*)(?:\/\*\*((?:[^*]|\*(?!\/))*)\*\/\s*)?(\w+):\s*PropTypes\.node/g, (whole, indent, body = '', prop) => {
    const clean = body.replace(/\n[ \t]*\* @ds-context[^\n]*/g, '').trimEnd();
    const row = container.slots.split('\n').find((line) => line.split('|')[1]?.includes(`\`${prop}\``)) ?? `| ${prop} | ${clean} |`;
    const patterns = context.pages.filter((p) => p.kind === 'pattern' && p.name !== 'Overview' && p.name.toLowerCase().split(/ /).some((w) => {
      const stem = w.replace(/(?:ing|s)$/, '');
      return stem.length >= 4 && new RegExp(`\\b${stem}\\w*`, 'i').test(`${prop} ${row.split('|').slice(2).join('|')}`);
    }));
    const governed = contextList(patterns.map((p) => `${p.name} (ds guide ${guideSlug(p.name)})`), 340);
    const tags = [`Used in: ${container.name}.${prop} (ds guide ${container.name.toLowerCase()})`, ...(governed ? [`Governed by: ${governed}`] : [])];
    return `${indent}/**${clean}\n${indent} * ${tags.map((t) => `@ds-context ${t}`).join(`\n${indent} * `)}\n${indent} */\n${indent}${prop}: PropTypes.node`;
  });
  return source.slice(0, at) + props + source.slice(end);
}
