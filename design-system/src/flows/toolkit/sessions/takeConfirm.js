import { formatRowTime } from './sessionTimes.js';

/** Taking a fill-in goes straight through, so an agent needs a person for it. Sign up opens a Modal that asks. */
export const takeConfirm = (row) => (row.kind === 'fill-in' ? `Takes the fill-in at ${row.school}, ${row.date} and puts ${formatRowTime(row)} on your schedule` : undefined);
