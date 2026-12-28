import React, {
    useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { announce, createInputHistory, isComposing } from '@ui-sdk/core';
import { FileInput, FileInputDropzone, FileInputTrigger } from '@ui-sdk/react/file-input';
import { createTriggerMenuController, textFieldAdapter } from '@ui-sdk/react/trigger-menu';
import { IconButton } from '../../buttons/IconButton/IconButton';
import useFieldId from '../../forms-and-inputs/useFieldId';
import { FieldBox, FieldFrame } from '@/lib/field';
import { announceFiles, describeRejection } from '@/lib/files';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled, useOpenUnlessDisabled } from '@/lib/disabled';
import { changeDetails } from '@/lib/overlay';
import useWrongFileDrop from '@/lib/useWrongFileDrop';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import GenerativeBorder from '../GenerativeBorder';
import TriggerList from '../../forms-and-inputs/TriggerMenu/TriggerList';
import FileItem from '../../forms-and-inputs/FileItem';
import Tag from '../../tags/Tag';
import SkillIcon from './SkillIcon';
import './PromptInput.scss';

const NO_ITEMS = [];

// The page holds the files, so ui-sdk's file input starts empty every time.
const NO_FILES = [];
const SOURCES = { drop: 'drop', paste: 'paste', picker: 'pick' };

// Types into the field the way a person would, so a controlled owner hears it.
const writeText = (control, next, caret) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(control, next);
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.setSelectionRange(caret, caret);
};

/** A "/" or "@" just before the caret with no list yet, as ui-sdk's trigger menu matches it. */
const ASKS_FOR_LIST = /(?:^|[\s([{"'])([/@])[\p{L}\p{N}\p{M}_.-]{0,50}$/u;

/** That "/" or "@", and where it is, or null. */
const askedIn = (control) => {
    if (!control || control.selectionStart !== control.selectionEnd) return null;
    const match = ASKS_FOR_LIST.exec(control.value.slice(0, control.selectionEnd));
    return match && { char: match[1], at: match.index + match[0].indexOf(match[1]) };
};

/** Where a character of `before` is in `after`, or null once it is gone. */
const moveWith = (at, before, after) => {
    if (at === null) return null;
    let same = 0;
    while (same < before.length && before[same] === after[same]) same += 1;
    const moved = same > at ? at : at + after.length - before.length;
    return after[moved] === before[at] ? moved : null;
};

/** Files as React keys: two pasted pictures are both "image.png". */
const withKeys = (items) => {
    const seen = {};
    return items.map((item) => {
        if (item.id !== undefined) return [`id:${item.id}`, item];
        seen[item.name] = (seen[item.name] ?? 0) + 1;
        return [`name:${item.name}:${seen[item.name]}`, item];
    });
};

/**
 * Where a person writes to the AI: a composer. The text area spans the top and
 * grows from one line to five, then scrolls. Picked skill and staged files sit
 * above it; a toolbar row sits beneath, with tools at the start and extra
 * actions plus send at the end.
 *
 * - **value / defaultValue / onValueChange** control or seed the text. Uncontrolled,
 *   the field clears itself after a send; controlled, the owner clears it in
 *   `onSubmit`.
 * - **onSubmit(text, { skill, attachments })** runs on Enter or the send button.
 *   A message sends on text, a picked skill or an uploaded file. Shift+Enter
 *   starts a new line. Nothing sends while a file uploads, while disabled or
 *   loading, or while an input method is mid-composition.
 * - **skills** adds the Skills button and the `/` list. One skill at most, held
 *   by `skill` / `defaultSkill` / `onSkillChange`.
 * - **mentions** adds the `@` list: a pick writes the name in the text.
 * - **onAddFiles(files, source)** adds the attach button, drop and paste. The
 *   owner uploads the files and passes them back through `attachments`. A file
 *   that breaks `accept` or `maxFiles` is turned away and named under the field.
 * - **history** holds earlier messages, oldest first. ArrowUp on the first line
 *   brings them back, and ArrowDown returns to what was being typed.
 * - **isLoading** turns the send button into Stop (`onStop`) and rings the
 *   field in a `GenerativeBorder`.
 *
 * A PLUS composition of `FieldBox`, `Tag`, `FileItem`, `IconButton`
 * and `GenerativeBorder`.
 */
const PromptInput = ({
    id,
    label,
    value,
    defaultValue = '',
    onValueChange,
    onSubmit,
    isLoading = false,
    onStop,
    placeholder,
    disabled: disabledProp = false,
    startSlot,
    attachments = NO_ITEMS,
    onAddFiles,
    accept,
    maxFiles,
    skills = NO_ITEMS,
    mentions = NO_ITEMS,
    history = NO_ITEMS,
    skill: skillProp,
    defaultSkill = null,
    onSkillChange,
    actions,
    state,
    className = '',
    onKeyDown,
    onFocus,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const fieldId = useFieldId(id);
    const controlRef = useRef(null);
    const rootRef = useRef(null);
    const setRoot = useCallback((node) => {
        rootRef.current = node;
        groupRef(node);
    }, [groupRef]);
    // The event that closed the list, and whether the press now on the Skills button did. Such a press must not open it again.
    const closedBy = useRef(null);
    const pressClosed = useRef(false);
    // The text area as an element in state, so the trigger menu's editor is made once it exists.
    const [field, setField] = useState(null);
    const setControl = useCallback((node) => {
        controlRef.current = node;
        setField(node);
    }, []);
    const editor = useMemo(() => field && textFieldAdapter(field), [field]);
    const [controller] = useState(() => createTriggerMenuController());
    const [listOpen, setListOpen] = useState(false);
    const [trigger, setTrigger] = useState(null);
    const [typed, setTyped] = useState(defaultValue ?? '');
    const isControlled = value !== undefined;
    // `null` is an empty value, as it is in every field.
    const text = isControlled ? value ?? '' : typed;

    const [pickedSkill, setPickedSkill] = useState(defaultSkill);
    const isSkillControlled = skillProp !== undefined;
    const skillValue = isSkillControlled ? skillProp : pickedSkill;
    const skill = skills.find((item) => item.value === skillValue) ?? null;

    // Earlier messages on the arrow keys. It is made once, so it reads the latest list through a ref.
    const earlier = useRef(history);
    earlier.current = history;
    const [recall] = useState(() => createInputHistory({
        entries: () => earlier.current,
        read: () => controlRef.current.value,
        write: (next) => writeText(controlRef.current, next, next.length),
    }));

    const takesFiles = Boolean(onAddFiles);
    const fileRules = { accept, maxFiles, multiple: true };
    const [refusal, setRefusal] = useState(null);
    const wrongDrop = useWrongFileDrop();
    // A file taken away makes room, so what was said about the last files is out of date.
    const [seenCount, setSeenCount] = useState(attachments.length);
    if (seenCount !== attachments.length) {
        setSeenCount(attachments.length);
        if (attachments.length < seenCount) setRefusal(null);
    }
    // The lists are ui-sdk's trigger menu; open and trigger are mirrored here for the Skills button.
    const listStays = useOpenUnlessDisabled({ disabled, open: listOpen, onClose: () => setListOpen(false), control: () => controlRef.current });
    const hasLists = (skills.length > 0 || mentions.length > 0) && !disabled;
    // A picked skill is shown above the text, so its "/" leaves nothing behind.
    const lists = useMemo(() => [
        { char: '/', label: 'Skills', items: skills, insert: () => '', defaultIcon: 'generate' },
        { char: '@', label: 'Mentions', items: mentions },
    ], [skills, mentions]);
    const menuOpen = hasLists && listStays;
    const skillsOpen = menuOpen && trigger === '/';

    // With nothing to list, the list is gone. It must not come back by itself.
    useEffect(() => {
        if (!hasLists) setListOpen(false);
    }, [hasLists]);

    // Where the "/" or "@" is that the person shut the list for with Escape. ui-sdk forgets it when its items go.
    const shutAt = useRef(null);
    const isShut = ({ reason }) => reason === 'input-change' && shutAt.current !== null && askedIn(controlRef.current)?.at === shutAt.current;

    // The first skills or mentions to come open the list when the text is already asking for them.
    const had = useRef({ '/': skills.length > 0, '@': mentions.length > 0 });
    useEffect(() => {
        const has = { '/': skills.length > 0, '@': mentions.length > 0 };
        const control = controlRef.current;
        const asked = control === document.activeElement ? askedIn(control) : null;
        const came = asked && has[asked.char] && !had.current[asked.char];
        if (hasLists && came && asked.at !== shutAt.current) controller.open({ trigger: asked.char });
        had.current = has;
    }, [skills, mentions, hasLists, controller]);

    const handleListOpenChange = (next, details) => {
        closedBy.current = next ? null : (details?.event ?? null);
        if (next) shutAt.current = null;
        else if (details?.reason === 'escape-key') shutAt.current = askedIn(controlRef.current)?.at ?? null;
        setListOpen(next);
        setTrigger(next ? (details?.trigger ?? null) : null);
    };

    const uploading = attachments.some((item) => item.status === 'uploading' || item.status === 'queued');
    const uploaded = attachments.filter((item) => item.status === 'done');
    const failed = attachments.filter((item) => item.status === 'error').map((item) => item.name).join(', ');

    useEffect(() => {
        if (failed) announce(`Upload failed: ${failed}`);
    }, [failed]);
    const hasContent = text.trim() !== '' || skill !== null || uploaded.length > 0;
    const canSend = !disabled && !isLoading && !uploading && hasContent;

    // Said once the field shows it: a page that refuses the skill changed nothing.
    const skillToSay = useRef(null);
    useEffect(() => {
        if (skillToSay.current?.value === (skill?.value ?? null)) announce(skillToSay.current.words);
        skillToSay.current = null;
    }, [skill?.value]);

    const chooseSkill = (next) => {
        if (!isSkillControlled) setPickedSkill(next ? next.value : null);
        skillToSay.current = {
            value: next?.value ?? null,
            words: next ? `Skill added: ${next.label}` : `Skill removed: ${skill?.label ?? ''}`,
        };
        onSkillChange?.(next ? next.value : null);
    };

    const removeSkill = () => {
        chooseSkill(null);
        controlRef.current?.focus();
    };

    const handleFiles = (files, details) => {
        // Attaching stays with the person, as sending does.
        if (details.source === 'agent') {
            details.cancel();
            return;
        }
        setRefusal(null);
        onAddFiles(details.added, SOURCES[details.reason]);
    };

    const handleReject = (rejected, details) => {
        if (details.source === 'agent' || wrongDrop.ignores(details.reason, rejected)) return;
        setRefusal(describeRejection(rejected, fileRules));
    };

    // The text area is as tall as its text, up to the max-height the stylesheet sets. The whole input keeps its height
    // while it is measured: a conversation above it would be moved by the shorter box, and lose its place at the end.
    useLayoutEffect(() => {
        const control = controlRef.current;
        const root = rootRef.current;
        if (!control || !root) return;
        root.style.height = `${root.offsetHeight}px`;
        control.style.height = 'auto';
        control.style.height = `${control.scrollHeight}px`;
        root.style.height = '';
    }, [text]);

    const submit = () => {
        if (!canSend) return;
        // The button that was pressed turns off or becomes Stop. First, so the page can still move focus itself.
        controlRef.current?.focus();
        onSubmit?.(text, { skill: skill?.value ?? null, attachments: uploaded });
        setRefusal(null);
        shutAt.current = null;
        recall.reset();
        if (!isControlled) setTyped('');
        if (!isSkillControlled) setPickedSkill(null);
    };

    const handleChange = (event) => {
        const next = event.target.value;
        shutAt.current = moveWith(shutAt.current, text, next);
        const details = changeDetails('input-change', event.nativeEvent);
        onValueChange?.(next, details);
        if (!isControlled && !details.canceled) setTyped(next);
    };

    const handleKeyDown = (event) => {
        onKeyDown?.(event);
        // A key the open list used is already prevented: ui-sdk listens for it first.
        if (event.defaultPrevented) return;
        // A text brought back that starts with "/" or "@" must not stop the next press.
        if (recall.keydown(event.nativeEvent)) {
            event.preventDefault();
            return;
        }
        const composing = isComposing(event);
        const atStart = event.target.selectionStart === 0 && event.target.selectionEnd === 0;
        if (event.key === 'Backspace' && skill && atStart && !composing) {
            event.preventDefault();
            removeSkill();
            return;
        }
        if (event.key === 'Enter' && !event.shiftKey && !composing) {
            event.preventDefault();
            submit();
        }
    };

    const sendAction = isLoading ? (
        <IconButton
            icon="stop"
            label="Stop generating"
            className="plus-prompt-input__send plus-prompt-input__send--stop"
            // Stop is never held back by `disabled`: a generation must stay cancelable.
            disabled={!onStop}
            onClick={() => { controlRef.current?.focus(); onStop?.(); }}
        />
    ) : (
        <IconButton
            icon="paper-plane"
            label="Send"
            appearance="primary"
            className="plus-prompt-input__send"
            disabled={!canSend}
            onClick={submit}
            data-agent-confirm={`Sends the message\n${uploaded.length ? `Shares ${uploaded.length} ${uploaded.length === 1 ? 'file' : 'files'} with` : 'Asks for an answer from'} the AI`}
        />
    );

    const tools = (startSlot || takesFiles || skills.length > 0) ? (
        <span className="plus-prompt-input__tools">
            {startSlot}
            {takesFiles && (
                <FileInputTrigger render={<IconButton icon="paperclip" label="Attach files" appearance="subtle" disabled={disabled} />} />
            )}
            {skills.length > 0 && (
                <IconButton
                    icon="wand-magic-sparkles"
                    label="Skills"
                    appearance="subtle"
                    disabled={disabled}
                    aria-haspopup="listbox"
                    aria-expanded={skillsOpen}
                    // Pressing it must not blur the text, which would close the list first.
                    onMouseDown={pressKeepsFocus}
                    onPointerDown={(event) => { pressClosed.current = closedBy.current === event.nativeEvent; }}
                    // Opening types a "/" in the text, where the list reads what is typed after it.
                    onClick={(event) => {
                        const closed = pressClosed.current || closedBy.current === event.nativeEvent;
                        pressClosed.current = false;
                        if (closed) return;
                        if (skillsOpen) controller.close();
                        else controller.open({ trigger: '/' });
                    }}
                />
            )}
        </span>
    ) : null;

    const agentState = {
        label,
        value: text,
        skill: skill?.value ?? null,
        skills: skills.map((item) => item.value),
        attachments: attachments.map((item) => ({ name: item.name, status: item.status })),
        loading: isLoading,
        canSend,
        disabled,
    };
    // There is no send action, and no attach action: both stay with the person.
    const agentActions = {
        setValue: (next) => {
            const control = controlRef.current;
            if (typeof next !== 'string' || !control) return;
            writeText(control, next, next.length);
        },
        setSkill: (next) => {
            if (next === null || next === undefined) {
                if (skill) chooseSkill(null);
                return;
            }
            const known = skills.find((item) => item.value === next);
            if (known) chooseSkill(known);
        },
    };

    // While files are held over it: `on` draws the ring for files it takes, `off` the disabled look for files it would
    // turn away. Only looks: focus and the draft stay.
    const composer = ({ on = false, off = false } = {}) => (
        <>
            {hasLists && editor && (
                <TriggerList
                    editor={editor}
                    controller={controller}
                    anchor={rootRef}
                    lists={lists}
                    open={menuOpen}
                    trigger={trigger}
                    isShut={isShut}
                    onOpenChange={handleListOpenChange}
                    onSelect={(item, details) => { if (details.trigger === '/') chooseSkill(item); }}
                />
            )}
            <GenerativeBorder isActive={isLoading} radius="radius-control-lg">
                <FieldFrame disabled={disabled} className="plus-prompt-input__frame">
                    <FieldBox
                        multiline
                        disabled={disabled}
                        // The field marks its whole box inactive this way when it is disabled, so its colors read as inactive.
                        aria-disabled={disabled || off || undefined}
                        state={on || state === 'focus' ? 'focus' : undefined}
                        className={`plus-prompt-input__field${off ? ' plus-field--disabled' : ''}`}
                    >
                        <div className="plus-prompt-input__composer">
                            {attachments.length > 0 && (
                                <div className="plus-prompt-input__attachments">
                                    {withKeys(attachments).map(([key, item]) => (
                                        <FileItem key={key} {...item} className={[item.className, off && 'plus-file-item--disabled'].filter(Boolean).join(' ')} />
                                    ))}
                                </div>
                            )}
                            {skill && (
                                <div className="plus-prompt-input__skill">
                                    <Tag
                                        elemBefore={<SkillIcon icon={skill.icon} />}
                                        isRemovable={!disabled}
                                        removeButtonLabel={`Remove skill ${skill.label}`}
                                        onAfterRemoveAction={removeSkill}
                                        text={skill.label}
                                        className={off ? 'plus-tag--disabled' : undefined}
                                    />
                                </div>
                            )}
                            <textarea
                                id={fieldId}
                                rows={1}
                                placeholder={placeholder}
                                {...props}
                                ref={setControl}
                                value={text}
                                disabled={disabled}
                                aria-label={label}
                                className="plus-field__control plus-prompt-input__control"
                                onChange={handleChange}
                                onKeyDown={handleKeyDown}
                                onFocus={onFocus}
                            />
                            <div className="plus-prompt-input__toolbar">
                                {tools}
                                <span className="plus-prompt-input__trailing-group">
                                    {actions}
                                    {sendAction}
                                </span>
                            </div>
                        </div>
                    </FieldBox>
                </FieldFrame>
            </GenerativeBorder>
        </>
    );

    const Zone = takesFiles ? FileInputDropzone : 'div';
    const zoneProps = takesFiles ? { onDragOver: wrongDrop.note } : {};

    const zone = useAgentLayer(
        { name: 'prompt-input', state: agentState, actions: agentActions },
        <Zone className="plus-prompt-input__zone" {...zoneProps}>
            {takesFiles ? ({ dragAccept, dragReject }) => composer({ on: dragAccept, off: dragReject }) : composer()}
        </Zone>,
    );

    const rootClass = `plus-prompt-input ${className}`.trim();
    if (!takesFiles) return <div ref={setRoot} className={rootClass}>{zone}</div>;

    return (
        <FileInput
            ref={setRoot}
            className={rootClass}
            value={NO_FILES}
            multiple
            accept={accept}
            maxFiles={maxFiles === undefined ? undefined : Math.max(maxFiles - attachments.length, 0)}
            disabled={disabled}
            onValueChange={handleFiles}
            onReject={handleReject}
            announcement={(change) => (wrongDrop.ignores(change.reason, change.rejected) ? null : announceFiles(change, fileRules))}
        >
            {zone}
            {/* Under the box, never over what the person wrote. */}
            {refusal && <p className="plus-prompt-input__refusal">{refusal}</p>}
        </FileInput>
    );
};

PromptInput.propTypes = {
    id: PropTypes.string,
    /** The field's accessible name, such as "Message to AI chat". */
    label: PropTypes.string.isRequired,
    /** The text, for a controlled field. */
    value: PropTypes.string,
    /** The starting text of an uncontrolled field. */
    defaultValue: PropTypes.string,
    /** Called with `(text, details)` as the text changes; the event is `details.event`. */
    onValueChange: PropTypes.func,
    /** Called with the text and `{ skill, attachments }` on Enter or the send button. */
    onSubmit: PropTypes.func,
    /** A reply is being generated: the send button becomes Stop and the field gets a GenerativeBorder. */
    isLoading: PropTypes.bool,
    /** What the Stop button does while `isLoading`. */
    onStop: PropTypes.func,
    placeholder: PropTypes.string,
    /** Disables the field, its buttons and the lists. */
    disabled: PropTypes.bool,
    /** An extra control at the start of the toolbar. */
    startSlot: PropTypes.node,
    /** Staged files, as `FileItem` props, shown above the text. Only `status="done"` files send. */
    attachments: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string.isRequired,
        status: PropTypes.string.isRequired,
    })),
    /** Called with the files and how they came in: `drop`, `paste` or `pick`. Adds the attach button. */
    onAddFiles: PropTypes.func,
    /** File types to take, such as `['.pdf']` or `'image/*'`. A file of another type is turned away, however it arrives, and named under the field. */
    accept: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    /** The most files a message takes, counting `attachments`. */
    maxFiles: PropTypes.number,
    /** AI skills a person can pick. With none there is no Skills button and no `/` list. */
    skills: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        /** A Font Awesome Free name, or an `AiIcon` name. */
        icon: PropTypes.string,
    })),
    /** Earlier messages, oldest first. ArrowUp on the first line brings the last one back; ArrowDown past the newest returns the draft. */
    history: PropTypes.arrayOf(PropTypes.string),
    /** People or records a person can name. Typing `@` lists them; a pick writes the name in the text. */
    mentions: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        /** Optional: a Font Awesome Free name, or an `AiIcon` name. Nothing is drawn without it. */
        icon: PropTypes.string,
    })),
    /** The picked skill's value, for a controlled field. */
    skill: PropTypes.string,
    /** The starting skill of an uncontrolled field. */
    defaultSkill: PropTypes.string,
    /** Called with the picked skill's value, or `null` when it is removed. */
    onSkillChange: PropTypes.func,
    /** Extra controls beside the send button. */
    actions: PropTypes.node,
    /** Draws focus still, for documentation. Live focus needs nothing. */
    state: PropTypes.oneOf(['default', 'focus']),
    className: PropTypes.string,
    onKeyDown: PropTypes.func,
};

export default PromptInput;
