import fs from 'node:fs';
import path from 'node:path';

import { blankComments, jsxElementsOf } from './jsx-scan.mjs';

/**
 * Slot acceptance becomes checker rows; ordering remains hand-authored. A row with no `prop` guards a whole container.
 * A prop slot's `forwardedBy` names the containers that pass that prop through to the owner (the Table container hands
 * `filters` to its Section), so the row watches the prop on each of them too.
 */
export function placementsFromSlots({ slots = [] }) {
  return slots.map(({ owner, prop, forwardedBy = [], containers = [], accepts, rejects, ...row }) => ({
    ...row,
    in: [...(prop ? [owner, ...forwardedBy].map((o) => `${o}.${prop}`) : []), ...containers],
    components: rejects,
    use: accepts,
  }));
}

/** The top-level names a destructuring pattern's body binds, `a, b = { x, y }, c: d` -> a, b, c. */
function destructuredNames(pattern) {
  const names = [];
  let depth = 0;
  let part = '';
  for (const ch of `${pattern},`) {
    if ('{[('.includes(ch)) depth += 1;
    else if ('}])'.includes(ch)) depth -= 1;
    if (ch === ',' && depth === 0) {
      const name = part.trim().match(/^[A-Za-z_$][\w$]*/)?.[0];
      if (name) names.push(name);
      part = '';
    } else part += ch;
  }
  return names;
}

/**
 * The props a container passes through to `owner`, read from the container's source: when it gathers the rest of its
 * props (`({ kind, footer, ...rest })`) and spreads them onto the owner (`<Section {...rest}>`), every prop the owner
 * declares that the container does not take for itself reaches the owner. The Table container forwards its Section's
 * header props this way. A prop the container writes after the spread is its own to set, so a caller's never arrives.
 * A container with no such spread forwards nothing.
 *
 * @param {{ name: string, source?: string, implementedAs?: string }} record  the container, as the component facts give it
 * @param {{ name: string, props?: { name: string }[] }} owner  the component it renders
 * @param {string} root  the repo root the record's `source` is relative to
 */
export function forwardedProps(record, owner, root) {
  if (!record?.source || !owner?.props) return [];
  const file = path.join(root, record.source);
  if (!fs.existsSync(file)) return [];
  const text = blankComments(fs.readFileSync(file, 'utf8'));
  const name = (record.implementedAs ?? record.name).replace(/[$]/g, '\\$&');
  const head = new RegExp(`(?:const\\s+${name}\\s*=\\s*(?:React\\.)?(?:forwardRef\\()?\\(\\s*\\{|function\\s+${name}\\s*\\(\\s*\\{)([\\s\\S]*?)\\.\\.\\.([A-Za-z_$][\\w$]*)\\s*,?\\s*\\}`).exec(text);
  if (!head) return [];
  const [, pattern, rest] = head;
  const tag = jsxElementsOf(text).find((el) => el.name === owner.name && el.spreads.some((s) => s.value === rest));
  if (!tag) return [];
  const { index } = tag.spreads.findLast((s) => s.value === rest);
  const own = new Set([...destructuredNames(pattern), ...tag.attributes.filter((a) => a.index > index).map((a) => a.name)]);
  return owner.props.map((p) => p.name).filter((p) => !own.has(p));
}
