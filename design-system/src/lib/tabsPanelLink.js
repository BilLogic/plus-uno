import { createContext } from 'react';

/**
 * Links a Tabs drawn apart from what it switches, as in a Section's views row,
 * to that content. The owner provides `{ panelId, report }` around the Tabs
 * alone; a Tabs with no Panel of its own points its tabs at `panelId` and
 * reports what names the panel, `{ labelledBy }` or `{ label }`, or null.
 */
export const TabsPanelLinkContext = createContext(null);
