import { createSavedPreference } from '../../utilities/Preferences/savedPreference';

/**
 * The person's color mode, saved as every PLUS choice is. PLUS's tokens read it
 * from `data-color-mode` on the page; `auto` follows the device.
 */
export const colorMode = createSavedPreference({
    name: 'color-mode',
    values: ['light', 'dark', 'auto'],
    global: true,
});
