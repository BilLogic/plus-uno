/** ui-sdk bare boolean state names; their old forms are `isDisabled`, `isReadOnly`, etc. */
export const BARE_BOOLEANS = ['disabled', 'readOnly', 'required', 'open', 'checked', 'invalid'];

/** The `is…` name a bare boolean used to carry: `readOnly` was `isReadOnly`. */
export const isName = (bare) => `is${bare[0].toUpperCase()}${bare.slice(1)}`;
