import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce, isComposing } from '@ui-sdk/core';
import * as Sdk from '@ui-sdk/react/color-picker';
import {
    FieldBox,
    FieldCaption,
    FieldFrame,
    FieldLabel,
    fieldDescription,
} from '@/lib/field';
import { useDisabled } from '@/lib/disabled';
import useFieldId from '../useFieldId';
import { notSaved, savedLate, useAnswer } from '../_internal/useHeldValue';
import Button from '../../buttons/Button';
import Icon from '../../images-and-icons/Icon';
import Separator from '../../utilities/Separator';
import Popup from '../../containers/Popup';
import { useAgentLayer } from '../../../lib/agentLayer';
import { COLOR_PRESETS, colorName, isSolidColor, needsDarkCheck } from './colorPresets';
import './ColorPicker.scss';

/** What a picker shows before anyone has picked. */
const START_COLOR = '#000000';

// The colors the styles paint with: the one picked, and its hue at full strength.
const paint = (color, hue) => ({ '--picked-color': color, '--picked-hue': hue });

/**
 * Form field for choosing a single color from presets or custom controls.
 * ui-sdk manages dragging, keyboard steps, color parsing, and form submission.
 */
function ColorPicker({
    label,
    labelMarker,
    isLabelHidden = false,
    info,
    caption,
    invalid = false,
    errorMessage,
    disabled = false,
    id,
    name,
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
    presets = COLOR_PRESETS,
    open,
    defaultOpen = false,
    onOpenChange,
    className = '',
    style,
    testId,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    ...props
}) {
    const fieldId = useFieldId(id);
    const labelId = `${fieldId}-label`;
    const valueId = `${fieldId}-value`;

    const [isDisabled, groupRef] = useDisabled(disabled);

    const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
    const isOpen = open !== undefined ? open : uncontrolledOpen;

    const [isCustom, setIsCustom] = useState(false);
    const [rememberedValue, setRememberedValue] = useState(defaultValue === undefined ? START_COLOR : defaultValue);

    // `null` is an empty value, as it is in every field. A picker is always on some color, so it
    // shows the one it starts at, and a form gets nothing until a color is picked.
    const current = value === undefined ? rememberedValue : value;
    const isEmpty = current === null;
    const shown = current ?? START_COLOR;
    const listenFor = useAnswer(current);

    const tone = invalid ? 'invalid' : 'help';
    const message = invalid ? (errorMessage || caption) : caption;

    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: ariaDescribedBy,
    });

    const fieldLabelText = typeof label === 'string' && label
        ? label
        : (ariaLabel || null);

    // The press that may be a drag, and the last color it set that `onValueCommit` has not had.
    const pressed = useRef(null);
    const dragged = useRef(null);

    const handleValueChange = (next, details) => {
        if (details?.color && details.color.alpha < 1) {
            details.cancel?.();
            return;
        }
        onValueChange?.(next, details);
        if (details?.canceled) return;
        // Reset goes back to empty when that is where it started.
        setRememberedValue(details?.reason === 'reset' && defaultValue === null ? null : next);
        if (pressed.current) dragged.current = [next, details];
        // Focus stays where a color is typed or a preset is pressed. A drag says its color as it goes.
        if (details?.reason === 'input-commit' || details?.reason === 'item-press') {
            listenFor({
                isKept: (now) => now?.toLowerCase() === next.toLowerCase(),
                late: savedLate(next),
                refused: (now) => notSaved(next, now ? `${colorName(now, presets)}, ${now}` : ''),
            });
        }
    };

    const handleOpenChange = (next, details) => {
        onOpenChange?.(next, details);
        if (details?.canceled) return;
        if (next) {
            setIsCustom(false);
        }
        if (open === undefined) {
            setUncontrolledOpen(next);
        }
    };

    const handleValueCommit = (next, details) => {
        dragged.current = null;
        onValueCommit?.(next, details);
    };

    // ui-sdk ends a drag when the picker goes or is locked, and this picker stays while its popup closes:
    // without this the color would follow the pointer until it lifts. Ending it here keeps the last color
    // and reports it to `onValueCommit`, as letting go does. A key pressed during a drag in the area, as
    // Escape is, makes ui-sdk forget where the drag began, and then it reports nothing.
    useLayoutEffect(() => {
        if (isOpen || !pressed.current) return;
        const { pointerId, pointerType } = pressed.current;
        pressed.current = null;
        document.dispatchEvent(new PointerEvent('pointercancel', { pointerId, pointerType }));
        if (dragged.current) handleValueCommit(...dragged.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const focusThumb = useCallback((node) => {
        node?.focus({ preventScroll: true });
    }, []);

    const resolvedDefaultValue = value === undefined ? (defaultValue ?? START_COLOR) : undefined;

    const picker = useAgentLayer(
        {
            name: 'color-field',
            state: {
                field: fieldLabelText,
                value: shown,
                color: colorName(shown, presets),
                presets: presets.map((preset) => `${preset.label} ${preset.value}`),
                open: isOpen,
                disabled: isDisabled,
                invalid,
            },
        },
        <Sdk.ColorPicker
            id={`${fieldId}-group`}
            name={isEmpty ? undefined : name}
            value={value === undefined ? undefined : shown}
            defaultValue={resolvedDefaultValue}
            disabled={isDisabled}
            onValueChange={handleValueChange}
            onValueCommit={handleValueCommit}
            className="plus-color-picker__control"
            {...props}
            aria-labelledby={label ? labelId : undefined}
            aria-label={label ? undefined : ariaLabel}
        >
            {(state) => {
                const spokenName = colorName(state.value, presets);
                const [h = 0, s = 0, v = 0] = state.color?.coords ?? [];

                const pureHue = `hsl(${h} 100% 50%)`;

                const announceInvalidText = (text) => {
                    if (!isSolidColor(text)) {
                        announce(`${text ? `“${text}”` : 'Empty text'} is not a color. The color is still ${spokenName}, ${state.value}.`);
                    }
                };

                const fieldClassName = [
                    'plus-field',
                    'plus-field--default',
                    'plus-color-picker__field',
                    isOpen && 'plus-field--focus',
                    invalid && 'plus-field--invalid',
                    isDisabled && 'plus-field--disabled',
                ].filter(Boolean).join(' ');

                const field = (
                    <button
                        type="button"
                        id={fieldId}
                        disabled={isDisabled}
                        data-testid={testId}
                        aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
                        aria-label={label ? undefined : (ariaLabel ? `${ariaLabel}, ${spokenName} ${state.value}` : `${spokenName} ${state.value}`)}
                        aria-describedby={describedBy}
                        className={fieldClassName}
                        style={paint(state.value)}
                    >
                        <span className="plus-field__content plus-color-picker__value" id={valueId}>
                            <Sdk.ColorPickerSwatch
                                render={<span />}
                                className="plus-color-picker__chip"
                                aria-label={spokenName}
                            />
                            {' '}
                            <span className="plus-color-picker__hex">{state.value}</span>
                        </span>
                        <span className="plus-field__trailing">
                            {invalid && !isDisabled && (
                                <Icon
                                    name="circle-exclamation"
                                    iconStyle="solid"
                                    size={16}
                                    color="danger"
                                    className="plus-field__invalid-icon"
                                />
                            )}
                            <Icon name="chevron-down" size={12} />
                        </span>
                    </button>
                );

                const panel = (
                    <div
                        className="plus-color-picker__panel"
                        style={paint(state.value, pureHue)}
                        onPointerDownCapture={(event) => {
                            pressed.current = event;
                            dragged.current = null;
                        }}
                        onPointerUpCapture={() => { pressed.current = null; }}
                        onPointerCancelCapture={() => { pressed.current = null; }}
                    >
                        <Sdk.ColorPickerSwatches
                            aria-label="Preset colors"
                            className="plus-color-picker__presets"
                        >
                            {presets.map((preset) => (
                                <Sdk.ColorPickerSwatchItem
                                    key={preset.value}
                                    value={preset.value}
                                    aria-label={preset.label}
                                    style={paint(preset.value)}
                                    className={
                                        `plus-color-picker__preset${needsDarkCheck(preset.value) ? ' plus-color-picker__preset--light' : ''}`
                                    }
                                    data-color-mode="light"
                                >
                                    <Icon
                                        name="check"
                                        size={12}
                                        className="plus-color-picker__check"
                                    />
                                </Sdk.ColorPickerSwatchItem>
                            ))}
                        </Sdk.ColorPickerSwatches>

                        {!isCustom ? (
                            <Button
                                appearance="subtle"
                                iconBefore="sliders"
                                className="plus-color-picker__custom"
                                onClick={() => setIsCustom(true)}
                            >
                                Custom color
                            </Button>
                        ) : (
                            <>
                                <Separator decorative />
                                <Sdk.ColorPickerArea
                                    className="plus-color-picker__area"
                                    data-color-mode="light"
                                >
                                    <Sdk.ColorPickerAreaThumb
                                        ref={focusThumb}
                                        className="plus-color-picker__thumb"
                                        aria-valuetext={`${spokenName}, saturation ${Math.round(s)}%, brightness ${Math.round(v)}%`}
                                    />
                                </Sdk.ColorPickerArea>
                                <Sdk.ColorPickerSlider
                                    channel="hue"
                                    className="plus-color-picker__hue"
                                    data-color-mode="light"
                                >
                                    <Sdk.ColorPickerSliderThumb
                                        className="plus-color-picker__thumb plus-color-picker__thumb--hue"
                                        aria-valuetext={`${spokenName}, hue ${Math.round(h)} degrees`}
                                        style={paint(pureHue)}
                                    />
                                </Sdk.ColorPickerSlider>
                                <FieldFrame>
                                    <FieldLabel htmlFor={`${fieldId}-hex`}>Hex</FieldLabel>
                                    <FieldBox
                                        spacing="compact"
                                        elemBefore={
                                            <span aria-hidden="true" className="plus-color-picker__chip" />
                                        }
                                    >
                                        <Sdk.ColorPickerInput
                                            id={`${fieldId}-hex`}
                                            className="plus-field__control plus-color-picker__hex"
                                            onKeyDownCapture={(event) => {
                                                if (event.key === 'Enter' && !isComposing(event)) announceInvalidText(event.currentTarget.value);
                                            }}
                                            onBlurCapture={(event) => {
                                                announceInvalidText(event.currentTarget.value);
                                            }}
                                        />
                                    </FieldBox>
                                </FieldFrame>
                            </>
                        )}
                    </div>
                );

                return (
                    <Popup
                        trigger={field}
                        label={fieldLabelText || undefined}
                        placement="bottom-start"
                        open={isOpen}
                        onOpenChange={handleOpenChange}
                        initialFocus={'[role="option"][tabindex="0"]'}
                        className="plus-color-picker__popup"
                    >
                        {panel}
                    </Popup>
                );
            }}
        </Sdk.ColorPicker>,
    );

    return (
        <FieldFrame
            ref={groupRef}
            disabled={isDisabled}
            invalid={invalid}
            className={`plus-color-picker ${className}`.trim()}
            style={style}
        >
            <FieldLabel
                id={labelId}
                htmlFor={fieldId}
                labelMarker={labelMarker}
                info={info}
                hidden={isLabelHidden}
            >
                {label}
            </FieldLabel>
            {picker}
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
}

ColorPicker.propTypes = {
    /** Visible label above the field. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Hides the label visually while keeping it in the DOM to name the field. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help shown under the field when no error message is active. */
    caption: PropTypes.node,
    /** Draws the error border, focus ring, and alert icon on the field. */
    invalid: PropTypes.bool,
    /** Error message shown under the field when `invalid` is true. */
    errorMessage: PropTypes.node,
    /** Disables the field and stops the popup from opening. */
    disabled: PropTypes.bool,
    /** Id of the field button, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key used when submitting the selected hex color. */
    name: PropTypes.string,
    /** Controlled hex color value. `null` shows black and submits nothing. */
    value: PropTypes.string,
    /** Starting hex color for an uncontrolled picker; defaults to `#000000`. `null` shows black and submits nothing until a color is picked. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` on every step of a drag, key press, or preset pick. */
    onValueChange: PropTypes.func,
    /** Called with `(value, details)` once a drag, key press, or typed color finishes. */
    onValueCommit: PropTypes.func,
    /** List of `{ value, label }` preset swatches shown at the top of the popup. */
    presets: PropTypes.arrayOf(
        PropTypes.shape({
            value: PropTypes.string.isRequired,
            label: PropTypes.string.isRequired,
        }),
    ),
    /** Controlled open state of the color popup. */
    open: PropTypes.bool,
    /** Starting open state for an uncontrolled popup. */
    defaultOpen: PropTypes.bool,
    /** Called with `(open, details)` when the popup opens or closes. */
    onOpenChange: PropTypes.func,
    /** Extra class on the outer field wrapper, beside `plus-color-picker`. */
    className: PropTypes.string,
    /** Inline style on the outer field wrapper. */
    style: PropTypes.object,
    /** Maps to `data-testid` on the field button. */
    testId: PropTypes.string,
    /** Accessible name for the field when no visible label is provided. */
    'aria-label': PropTypes.string,
    /** Extra element ids describing the field; the caption message id is appended. */
    'aria-describedby': PropTypes.string,
};

export default ColorPicker;
