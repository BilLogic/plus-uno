/**
 * The three groups a component's props fall into, in the glossary's words
 * (Options, State, Events). Parts, the fourth word, names what you can see and
 * is listed on the page's Usage tab, not in the props table.
 *
 * Used by the generator (the props table in `index.md`) and by the stories
 * (the playground's categories), so the two cannot disagree. Only the pages in
 * `GROUPED` are grouped so far.
 */
export const GROUPED = new Set(['Button', 'Modal', 'Table', 'StaticTable', 'DynamicTable', 'TreeTable']);

/** How the component is right now: the on/off states, and each value it holds with its `default` pair. */
const STATE = [
    'disabled', 'readOnly', 'required', 'open', 'checked', 'invalid', 'isLoading', 'isSelected', 'loading', 'empty',
    'state', 'value', 'page', 'rowsPerPage', 'sortKey', 'sortOrder', 'selectedRowKeys', 'expanded', 'columnWidths',
    'activeTab', 'highlightedRowIndex',
];
const STATE_NAMES = new Set(STATE.flatMap((name) => [name, `default${name[0].toUpperCase()}${name.slice(1)}`]));

export const PROP_GROUPS = [
    { title: 'Options', says: 'what you set' },
    { title: 'State', says: 'how it is now' },
    { title: 'Events', says: 'what changes it' },
];

export const propGroupOf = (name) => (/^on[A-Z]/.test(name) ? 'Events' : STATE_NAMES.has(name) ? 'State' : 'Options');

/** `argTypes` with every declared prop filed under its group; what each entry already says about its control stays. */
export const groupArgTypes = (component, argTypes = {}) => Object.fromEntries(
    [...new Set([...Object.keys(component.propTypes ?? {}), ...Object.keys(argTypes)])].map((name) => [
        name,
        { ...argTypes[name], table: { ...argTypes[name]?.table, category: propGroupOf(name) } },
    ]),
);
