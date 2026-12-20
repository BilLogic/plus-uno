import React, {
    useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { createTriggerMenuController, textFieldAdapter } from '@ui-sdk/react/trigger-menu';
import { IconButton } from '../../forms-and-inputs/IconButton/IconButton';
import useFieldId from '../../forms-and-inputs/useFieldId';
import { FieldBox, FieldFrame } from '@/lib/field';
import { useAgentLayer } from '@/lib/agentLayer';
import { resolveLegacyProps } from '@/lib/legacyProps';
import GenerativeBorder from '../GenerativeBorder';
import TriggerList from './TriggerList';
import FileItem from '../../forms-and-inputs/FileItem';
import Tag from '../../labels/Tag';
import VisuallyHidden from '../../text-and-data-display/VisuallyHidden';
import SkillIcon from './SkillIcon';
import './PromptInput.scss';

const NO_ITEMS = [];

// `accept` as a file input reads it: extensions, MIME types and `type/*`.
const isAccepted = (file, accept) => {
    if (!accept) return true;
    return accept.split(',').map((part) => part.trim().toLowerCase()).filter(Boolean).some((rule) => {
        if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
        if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
        return file.type.toLowerCase() === rule;
    });
};

// Types into the field the way a person would, so a controlled owner hears it.
const writeText = (control, next, caret) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(control, next);
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.setSelectionRange(caret, caret);
};

const carriesFiles = (event) => Array.from(event.dataTransfer?.types ?? []).includes('Files');

/**
 * Where a person writes to the AI: a composer. The text area spans the top and
 * grows from one line to five, then scrolls. Picked skill and staged files sit
 * above it; a toolbar row sits beneath, with tools at the start and extra
 * actions plus send at the end.
 *
 * - **value / defaultValue / onChange** control or seed the text. Uncontrolled,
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
 *   owner uploads the files and passes them back through `attachments`.
 * - **isLoading** turns the send button into Stop (`onStop`) and rings the
 *   field in a `GenerativeBorder`.
 *
 * A PLUS composition of `FieldBox`, `Tag`, `FileItem`, `IconButton`
 * and `GenerativeBorder`.
 */
const PromptInput = (rawProps) => {
    const {
        id,
        label,
        value,
        defaultValue = '',
        onChange,
        onSubmit,
        isLoading = false,
        onStop,
        placeholder,
        disabled = false,
        startSlot,
        attachments = NO_ITEMS,
        onAddFiles,
        accept,
        maxFiles,
        skills = NO_ITEMS,
        mentions = NO_ITEMS,
        skill: skillProp,
        defaultSkill = null,
        onSkillChange,
        actions,
        state,
        className = '',
        onKeyDown,
        ...props
    } = resolveLegacyProps('PromptInput', rawProps);
    const fieldId = useFieldId(id);
    const controlRef = useRef(null);
    const rootRef = useRef(null);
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
    const [typed, setTyped] = useState(defaultValue);
    const isControlled = value !== undefined;
    const text = isControlled ? value : typed;
    const pickerRef = useRef(null);

    const [pickedSkill, setPickedSkill] = useState(defaultSkill);
    const isSkillControlled = skillProp !== undefined;
    const skillValue = isSkillControlled ? skillProp : pickedSkill;
    const skill = skills.find((item) => item.value === skillValue) ?? null;

    const [announcement, setAnnouncement] = useState('');
    const [refusal, setRefusal] = useState('');
    const [dragOver, setDragOver] = useState(false);
    // The lists are ui-sdk's trigger menu; open and trigger are mirrored here for the Skills button.
    const hasLists = (skills.length > 0 || mentions.length > 0) && !disabled;
    const menuOpen = hasLists && listOpen;
    const skillsOpen = menuOpen && trigger === '/';

    // With nothing to list, or disabled, the list is gone. It must not come back by itself.
    useEffect(() => {
        if (!hasLists) setListOpen(false);
    }, [hasLists]);

    const handleListOpenChange = (next, details) => {
        closedBy.current = next ? null : (details?.event ?? null);
        setListOpen(next);
        setTrigger(next ? (details?.trigger ?? null) : null);
    };

    const uploading = attachments.some((item) => item.status === 'uploading' || item.status === 'queued');
    const uploaded = attachments.filter((item) => item.status === 'done');
    const failed = attachments.filter((item) => item.status === 'error').map((item) => item.name).join(', ');

    useEffect(() => {
        if (failed) setAnnouncement(`Upload failed: ${failed}`);
    }, [failed]);
    const hasContent = text.trim() !== '' || skill !== null || uploaded.length > 0;
    const canSend = !disabled && !isLoading && !uploading && hasContent;

    const chooseSkill = (next) => {
        if (!isSkillControlled) setPickedSkill(next ? next.value : null);
        setAnnouncement(next ? `Skill added: ${next.label}` : `Skill removed: ${skill?.label ?? ''}`);
        onSkillChange?.(next ? next.value : null);
    };

    const removeSkill = () => {
        chooseSkill(null);
        controlRef.current?.focus();
    };

    const addFiles = (list, source) => {
        const files = Array.from(list ?? []);
        if (!onAddFiles || disabled || files.length === 0) return;
        const wrong = files.find((file) => !isAccepted(file, accept));
        let reason = '';
        let allowed = files.filter((file) => isAccepted(file, accept));
        if (wrong) reason = `${wrong.name} is not a file type you can attach.`;
        if (maxFiles !== undefined && attachments.length + allowed.length > maxFiles) {
            reason = `You can attach up to ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'}.`;
            allowed = allowed.slice(0, Math.max(maxFiles - attachments.length, 0));
        }
        setRefusal(reason);
        if (reason) setAnnouncement(reason);
        if (allowed.length) onAddFiles(allowed, source);
    };

    // The text area is as tall as its text, up to the max-height the stylesheet sets.
    useLayoutEffect(() => {
        const control = controlRef.current;
        if (!control) return;
        control.style.height = 'auto';
        control.style.height = `${control.scrollHeight}px`;
    }, [text]);

    const submit = () => {
        if (!canSend) return;
        onSubmit?.(text, { skill: skill?.value ?? null, attachments: uploaded });
        setRefusal('');
        if (!isControlled) setTyped('');
        if (!isSkillControlled) setPickedSkill(null);
    };

    const handleChange = (event) => {
        if (!isControlled) setTyped(event.target.value);
        onChange?.(event);
    };

    const handleKeyDown = (event) => {
        onKeyDown?.(event);
        // A key the open list used is already prevented: ui-sdk listens for it first.
        if (event.defaultPrevented) return;
        // 229 is the key code browsers report while an input method composes.
        const composing = event.nativeEvent.isComposing || event.keyCode === 229;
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
            onClick={() => onStop?.()}
        />
    ) : (
        <IconButton
            icon="paper-plane"
            label="Send"
            appearance="primary"
            className="plus-prompt-input__send"
            disabled={!canSend}
            onClick={submit}
            data-agent-confirm="Sends the message"
        />
    );

    const tools = (startSlot || onAddFiles || skills.length > 0) ? (
        <span className="plus-prompt-input__tools">
            {startSlot}
            {onAddFiles && (
                <>
                    <IconButton
                        icon="paperclip"
                        label="Attach files"
                        appearance="subtle"
                        disabled={disabled}
                        onClick={() => pickerRef.current?.click()}
                    />
                    <input
                        ref={pickerRef}
                        type="file"
                        multiple
                        hidden
                        accept={accept}
                        className="plus-prompt-input__picker"
                        onChange={(event) => {
                            addFiles(event.target.files, 'pick');
                            event.target.value = '';
                        }}
                    />
                </>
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
                    onMouseDown={(event) => event.preventDefault()}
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
    // There is no send action: sending stays with the person.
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

    return useAgentLayer(
        { name: 'prompt-input', state: agentState, actions: agentActions },
        <div
            ref={rootRef}
            className={['plus-prompt-input', dragOver && 'plus-prompt-input--drag-over', className].filter(Boolean).join(' ')}
            onDragOver={(event) => {
                if (!onAddFiles || disabled || !carriesFiles(event)) return;
                event.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
            }}
            onDrop={(event) => {
                if (!onAddFiles || !carriesFiles(event)) return;
                event.preventDefault();
                setDragOver(false);
                addFiles(event.dataTransfer.files, 'drop');
            }}
        >
            {hasLists && editor && (
                <TriggerList
                    editor={editor}
                    controller={controller}
                    anchor={rootRef}
                    skills={skills}
                    mentions={mentions}
                    open={menuOpen}
                    trigger={trigger}
                    onOpenChange={handleListOpenChange}
                    onSkill={chooseSkill}
                />
            )}
            <GenerativeBorder isActive={isLoading} radius="radius-control-lg">
                <FieldFrame disabled={disabled} className="plus-prompt-input__frame">
                    <FieldBox
                        multiline
                        disabled={disabled}
                        state={state === 'focus' ? 'focus' : undefined}
                        className="plus-prompt-input__field"
                    >
                        <div className="plus-prompt-input__composer">
                            {attachments.length > 0 && (
                                <div className="plus-prompt-input__attachments">
                                    {attachments.map((item) => (
                                        <FileItem key={item.id ?? item.name} {...item} />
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
                                onPaste={(event) => {
                                    props.onPaste?.(event);
                                    // Pasted files attach; pasted text stays text, however long.
                                    if (onAddFiles && event.clipboardData.files.length) {
                                        event.preventDefault();
                                        addFiles(event.clipboardData.files, 'paste');
                                    }
                                }}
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
            {dragOver && <div className="plus-prompt-input__drop" aria-hidden="true">Drop files to attach</div>}
            {refusal && <p className="plus-prompt-input__refusal">{refusal}</p>}
            <div className="plus-prompt-input__live"><VisuallyHidden role="status">{announcement}</VisuallyHidden></div>
        </div>,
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
    /** Called with the change event as the text changes. */
    onChange: PropTypes.func,
    /** Called with the text and `{ skill, attachments }` on Enter or the send button. */
    onSubmit: PropTypes.func,
    /** A reply is being generated: the send button becomes Stop and the field gets a GenerativeBorder. */
    isLoading: PropTypes.bool,
    /** What the Stop button does while `isLoading`. */
    onStop: PropTypes.func,
    placeholder: PropTypes.string,
    /** Disables the field, its buttons and the lists. */
    disabled: PropTypes.bool,
    /** @deprecated Use `disabled`. */
    isDisabled: PropTypes.bool,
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
    /** Accepted file types, as a file input's `accept`. */
    accept: PropTypes.string,
    /** The most files a message takes. */
    maxFiles: PropTypes.number,
    /** AI skills a person can pick. With none there is no Skills button and no `/` list. */
    skills: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        /** A Font Awesome Free name, or an `AiIcon` name. */
        icon: PropTypes.string,
    })),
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
