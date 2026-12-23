/* Which failure in failures.md a failing probe shows. A failing probe with no row here is new. */
const KNOWN = [
    [1, /checkbox, radio, disabled and link rows|each of several checkbox rows|arrows reach every checkbox row|rows in \+n keep each tag/],
    [2, /with isSelected$/],
    [3, /a double press on × removes one tag/],
    [4, /removing a tag by keyboard/],
    [5, /saves after a pick: focus stays/],
    [6, /starts saving while its menu is open/],
    [7, /after \+n goes and comes back|becomes disabled while open/],
    [8, /at 200% zoom, in modal/],
    [9, /followed once by Space/],
    [10, /as a menu trigger/],
    [11, /refused inside a disabled Fieldset/],
    [12, /a disabled fieldset around it/],
    [13, /nothing acts while saving, by hand or agent|is told no on a step that is not there/],
];
export const failureOf = (name) => KNOWN.find(([, re]) => re.test(name))?.[0];
