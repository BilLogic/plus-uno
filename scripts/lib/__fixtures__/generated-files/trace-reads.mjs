/**
 * Preload for `node --import`: writes every repo file the process reads, one
 * per line, to the file named by TRACE_READS. It sees reads through `node:fs`
 * and the modules Node loads.
 */
import fs from 'node:fs';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const reads = new Set();
const note = (target) => {
  const file = target instanceof URL || String(target).startsWith('file:') ? fileURLToPath(target) : target;
  if (typeof file === 'string') reads.add(path.relative(process.cwd(), path.resolve(file)));
};

const writeOut = fs.writeFileSync;
for (const name of ['readFileSync', 'readFile', 'openSync', 'open', 'createReadStream']) {
  const real = fs[name];
  fs[name] = (target, ...rest) => {
    note(target);
    return real.call(fs, target, ...rest);
  };
}
syncBuiltinESMExports();
registerHooks({
  load(url, context, next) {
    if (url.startsWith('file:')) note(url.split('?')[0]);
    return next(url, context);
  },
});
process.on('exit', () => writeOut(process.env.TRACE_READS, [...reads].join('\n')));
