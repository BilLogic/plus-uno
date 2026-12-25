import React, { useState, useEffect, useRef, useCallback } from 'react';
import useFormReset from '../_internal/useFormReset';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Toolbar, ToolbarButton } from '@ui-sdk/react/toolbar';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import { FieldLabel } from '@/lib/field';
import useFieldId from '@/components/forms-and-inputs/useFieldId';
import DropdownMenu from '@/components/buttons/DropdownMenu/DropdownMenu';
import { ButtonItem } from '@/lib/menu';
import IconButton from '@/components/buttons/IconButton/IconButton';
import Button from '@/components/buttons/Button/Button';
import Icon from '@/components/images-and-icons/Icon';
import './RichTextEditor.scss';

const FULL_DEFAULT_BUTTONS = [
    'bold', 'italic', 'underline', 'strikethrough',
    'heading', 'list-ul', 'list-ol',
    'link', 'image', 'code', 'quote',
    'align-left', 'align-center', 'align-right',
    'undo', 'redo'
];

const BLOCK_OPTIONS = [
    { value: 'p', label: 'Normal' },
    { value: 'h1', label: 'Heading 1' },
    { value: 'h2', label: 'Heading 2' },
    { value: 'h3', label: 'Heading 3' }
];

/** Figma / FA6 free: toolbar “list” glyph uses `fa-list`; command stays unordered list. */
const BUTTON_DEFS = {
    bold: { icon: 'bold', command: 'bold', title: 'Bold' },
    italic: { icon: 'italic', command: 'italic', title: 'Italic' },
    underline: { icon: 'underline', command: 'underline', title: 'Underline' },
    strikethrough: { icon: 'strikethrough', command: 'strikeThrough', title: 'Strikethrough' },
    heading: { icon: 'heading', command: 'formatBlock', value: 'h3', title: 'Heading' },
    'list-ul': { icon: 'list-ul', command: 'insertUnorderedList', title: 'Bullet List' },
    'list-ol': { icon: 'list-ol', command: 'insertOrderedList', title: 'Numbered List' },
    link: { icon: 'link', command: 'createLink', title: 'Insert Link' },
    image: { icon: 'image', command: 'insertImage', title: 'Insert Image' },
    code: { icon: 'code', command: 'formatBlock', value: 'pre', title: 'Code Block' },
    quote: { icon: 'quote-right', command: 'formatBlock', value: 'blockquote', title: 'Quote' },
    'align-left': { icon: 'align-left', command: 'justifyLeft', title: 'Align Left' },
    'align-center': { icon: 'align-center', command: 'justifyCenter', title: 'Align Center' },
    'align-right': { icon: 'align-right', command: 'justifyRight', title: 'Align Right' },
    undo: { icon: 'arrow-rotate-left', command: 'undo', title: 'Undo' },
    redo: { icon: 'arrow-rotate-right', command: 'redo', title: 'Redo' }
};

/** Compact toolbar (Figma 10010:37927): `fa-list` matches design file icon name “list”. */
const COMPACT_LIST_ICON = 'list';

function normalizeBlockTag(raw) {
    if (!raw) return 'p';
    const t = String(raw).replace(/[<>]/g, '').toLowerCase().trim();
    if (t === 'div' || t === '') return 'p';
    if (BLOCK_OPTIONS.some(o => o.value === t)) return t;
    return 'p';
}

/** The HTML as the browser writes it back, to compare with what an editor holds. */
const asDrawn = (html) => {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.innerHTML;
};

const textBefore = (editor, node, offset) => {
    const range = document.createRange();
    range.setStart(editor, 0);
    range.setEnd(node, offset);
    return range.toString().length;
};

/** Remembers a caret position, and returns a function that finds it again once the editor's HTML has changed. */
const holdPlace = (editor, node, offset) => {
    const path = [];
    for (let at = node; at !== editor; at = at.parentNode) path.unshift([...at.parentNode.childNodes].indexOf(at));
    const count = textBefore(editor, node, offset);
    return () => {
        const same = path.reduce((at, index) => at?.childNodes[index], editor);
        const room = same?.nodeType === Node.TEXT_NODE ? same.length : same?.childNodes.length;
        if (same?.nodeType === node.nodeType && offset <= room && textBefore(editor, same, offset) === count) return [same, offset];
        // The shape changed, so the same number of letters in, or the end. The start of a
        // line has as many before it as the end of the line above, so it looks one text on.
        const texts = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        let left = count;
        let place = [editor, 0];
        while (texts.nextNode()) {
            const text = texts.currentNode;
            place = [text, Math.min(left, text.length)];
            if (left < text.length || (left === text.length && offset > 0)) break;
            left -= text.length;
        }
        return place;
    };
};

/*
 * The block menu's trigger, joined to the toolbar's one tab stop. Dropdown menu
 * hands its trigger `isSelected` while open; as a Button prop that would make
 * it a toggle with `aria-pressed`, so here it is only the selected look.
 */
const BlockTrigger = ({ isSelected, className, children, ...props }) => (
    <ToolbarButton
        {...props}
        render={(
            <Button
                appearance="subtle"
                spacing="default"
                className={clsx('plus-rich-text-editor-block-toggle', isSelected && 'plus-btn--selected', className)}
                iconAfter={<Icon name="angle-down" size={12} />}
            >
                {children}
            </Button>
        )}
    />
);

/** RichTextEditor: a text field with a formatting toolbar, for where the formatting is part of the meaning. */
const RichTextEditor = ({
    id,
    name,
    /**
     * #329. The editor's name. The editable region was a bare
     * `contentEditable` div: no role, no name, and `id` applied to the outer
     * container, so a `label` pointing at it named a `div`. Someone hearing the
     * page reached an editable area that did not say what it was for.
     */
    label,
    placeholder,
    value,
    defaultValue = '',
    spacing = 'default',
    readOnly = false,
    disabled: disabledProp = false,
    minHeight,
    toolbarButtons,
    toolbarPreset = 'compact',
    className = '',
    style,
    onValueChange: onChange,
    onFocus,
    onBlur,
    ...props
}) => {
    // A `contentEditable` area doesn't hear the `<fieldset>` around it, as a native control does.
    const [isDisabled, groupRef] = useDisabled(disabledProp);
    const fieldId = useFieldId(id);
    const editorId = `${fieldId}-editor`;
    const labelId = label ? `${fieldId}-label` : undefined;
    const editorRef = useRef(null);
    const containerRef = useRef(null);
    const setContainer = useCallback((node) => {
        containerRef.current = node;
        groupRef(node);
    }, [groupRef]);
    const [toolbarState, setToolbarState] = useState({});
    const [blockFormat, setBlockFormat] = useState('p');
    // `null` is an empty value, as it is in every field.
    const given = value === undefined ? undefined : String(value ?? '');
    const [html, setHtml] = useState(() => given ?? String(defaultValue ?? ''));

    const useFullToolbar = toolbarPreset === 'full' || toolbarButtons != null;
    // Both presets draw 32 buttons: a 16 icon needs the 32 control's room.
    const toolbarBtnSpacing = 'default';

    /** The page's selection, when all of it is in this editor. */
    const ownRange = () => {
        const selection = document.getSelection();
        const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
        return range && editorRef.current?.contains(range.commonAncestorContainer) ? range : null;
    };

    const updateToolbarState = useCallback(() => {
        // The browser answers for the page's selection, which may be in another editor.
        if (!ownRange()) {
            setBlockFormat('p');
            setToolbarState({});
            return;
        }
        const fmt = normalizeBlockTag(document.queryCommandValue('formatBlock'));
        setBlockFormat(fmt);

        const keys = useFullToolbar
            ? (toolbarButtons || FULL_DEFAULT_BUTTONS)
            : ['bold', 'italic', 'underline', 'link', 'list-ul'];
        const newState = {};
        keys.forEach((btn) => {
            const def = BUTTON_DEFS[btn];
            if (def) {
                try {
                    newState[btn] = document.queryCommandState(def.command);
                } catch {
                    newState[btn] = false;
                }
            }
        });
        setToolbarState(newState);
    }, [useFullToolbar, toolbarButtons]);

    // The browser drops the text selection when focus moves into the block
    // style menu, so the last one inside the editor is kept for the command.
    const lastRange = useRef(null);
    useEffect(() => {
        const keep = () => {
            const range = ownRange();
            if (range) lastRange.current = range.cloneRange();
        };
        document.addEventListener('selectionchange', keep);
        return () => document.removeEventListener('selectionchange', keep);
    }, []);

    /**
     * Puts focus and the selection in this editor before a command, because the
     * browser runs it on whatever the page has selected: this editor's last
     * selection, or the end of its text when it never had one.
     */
    const takeSelection = () => {
        const editor = editorRef.current;
        let range = (ownRange() ?? lastRange.current)?.cloneRange();
        if (!range) {
            range = document.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
        }
        editor.focus({ preventScroll: true });
        // Focus can move the caret. A selection that stayed is left alone, so it keeps its direction.
        const now = ownRange();
        if (now && now.compareBoundaryPoints(Range.START_TO_START, range) === 0 && now.compareBoundaryPoints(Range.END_TO_END, range) === 0) return;
        const selection = document.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    };

    /**
     * The browser keeps one undo list for the whole page. When its last change was
     * made somewhere else, that change is put straight back and nobody hears of it.
     */
    const stepHistory = (command) => {
        let isElsewhere = false;
        const hear = (event) => {
            if (editorRef.current.contains(event.target)) return;
            isElsewhere = true;
            event.stopImmediatePropagation();
        };
        window.addEventListener('input', hear, true);
        document.execCommand(command);
        if (isElsewhere) document.execCommand(command === 'undo' ? 'redo' : 'undo');
        window.removeEventListener('input', hear, true);
        if (isElsewhere) takeSelection();
    };

    // An agent cannot select text, so its format covers the selected text, or all of it when none is.
    const selectAllIfUnselected = () => {
        const selection = document.getSelection();
        if (!editorRef.current || !selection || (lastRange.current && !lastRange.current.collapsed)) return;
        selection.selectAllChildren(editorRef.current);
        lastRange.current = selection.getRangeAt(0).cloneRange();
    };

    const execCommand = (command, val) => {
        if (isDisabled || readOnly || !editorRef.current) return;
        takeSelection();

        if (command === 'undo' || command === 'redo') {
            stepHistory(command);
        } else if (command === 'createLink' && !val) {
            const url = prompt('Enter URL:');
            if (url) document.execCommand(command, false, url);
        } else if (command === 'insertImage' && !val) {
            const url = prompt('Enter image URL:');
            if (url) document.execCommand(command, false, url);
        } else {
            document.execCommand(command, false, val);
        }

        if (editorRef.current) {
            editorRef.current.focus();
            handleInput();
            updateToolbarState();
        }
    };

    // What the page has been told and has not handed back yet, oldest first.
    const told = useRef([]);
    const isComposingRef = useRef(false);
    const isBehind = useRef(false);

    const handleInput = () => {
        if (editorRef.current) {
            const nextHtml = editorRef.current.innerHTML;
            if (value !== undefined) told.current = [...told.current.slice(-99), nextHtml];
            setHtml(nextHtml);
            const hasContent = nextHtml.trim().length > 0 || editorRef.current.textContent.trim().length > 0;

            if (containerRef.current) {
                containerRef.current.classList.toggle('plus-rich-text-editor-has-value', hasContent);
            }

            if (onChange) {
                onChange(nextHtml);
            }
        }
    };

    /** Draws HTML from the page. Someone writing here keeps their place in the text. */
    const show = (next) => {
        const editor = editorRef.current;
        if (asDrawn(next) === editor.innerHTML) return;
        const isFocused = document.activeElement === editor;
        const selection = document.getSelection();
        const places = isFocused && ownRange()
            ? [holdPlace(editor, selection.anchorNode, selection.anchorOffset), holdPlace(editor, selection.focusNode, selection.focusOffset)]
            : null;
        editor.innerHTML = next;
        // The old selection pointed into the text that was replaced.
        lastRange.current = null;
        if (places) selection.setBaseAndExtent(...places[0](), ...places[1]());
        setHtml(editor.innerHTML);
        const hasContent = next.trim().length > 0 || editor.textContent.trim().length > 0;
        containerRef.current?.classList.toggle('plus-rich-text-editor-has-value', hasContent);
        if (isFocused) updateToolbarState();
    };

    useEffect(() => {
        show(given ?? String(defaultValue ?? ''));
    }, []);

    // A form's Reset: an editor that keeps its own text goes back to the text it started with.
    useFormReset(() => containerRef.current, () => {
        if (given === undefined && editorRef.current) show(String(defaultValue ?? ''));
    });

    /** Follows the page's value, focused or not. */
    const followPage = () => {
        if (given === undefined || !editorRef.current) return;
        // Replacing the text would break off a word an input method is still writing.
        isBehind.current = isComposingRef.current;
        if (isBehind.current) return;
        // A page that stores late hands back older text: that is an answer, not a new value.
        const answered = asDrawn(given) === editorRef.current.innerHTML ? told.current.length : told.current.indexOf(given) + 1;
        if (answered) {
            told.current = told.current.slice(answered);
            return;
        }
        told.current = [];
        show(given);
    };
    useEffect(followPage, [given]);

    const containerClasses = [
        'plus-rich-text-editor',
        spacing === 'compact' ? 'plus-rich-text-editor--compact' : '',
        useFullToolbar ? 'plus-rich-text-editor--full' : '',
        readOnly ? 'plus-rich-text-editor-readonly' : '',
        isDisabled ? 'plus-rich-text-editor-disabled' : '',
        className
    ].filter(Boolean).join(' ');

    const blockLabel = BLOCK_OPTIONS.find((o) => o.value === blockFormat)?.label || 'Normal';

    const renderFormatButton = (btnKey, iconOverride) => {
        const def = BUTTON_DEFS[btnKey];
        if (!def) return null;
        const icon = iconOverride || def.icon;
        return (
            <IconButton
                key={btnKey}
                type="button"
                spacing={toolbarBtnSpacing}
                appearance="subtle"
                icon={icon}
                label={def.title}
                // A ui-sdk Toggle in a toolbar stays in the tab order while disabled. An editor that cannot be edited has no pressed state to show, so its buttons are plain ones that leave it.
                isSelected={isDisabled || readOnly ? undefined : Boolean(toolbarState[btnKey])}
                focusableWhenDisabled={false}
                onClick={(e) => {
                    e?.preventDefault?.();
                    execCommand(def.command, def.value);
                }}
                disabled={isDisabled || readOnly}
            />
        );
    };

    /*
     * The full preset is the compact toolbar with more buttons: the same flat,
     * subtle icon buttons in one row, not a bordered button group. A segmented
     * group is for a choice between options; these are separate commands.
     */
    const renderFullToolbar = () => (
        <div className="plus-rich-text-editor-full-group">
            {(toolbarButtons || FULL_DEFAULT_BUTTONS).map((btnKey) => renderFormatButton(btnKey))}
        </div>
    );

    const contentElement = useAgentLayer(
        {
            name: 'rich-text-editor',
            state: {
                value: html,
                block: blockFormat,
                formats: Object.keys(toolbarState).filter((key) => toolbarState[key]),
                disabled: isDisabled,
                readOnly,
            },
            actions: {
                setText: (text) => {
                    if (isDisabled || readOnly || !editorRef.current) return;
                    editorRef.current.textContent = String(text);
                    // The old selection pointed into the text that was replaced.
                    lastRange.current = null;
                    handleInput();
                    updateToolbarState();
                },
                format: (formatName) => {
                    if (isDisabled || readOnly) return;
                    if (formatName === 'link' || formatName === 'image') return;
                    if (BLOCK_OPTIONS.some((o) => o.value === formatName)) {
                        selectAllIfUnselected();
                        execCommand('formatBlock', formatName);
                        return;
                    }
                    const def = Object.prototype.hasOwnProperty.call(BUTTON_DEFS, formatName)
                        ? BUTTON_DEFS[formatName]
                        : null;
                    if (!def) return;
                    selectAllIfUnselected();
                    execCommand(def.command, def.value);
                },
            },
        },
        <div
            ref={editorRef}
            id={editorId}
            className="plus-rich-text-editor-content"
            contentEditable={!readOnly && !isDisabled}
            /*
             * #329. `textbox` with `aria-multiline` is what a contentEditable
             * region has to say about itself; without it, it is announced as
             * a group of whatever happens to be inside. `aria-readonly`
             * tracks the same flag that turns editing off, so the two cannot
             * drift.
             */
            role="textbox"
            aria-multiline="true"
            aria-labelledby={labelId}
            aria-readonly={readOnly || undefined}
            aria-disabled={isDisabled || undefined}
            // Read-only is a value to read: it stays in the tab order. Disabled leaves it.
            tabIndex={readOnly && !isDisabled ? 0 : undefined}
            data-placeholder={placeholder}
            style={{ minHeight: minHeight ? `${minHeight}px` : undefined }}
            onInput={handleInput}
            onCompositionStart={() => { isComposingRef.current = true; }}
            onCompositionEnd={() => {
                isComposingRef.current = false;
                if (isBehind.current) followPage();
            }}
            onFocus={(e) => {
                updateToolbarState();
                if (onFocus) onFocus(e);
            }}
            onBlur={(e) => {
                if (onBlur) onBlur(e);
            }}
            onKeyUp={updateToolbarState}
            onMouseUp={updateToolbarState}
        />
    );

    return (
        <div data-slot="rich-text-editor-field" id={fieldId} ref={setContainer} className={containerClasses} style={style} {...props}>
            {/*
              * A browser's own label can't reach a `contentEditable` region.
              * ui-sdk's can, so a press on it puts the caret in the editor.
              */}
            <FieldLabel id={labelId} htmlFor={editorId} disabled={isDisabled}>
                {label}
            </FieldLabel>
            {/*
              * One box, one border: the toolbar sits inside it on top, the
              * writing area under it. The label is outside, above, as a
              * Field's is.
              */}
            <div className="plus-rich-text-editor-box">
                {/* Its buttons carry `disabled`: on the toolbar itself it would keep them in the tab order. */}
                <Toolbar className="plus-rich-text-editor-toolbar" aria-label="Rich text formatting">
                    {useFullToolbar ? (
                        renderFullToolbar()
                    ) : (
                        <>
                            <DropdownMenu
                                spacing="compact"
                                minWidth="var(--dropdown-menu-min-width)"
                                trigger={(
                                    <BlockTrigger
                                        id={`${fieldId}-block-format`}
                                        disabled={isDisabled || readOnly}
                                        focusableWhenDisabled={false}
                                    >
                                        {blockLabel}
                                    </BlockTrigger>
                                )}
                            >
                                {BLOCK_OPTIONS.map((opt) => (
                                    <ButtonItem
                                        key={opt.value}
                                        isSelected={blockFormat === opt.value}
                                        onClick={() => execCommand('formatBlock', opt.value)}
                                    >
                                        {opt.label}
                                    </ButtonItem>
                                ))}
                            </DropdownMenu>
                            <div
                                className="plus-rich-text-editor-biu-cluster"
                                role="group"
                                aria-label="Bold, italic, and underline"
                            >
                                {renderFormatButton('bold')}
                                {renderFormatButton('italic')}
                                {renderFormatButton('underline')}
                            </div>
                            <div className="plus-rich-text-editor-ghost-tools">
                                {renderFormatButton('link')}
                                {renderFormatButton('list-ul', COMPACT_LIST_ICON)}
                            </div>
                        </>
                    )}
                </Toolbar>

                {contentElement}
            </div>
            {name && <input type="hidden" name={name} value={given || html} />}
        </div>
    );
};

RichTextEditor.propTypes = {
    id: PropTypes.string,
    name: PropTypes.string,
    /** The editor's name, rendered above it and pointed at by the region. */
    label: PropTypes.node,
    /** Hint text shown while the editor is empty. */
    placeholder: PropTypes.string,
    /** The content as HTML, when the page holds it. A new value replaces the text, also while someone is writing. `null` is empty. */
    value: PropTypes.string,
    /** The starting content as HTML, when the editor holds it itself. */
    defaultValue: PropTypes.string,
    /** `default` or `compact`. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Shows the content without letting the user edit it, and disables the toolbar. */
    readOnly: PropTypes.bool,
    /** Prevents interaction, disables the toolbar and dims the editor. */
    disabled: PropTypes.bool,
    /** Minimum height of the editing area, in pixels. */
    minHeight: PropTypes.number,
    toolbarButtons: PropTypes.arrayOf(PropTypes.string),
    /** `compact` (default) is the short toolbar for messages; `full` is the extended set of formatting controls. Passing `toolbarButtons` uses the full toolbar with those buttons. */
    toolbarPreset: PropTypes.oneOf(['compact', 'full']),
    className: PropTypes.string,
    style: PropTypes.object,
    /** Called with the new content as HTML after each edit. */
    onValueChange: PropTypes.func,
    onFocus: PropTypes.func,
    onBlur: PropTypes.func
};

export default RichTextEditor;
