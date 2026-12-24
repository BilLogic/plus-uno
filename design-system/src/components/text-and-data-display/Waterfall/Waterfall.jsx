import React, { useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import {
    Waterfall as SdkWaterfall,
    WaterfallAxis,
    WaterfallBar,
    WaterfallColumnHeader,
    WaterfallHeaderRow,
    WaterfallIndicator,
    WaterfallRow,
    WaterfallRowHeader,
    WaterfallTick,
    visibleWaterfallRows,
} from '@ui-sdk/react/waterfall';
import { AgentLabel, useAgentLayer } from '@/lib/agentLayer';
import { unlessDisabled, useDisabled } from '@/lib/disabled';
import { AnimatePresence, HeightSurface } from '@/lib/heightMotion';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
import OptionRow from '@/lib/menu/OptionRow';
import Icon from '../../images-and-icons/Icon';
import Spinner from '../../progress-and-loading/Spinner';
import EmptyState from '../../messaging/EmptyState';
import VisuallyHidden from '../../utilities/VisuallyHidden';
import './Waterfall.scss';

export const WATERFALL_STATUSES = ['complete', 'running', 'failed'];

const UNITS = [
    { ms: 1, short: 'ms', long: 'millisecond' },
    { ms: 1000, short: 's', long: 'second' },
    { ms: 60000, short: 'min', long: 'minute' },
];

// Find the latest end time across all nested steps without spreading arrays.
const latestEnd = (items) => {
    let max = 0;
    const stack = [...items];
    while (stack.length > 0) {
        const item = stack.pop();
        const start = Math.max(0, Number(item.start) || 0);
        const duration = item.duration == null ? 0 : Math.max(0, Number(item.duration) || 0);
        const end = start + duration;
        if (end > max) max = end;
        if (item.children?.length) {
            for (let i = 0; i < item.children.length; i += 1) {
                stack.push(item.children[i]);
            }
        }
    }
    return max;
};

// Choose the largest unit whose base is at most the trace end.
const unitFor = (end) => {
    for (let i = UNITS.length - 1; i >= 0; i -= 1) {
        if (end >= UNITS[i].ms) return i;
    }
    return 0;
};

// Build clean axis ticks from 0 to a rounded end in one shared unit.
const axis = (end) => {
    const unitIndex = unitFor(end);
    const unit = UNITS[unitIndex];
    const span = end > 0 ? end / unit.ms : 1;
    const target = span / 4;
    const power = 10 ** Math.floor(Math.log10(target));
    const candidates = [1, 2, 5, 10];
    let step = candidates[candidates.length - 1] * power;
    for (let i = 0; i < candidates.length; i += 1) {
        const candidate = candidates[i] * power;
        if (candidate >= target) {
            step = candidate;
            break;
        }
    }
    const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    const count = Math.ceil(span / step - 1e-9);
    const last = Number((count * step).toFixed(decimals));
    const ticks = [];
    for (let i = 0; i <= count; i += 1) {
        const value = Number((i * step).toFixed(decimals));
        ticks.push({
            time: Math.round(value * unit.ms * 1e6) / 1e6,
            text: `${value.toLocaleString('en-US', { maximumFractionDigits: decimals })} ${unit.short}`,
        });
    }
    return {
        unitIndex,
        end: Math.round(last * unit.ms * 1e6) / 1e6,
        ticks,
    };
};

// Format a duration in the trace unit, stepping down for very short non-zero times.
const timeText = (ms, unitIndex, long = false) => {
    if (ms <= 0) {
        const unit = UNITS[unitIndex];
        return `0 ${long ? `${unit.long}s` : unit.short}`;
    }
    let index = unitIndex;
    while (index > 0 && ms < UNITS[index].ms / 10) {
        index -= 1;
    }
    const unit = UNITS[index];
    const value = ms / unit.ms;
    let formatted;
    if (index === 0) {
        formatted = value < 10
            ? Number(value.toFixed(1)).toLocaleString('en-US', { maximumFractionDigits: 1 })
            : Math.round(value).toLocaleString('en-US');
    } else {
        formatted = Number(value.toFixed(1)).toLocaleString('en-US', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
        });
    }
    if (!long) {
        return `${formatted} ${unit.short}`;
    }
    const unitWord = formatted === '1' ? unit.long : `${unit.long}s`;
    return `${formatted} ${unitWord}`;
};

const formatBarLabel = (step, unitIndex) => {
    const startText = timeText(step.start, unitIndex, true);
    const durationText = timeText(step.duration, unitIndex, true);
    if (step.status === 'failed') {
        return `Failed. Starts at ${startText}, lasts ${durationText}`;
    }
    if (step.status === 'running') {
        return `Running. Started at ${startText}, ${durationText} so far`;
    }
    return `Starts at ${startText}, lasts ${durationText}`;
};

const toSteps = (items, traceEnd) => items.map((item) => {
    const start = Math.max(0, Number(item.start) || 0);
    const status = item.status ?? 'complete';
    const duration = status === 'running' && item.duration == null
        ? Math.max(0, traceEnd - start)
        : Math.max(0, Number(item.duration) || 0);
    const node = {
        value: item.value,
        label: item.label,
        start,
        duration,
        status,
    };
    if (Array.isArray(item.children) && item.children.length > 0) {
        node.children = toSteps(item.children, traceEnd);
    }
    return node;
});

const flattenAgentSteps = (steps, parent = null, result = []) => {
    for (let i = 0; i < steps.length; i += 1) {
        const step = steps[i];
        const hasSteps = Boolean(step.children?.length);
        result.push({
            value: step.value,
            label: step.label,
            parent,
            start: step.start,
            duration: step.duration,
            status: step.status,
            hasSteps,
        });
        if (hasSteps) {
            flattenAgentSteps(step.children, step.value, result);
        }
    }
    return result;
};

const DEFAULT_EMPTY_STATE = <EmptyState spacing="compact" header="No steps yet" />;

const WaterfallTrace = ({
    steps,
    label,
    value,
    defaultValue,
    onValueChange,
    expanded,
    onExpandedChange,
    isLoading,
    controller,
    ...props
}) => {
    const { unitIndex, end, ticks } = useMemo(() => axis(latestEnd(steps)), [steps]);
    const parentMap = useMemo(() => {
        const map = new Map();
        const walk = (list, parentVal = null) => {
            list.forEach((step) => {
                if (parentVal != null) map.set(step.value, parentVal);
                if (step.children?.length) walk(step.children, step.value);
            });
        };
        walk(steps);
        return map;
    }, [steps]);

    // A leaving row keeps the props it had, so ask a ref whether its step is still in the trace.
    const stepsRef = useRef(steps);
    stepsRef.current = steps;
    const has = (list, value) => list.some((step) => step.value === value || has(step.children ?? [], value));

    const shownRow = (node) => (node.matches('[role="row"]') ? node : node.querySelector('[role="row"]'));
    const staying = (node, step) => {
        for (let next = node[step]; next; next = next[step]) {
            if (!next.inert && shownRow(next)) return shownRow(next);
        }
        return null;
    };

    // A closed group hands focus to its parent's row. A removed step hands it to the one after, else before.
    const findRecoveryTarget = (value, parentValue, el) => {
        if (has(stepsRef.current, value)) {
            for (let current = parentValue; current; current = parentMap.get(current)) {
                const row = el.parentElement.querySelector(`[role="row"][data-value="${CSS.escape(current)}"]`);
                if (row && !row.closest('[inert]')) return row;
            }
        }
        return staying(el, 'nextElementSibling') ?? staying(el, 'previousElementSibling');
    };

    return (
        <SdkWaterfall
            className="plus-waterfall__grid"
            aria-label={label}
            items={steps}
            range={[0, end]}
            value={value}
            defaultValue={defaultValue}
            onValueChange={onValueChange}
            expanded={expanded}
            onExpandedChange={onExpandedChange}
            controller={controller}
            aria-busy={isLoading || undefined}
            {...props}
        >
            <WaterfallHeaderRow className="plus-waterfall__header">
                <WaterfallColumnHeader>Step</WaterfallColumnHeader>
                <WaterfallColumnHeader>
                    <VisuallyHidden>Time</VisuallyHidden>
                    <WaterfallAxis className="plus-waterfall__axis">
                        {() => ticks.map((tick) => (
                            <WaterfallTick
                                key={tick.time}
                                time={tick.time}
                                className="plus-waterfall__tick"
                            >
                                {tick.text}
                            </WaterfallTick>
                        ))}
                    </WaterfallAxis>
                </WaterfallColumnHeader>
            </WaterfallHeaderRow>
            <AnimatePresence initial={false}>
                {visibleWaterfallRows(steps, expanded).map(({ item, level, parent }) => {
                    const failed = item.status === 'failed';
                    const running = item.status === 'running';
                    return (
                        <HeightSurface
                            key={item.value}
                            role="presentation"
                            onExitFocus={(el) => findRecoveryTarget(item.value, parent, el)}
                        >
                            <WaterfallRow
                                value={item.value}
                                data-value={item.value}
                                className="plus-waterfall__row"
                                data-status={item.status}
                            >
                                <ClippedTooltip text={item.label}>
                                    {({ measureRef }) => (
                                        <WaterfallRowHeader className="plus-waterfall__name">
                                            <OptionRow.Indent level={level - 1} />
                                            {item.children ? (
                                                <WaterfallIndicator
                                                    render={(p, state) => (
                                                        <OptionRow.Toggle
                                                            {...p}
                                                            state={state.expanded ? 'expanded' : 'collapsed'}
                                                        />
                                                    )}
                                                />
                                            ) : (
                                                <OptionRow.Toggle state="leaf" />
                                            )}
                                            <span ref={measureRef} className="plus-waterfall__label">
                                                {item.label}
                                            </span>
                                            {failed && (
                                                <Icon
                                                    name="circle-exclamation"
                                                    size={12}
                                                    className="plus-waterfall__failed"
                                                />
                                            )}
                                        </WaterfallRowHeader>
                                    )}
                                </ClippedTooltip>
                                {/* An empty label gives way to the cell's own text, in full words. */}
                                <WaterfallBar className="plus-waterfall__cell" aria-label="">
                                    <VisuallyHidden>{formatBarLabel(item, unitIndex)}</VisuallyHidden>
                                    <span className="plus-waterfall__track" aria-hidden="true">
                                        <span className="plus-waterfall__bar" />
                                        <span className="plus-waterfall__time">
                                            {running ? 'Running' : timeText(item.duration, unitIndex, false)}
                                        </span>
                                    </span>
                                </WaterfallBar>
                            </WaterfallRow>
                        </HeightSurface>
                    );
                })}
            </AnimatePresence>
        </SdkWaterfall>
    );
};

/**
 * Waterfall: shows the steps of one run as bars on a shared time axis.
 *
 * Steps can nest into groups, run at the same time, and mark running or failed
 * states with one roving keyboard Tab stop.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const Waterfall = ({
    items,
    label,
    value,
    defaultValue,
    onValueChange,
    expanded,
    defaultExpanded = [],
    onExpandedChange,
    isLoading = false,
    loadingLabel = 'Loading steps',
    emptyState = DEFAULT_EMPTY_STATE,
    controller,
    className = '',
    ref,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled();
    const steps = useMemo(() => toSteps(items, latestEnd(items)), [items]);
    const [uncontrolledExpanded, setUncontrolledExpanded] = useState(defaultExpanded);
    const isExpandedControlled = expanded !== undefined;
    const currentExpanded = isExpandedControlled ? expanded : uncontrolledExpanded;

    const handleExpandedChange = (next, details) => {
        onExpandedChange?.(next, details);
        if (!isExpandedControlled && !details.canceled) {
            setUncontrolledExpanded(next);
        }
    };

    const agentSteps = useMemo(() => flattenAgentSteps(steps), [steps]);

    // On the outer element, so an agent also reads a trace that is loading or empty.
    return useAgentLayer(
        { name: 'waterfall-steps', state: { trace: label, steps: agentSteps, isLoading } },
        <div ref={groupRef} className={clsx('plus-waterfall', className)}>
            {/* The trace's name, hidden: an agent lists the steps by it, and the trace already says it to a screen reader. */}
            {label && <AgentLabel render={<span hidden>{label}</span>} />}
            {steps.length > 0 ? (
                <WaterfallTrace
                    steps={steps}
                    label={label}
                    value={value}
                    defaultValue={defaultValue}
                    onValueChange={unlessDisabled(disabled, onValueChange)}
                    expanded={currentExpanded}
                    onExpandedChange={unlessDisabled(disabled, handleExpandedChange)}
                    isLoading={isLoading}
                    controller={controller}
                    ref={ref}
                    {...props}
                />
            ) : (!isLoading && emptyState)}
            {isLoading && (
                <div className="plus-waterfall__loading" role="status">
                    <span aria-hidden="true" className="plus-waterfall__spinner">
                        <Spinner size={16} label="" />
                    </span>
                    {loadingLabel}
                </div>
            )}
        </div>,
    );
};

const stepShape = PropTypes.shape({
    /** Unique identifier for the step. */
    value: PropTypes.string.isRequired,
    /** Step name shown in the left column and read by assistive technology. */
    label: PropTypes.string.isRequired,
    /** Start time in milliseconds from the start of the run. */
    start: PropTypes.number.isRequired,
    /** Length of the step in milliseconds; may be omitted while running. */
    duration: PropTypes.number,
    /** Step outcome or progress state. */
    status: PropTypes.oneOf(WATERFALL_STATUSES),
    /** Nested child steps shown when this group is open. */
    children: PropTypes.array,
});

Waterfall.propTypes = {
    /** Steps shown in the trace, nested inside `children` when grouped. */
    items: PropTypes.arrayOf(stepShape).isRequired,
    /** Accessible name for the trace (`aria-label`). */
    label: PropTypes.string.isRequired,
    /** Controlled selected step value. */
    value: PropTypes.string,
    /** Initial selected step value when uncontrolled. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` when the chosen step changes. */
    onValueChange: PropTypes.func,
    /** Controlled array of open group step values. */
    expanded: PropTypes.arrayOf(PropTypes.string),
    /** Initial array of open group step values when uncontrolled. */
    defaultExpanded: PropTypes.arrayOf(PropTypes.string),
    /** Called with `(expanded, details)` when groups open or close. */
    onExpandedChange: PropTypes.func,
    /** Shows a loading status indicator below any steps already shown. */
    isLoading: PropTypes.bool,
    /** Status text shown while steps are loading. */
    loadingLabel: PropTypes.string,
    /** Content shown when there are no steps and nothing is loading. */
    emptyState: PropTypes.node,
    /** Imperative controller created with `createWaterfallController()`. */
    controller: PropTypes.object,
    /** Additional class name on the outer waterfall container. */
    className: PropTypes.string,
    /** Ref forwarded to the underlying treegrid element when steps are present. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
};

export default Waterfall;
