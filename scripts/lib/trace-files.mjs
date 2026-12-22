/**
 * Preload for `node --import`: runs a generator for real and writes nothing.
 * Every repo file it reads, imports, writes or removes is noted, one
 * `<verb>\t<file>` line each, in the file named by TRACE_LOG.
 *
 * TRACE_OUTPUTS names a file listing the generator's own outputs. A read of one
 * comes back with a space at its end, so a generator that writes only when the
 * text differs shows its write too.
 */
import fs from 'node:fs';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const real = { ...fs };
const own = new Set(real.readFileSync(process.env.TRACE_OUTPUTS, 'utf8').split('\n'));
const seen = new Set();

/** The repo-relative path of a target, or null for a descriptor or a file outside the repo. */
function repoPath(target) {
  if (typeof target !== 'string' && !(target instanceof URL)) return null;
  const file = String(target).startsWith('file:') ? fileURLToPath(target) : target;
  const rel = path.relative(ROOT, path.resolve(file)).split(path.sep).join('/');
  return rel.startsWith('..') ? null : rel;
}

function note(verb, target) {
  const rel = repoPath(target);
  if (rel) seen.add(`${verb}\t${rel}`);
  return rel;
}

fs.readFileSync = (target, ...rest) => {
  const rel = note('reads', target);
  const text = real.readFileSync(target, ...rest);
  if (!own.has(rel)) return text;
  return typeof text === 'string' ? `${text} ` : Buffer.concat([text, Buffer.from(' ')]);
};
for (const name of ['readFile', 'openSync', 'open', 'createReadStream']) {
  fs[name] = (target, ...rest) => {
    note('reads', target);
    return real[name](target, ...rest);
  };
}
/** Note a change inside the repo and skip it; let one outside through (a temp folder). */
const instead = (name, verb, at = 0) => {
  fs[name] = (...args) => (note(verb, args[at]) ? undefined : real[name](...args));
};
for (const name of ['writeFileSync', 'appendFileSync']) instead(name, 'writes');
for (const name of ['copyFileSync', 'symlinkSync', 'renameSync']) instead(name, 'writes', 1);
for (const name of ['rmSync', 'unlinkSync']) instead(name, 'removes');
syncBuiltinESMExports();

registerHooks({
  load(url, context, next) {
    if (url.startsWith('file:')) note('imports', url.split('?')[0]);
    return next(url, context);
  },
});
process.on('exit', () => real.writeFileSync(process.env.TRACE_LOG, [...seen].join('\n')));
