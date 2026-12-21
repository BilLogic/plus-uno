/**
 * The helper files a component reaches, for `behaviorOf` to read their
 * `@ui-sdk/react/*` parts: files of the component's own folder, `_internal`
 * files, and `design-system/src/lib` helpers, followed through their own
 * imports. Never another PLUS component (that is "Composes"), and never
 * `lib/agentLayer`, which is the agent layer and not a part.
 *
 * A helper that only re-exports (`lib/field/index.js`) is followed only to the
 * modules that export a name the importer takes. Reading is injected as
 * `read(absolutePath) → text | null`, so nothing here touches the disk.
 */

import path from 'node:path';

const EXTS = ['.jsx', '.js', '.mjs', '.tsx', '.ts'];
const NOT_CODE = /\.(?:s?css|json|svg|png)$/;

function resolveSpec(spec, from, root) {
  const src = path.join(root, 'design-system/src');
  let base;
  if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
  else if (spec.startsWith('@/')) base = path.join(src, spec.slice(2));
  else if (spec.startsWith('@plus-ds/')) base = path.join(src, spec.slice(9));
  else return [];
  if (NOT_CODE.test(base)) return [];
  return [base, ...EXTS.map((e) => base + e), ...EXTS.map((e) => path.join(base, `index${e}`))];
}

/** Each import and re-export of a source: the names it takes (`null` for all of them) and its specifier. */
function edgesOf(source) {
  const edges = [];
  for (const m of source.matchAll(/^[ \t]*import\s+(?!\()([^'";]*?)\s*from\s*['"]([^'"]+)['"]/gm)) {
    const names = [];
    const named = m[1].match(/\{([^}]*)\}/)?.[1];
    for (const part of (named ?? '').split(',')) if (part.trim()) names.push(part.trim().split(/\s+as\s+/)[0]);
    if (m[1].replace(/\{[^}]*\}/, '').replace(/,/g, '').trim()) names.push('default');
    edges.push({ names: names.length ? names : null, spec: m[2] });
  }
  return edges;
}

/** A re-export's exported names (`as` names count) and specifier; `names: null` for `export *`. */
function reexportsOf(source) {
  const out = [];
  for (const m of source.matchAll(/^[ \t]*export\s+(\*|\{[^}]*\})\s*from\s*['"]([^'"]+)['"]/gm)) {
    const names = m[1] === '*' ? null : m[1].slice(1, -1).split(',').map((p) => p.trim().split(/\s+as\s+/).pop()).filter(Boolean);
    out.push({ names, spec: m[2] });
  }
  return out;
}

/**
 * @param {{jsx: string, name: string, source: string, root: string, read: (p: string) => string|null}} input
 *   `jsx` the component's absolute path, `source` its text
 * @returns {{path: string, source: string}[]} the helper files, in the order found
 */
export function helperSources({ jsx, name, source, root, read }) {
  const lib = path.join(root, 'design-system/src/lib') + path.sep;
  const dir = path.dirname(jsx);
  // A flat component shares its folder with other components, so it has none of its own.
  const own = path.basename(dir) === name ? dir + path.sep : null;
  const allowed = (p) =>
    !/\.(?:test|stories)\.[jt]sx?$/.test(p) &&
    !/[\\/]lib[\\/]agentLayer\.[jt]sx?$/.test(p) &&
    (p.startsWith(lib) || p.includes(`${path.sep}_internal${path.sep}`) || (own && p.startsWith(own)));

  const found = [];
  const seen = new Set([`${jsx}|*`]);
  const follow = (from, text, wanted) => {
    const edges = edgesOf(text);
    // A barrel: only the re-exports that carry a name the importer asked for.
    const exports = reexportsOf(text).filter((r) => wanted === null || wanted === undefined || r.names === null || r.names.some((n) => wanted.includes(n)));
    for (const { names, spec } of [...edges, ...exports]) {
      const target = resolveSpec(spec, from, root).find((p) => allowed(p) && read(p) !== null);
      // Keyed by the names taken too: a barrel reached again for other names is read again.
      const key = `${target}|${names ? [...names].sort().join(',') : '*'}`;
      if (!target || target === jsx || seen.has(key)) continue;
      seen.add(key);
      const targetText = read(target);
      if (!found.some((f) => f.path === target)) found.push({ path: target, source: targetText });
      follow(target, targetText, names);
    }
  };
  follow(jsx, source, undefined);
  return found;
}
