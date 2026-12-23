/**
 * Faults counted per `<rule> <path>` against a ratcheted baseline, each entry
 * with a reason: the ticket that fixes it, or `not a fault:` and why, where a
 * rule can't tell good code. `lib/ratchet.mjs` owns the record; this owns
 * the words, so two checks that hold known faults read alike.
 *
 * A fault nobody recorded fails on its own line. A file whose count rises shows
 * every fault of that rule in it, since the count can't tell the new one. When
 * the last fault in a file is fixed the check asks for the refresh, and
 * `npm run regenerate` makes it.
 */
const keyOf = ({ rule, file }) => `${rule} ${file}`;

/** `<rule> <path>` -> how many. */
export function tallyOf(faults) {
  const counts = {};
  for (const fault of faults) counts[keyOf(fault)] = (counts[keyOf(fault)] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * @param {{faults: {rule: string, file: string, line: number, message: string}[], ratchet: import('./ratchet.mjs').Ratchet, update: string}} spec
 * @returns {import('./findings.mjs').Finding[]}
 */
export function countedFindings({ faults, ratchet, update }) {
  const { file } = ratchet;
  if (ratchet.absent) return ratchet.failures({});
  const counts = tallyOf(faults);
  const over = new Map(ratchet.failures(counts).map((failure) => [failure.key, failure]));
  return [
    ...faults.filter((fault) => over.has(keyOf(fault))).map((fault) => {
      const { count, recorded } = over.get(keyOf(fault));
      const held = recorded ? ` (${count} in this file, ${recorded} recorded)` : '';
      return { file: fault.file, line: fault.line, message: `${fault.rule}  ${fault.message}${held}` };
    }),
    ...ratchet.stale(counts).map(({ key }) => ({ file, message: `\`${key}\` is fixed: run \`npm run regenerate\`, or \`${update}\`, to take it off the record` })),
    ...ratchet.unreviewed().map(({ key }) => ({ file, message: `\`${key}\` has no reason: name the ticket that fixes it, or write \`not a fault:\` and why` })),
  ];
}

/** `--update`: record a fall, and refuse a rise. */
export function recordFall({ name, faults, ratchet }) {
  const counts = tallyOf(faults);
  const rising = ratchet.failures(counts);
  if (rising.length) {
    console.error(`[${name}] not recorded: ${rising.map(({ key, message }) => key ?? message).join(', ')}. Fix what is new; the record only falls.`);
    process.exitCode = 1;
    return;
  }
  ratchet.update(counts);
  console.log(`[${name}] recorded: ${Object.keys(counts).length} rule and file pair(s)`);
}
