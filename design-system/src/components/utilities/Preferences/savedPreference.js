import { createLocalStorage, createPreference } from '@ui-sdk/core';

/**
 * A choice a person makes once and expects to find again: kept in this browser,
 * in step across tabs, and shown as a data attribute for styles to follow. Every
 * saved choice in PLUS goes through here, so each is stored under `plus-<name>`.
 */
export const createSavedPreference = ({ name, values, defaultValue = values[0], attribute = `data-${name}`, global = false }) =>
    createPreference({ values, defaultValue, attribute, global, storage: createLocalStorage(`plus-${name}`) });
