import { devWarn } from './devWarn.js';

/** ui-sdk bare boolean state names; their old forms are `isDisabled`, `isReadOnly`, etc. */
export const BARE_BOOLEANS = ['disabled', 'readOnly', 'required', 'open', 'checked', 'invalid'];

/** The `is…` name a bare boolean used to carry: `readOnly` was `isReadOnly`. */
export const isName = (bare) => `is${bare[0].toUpperCase()}${bare.slice(1)}`;

const warned = new Set();

/**
 * Reads a component's new bare boolean props (`disabled`, `readOnly`,
 * `required`, `open`, `checked`, `invalid`) and falls back to the old `is…`
 * name when the bare prop is omitted. The bare prop wins when both are passed,
 * old `is…` keys are stripped from the returned object, and each `(component,
 * prop)` pair warns once in development via `devWarn`.
 *
 * @param {string} component
 * @param {Record<string, unknown>} props
 * @returns {Record<string, unknown>}
 */
export const resolveLegacyProps = (component, props) => {
    const next = { ...props };
    const warn = devWarn(component);

    for (const bare of BARE_BOOLEANS) {
        const legacy = isName(bare);
        if (!(legacy in next)) continue;

        const legacyValue = next[legacy];
        delete next[legacy];

        if (legacyValue === undefined) continue;

        const key = `${component}.${legacy}`;
        if (!warned.has(key)) {
            warned.add(key);
            warn(`\`${legacy}\` is deprecated; use \`${bare}\`.`);
        }

        if (next[bare] === undefined) {
            next[bare] = legacyValue;
        }
    }

    return next;
};
