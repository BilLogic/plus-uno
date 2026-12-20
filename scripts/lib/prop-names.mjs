/**
 * The prop-name rules of the design system, in one place.
 *
 * `docs/conventions/design-system-glossary.md` states them in words: boolean
 * state props use ui-sdk's bare names (`disabled`, `readOnly`, `required`,
 * `open`, `checked`, `invalid`), a component's look is `appearance` and its
 * kind is `type`. `check:prop-names` enforces them over the generated component
 * facts and reads them from here, so the rule has one home and a new bare
 * name is a one-line change.
 */

import { loadExceptions } from './exceptions.mjs';

/** ui-sdk bare boolean state names; their old forms are `isDisabled`, `isReadOnly`, etc. */
export const BARE_BOOLEANS = ['disabled', 'readOnly', 'required', 'open', 'checked', 'invalid'];

/** The `is…` name a bare boolean used to carry: `readOnly` was `isReadOnly`. */
export const isName = (bare) => `is${bare[0].toUpperCase()}${bare.slice(1)}`;

const OLD_TO_BARE = new Map(BARE_BOOLEANS.map((bare) => [isName(bare), bare]));

/** Names that stand for a look or a kind, with the one name to use. */
export const RENAMED = { variant: 'appearance', tone: 'appearance or type' };

/**
 * Old `is…` names that stay while their components wait to move to ui-sdk: the
 * `allowed` list of `check:prop-names` in `scripts/exceptions.json`, an entry
 * per `Component.prop`. A name leaves the list in the change that moves the
 * component, so the list only ever shrinks.
 *
 * @returns {{component: string, prop: string, reason: string}[]}
 */
export function allowedProps() {
  return loadExceptions('check:prop-names', 'allowed').map(({ at, reason }) => {
    const [component, prop] = at.split('.');
    if (!component || !prop) throw new Error(`check:prop-names allowed entry "${at}" is not Component.prop`);
    return { component, prop, reason };
  });
}

/**
 * What the rule says about one prop, or null when it is fine.
 * @param {{name: string, type?: string|null}} prop
 * @returns {{use: string, aliasable?: boolean}|null}
 */
export function ruleFor(prop) {
  if (prop.name in RENAMED) return { use: RENAMED[prop.name], aliasable: false };
  const bare = OLD_TO_BARE.get(prop.name);
  // A type the facts could not read is no excuse: it is judged as a boolean until it says otherwise.
  if (bare && (!prop.type || /^bool/.test(prop.type) || prop.type === 'unknown')) return { use: bare, aliasable: true };
  return null;
}
