import { createContext, useContext } from 'react';

/**
 * The sidebar state a Frame hands the Sidebar, so the frame owns the
 * state and the Sidebar draws the one toggle.
 *
 * - `sidebar`: 'open' while docked or floating, 'closed' otherwise.
 * - `docked`: true while the sidebar is in flow beside the surface.
 * - `pageToggle`: true while the Page shows the toggle that opens the
 *   sidebar: it is neither docked nor open over the Page.
 * - `picked`: the Sidebar calls it when a page or area is picked in it.
 * - `toggleProps`: the toggle's ref, click and peek handlers, and
 *   `aria-controls`, spread onto the toggle button.
 *
 * Null outside a Frame with a sidebar.
 */
export const SidebarControlContext = createContext(null);

/** @returns {{ sidebar: 'open' | 'closed', docked: boolean, floating: boolean, pageToggle: boolean, toggleProps: object, closeProps: object } | null} */
export const useSidebarControl = () => useContext(SidebarControlContext);
