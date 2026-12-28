/** Writes `next` as if typed, so a controlled field reports it. */
export const writeText = (control, next, caret) => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value').set;
    setter.call(control, next);
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.setSelectionRange(caret, caret);
};

/**
 * Writes a picked name before the caret, as a pick from the list does, for an agent, which can't open one. It takes the
 * place of a half-typed name just before the caret, else goes after what is there.
 */
export const writeMention = (control, char, item, insert) => {
    const before = control.value.slice(0, control.selectionEnd ?? control.value.length);
    const typed = before.lastIndexOf(char);
    const isHalf = typed !== -1 && item.label.toLowerCase().startsWith(before.slice(typed + char.length).toLowerCase());
    const start = isHalf ? typed : before.length;
    const gap = !isHalf && before && !/\s$/.test(before) ? ' ' : '';
    const content = `${gap}${insert?.(item) ?? `${char}${item.label} `}`;
    writeText(control, control.value.slice(0, start) + content + control.value.slice(before.length), start + content.length);
};
