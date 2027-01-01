/**
 * The three groups a component's props fall into, in the glossary's words
 * (Options, State, Events). Parts, the fourth word, names what you can see and
 * is listed on the page's Usage tab, not in the props table.
 *
 * Used by the generator (the props table in `index.md`) and by the stories
 * (the playground's categories), so the two cannot disagree.
 */

/** How the component is right now: the on/off states, and each value it holds with its `default` pair. */
const STATE = [
    'disabled', 'readOnly', 'required', 'open', 'checked', 'invalid', 'isLoading', 'isSelected', 'loading', 'empty',
    'state', 'value', 'page', 'rowsPerPage', 'sortKey', 'sortOrder', 'selectedRowKeys', 'expanded', 'columnWidths',
    'activeTab', 'highlightedRowIndex', 'pressed', 'isIndeterminate', 'isValid', 'isSaving', 'isHighlighted', 'isActive',
    'month', 'query', 'scope', 'crop', 'progress', 'error', 'hasError', 'errorMessage', 'warningMessage',
    'successMessage', 'dragging', 'panelOpen', 'detailOpen', 'inboxOpen', 'hasNoMatches', 'dateValue', 'timeValue',
    'activeId', 'activeTabId', 'selected', 'selectedIndex', 'unread', 'read', 'answer', 'feedback', 'decision',
    'attachments', 'segments', 'step', 'nodes', 'edges',
];
const STATE_NAMES = new Set(STATE.flatMap((name) => [name, `default${name[0].toUpperCase()}${name.slice(1)}`]));

export const PROP_GROUPS = [
    { title: 'Options', says: 'what you set' },
    { title: 'State', says: 'how it is now' },
    { title: 'Events', says: 'what changes it' },
];

export const propGroupOf = (name) => (/^on[A-Z]/.test(name) ? 'Events' : STATE_NAMES.has(name) ? 'State' : 'Options');

/** Inside a group a reader meets looks first, then content, then the rest, and technical settings last. */
const LOOKS = /^(appearance|variant|kind|style|size|spacing|density|layout|orientation|placement|width|height)$/;
const CONTENT = /^(text|label|title|heading|description|caption|children|items|options|placeholder|icon[A-Z]?\w*)$/;
const TECHNICAL = /^(id|name|className|classes|ref|[a-z]+Ref|as|type|role|tabIndex|autoFocus|form|testId|focusableWhenDisabled|aria-.+|aria[A-Z]\w*|data-.+)$/;
const rankOf = (name) => (TECHNICAL.test(name) ? 3 : LOOKS.test(name) ? 0 : CONTENT.test(name) ? 1 : 2);

/**
 * `names` in reading order; names of the same rank keep the order they were declared in.
 * `isInline` picks out a `style` that takes inline styles, which is technical. A PLUS
 * `style` that names a colour stays with the looks.
 */
export const inReadingOrder = (names, nameOf = (x) => x, isInline = () => false) => {
    const rank = (x) => (isInline(x) ? 3 : rankOf(nameOf(x)));
    return [...names].sort((a, b) => rank(a) - rank(b));
};

/** `argTypes` with every declared prop filed under its group; what each entry already says about its control stays. */
export const groupArgTypes = (component, argTypes = {}) => Object.fromEntries(
    inReadingOrder([...new Set([...Object.keys(component.propTypes ?? {}), ...Object.keys(argTypes)])]).map((name) => [
        name,
        // `generated` marks a row the story did not write, so the preview puts no spy on it:
        // a handler standing in for an unpassed `on…` prop would draw that prop's button.
        { ...(argTypes[name] ?? { name, generated: true }), table: { ...argTypes[name]?.table, category: propGroupOf(name) } },
    ]),
);
