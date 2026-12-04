/** Slot acceptance becomes checker rows; ordering remains hand-authored. A row with no `prop` guards a whole container. */
export function placementsFromSlots({ slots = [] }) {
  return slots.map(({ owner, prop, containers = [], accepts, rejects, ...row }) => ({
    ...row,
    in: [...(prop ? [`${owner}.${prop}`] : []), ...containers],
    components: rejects,
    use: accepts,
  }));
}
