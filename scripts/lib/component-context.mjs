/**
 * Reverse edges from authored Template slots and Pattern pages. Shared by generation and lookup.
 * An AI UI page served to agents (the `manifest` tag) governs components the way a pattern does, so it reads as one here.
 */
import fs from 'node:fs';
import path from 'node:path';
import { scanStorybookPages } from './storybook-pages.mjs';
import { pageText, readDocsPage, sectionText } from './docs-page.mjs';
import { agentFilePath, servesAgentFile } from './docs-agent-file.mjs';

export const CONTEXT_PAGES = 'design-system/agent-views/context-pages.json';

/** Extract slot names by name from a template's Slots table, omitting Planned rows and non-slot props. */
export function extractTemplateSlots(slotsText, record) {
  if (!slotsText) return [];
  const lines = slotsText.split('\n');
  const slots = [];
  const knownProps = new Set((record?.props || []).map((p) => p.name));
  for (const line of lines) {
    if (!line.startsWith('|') || line.includes('---')) continue;
    const parts = line.split('|').map((s) => s.trim());
    const col1 = parts[1];
    const col2 = parts[2];
    if (!col1 || /^(slot|prop)/i.test(col1)) continue;
    if (col2 && /\bPlanned\b/i.test(col2)) continue;
    const cleanCol1 = col1.replace(/\([^)]*\)/g, '');
    const names = [...cleanCol1.matchAll(/`([^`=() ]+)`/g)].map((m) => m[1]);
    for (const name of names) {
      if (record && knownProps.has(name)) {
        const prop = record.props.find((p) => p.name === name);
        if (prop.type && !['node'].includes(prop.type) && !prop.type.includes('node') && name !== 'filters') {
          continue;
        }
      }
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
    : scanStorybookPages(root).filter((p) => p.file.endsWith('.mdx') && (['Templates', 'Patterns'].includes(p.categoryRoot) || (p.categoryRoot === 'AI UI' && servesAgentFile(p))))
      .map(({ file, title, categoryRoot, componentSource, componentName }) => ({ file, title, categoryRoot, componentSource, componentName }));
  const pages = inventory
    .map((p) => {
      const page = readDocsPage(fs.readFileSync(path.join(root, p.file), 'utf8'), { root, file: p.file });
      const record = records.find((r) => r.source === p.componentSource || r.name === p.componentName);
      const source = record?.source;
      const dir = source && path.posix.dirname(source);
      // A template page in its own folder owns that folder's index.md, whether or not a component of its name is the source (Popup's is a component).
      const ownFolder = p.categoryRoot === 'Templates' && p.file.startsWith('design-system/src/templates/') ? `${path.posix.dirname(p.file)}/index.md` : null;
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
        kind: p.categoryRoot === 'Templates' ? 'template' : 'pattern', intro: page.intro,
        name: p.title.split('/').at(-1), doc, text, slots, component: record?.name,
        slotNames: p.categoryRoot === 'Templates' ? extractTemplateSlots(slots, record) : [],
        rules: (page.rules ?? []).map((r) => r.sentence),
        slotComponent: record?.name ?? records.find((r) => r.name === p.title.split('/').at(-1))?.name,
        components: references(p.categoryRoot === 'Templates' ? [slots, sectionText(page, 'Parts'), sectionText(page, 'Best practices')].filter(Boolean).join('\n') : text),
      };
    });
  const edges = Object.fromEntries(names.map((name) => [name, {
    usedIn: pages.filter((p) => p.kind === 'template' && p.name !== 'Overview' && p.components.includes(name)),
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
export function slotContextSource(source, template, context) {
  const record = context.records.find((r) => r.name === template.slotComponent);
  const at = source.indexOf(`${record?.implementedAs ?? template.slotComponent}.propTypes`);
  if (at === -1) return source;
  const end = source.indexOf('\n};', at);
  if (end === -1) return source;
  const props = source.slice(at, end).replace(/([ \t]*)(?:\/\*\*((?:[^*]|\*(?!\/))*)\*\/\s*)?(\w+):\s*PropTypes\.node/g, (whole, indent, body = '', prop) => {
    const clean = body.replace(/\n[ \t]*\* @ds-context[^\n]*/g, '').trimEnd();
    const row = template.slots.split('\n').find((line) => line.split('|')[1]?.includes(`\`${prop}\``)) ?? `| ${prop} | ${clean} |`;
    const patterns = context.pages.filter((p) => p.kind === 'pattern' && p.name !== 'Overview' && p.name.toLowerCase().split(/ /).some((w) => {
      const stem = w.replace(/(?:ing|s)$/, '');
      return stem.length >= 4 && new RegExp(`\\b${stem}\\w*`, 'i').test(`${prop} ${row.split('|').slice(2).join('|')}`);
    }));
    const governed = contextList(patterns.map((p) => `${p.name} (ds guide ${guideSlug(p.name)})`), 340);
    const tags = [`Used in: ${template.name}.${prop} (ds guide ${template.name.toLowerCase()})`, ...(governed ? [`Governed by: ${governed}`] : [])];
    return `${indent}/**${clean}\n${indent} * ${tags.map((t) => `@ds-context ${t}`).join(`\n${indent} * `)}\n${indent} */\n${indent}${prop}: PropTypes.node`;
  });
  return source.slice(0, at) + props + source.slice(end);
}
