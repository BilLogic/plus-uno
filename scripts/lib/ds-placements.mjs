/**
 * Slot acceptance becomes checker rows; ordering remains hand-authored. A row with no `prop` guards a whole container.
 * A prop slot's `forwardedBy` names the templates that pass that prop through to the owner (the Table template hands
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

/**
 * The props a template passes through to `owner`, read from its prop table: each such prop's description says it is
 * "passed to the <owner>" (the Table template's header props, passed to its Section).
 */
export function forwardedProps(record, owner) {
  const passed = new RegExp(`\\bpassed to the ${owner}\\b`);
  return (record?.props ?? []).filter((p) => passed.test(p.description ?? '')).map((p) => p.name);
}
