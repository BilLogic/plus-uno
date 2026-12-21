/**
 * Registry of container redline specs.
 *
 * Each part keeps its anchor file beside its component (`*.redline.mjs`)
 * and registers it here so `npm run redline -- --url <story>` and the judge
 * automatically apply every matching spec when a page renders its root hook
 * (`data-redline="<spec.root>"`).
 */

import sidebarSpecs from '../../../design-system/src/components/navigation/Sidebar/Sidebar.redline.mjs';

/**
 * All registered container specs.
 */
export const CONTAINER_SPECS = [
  ...sidebarSpecs,
];

/**
 * Extracts the `data-redline` value from a measured element's `hook` field, or null.
 *
 * @param {{ hook?: string | null }} element Measured element.
 * @returns {string | null} The `data-redline` part name, or null when absent.
 */
export const redlineHookOf = (element) => {
  if (typeof element?.hook !== 'string') return null;
  return element.hook.startsWith('data-redline=') ? element.hook.slice('data-redline='.length) : null;
};

/**
 * Returns the subset of specs whose `root` hook appears on the page.
 *
 * @param {object[]} elements Measured elements from the page.
 * @param {object[]} [specs] Candidate container specs.
 * @returns {object[]} Matching specs in registry order.
 */
export const matchingContainerSpecs = (elements, specs = CONTAINER_SPECS) => {
  const present = new Set(elements.map(redlineHookOf).filter(Boolean));
  return specs.filter((spec) => present.has(spec.root) && (!spec.when || present.has(spec.when)));
};
