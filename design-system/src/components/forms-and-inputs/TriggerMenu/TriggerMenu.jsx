import React, { useCallback, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { AgentLabel, useAgentLayer } from '@/lib/agentLayer';
import { createTriggerMenuController, textFieldAdapter } from '@ui-sdk/react/trigger-menu';
import TriggerList, { triggerListShape } from './TriggerList';
import './TriggerList.scss';

/** Writes `next` as if typed, so a controlled field reports it. */
const writeText = (control, next, caret) => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value').set;
    setter.call(control, next);
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.setSelectionRange(caret, caret);
};

/**
 * `TriggerMenu` -- a list that opens as a person types a character, such as `@`
 * for people or `#` for sessions, in any PLUS text field. Focus stays in the
 * field; a pick writes into the text. An agent reads the names on each
 * character and calls `mention(char, name)`.
 *
 * Wrap one `TextArea` or `TextField`. Writing to the AI already has this:
 * `PromptInput` with `mentions` and `skills`.
 */
const TriggerMenu = ({ lists, onSelect, onOpenChange, className = '', children }) => {
    // The text field as state, so the menu's editor is made once it exists.
    const [field, setField] = useState(null);
    const rootRef = useRef(null);
    const setRoot = useCallback((node) => {
        rootRef.current = node;
        setField(node?.querySelector('textarea, input') ?? null);
    }, []);
    const editor = useMemo(() => field && textFieldAdapter(field), [field]);
    const [controller] = useState(() => createTriggerMenuController());
    const [open, setOpen] = useState(false);
    const [trigger, setTrigger] = useState(null);

    const handleOpenChange = (next, details) => {
        setOpen(next);
        setTrigger(next ? (details?.trigger ?? null) : null);
        onOpenChange?.(next, details);
    };

    // ui-sdk opens its list only on a person's typing, so an agent picks by name through this instead.
    const mention = (char, name) => {
        const list = lists.find((each) => each.char === char);
        const item = list?.items.find((each) => each.label === name || each.value === name);
        if (!item || !field || field.disabled || field.readOnly) return;
        const details = { trigger: char, reason: 'agent', source: 'agent' };
        onSelect?.(item, details);
        const before = field.value.slice(0, field.selectionEnd ?? field.value.length);
        // Takes the place of a half-typed name just before the caret, else goes after what is there.
        const typed = before.lastIndexOf(char);
        const isHalf = typed !== -1 && item.label.toLowerCase().startsWith(before.slice(typed + char.length).toLowerCase());
        const start = isHalf ? typed : before.length;
        const gap = !isHalf && before && !/\s$/.test(before) ? ' ' : '';
        const content = `${gap}${list.insert?.(item) ?? `${char}${item.label} `}`;
        writeText(field, field.value.slice(0, start) + content + field.value.slice(before.length), start + content.length);
    };

    const root = (
        <div ref={setRoot} className={['plus-trigger-menu-field', className].filter(Boolean).join(' ')}>
            {/* The name an agent finds this by. */}
            <AgentLabel render={<span hidden>{typeof children.props.label === 'string' ? `${children.props.label} mentions` : 'Mentions'}</span>} />
            {children}
            {editor && (
                <TriggerList
                    editor={editor}
                    controller={controller}
                    // The whole field, so the list leaves the label readable.
                    anchor={rootRef}
                    lists={lists}
                    open={open}
                    trigger={trigger}
                    onOpenChange={handleOpenChange}
                    onSelect={onSelect}
                />
            )}
        </div>
    );
    return useAgentLayer(
        {
            name: 'mention-list',
            state: { names: Object.fromEntries(lists.map((list) => [list.char, list.items.map((item) => item.label)])) },
            actions: { mention },
        },
        root,
    );
};

TriggerMenu.propTypes = {
    /** One list for each character: `{ char, label, items, insert?, defaultIcon? }`. */
    lists: PropTypes.arrayOf(triggerListShape).isRequired,
    /** Called with the picked item and ui-sdk's details, `trigger` among them. */
    onSelect: PropTypes.func,
    /** Called with whether a list is open. */
    onOpenChange: PropTypes.func,
    /** Extra class names for the outer element. */
    className: PropTypes.string,
    /** The `TextArea` or `TextField` to type in. */
    children: PropTypes.element.isRequired,
};

export default TriggerMenu;
