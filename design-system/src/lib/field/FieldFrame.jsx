import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { Field } from '@ui-sdk/react/field';
import { Label } from '@ui-sdk/react/label';
import { FieldsetDisabledProvider, useDisabled, useGroupDisabled } from '@/lib/disabled';
import { PresenceSlot } from '@/lib/listMotion';
import { SwapInPlace } from '@/lib/swapMotion';
import { useErrorRole } from '@/lib/errorRole';
// Folder paths, not the `@/components` barrel: the barrel loads TextField, PromptInput and the rest,
// which import this file, so a barrel import here is a cycle that reads a component before it exists.
import Tooltip from '@/components/messaging/Tooltip';
import Icon from '@/components/images-and-icons/Icon';
import './FieldFrame.scss';

/**
 * What a caption tone means for the box and the control. One place, so every
 * host maps it the same way: an error marks both, a warning or a confirmation
 * marks only the box, and help leaves the field plain.
 *
 * @param {'help'|'invalid'|'warning'|'success'} [tone]
 * @returns {{ field: { invalid: boolean, warning: boolean, valid: boolean }, control: { 'aria-invalid'?: true } }}
 */
export function toneProps(tone) {
    return {
        field: { invalid: tone === 'invalid', warning: tone === 'warning', valid: tone === 'success' },
        control: { 'aria-invalid': tone === 'invalid' || undefined },
    };
}

/**
 * The ids a field's control points at, and the `aria-describedby` that names
 * them. One place, so every host describes itself the same way.
 *
 * A caller's own `aria-describedby` is kept and ours appended, so pointing at
 * your own help text does not silently lose the error, and the error does not
 * silently lose your help text.
 *
 * @param {object} options
 * @param {string} options.fieldId the control's id
 * @param {string} [options.message] the caption text (an error, a confirmation or help)
 * @param {boolean} [options.counted] whether a character count is shown
 * @param {string} [options.describedBy] the caller's own `aria-describedby`
 * @returns {{ messageId?: string, countId?: string, describedBy?: string }}
 */
export function fieldDescription({ fieldId, message, counted = false, describedBy }) {
    const messageId = message ? `${fieldId}-message` : undefined;
    const countId = counted ? `${fieldId}-count` : undefined;
    const joined = [describedBy, messageId, countId].filter(Boolean).join(' ') || undefined;
    return { messageId, countId, describedBy: joined };
}

/**
 * The `(required)` or `(optional)` word after a label, for the form's minority
 * case. One place, so every label draws it the same way: a span in the label's
 * own type style, in `--ds-text-subtle`, plain text with no icon.
 *
 * A visible `(required)` is hidden from assistive tech when the control already
 * says it with `aria-required` (`required`), so a screen reader hears
 * "required" once. `(optional)` is always announced, and so is a `(required)`
 * on a control that sets no `aria-required` (a group's legend).
 *
 * @param {object} props
 * @param {'required'|'optional'} [props.marker]
 * @param {boolean} [props.required] the control sets `aria-required`
 */
export const LabelMarker = ({ marker, required = false }) => {
    if (marker !== 'required' && marker !== 'optional') return null;
    return (
        <>
            {' '}
            <span className="plus-field-marker" aria-hidden={marker === 'required' && required ? 'true' : undefined}>
                ({marker})
            </span>
        </>
    );
};

LabelMarker.propTypes = {
    marker: PropTypes.oneOf(['required', 'optional']),
    required: PropTypes.bool,
};

/** What the group around the field says, for the rows that are not its control. */
const AroundFieldContext = createContext(null);

export const useFieldsetDisabled = useGroupDisabled;

/** A label or caption: the field's own `disabled` stops at its control, so what is linked or pressed here stays on. */
const OutsideControl = ({ children }) => {
    const around = useContext(AroundFieldContext);
    return around === null ? children : <FieldsetDisabledProvider value={around}>{children}</FieldsetDisabledProvider>;
};

OutsideControl.propTypes = { children: PropTypes.node };

/**
 * The label row above a field: the label, an optional `(required)` or
 * `(optional)` marker for the form's minority case, and an optional info
 * tooltip.
 *
 * The marker is plain text in the label's type style and `--ds-text-subtle`; `aria-required` sits
 * on the control regardless of which side is the minority. The info button sits
 * outside the `<label>` so its name never becomes part of the field's name.
 *
 * It is ui-sdk's `Label`: `htmlFor` can name any control, not only an input or a
 * button, and a press on the label puts focus there.
 *
 * A `FieldFrame` or a `Fieldset` around it turns it the disabled color. A field
 * that has neither passes `disabled` itself.
 */
export const FieldLabel = ({
    id,
    htmlFor,
    children,
    labelMarker,
    required = false,
    info,
    hidden = false,
    disabled = false,
    name,
    className = '',
}) => {
    const fieldsetDisabled = useFieldsetDisabled();
    if (!children) return null;
    const classes = [
        'plus-field-label',
        hidden ? 'plus-field-label--hidden' : '',
        disabled || fieldsetDisabled ? 'plus-field-label--disabled' : '',
        className,
    ].filter(Boolean).join(' ');
    const label = (
        <Label id={id} htmlFor={htmlFor} className={classes}>
            {children}<LabelMarker marker={labelMarker} required={required} />
        </Label>
    );
    if (!info || hidden) return <OutsideControl>{label}</OutsideControl>;
    return (
        <OutsideControl>
            <div className="plus-field-label-row">
                {label}
                <Tooltip text={info} placement="top">
                    <button
                        type="button"
                        className="plus-field-info"
                        aria-label={`About ${name ?? (typeof children === 'string' ? children : 'this field')}`}
                    >
                        <Icon name="circle-info" size={12} />
                    </button>
                </Tooltip>
            </div>
        </OutsideControl>
    );
};

FieldLabel.propTypes = {
    /** The label's own id, for a control that is named by it with `aria-labelledby`. */
    id: PropTypes.string,
    htmlFor: PropTypes.string,
    children: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** The control sets `aria-required`, so a visible `(required)` is hidden from assistive tech. */
    required: PropTypes.bool,
    /** Text for the info tooltip beside the label. */
    info: PropTypes.node,
    /** Clips the label out of sight. It is still rendered and still names the field. */
    hidden: PropTypes.bool,
    /** Draws the label in the disabled color, for a field with no `FieldFrame` around it. */
    disabled: PropTypes.bool,
    /** The field's name for the info button, when `children` is not plain text. */
    name: PropTypes.string,
    className: PropTypes.string,
};

const CAPTION_ICON = {
    invalid: 'circle-exclamation',
    warning: 'triangle-exclamation',
    success: 'circle-check',
};

/**
 * The caption under a field: a message on the left and a character count on
 * the right, together, so neither replaces the other.
 *
 * An error renders with `role="alert"`, so it is announced when it appears,
 * unless a blocked submit drew it: `useErrorRole` says why.
 * A confirmation and standing help are only described.
 */
export const FieldCaption = ({
    messageId,
    message,
    tone = 'help',
    countId,
    count,
    maxLength,
    announced = true,
}) => {
    const counted = Boolean(countId && maxLength !== undefined);
    const hasContent = Boolean(message) || counted;
    const over = counted && count > maxLength;
    const errorRole = useErrorRole(tone === 'invalid' ? message : undefined);
    const mountedOnceRef = useRef(false);
    const lastActiveToneRef = useRef(hasContent ? tone : 'help');
    useEffect(() => {
        mountedOnceRef.current = true;
    }, []);

    const animatesValidation = (hasContent && tone !== 'help') || (!hasContent && lastActiveToneRef.current !== 'help');
    if (hasContent) {
        lastActiveToneRef.current = tone;
    }

    if (!animatesValidation && !hasContent) {
        return null;
    }

    const swapKey = animatesValidation
        ? `${tone}:${typeof message === 'string' || typeof message === 'number' ? message : Boolean(message)}`
        : 'static-help';

    return (
        <OutsideControl>
            <PresenceSlot
                show={hasContent}
                animateOnMount={mountedOnceRef.current && tone !== 'help'}
                onExited={() => { lastActiveToneRef.current = 'help'; }}
                data-field-caption-slot=""
                className="plus-field-caption-slot"
            >
                <div className="plus-field-caption">
                    {message ? (
                        <SwapInPlace swapKey={swapKey} className="plus-field-caption__swap">
                            <div
                                id={messageId}
                                className={`plus-field-caption__message plus-field-caption__message--${tone}`}
                                role={announced ? errorRole : undefined}
                            >
                                {CAPTION_ICON[tone] && <Icon name={CAPTION_ICON[tone]} />}
                                <span>{message}</span>
                            </div>
                        </SwapInPlace>
                    ) : <span />}
                    {counted && (
                        <div
                            id={countId}
                            className={`plus-field-caption__count${over ? ' plus-field-caption__count--over' : ''}`}
                        >
                            {count} / {maxLength}
                        </div>
                    )}
                </div>
            </PresenceSlot>
        </OutsideControl>
    );
};

FieldCaption.propTypes = {
    messageId: PropTypes.string,
    message: PropTypes.node,
    /** `invalid` is announced, or read with the field a blocked submit focuses; `warning`, `success` and `help` are described. */
    tone: PropTypes.oneOf(['help', 'invalid', 'warning', 'success']),
    countId: PropTypes.string,
    count: PropTypes.number,
    maxLength: PropTypes.number,
    /** Pass `false` when the field has already said the error itself, so it is heard once. */
    announced: PropTypes.bool,
};

/**
 * FieldFrame — label, field and caption stacked. Disabled is a change of
 * color, not a fade: the box takes its own disabled colors, and the stack turns
 * the label around it `text.disabled`; the caption keeps full contrast. It is
 * disabled by its own prop or by the group around it, and tells its control, a
 * tag or a popup's content, through the same answer (`useDisabled`). Its label
 * row and caption hear only the group.
 *
 * The non-chrome half of the field split (A7): it wraps ui-sdk's `Field`
 * for `data-invalid`/`data-disabled` and control wiring (`useFieldControl`).
 * Choice controls (Checkbox, Radio) use this and never `FieldBox`, which is
 * chrome a choice control has none of.
 *
 * Other props and the ref go to its div, so a field can be its own agent layer
 * (`useAgentLayer`).
 */
export const FieldFrame = ({
    disabled = false,
    invalid,
    dirty,
    touched,
    onClick,
    className = '',
    style,
    ref,
    children,
    ...layer
}) => {
    const around = useGroupDisabled();
    const [isDisabled, groupRef] = useDisabled(disabled);
    const setRoot = useCallback((node) => {
        groupRef(node);
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    }, [groupRef, ref]);

    return (
        <Field
            disabled={isDisabled}
            invalid={invalid}
            render={(
                <div
                    {...layer}
                    ref={setRoot}
                    className={`plus-field-stack${isDisabled ? ' plus-field-stack--disabled' : ''} ${className}`.trim()}
                    style={style}
                    onClick={onClick}
                    data-dirty={dirty ? '' : undefined}
                    data-touched={touched ? '' : undefined}
                />
            )}
        >
            <AroundFieldContext.Provider value={around}>
                <FieldsetDisabledProvider value={isDisabled}>{children}</FieldsetDisabledProvider>
            </AroundFieldContext.Provider>
        </Field>
    );
};

FieldFrame.propTypes = {
    disabled: PropTypes.bool,
    /** Reported by the host from its own tone; drawn as `data-invalid`. */
    invalid: PropTypes.bool,
    /** Reported by the host, when it tracks it; drawn as `data-dirty`. */
    dirty: PropTypes.bool,
    /** Reported by the host, when it tracks it; drawn as `data-touched`. */
    touched: PropTypes.bool,
    onClick: PropTypes.func,
    className: PropTypes.string,
    style: PropTypes.object,
    /** A host that reads `useDisabled` itself passes the ref it returns. */
    ref: PropTypes.func,
    children: PropTypes.node,
};

export default FieldFrame;
