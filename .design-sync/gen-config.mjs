// Refreshes the generated keys of .design-sync/config.json (dtsPropsFor, docsMap) from the design
// system's own generated component index. Every other key is kept. Run from the repo root.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Titles whose last word is not the export name. null leaves a title out.
const HAND_TITLES = {};
const cfgPath = '.design-sync/config.json';
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const { components } = JSON.parse(readFileSync('design-system/agent-views/components.json', 'utf8'));

const key = (name) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name));
const tsType = (p) => {
  if (p.values?.length) return p.values.map((v) => JSON.stringify(v)).join(' | ');
  const t = String(p.type);
  if (t === 'string') return 'string';
  if (t === 'number') return 'number';
  if (t === 'bool') return 'boolean';
  if (t === 'func') return '((...args: any[]) => void)';
  if (t === 'node' || t === 'element') return 'React.ReactNode';
  if (t === 'array' || t.startsWith('arrayOf')) return 'any[]';
  if (t === 'object' || t === 'shape' || t === 'exact' || t.startsWith('objectOf')) return 'Record<string, any>';
  if (/^[a-z]+( or [a-z]+)+$/.test(t)) return t.split(' or ').map((x) => tsType({ type: x })).join(' | ');
  return 'any';
};
const comment = (p) => {
  const parts = [p.description, p.default != null && `Default: ${p.default}`, p.deprecated && `@deprecated ${p.deprecated}`];
  const text = parts.filter(Boolean).join(' ').replace(/\s*\(ds guide [^)]*\)/g, '').replaceAll('*/', '* /').replace(/\s+/g, ' ').trim();
  return text ? `/** ${text} */\n` : '';
};

const dtsPropsFor = {};
const docsMap = {};
for (const c of components) {
  if (c.props?.length) {
    dtsPropsFor[c.name] = c.props.map((p) => `${comment(p)}${key(p.name)}${p.required ? '' : '?'}: ${tsType(p)};`).join('\n');
  }
  const doc = `${dirname(c.source)}/index.md`;
  if (c.source && existsSync(doc)) docsMap[c.name] = doc.replace(/^design-system\//, '');
}
// Story titles spell names as words ("Text field"); exports are PascalCase (TextField).
const exported = [...readFileSync('design-system/dist/types/index.d.ts', 'utf8').matchAll(/^export declare function (\w+)|as (\w+) \}/gm)].map((m) => m[1] ?? m[2]).filter((n) => n !== '_Object');
const byLower = new Map(exported.map((n) => [n.toLowerCase(), n]));
const titleMap = {};
for (const e of Object.values(JSON.parse(readFileSync('.design-sync/sb-reference/index.json', 'utf8')).entries)) {
  for (const seg of e.title.split('/').map((s) => s.replace(/\s+/g, ''))) {
    const hit = byLower.get(seg.replaceAll('-', '').toLowerCase());
    if (hit && hit !== seg) titleMap[seg] = hit;
  }
}
Object.assign(titleMap, HAND_TITLES);
writeFileSync(cfgPath, `${JSON.stringify({ ...cfg, titleMap, dtsPropsFor, docsMap }, null, 2)}\n`);
console.log(`components ${components.length}, props ${Object.keys(dtsPropsFor).length}, docs ${Object.keys(docsMap).length}`);
