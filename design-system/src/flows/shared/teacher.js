/**
 * The teacher a session's `period` names: "Ms. Whitaker, period 8" names
 * "Ms. Whitaker". Returns an empty string when `period` is missing.
 */
export const teacherOfPeriod = (period) => (period ? period.split(',')[0] : '');

/**
 * A teacher's name without its honorific, as a day tile or timeline pill
 * shortens it: "Ms. Whitaker" becomes "Whitaker".
 */
export const stripHonorific = (name) => (name ? name.replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.)\s*/, '') : name);
