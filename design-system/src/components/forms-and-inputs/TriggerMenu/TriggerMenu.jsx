import React, { useCallback, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { createTriggerMenuController, textFieldAdapter } from '@ui-sdk/react/trigger-menu';
import TriggerList, { triggerListShape } from './TriggerList';
import './TriggerList.scss';

/**
 * `TriggerMenu` -- a list that opens as a person types a character, such as `@`
 * for people or `#` for sessions, in any PLUS text field. Focus stays in the
 * field; a pick writes into the text.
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

    return (
        <div ref={setRoot} className={['plus-trigger-menu-field', className].filter(Boolean).join(' ')}>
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
