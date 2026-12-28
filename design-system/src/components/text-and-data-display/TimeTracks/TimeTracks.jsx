import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { stackSpans } from '@ui-sdk/core';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';

import IconButton from '@/components/buttons/IconButton';
import Tooltip from '@/components/messaging/Tooltip';
import { useDisabled } from '@/lib/disabled';
import { useFocusRecovery } from '@/lib/useFocusRecovery';
import { describeBlock, freeStart, timeTracks } from './timeTracksBehavior';
import './TimeTracks.scss';

export const TIME_BLOCK_APPEARANCES = ['default', 'primary', 'success', 'warning', 'danger', 'information'];

/** One block: a button when a press selects it, else a group that takes focus when it has keys or a tooltip to show. */
const Block = ({ handle, block, trackLabel, format, isLocked, isSelectable, isSelected, isDragged }) => {
    const { api } = handle;
    const Tag = isSelectable ? 'button' : 'div';
    const element = usePart(handle, 'block', { value: block.id }, {
        className: clsx('plus-time-tracks__block', 'body-sm'),
        'data-appearance': block.appearance ?? 'default',
        'data-outlined': block.outlined ? '' : undefined,
        'data-selected': isSelected ? '' : undefined,
        'data-locked': isLocked ? '' : undefined,
        // A button is named by the words it shows, and its track after them; a group needs its name given.
        ...(isSelectable
            ? { type: 'button', 'aria-pressed': isSelected, onClick: (event) => api.select(block.id, event.nativeEvent) }
            : { role: 'group', tabIndex: isLocked && !block.tooltip ? undefined : 0, 'aria-label': describeBlock(block, trackLabel, format) }),
        render: <Tag />,
        children: (
            <>
                {!isLocked && <span className="plus-time-tracks__edge" data-span-edge="start" aria-hidden="true" />}
                <span className="plus-time-tracks__text" aria-hidden={isSelectable ? undefined : true}>
                    <span className="plus-time-tracks__label">{block.label}</span>
                    <span className="plus-time-tracks__range">
                        {' '}
                        <bdi>{`${format(block.start)} to ${format(block.end)}`}</bdi>
                    </span>
                </span>
                {isSelectable && <span className="visually-hidden">{`, ${trackLabel}`}</span>}
                {!isLocked && <span className="plus-time-tracks__edge" data-span-edge="end" aria-hidden="true" />}
            </>
        ),
    });
    // Shut while the block is dragged, so it doesn't sit where the block was.
    return block.tooltip ? <Tooltip text={block.tooltip} open={isDragged ? false : undefined}>{element}</Tooltip> : element;
};

/** One track: its blocks, each in its lane, and the hour lines behind them. */
const Track = ({ handle, track, blocks, ticks, share, now, format, isOff, isSelectable, selected, draggedId }) => {
    const laneCount = Math.max(1, ...[...stackSpans(blocks).values()].map((lane) => lane.lanes));
    return usePart(handle, 'track', { value: track.id }, {
        className: 'plus-time-tracks__track',
        role: 'group',
        'aria-label': track.label,
        style: { '--_lanes': laneCount },
        children: (
            <>
                {ticks.map((tick) => (
                    <span key={tick} className="plus-time-tracks__line" style={{ '--_at': share(tick) }} aria-hidden="true" />
                ))}
                {blocks.map((block) => (
                    <Block
                        key={block.id}
                        handle={handle}
                        block={block}
                        trackLabel={track.label}
                        format={format}
                        isLocked={isOff || Boolean(block.disabled)}
                        isSelectable={isSelectable}
                        isSelected={selected === block.id}
                        isDragged={draggedId === block.id}
                    />
                ))}
                {now != null && <span className="plus-time-tracks__now" style={{ '--_at': share(now) }} aria-hidden="true" />}
            </>
        ),
    });
};

/**
 * `TimeTracks` -- blocks with a start and an end on named tracks, such as a
 * day's sessions or the marked moments of a recording. People can draw, move,
 * resize and remove blocks unless it is `readOnly`.
 */
function TimeTracks({
    tracks,
    label,
    value,
    defaultValue,
    onValueChange,
    selected,
    defaultSelected,
    onSelectionChange,
    min,
    max,
    step = 1,
    minSize,
    maxSize,
    newSize,
    overlap = true,
    removable = true,
    createBlock,
    format = String,
    ticks = [],
    now,
    orientation = 'horizontal',
    spacing = 'default',
    disabled = false,
    readOnly = false,
    className,
    ...rest
}) {
    const rootRef = useRef(null);
    const [isOff, groupRef] = useDisabled(disabled);
    const trackLabel = (id) => tracks.find((track) => track.id === id)?.label ?? id;
    const handle = usePrimitive(timeTracks, {
        value,
        defaultValue,
        onValueChange,
        selected,
        defaultSelected,
        onSelectedChange: onSelectionChange,
        min,
        max,
        step,
        minSize,
        maxSize,
        newSize,
        overlap,
        removable,
        createBlock,
        orientation,
        disabled: isOff,
        readOnly,
        format,
        trackLabel,
    });
    const isFixed = isOff || readOnly;

    useFocusRecovery(rootRef, { items: '.plus-time-tracks__block', onto: (block) => block });

    // A block added from the keyboard takes focus once it is on screen.
    const [added, setAdded] = useState(null);
    useLayoutEffect(() => {
        if (!added) return;
        rootRef.current?.querySelector(`[data-span-id="${CSS.escape(added)}"]`)?.focus();
        setAdded(null);
    }, [added]);

    const share = (at) => `${((at - min) / (max - min || 1)) * 100}%`;
    const isSelectable = onSelectionChange !== undefined || selected !== undefined || defaultSelected !== undefined;

    return usePart(handle, 'root', {}, {
        ...rest,
        ref: (el) => {
            rootRef.current = el;
            groupRef(el);
        },
        className: clsx('plus-time-tracks', className),
        role: 'group',
        'aria-label': label,
        'data-orientation': orientation,
        'data-readonly': isFixed ? '' : undefined,
        'data-spacing': spacing,
        children: (state) => {
            const blocks = handle.api.spans.spans(state);
            return (
                <>
                    {ticks.length > 0 && (
                        <div className="plus-time-tracks__ticks body-sm" aria-hidden="true">
                            {ticks.map((tick) => (
                                <span key={tick} className="plus-time-tracks__tick" style={{ '--_at': share(tick) }}>
                                    <bdi>{format(tick)}</bdi>
                                </span>
                            ))}
                        </div>
                    )}
                    {tracks.map((track) => (
                        <div key={track.id} className="plus-time-tracks__row">
                            <span className="plus-time-tracks__name body-sm">
                                <span aria-hidden="true">{track.label}</span>
                                {createBlock && !readOnly && (
                                    <IconButton
                                        icon="plus"
                                        label={`Add to ${track.label}`}
                                        appearance="subtle"
                                        spacing="compact"
                                        disabled={isOff || freeStart(blocks, track.id, {
                                            min, max, overlap, size: newSize ?? Math.max(minSize ?? step, step),
                                        }) === null}
                                        onClick={(event) => {
                                            const block = handle.api.add(track.id, event.nativeEvent);
                                            if (block) setAdded(block.id);
                                        }}
                                    />
                                )}
                            </span>
                            <Track
                                handle={handle}
                                track={track}
                                blocks={blocks.filter((block) => block.track === track.id)}
                                format={format}
                                isOff={isFixed}
                                ticks={ticks}
                                share={share}
                                now={now}
                                isSelectable={isSelectable}
                                selected={state.selected}
                                draggedId={state.draft?.id}
                            />
                        </div>
                    ))}
                    {now != null && <span className="visually-hidden">{`Now: ${format(now)}`}</span>}
                </>
            );
        },
    });
}

TimeTracks.propTypes = {
    /** The rows blocks sit on, in order, such as days, rooms or layers. */
    tracks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
    })).isRequired,
    /** What the whole set is, such as "Sessions on Monday". */
    label: PropTypes.string.isRequired,
    /** The blocks: `{ id, track, start, end, label, appearance, outlined, disabled, tooltip }`. `start` and `end` are numbers in your own units. */
    value: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        track: PropTypes.string.isRequired,
        start: PropTypes.number.isRequired,
        end: PropTypes.number.isRequired,
        label: PropTypes.string.isRequired,
        appearance: PropTypes.oneOf(TIME_BLOCK_APPEARANCES),
        outlined: PropTypes.bool,
        disabled: PropTypes.bool,
        /** More about the block, shown on hover and focus. */
        tooltip: PropTypes.string,
    })),
    /** The blocks to start with, when the component holds them. */
    defaultValue: PropTypes.array,
    /** Called with the next blocks and `{ reason, id, action }`; `details.cancel()` refuses them. */
    onValueChange: PropTypes.func,
    /** The id of the selected block. */
    selected: PropTypes.string,
    /** The block selected at first, when the component holds the selection. */
    defaultSelected: PropTypes.string,
    /** Called with a pressed block's id. Passing it, or `selected`, makes blocks buttons. */
    onSelectionChange: PropTypes.func,
    /** Where every track starts. */
    min: PropTypes.number.isRequired,
    /** Where every track ends. */
    max: PropTypes.number.isRequired,
    /** What starts and ends snap to, and what an arrow key moves by. */
    step: PropTypes.number,
    /** The shortest a block can be. */
    minSize: PropTypes.number,
    /** The longest a block can be. */
    maxSize: PropTypes.number,
    /** How long a block is when a click or the Add button makes it. */
    newSize: PropTypes.number,
    /** Whether blocks on one track may overlap, side by side in lanes. */
    overlap: PropTypes.bool,
    /** Whether Delete removes the focused block. */
    removable: PropTypes.bool,
    /** Given `{ track, start, end }`, returns the new block (at least its `label`), or `null`. Without it, nothing can be added. */
    createBlock: PropTypes.func,
    /** A start or end as people read it, such as a clock time. */
    format: PropTypes.func,
    /** Where the axis is marked and labeled. */
    ticks: PropTypes.arrayOf(PropTypes.number),
    /** Marks this point on every track, such as the time now. */
    now: PropTypes.number,
    /** Which way time runs: across the page, or down it. */
    orientation: PropTypes.oneOf(['horizontal', 'vertical']),
    /** `compact` draws thin bars whose text is read and not shown. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Dims the whole set; nothing can be changed or selected. */
    disabled: PropTypes.bool,
    /** Blocks can be read and selected, not changed. */
    readOnly: PropTypes.bool,
    /** Extra class names for the outer element. */
    className: PropTypes.string,
};

export default TimeTracks;
