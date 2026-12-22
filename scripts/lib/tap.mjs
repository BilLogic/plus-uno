/**
 * Cuts `node --test` TAP output down to what failed.
 *
 * A suite of hundreds of passing tests prints hundreds of kilobytes, and the
 * one failing test is lost in it. This keeps each failing test under the names
 * of the tests around it, with its diagnostic, and every comment line: node
 * prints a file's own output as comments, and when a file crashes, the reason is
 * only there. The closing counts are comments too.
 */

const NOT_OK = /^(\s*)not ok \d+ - (.*)$/;
const COMMENT = /^# (?!Subtest: )/;

/**
 * @param {string} output
 * @returns {string} the failures; `output` unchanged when it is not TAP or names no failing test.
 */
export function failuresOnly(output) {
  if (!/^TAP version \d+/m.test(output)) return output;
  const lines = output.split('\n');
  const kept = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(NOT_OK);
    if (!match) continue;
    const [, indent, name] = match;
    if (/ # (?:TODO|SKIP)\b/i.test(name)) continue;
    const block = [lines[i]];
    if (lines[i + 1]?.trim() === '---') {
      const end = lines.findIndex((line, at) => at > i && line === `${indent}  ...`);
      if (end !== -1) {
        block.push(...lines.slice(i + 1, end + 1));
        i = end;
      }
    }
    // A parent fails because a child did: its name is the context, its block repeats the child.
    kept.push(block.includes(`${indent}  failureType: 'subtestsFailed'`) ? lines[i - block.length + 1] : block.join('\n'));
  }
  if (!kept.length) return output;
  return `${[...kept, ...lines.filter((line) => COMMENT.test(line))].join('\n')}\n`;
}
