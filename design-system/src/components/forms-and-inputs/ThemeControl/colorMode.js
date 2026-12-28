import { createLocalStorage, createPreference } from '@ui-sdk/core';

/**
 * The person's color mode, kept between visits and in step across tabs. PLUS's
 * tokens read it from `data-color-mode` on the page; `auto` follows the device.
 */
export const colorMode = createPreference({
    values: ['light', 'dark', 'auto'],
    defaultValue: 'light',
    attribute: 'data-color-mode',
    global: true,
    storage: createLocalStorage('plus-color-mode'),
});
