import React, { useEffect, useId } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import IconButton from '@/components/buttons/IconButton/IconButton';
import { FieldLabel } from '@/lib/field';
import { useDisabled } from '@/lib/disabled';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import { inlineEdit } from './inlineEditBehavior';
import './InlineEdit.scss';

export const INLINE_EDIT_SPACINGS = ['default', 'compact'];

/** The read view: one button that opens the edit view. */
const ReadView = (props) => usePart(inlineEdit, 'read', {}, props, 'button');

/** The label's words, which an agent finds the component by. */
const LabelText = (props) => usePart(inlineEdit, 'label', {}, props, 'span');

/** Puts focus in the edit view's field once it is drawn. */
const EditControl = ({ api }) => {
    useEffect(() => api.bindControl(), [api]);
    return null;
};

/**
 * InlineEdit — one line of text that reads as text and becomes a field when it is pressed.
 *
 * The read view and the edit view are drawn at the same size, so opening the
 * editor does not move anything around it. A press, Enter or F2 opens it with
 * the text selected. Enter or leaving the editor confirms; Escape cancels. A
 * value that did not change is not saved again. Confirm and cancel buttons sit
 * under the edit view and can be left off. `validate` can refuse a value with a
 * message, and the editor stays open.
 *
 * It runs on ui-sdk's inline edit (`inlineEditBehavior.js`). For a longer note,
 * use `TextArea` with `appearance="subtle"`, which grows with its text.
 *
 * The parent holds the value. `defaultValue` is what the edit view starts with
 * each time it opens, and `onConfirm` is where the new value goes.
 *
 * Not for use inside a form: it saves on its own and has no say in the form's
 * submit. Use `Input` there.
 */
const InlineEdit = ({
    id,
    label,
    defaultValue,
    readView,
    editView,
    onConfirm,
    onCancel,
    onEdit,
    validate,
    keepEditViewOpenOnBlur = false,
    startWithEditViewOpen = false,
    hideActionButtons = false,
    spacing = 'default',
    readViewFitContainerWidth = false,
    editLabel = 'Edit',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    className = '',
}) => {
    const autoId = useId();
    const baseId = id ?? `inline-edit-${autoId.replace(/:/g, '')}`;
    const labelId = `${baseId}-label`;
    const textId = `${baseId}-text`;
    const hintId = `${baseId}-hint`;

    const [disabled, groupRef] = useDisabled();
    const handle = usePrimitive(inlineEdit, {
        disabled,
        label: typeof label === 'string' ? label : null,
        value: defaultValue ?? null,
        startOpen: startWithEditViewOpen,
        keepOpenOnBlur: keepEditViewOpenOnBlur,
        validate,
        onConfirm,
        onCancel,
        onEdit,
    });
    const { api } = handle;
    const buttonSpacing = spacing === 'compact' ? 'compact' : 'default';

    const renderRead = () => {
        const readContent = readView();
        return (
            <>
                {/* A read view longer than its room ends in an ellipsis and opens its
                    full text in a Tooltip while it is clipped. The button already takes
                    focus, so the Tooltip adds no tab stop. Only plain text can be shown
                    that way; a placeholder or other markup has no Tooltip. */}
                <ClippedTooltip text={typeof readContent === 'string' ? readContent : ''}>
                    {({ measureRef }) => (
                        <ReadView
                            className={`plus-inline-edit__read${readViewFitContainerWidth ? ' plus-inline-edit__read--fill' : ''}`}
                            aria-labelledby={label ? `${labelId} ${textId}` : textId}
                            aria-describedby={hintId}
                        >
                            <span id={textId} ref={measureRef} className="plus-inline-edit__text">{readContent}</span>
                        </ReadView>
                    )}
                </ClippedTooltip>
                <span id={hintId} className="plus-inline-edit__hint">{editLabel}</span>
            </>
        );
    };

    const renderEdit = ({ draft, saving, error }) => (
        <>
            {editView({
                id: baseId,
                value: draft ?? undefined,
                onChange: (next) => api.write(next?.target ? next.target.value : next),
                validation: error ? 'invalid' : 'none',
                validationMessage: error || undefined,
                isSaving: saving,
            })}
            <EditControl api={api} />
            {!hideActionButtons && (
                <div className="plus-inline-edit__anchor">
                    <div className="plus-inline-edit__actions">
                        {/* A press here must not blur the field, which would confirm before the click lands. */}
                        <IconButton
                            appearance="primary"
                            spacing={buttonSpacing}
                            icon="check"
                            label={confirmLabel}
                            isLoading={saving}
                            onMouseDown={pressKeepsFocus}
                            onClick={api.confirm}
                        />
                        <IconButton
                            spacing={buttonSpacing}
                            icon="xmark"
                            label={cancelLabel}
                            disabled={saving}
                            onMouseDown={pressKeepsFocus}
                            onClick={api.cancel}
                        />
                    </div>
                </div>
            )}
        </>
    );

    return usePart(handle, 'root', {}, {
        ref: groupRef,
        className: ({ editing }) => [
            'plus-inline-edit',
            spacing === 'compact' && 'plus-inline-edit--compact',
            editing && 'plus-inline-edit--editing',
            className,
        ].filter(Boolean).join(' '),
        render: (props, state) => (
            <div {...props}>
                {label && (
                    <FieldLabel id={labelId} htmlFor={state.editing ? baseId : undefined}>
                        <LabelText>{label}</LabelText>
                    </FieldLabel>
                )}
                {state.editing ? renderEdit(state) : renderRead()}
            </div>
        ),
    });
};

InlineEdit.propTypes = {
    /** Base id for the edit view's control; the label points at it while editing. */
    id: PropTypes.string,
    /** Shown above both views. */
    label: PropTypes.node,
    /** What the edit view starts with each time it opens. The parent updates it after a confirm. */
    defaultValue: PropTypes.any,
    /** Returns the read view's content. Keep it to plain text: the whole view is one button. */
    readView: PropTypes.func.isRequired,
    /** Returns the edit view, given `{ id, value, onChange, validation, validationMessage, isSaving }`. `onChange` takes a value or a change event. */
    editView: PropTypes.func.isRequired,
    /** Called with the value on Enter, on leaving the editor and on the confirm button. Throw or reject to keep the editor open with the error. */
    onConfirm: PropTypes.func,
    /** Called when Escape or the cancel button closes the editor. */
    onCancel: PropTypes.func,
    /** Called when the editor opens. */
    onEdit: PropTypes.func,
    /** Returns a message to refuse the value, or nothing to accept it. May be async. */
    validate: PropTypes.func,
    /** Leaving the editor no longer confirms; only Enter and the confirm button do. */
    keepEditViewOpenOnBlur: PropTypes.bool,
    /** Opens in the edit view and puts the caret in it. */
    startWithEditViewOpen: PropTypes.bool,
    /** Leaves off the confirm and cancel buttons. Enter, Escape and leaving the editor still work. */
    hideActionButtons: PropTypes.bool,
    /** Field and button height: `default` (40) or `compact` (32). */
    spacing: PropTypes.oneOf(INLINE_EDIT_SPACINGS),
    /** The read view fills its container, so the whole row is one press target. */
    readViewFitContainerWidth: PropTypes.bool,
    /** What a screen reader hears after the read view, naming what pressing does. */
    editLabel: PropTypes.string,
    confirmLabel: PropTypes.string,
    cancelLabel: PropTypes.string,
    className: PropTypes.string,
};

export default InlineEdit;
