/**
 * The one place a Flow, Screen or Part page's Figma link is built. A record carries only its node id, as
 * the Figma API names it ("16400:8835"); the Flows and screens file key and the URL shape live here.
 */
export const FLOWS_FIGMA_FILE_KEY = 'mLU9M7Pnd8ayx3vu1p0xYK';

/** The Figma URL of a node in the Flows and screens file, or null when the record has no node. */
export const flowsFigmaUrl = (node) =>
    node ? `https://www.figma.com/design/${FLOWS_FIGMA_FILE_KEY}/Flows-and-screens?node-id=${String(node).replace(':', '-')}` : null;
