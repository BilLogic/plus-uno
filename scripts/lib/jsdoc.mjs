/** The JSDoc block above a component, read once for the docs generator and ds_find's drift check. */

/** The lines of the JSDoc block immediately above `export const <Name> =` / `const <Name> =`, tags included. */
export function jsdocLines(source, name, { blanks = false } = {}) {
  const decl = new RegExp(`(?:export\\s+)?(?:const\\s+${name}\\s*=|function\\s+${name}\\s*\\()`, 'g');
  let declIndex = -1;
  for (const m of source.matchAll(decl)) declIndex = m.index;
  if (declIndex === -1) return [];

  // nearest preceding /** ... */, and only if nothing but whitespace separates them
  const before = source.slice(0, declIndex);
  const close = before.lastIndexOf('*/');
  if (close === -1 || before.slice(close + 2).trim() !== '') return [];
  const open = before.lastIndexOf('/**', close);
  if (open === -1) return [];

  return before
    .slice(open + 3, close)
    .split('\n')
    .map((l) => l.replace(/^\s*\*\s?/, '').trim())
    .filter((l) => blanks || l);
}

/**
 * What that block says about the component, its tags left out. An `@example`
 * runs until the next tag, so its code goes with it. Paragraphs and list items
 * keep their own lines; a wrapped line joins the one above.
 */
export function jsdocFor(source, name) {
  let example = false;
  const lines = jsdocLines(source, name, { blanks: true }).filter((l) => {
    if (!l.startsWith('@')) return !example;
    example = /^@example\b/.test(l);
    return false;
  });
  while (lines[0] === '') lines.shift();
  // A first line that is only a title ("<Name> Component") is not a description; one that goes on ("<Name>: a …", "<Name> — …") is.
  if (lines[0] && new RegExp(`^${name}\\b`, 'i').test(lines[0]) && !new RegExp(`^${name}\\s*[:—–-]\\s`, 'i').test(lines[0]) && lines.filter(Boolean).length > 1) lines.shift();
  return lines
    .reduce((out, l, i) => {
      if (!l) return out && !out.endsWith('\n\n') ? `${out}\n\n` : out;
      if (!out || out.endsWith('\n\n')) return out + l;
      return `${out}${/^([-*]|\d+\.)\s/.test(l) ? '\n' : ' '}${l}`;
    }, '')
    .trim();
}
