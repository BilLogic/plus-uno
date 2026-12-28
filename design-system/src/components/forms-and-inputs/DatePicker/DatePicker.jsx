import { isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { isComposing } from '@ui-sdk/core';
import { DatePicker as SdkDatePicker, createDatePickerController } from '@ui-sdk/react/date-picker';
import { Radio as SdkRadio, RadioGroup as SdkRadioGroup } from '@ui-sdk/react/radio';
import Popup from '@/components/containers/Popup/Popup';
import { FieldBox } from '@/lib/field';
import { renderTrigger, changeDetails } from '@/lib/overlay';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import Calendar, { CALENDAR_OPTIONS, PickerCalendar } from '../_internal/Calendar';
import { useDisabled } from '@/lib/disabled';
import AnchoredListboxSurface from '../_internal/AnchoredListboxSurface';
import useHeldValue, { notSaved, savedLate, useAnswer } from '../_internal/useHeldValue';
import useFormReset from '../_internal/useFormReset';
import OptionRow from '@/lib/menu/OptionRow';
import clearLabel from '../_internal/clearLabel';
import { formatDisplay, parseDate, readTyped, toIso } from '../_internal/dates';
import { Button } from '../../buttons/Button/Button';
import { FilterButton } from '../../buttons/FilterButton/FilterButton';
import { IconButton } from '../../buttons/IconButton/IconButton';
import Icon from '../../images-and-icons/Icon';
import '../_internal/Listbox.scss';
import '@/lib/menu/OptionRow.scss';
import './DatePicker.scss';

/** Joins a range's two ends in the field: "10/19/2026 – 10/23/2026". */
const RANGE_JOIN = ' – ';

/** Shifts a local date by `days`. */
const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Built-in range presets for the preset popup. */
const DEFAULT_PRESETS = [
    { id: 'all-time', label: 'All time', value: [null, null] },
    { id: 'today', label: 'Today', range: (ref) => [ref, ref] },
    { id: 'last-7-days', label: 'Last 7 days', range: (ref) => [addDays(ref, -6), ref] },
    { id: 'last-30-days', label: 'Last 30 days', range: (ref) => [addDays(ref, -29), ref] },
];

/** A pair of ISO days; either end may be null. */
const toPair = (value) => {
    const [start, end] = Array.isArray(value) ? value : [value, null];
    return [toIso(start), toIso(end)];
};
const EMPTY = [null, null];
const samePair = ([a, b], [c, d]) => a === c && b === d;

/** Why ui-sdk is asked to clear when only a first day picked alone should go. */
const DROP_FIRST_DAY = 'reset';

/** The value a `value` prop stands for: an ISO day or null, or a range's two ends. */
const fromValue = (value, range) => (range ? toPair(value) : toIso(Array.isArray(value) ? value[0] : value));

/** The text a value shows in the field. */
const display = (picked) => {
    if (!Array.isArray(picked)) return formatDisplay(picked);
    return picked.some(Boolean) ? picked.map(formatDisplay).join(RANGE_JOIN).trim() : '';
};

/** A typed range's one or two dates. With slashes any dash joins them; without, a hyphen may be part of a date. */
const splitRange = (text) => text.split(text.includes('/') ? /\s*[–—-]\s*/ : /\s*[–—]\s*|\s+-\s+/);

/**
 * DatePicker — a date field that opens a month calendar (Figma `DatePicker`).
 *
 * Built from the shared parts: the field is `FieldBox` with the calendar icon in
 * Trailing, and the calendar is the shared month grid on the `_Listbox`
 * surface, which DateTimePicker opens too. ui-sdk's date picker holds the value,
 * the bounds and the month.
 *
 * - **Typing:** the field takes a date with its full year, month first:
 *   10/21/2026, 10-21-2026, 10212026, 2026-10-21, Oct 21, 2026 or
 *   October 21, 2026 (and, with
 *   `range`, two dates joined by a dash), and shows MM/DD/YYYY. It is checked
 *   when you press Enter or leave the field: a real day inside
 *   `minDate`…`maxDate` is picked, anything else is kept as typed and marked
 *   invalid, and `onValueChange` is not called.
 * - **Form value:** the field shows the text as typed, but `name` belongs to a
 *   hidden input holding the picked day as ISO `YYYY-MM-DD` (`start/end` with
 *   `range`), empty until a day is accepted.
 * - **Range:** the first click sets the first day, the second the last; a click
 *   before the first day ends the range with the two days in order. `onValueChange`
 *   receives `[start, end]` once both are picked; Escape drops a lone first day.
 * - **Clearing:** when a value or typed text is in a live field, a subtle
 *   `xmark` icon button (`tabIndex={-1}`) sits before the calendar icon and a
 *   subtle "Clear" button (in the tab order) sits in the calendar footer. Both
 *   empty the field, call `onValueChange` with `''` (or `[null, null]` with `range`)
 *   when a pick was set, and keep focus in the input.
 * - **Popup:** opens 4px (`--stack-sm`) below the field, left-aligned
 *   (or as `calendarAlign` asks), and flips above with the same gap when there
 *   is no room below.
 *
 * - **Agents:** the field, or the filter trigger, is one entry under its own
 *   name, whose value is ISO. An agent sets, clears and opens it, and is refused
 *   while the person is typing a date. The presets popup's draft is the person's.
 *   While the field shows one end of a range, or text that is no date, the agent
 *   gets the field's Clear button instead.
 *
 * Props it does not name (`aria-label`, `aria-labelledby`, `aria-describedby`,
 * `data-*`) go to the input, which is the control a screen reader lands on.
 * `label` does not name the plain field: it is the filter trigger's text and
 * turns DatePicker into the filter popup. Name a plain field with `aria-label`,
 * or a visible label tied to it with `htmlFor` and the field's `id`. A filter takes only the `data-*`
 * ones, on its trigger.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const DatePicker = ({
id,
name,
placeholder,
value,
defaultValue,
range = false,
presets = false,
label,
trigger,
placement = 'bottom-start',
today: todayProp,
lookBack,
spacing = 'default',
disabled: disabledProp = false,
readOnly = false,
invalid: invalidProp = false,
isValid = false,
minDate,
maxDate,
calendarAlign = 'left',
container,
onValueChange,
onFocus,
onBlur,
className = '',
style,
...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const autoId = useId();
    const fieldId = id || name || `plus-date-picker-${autoId.replace(/:/g, '')}`;
    const popupId = `${fieldId}-calendar`;

    const hasPresets = Boolean(presets);
    const isFilterMode = Boolean(label || trigger);
    const effectiveRange = range || hasPresets || isFilterMode;
    const shouldLookBack = lookBack !== undefined ? lookBack : (hasPresets || isFilterMode);

    const today = toIso(todayProp) ?? toIso(new Date());
    const min = toIso(minDate);
    const max = maxDate !== undefined ? toIso(maxDate) : (shouldLookBack ? today : null);
    const allowed = (iso) => Boolean(iso) && !(min && iso < min) && !(max && iso > max);
    const allowedPair = ([start, end]) => allowed(start) && allowed(end) && start <= end;

    const presetList = Array.isArray(presets) ? presets : (hasPresets || isFilterMode ? DEFAULT_PRESETS : []);
    const rows = presetList.map((preset) => {
        const days = toPair((typeof preset.range === 'function' ? preset.range(parseDate(today)) : preset.value) ?? EMPTY);
        return { key: preset.id ?? preset.label, label: preset.label, days, disabled: days.some(Boolean) && !allowedPair(days) };
    });
    /** The preset a range is, if it is one that can be picked. */
    const presetOf = (days) => rows.find((row) => !row.disabled && samePair(row.days, days))?.key ?? null;

    const interactive = !disabled && !readOnly;

    const [picked, keep] = useHeldValue(
        value === undefined ? undefined : fromValue(value, effectiveRange),
        fromValue(defaultValue, effectiveRange),
    );
    // What a person typed that is not picked yet: `{ text, invalid }`, or null.
    const [typed, setTyped] = useState(null);
    const text = typed?.text ?? display(picked);
    const listenFor = useAnswer(display(picked));
    const hasPicked = Array.isArray(picked) ? picked.some(Boolean) : Boolean(picked);
    const [open, setOpen] = useState(false);

    // With presets, a range waits here for Apply: its days, its preset and the month on show.
    const draftOf = (days) => ({ days, preset: presetOf(days), month: (days[0] || days[1] || today).slice(0, 7) });
    const [draft, setDraft] = useState(() => (rows.length ? draftOf(picked) : null));
    // Its calendar keeps a half-picked range of its own; a new key drops it when
    // the draft is replaced from outside the calendar.
    const [calendarKey, setCalendarKey] = useState(0);
    const replaceDraft = (next) => {
        setCalendarKey((key) => key + 1);
        setDraft((current) => ({ ...current, ...next }));
    };

    // Clear and an agent change the value at once, with the popup still open. Its draft then follows what
    // the page holds, which may be the old days or a late answer, until the person picks something else.
    const followed = useRef(null);
    const followValue = (days, next = draftOf(days)) => {
        followed.current = days;
        replaceDraft(next);
    };
    const cleared = { days: EMPTY, preset: null };
    useEffect(() => {
        if (!followed.current || !open || draft.days !== followed.current) followed.current = null;
        else if (!samePair(draft.days, picked)) followValue(...(picked.some(Boolean) ? [picked] : [EMPTY, cleared]));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, draft, picked]);

    const fieldRef = useRef(null);
    const setField = useCallback((node) => {
        fieldRef.current = node;
        groupRef(node);
    }, [groupRef]);
    const inputRef = useRef(null);
    const [picker] = useState(createDatePickerController);
    // A form's Reset: the field goes back to where it started, and what was typed goes.
    useFormReset(() => inputRef.current ?? fieldRef.current, () => {
        keep(fromValue(defaultValue, effectiveRange));
        setTyped(null);
    });
    // Whether ui-sdk has reported a person's pick since the calendar opened.
    const changed = useRef(false);

    // A new value answers the text in the field, unless the person is still typing it: a page may answer late.
    useEffect(() => {
        setTyped((current) => (current && !current.invalid && document.activeElement === inputRef.current ? current : null));
    }, [picked]);

    const isOpen = interactive && open;
    // A first day picked alone goes with the calendar. Clearing drops it whatever
    // the range is, one outside the bounds too; the range stays, see `onValueChange`.
    useEffect(() => {
        picker.clear({ reason: DROP_FIRST_DAY });
    }, [isOpen, picker]);

    // The open calendar turns to the date the field holds, whether the page, a
    // person or an agent set it.
    useLayoutEffect(() => {
        const day = Array.isArray(picked) ? picked[0] || picked[1] : picked;
        if (!isOpen || !day) return;
        const month = day.slice(0, 7);
        picker.setMonth(month);
        setDraft((current) => current && { ...current, month });
    }, [picked, isOpen, picker]);

    const close = useCallback(() => setOpen(false), []);

    const openCalendar = () => {
        if (!interactive || open) return;
        if (rows.length) setDraft(draftOf(picked));
        changed.current = false;
        setOpen(true);
    };

    /** Tells the caller of a pick and records it. False when nothing was recorded, the caller's refusal included. */
    const commit = (next, details) => {
        if (!interactive) return false;
        setTyped(null);
        const out = Array.isArray(next) ? [...next] : next ?? '';
        onValueChange?.(out, details);
        if (details.canceled) return false;
        keep(next);
        return true;
    };

    /** Reads the typed text: picks a valid date, marks anything else invalid. */
    const commitText = () => {
        if (!interactive || text === display(picked)) return;
        /** Hands a typed value to the page. */
        const take = (next) => {
            const wanted = display(next);
            commit(next, changeDetails('input-change'));
            listenFor({ isKept: (now) => now === wanted, late: savedLate(wanted), refused: (now) => notSaved(wanted, now) });
        };
        if (!text.trim()) {
            take(effectiveRange ? EMPTY : null);
            return;
        }
        if (!effectiveRange) {
            const day = readTyped(text);
            if (allowed(day)) take(day); else setTyped({ text, invalid: true });
            return;
        }
        const [first, second = ''] = splitRange(text);
        const start = readTyped(first);
        const end = readTyped(second);
        const ok = second.trim() ? allowedPair([start, end]) : allowed(start);
        if (ok) take([start, end]); else setTyped({ text, invalid: true });
    };

    const clear = () => {
        if (!interactive) return;
        // ui-sdk reports a value it holds; a lone first or last day is held only here.
        if (picker.clear()) return;
        if (hasPicked) commit(effectiveRange ? EMPTY : null, changeDetails('clear-press')); else setTyped(null);
    };

    // What ui-sdk holds: a range only once it has both ends.
    const held = effectiveRange && !picked.every(Boolean) ? null : picked;
    // The field shows something ui-sdk doesn't hold: one end of a range, or text
    // that is no date. ui-sdk would tell an agent it is already clear, so the
    // agent gets the field's own Clear button instead, once the person is done typing.
    const leftOver = interactive && !held && Boolean(text);
    const pickerHidden = leftOver ? '' : props['data-agent-hidden'];
    const clearMarks = {
        'data-agent-hidden': leftOver && (typed?.invalid ?? true) ? props['data-agent-hidden'] : '',
        'data-agent-confirm': props['data-agent-confirm'],
    };

    /**
     * ui-sdk's date picker: the value an agent reads and sets by the field's name,
     * and the calendar's days, bounds and month. The text, the popup's focus and
     * the draft that waits for Apply are PLUS's.
     */
    const pickerProps = {
        ...CALENDAR_OPTIONS,
        mode: effectiveRange ? 'range' : 'single',
        value: held,
        onValueChange: (next, details) => {
            if (details.reason === DROP_FIRST_DAY) {
                details.cancel();
                return;
            }
            // An agent waits while the person is still typing a date.
            if (details.source === 'agent' && document.activeElement === inputRef.current && text !== display(picked)) {
                details.cancel();
                return;
            }
            changed.current = details.source !== 'agent';
            const taken = effectiveRange ? next ?? EMPTY : next;
            if (!commit(taken, details)) return;
            // A pick closes the calendar, an agent's too. The presets popup stays, on the dates it set.
            if (rows.length) followValue(taken);
            else if (details.source === 'agent') setOpen(false);
        },
        onMonthChange: (month, { source }) => {
            if (rows.length && source === 'agent') setDraft((current) => ({ ...current, month }));
        },
        open: isOpen,
        onOpenChange: (next, { reason }) => {
            if (next) {
                openCalendar();
                return;
            }
            // Pressing the day already picked is a pick too, which ui-sdk leaves unsaid.
            if (reason === 'item-press' && !changed.current) commit(picked, changeDetails('item-press'));
            setOpen(false);
        },
        min: min ?? undefined,
        max: max ?? undefined,
        today,
        disabled,
        readOnly,
        controller: picker,
    };

    const handleKeyDown = (event) => {
        if (isComposing(event)) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            commitText();
            setOpen(false);
        } else if (event.key === 'Escape') {
            if (open) event.preventDefault();
            setOpen(false);
        } else if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            openCalendar();
        }
    };

    // Leaving the field reads what was typed.
    const handleBlur = (event) => {
        commitText();
        onBlur?.(event);
    };

    // The field keeps the typed text; a form submits the accepted day as ISO.
    const formValue = Array.isArray(picked)
        ? (hasPicked ? picked.map((day) => day ?? '').join('/') : '')
        : (picked ?? '');

    const invalid = invalidProp || Boolean(typed?.invalid);
    const hasValue = hasPicked || Boolean(text);
    const clearName = clearLabel(props['aria-label'], effectiveRange ? 'dates' : 'date');

    const selectPreset = (row) => {
        if (!interactive || !row || row.disabled) return;
        const [start, end] = row.days;
        replaceDraft({ days: row.days, preset: row.key, month: (end || start || today).slice(0, 7) });
    };

    const presetPopup = () => {
        const canApply = interactive && (allowedPair(draft.days)
            // "All time" empties a filter that has days.
            || (hasPicked && rows.some((row) => row.key === draft.preset && !row.days.some(Boolean))));
        return (
            <div className="plus-date-range-popup__layout">
                <SdkRadioGroup
                    className="plus-date-range-popup__presets"
                    aria-label="Date range presets"
                    value={draft.preset}
                    disabled={disabled}
                    readOnly={readOnly}
                    onValueChange={(key) => selectPreset(rows.find((row) => row.key === key))}
                >
                    {rows.map((row) => {
                        const isSelected = draft.preset === row.key;
                        return (
                            <SdkRadio
                                key={row.key}
                                value={row.key}
                                disabled={disabled || row.disabled}
                                className={[
                                    'plus-option-row',
                                    'plus-date-range-popup__preset',
                                    isSelected && 'is-selected',
                                    row.disabled && 'is-disabled',
                                ].filter(Boolean).join(' ')}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter' && !row.disabled && interactive) {
                                        event.preventDefault();
                                        selectPreset(row);
                                    }
                                }}
                            >
                                <span className="plus-option-row-content">
                                    <span className="plus-option-row-label">{row.label}</span>
                                </span>
                                <OptionRow.Trailing selected={isSelected} />
                            </SdkRadio>
                        );
                    })}
                </SdkRadioGroup>
                <div className="plus-date-range-popup__divider" aria-hidden="true" />
                <div className="plus-date-range-popup__calendar">
                    <Calendar
                        key={calendarKey}
                        size={24}
                        aria-label={props['aria-label'] || label || 'Choose dates'}
                        mode="range"
                        today={today}
                        min={min ?? undefined}
                        max={max ?? undefined}
                        month={draft.month}
                        onMonthChange={(month) => setDraft((current) => ({ ...current, month }))}
                        value={draft.days.every(Boolean) ? draft.days : null}
                        onAnchorChange={(start) => {
                            if (start) setDraft((current) => ({ ...current, days: EMPTY, preset: null }));
                        }}
                        onValueChange={(days) => setDraft((current) => ({ ...current, days, preset: presetOf(days) }))}
                    />
                    <div className="plus-date-range-popup__footer">
                        <Button
                            appearance="subtle"
                            spacing="compact"
                            onClick={() => {
                                if (commit(EMPTY, changeDetails('clear-press'))) followValue(EMPTY, cleared);
                            }}
                        >
                            Clear
                        </Button>
                        <Button
                            appearance="primary"
                            spacing="compact"
                            disabled={!canApply}
                            onClick={() => {
                                if (commit(draft.days, changeDetails('apply-press'))) setOpen(false);
                            }}
                        >
                            Apply
                        </Button>
                    </div>
                </div>
            </div>
        );
    };

    if (isFilterMode) {
        const applied = rows.find((row) => samePair(row.days, picked))?.label;
        const summaryText = applied ?? (picked.every(Boolean) ? display(picked) : 'All time');

        let triggerNode;
        if (typeof trigger === 'function') {
            triggerNode = trigger({ open: isOpen, value: picked.map(parseDate), summary: summaryText });
        } else if (trigger) {
            triggerNode = trigger;
        } else {
            triggerNode = (
                <FilterButton
                    text={label ? `${label}: ${summaryText}` : summaryText}
                    appearance="subtle"
                    spacing={spacing}
                    disabled={disabled}
                    className="plus-date-picker__filter-trigger"
                />
            );
        }

        // The trigger is the picker here, so `data-*` props land on it.
        const marks = Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith('data-')));

        return (
            <Popup
                data-agent-hidden=""
                trigger={isValidElement(triggerNode)
                    ? <SdkDatePicker {...pickerProps} {...marks} data-agent-hidden={pickerHidden} render={renderTrigger(triggerNode)}>{null}</SdkDatePicker>
                    : triggerNode}
                label={label || 'Choose dates'}
                placement={placement}
                open={open}
                onOpenChange={(next) => (next ? openCalendar() : setOpen(false))}
                container={container}
                id={popupId}
                className={['plus-date-range-popup', className].filter(Boolean).join(' ')}
                // A pointer open leaves focus on the trigger, so no focus ring is drawn on a
                // preset; a keyboard open moves focus in, where the ring is the cue.
                initialFocus={(openType) => openType === 'keyboard'}
            >
                {presetPopup()}
            </Popup>
        );
    }

    // ui-sdk's root is the input, so its name and its `data-agent-*` marks are the picker's.
    // The page's props go on it here: ui-sdk's root keeps some for itself, `required` and `form` among them.
    const field = ({ children: _none, ...root }) => (
        <>
            <FieldBox
                ref={setField}
                spacing={spacing}
                disabled={disabled}
                readOnly={readOnly}
                invalid={invalid}
                invalidIcon
                valid={isValid}
                className={['plus-date-picker', isOpen && 'plus-date-picker--open', className].filter(Boolean).join(' ')}
                style={style}
                // A read-only value cannot be changed, so the trailing controls are not drawn.
                elemAfter={readOnly ? null : (
                    <>
                        {hasValue && !disabled && (
                            <IconButton
                                icon="xmark"
                                label={clearName}
                                appearance="subtle"
                                spacing={spacing}
                                tabIndex={-1}
                                className="plus-field-clear"
                                {...clearMarks}
                                onMouseDown={pressKeepsFocus}
                                onClick={() => {
                                    clear();
                                    inputRef.current?.focus();
                                }}
                            />
                        )}
                        <span
                            className="plus-date-picker__icon"
                            aria-hidden="true"
                            onMouseDown={(event) => {
                                if (!interactive) return;
                                event.preventDefault();
                                inputRef.current?.focus();
                                if (isOpen) setOpen(false); else openCalendar();
                            }}
                        >
                            <Icon name="calendar-day" />
                        </span>
                    </>
                )}
            >
                {/* Not ui-sdk's `DatePickerInput`: that takes one date per input, and reads a half-typed year. */}
                <input
                    {...root}
                    {...props}
                    ref={root.ref}
                    data-agent-hidden={pickerHidden}
                    type="text"
                    id={fieldId}
                    className="plus-field__control plus-date-picker__input"
                    role="combobox"
                    autoComplete="off"
                    aria-haspopup="dialog"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? popupId : undefined}
                    aria-invalid={invalid || undefined}
                    placeholder={placeholder ?? (effectiveRange ? `MM/DD/YYYY${RANGE_JOIN}MM/DD/YYYY` : 'MM/DD/YYYY')}
                    value={text}
                    disabled={disabled}
                    readOnly={readOnly}
                    aria-readonly={readOnly || undefined}
                    onClick={openCalendar}
                    onChange={(event) => {
                        if (interactive) setTyped({ text: event.target.value, invalid: false });
                    }}
                    onKeyDown={handleKeyDown}
                    onFocus={onFocus}
                    onBlur={handleBlur}
                />
                {name && <input type="hidden" name={name} value={formValue} disabled={disabled} />}
            </FieldBox>
            {/* Not ui-sdk's `DatePickerContent`: that moves focus into the days, away from a person typing. */}
            <AnchoredListboxSurface
                open={open}
                disabled={!interactive}
                anchorRef={fieldRef}
                align={calendarAlign}
                onClose={close}
                controlRef={inputRef}
                preserveFieldFocus
                hugContent
                id={popupId}
                role="dialog"
                aria-label={effectiveRange ? 'Choose dates' : 'Choose a date'}
                className={rows.length ? 'plus-date-popup plus-date-range-popup' : 'plus-date-popup'}
                // The preset popup holds a draft, which is the person's: an agent sets the dates on the field.
                // The plain one holds the picker's own days, so hiding it would hide the field.
                data-agent-hidden={rows.length ? '' : pickerHidden}
            >
                {rows.length ? presetPopup() : (
                    <>
                        <PickerCalendar size={24} />
                        {hasValue && (
                            <div className="plus-listbox-footer">
                                <div className="plus-listbox-footer-actions">
                                    <Button
                                        appearance="subtle"
                                        spacing="compact"
                                        {...clearMarks}
                                        onClick={() => {
                                            clear();
                                            setOpen(false);
                                        }}
                                    >
                                        Clear
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </AnchoredListboxSurface>
        </>
    );

    return <SdkDatePicker {...pickerProps} ref={inputRef} render={field} />;
};

DatePicker.propTypes = {
    /** Id of the input. Falls back to `name`, then to a generated id. */
    id: PropTypes.string,
    /** Form key. A hidden input under it submits the picked day as ISO `YYYY-MM-DD` (`start/end` with `range`), whatever text the field shows. */
    name: PropTypes.string,
    /** Defaults to MM/DD/YYYY, or two of them for a range. */
    placeholder: PropTypes.string,
    /** ISO `YYYY-MM-DD`; with `range`, `[start, end]`, either end may be null. The field shows this value, whatever was typed or picked: set it in `onValueChange`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    /** Initial value when uncontrolled. */
    defaultValue: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    /** Pick a first and a last day. */
    range: PropTypes.bool,
    /** Show preset ranges (`All time`, `Today`, `Last 7 days`, `Last 30 days`) beside the range calendar with Clear and Apply actions. */
    presets: PropTypes.oneOfType([
        PropTypes.bool,
        PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string,
            label: PropTypes.string.isRequired,
            value: PropTypes.arrayOf(PropTypes.string),
            range: PropTypes.func,
        })),
    ]),
    /** Filter trigger label (such as `"Created"`). When set, opens the preset range popup from a `FilterButton`. It does not name a plain field: use `aria-label`, or a visible label with `htmlFor`. */
    label: PropTypes.string,
    /** Custom trigger element or `({ open, value, summary }) => node` for the filter popup. */
    trigger: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
    /** Popup placement relative to a filter trigger. */
    placement: PropTypes.oneOf(['bottom-start', 'bottom-end']),
    /** The day that counts as today, for presets and `lookBack`. The calendar marks it, and Tab lands on it in the days until a day is picked. Defaults to the computer's own date. */
    today: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** Disable days after `today`. Defaults to true when `presets` or a filter `label` is set. */
    lookBack: PropTypes.bool,
    /** `default` is 40 (32 on a filter trigger); `compact` is 32 (24 on a filter trigger). Only the field changes: the popup is the same at either size. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Disables the input and the calendar. */
    disabled: PropTypes.bool,
    /** Shows the date without letting the user change it or open the calendar. */
    readOnly: PropTypes.bool,
    /** Draws the field invalid; a typed date outside the allowed span does too. */
    invalid: PropTypes.bool,
    /** Draws the field valid, as a form does once a date is accepted. */
    isValid: PropTypes.bool,
    /** The earliest day that can be picked or typed. */
    minDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** The latest day that can be picked or typed. */
    maxDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** Which edge of the field the calendar lines up with. */
    calendarAlign: PropTypes.oneOf(['left', 'center', 'right']),
    /** Where a filter popup portals to; defaults to the page overlay layer. */
    container: PropTypes.object,
    /** `(iso)`, or `([start, end])` with `range`; '' or nulls when cleared. */
    onValueChange: PropTypes.func,
    /** Called with the focus event when the input gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the input loses focus, after any typed text has been checked. */
    onBlur: PropTypes.func,
    /** Extra class on the field frame, beside `plus-date-picker`. */
    className: PropTypes.string,
    /** Inline style on the field frame. */
    style: PropTypes.object,
};

export default DatePicker;
