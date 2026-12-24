import React, { useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import {
    Timeline as SdkTimeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
} from '@ui-sdk/react/timeline';
import { useAgentLayer } from '../../../lib/agentLayer';
import { useFocusRecovery } from '@/lib/useFocusRecovery';
import Spinner from '../../progress-and-loading/Spinner';
import './Timeline.scss';

export const TIMELINE_STATUSES = ['complete', 'current', 'upcoming'];

/**
 * `Timeline` -- dated events in order, such as what happened with one student.
 */
function Timeline({
    items,
    label,
    feed = false,
    isLoading = false,
    loadingLabel = 'Loading older events',
    className,
    ...rest
}) {
    const listRef = useRef(null);
    useFocusRecovery(listRef, {
        items: '.plus-timeline__item',
        onto: (item) => item,
    });

    const events = useMemo(
        () =>
            items.map(({ id, title, date, dateTime, status }) => ({
                id,
                title,
                date,
                dateTime: dateTime ?? null,
                status: status ?? 'complete',
            })),
        [items],
    );

    const list = useAgentLayer(
        { name: 'timeline-events', state: { events, isLoading } },
        <SdkTimeline
            ref={listRef}
            className="plus-timeline__list"
            {...rest}
            aria-label={label}
            feed={feed}
            busy={isLoading}
        >
            {items.map((item) => {
                const hasDescription =
                    item.description != null &&
                    item.description !== false &&
                    item.description !== '';

                return (
                    <TimelineItem
                        key={item.id}
                        value={item.id}
                        status={item.status ?? 'complete'}
                        className="plus-timeline__item"
                    >
                        <TimelineMarker className="plus-timeline__marker" />
                        <TimelineConnector className="plus-timeline__connector" />
                        <div className="plus-timeline__content">
                            <TimelineTitle className="plus-timeline__title">
                                {item.title}
                            </TimelineTitle>
                            <TimelineTime
                                className="plus-timeline__time"
                                dateTime={item.dateTime}
                            >
                                {item.date}
                            </TimelineTime>
                            {hasDescription && (
                                <TimelineDescription className="plus-timeline__description">
                                    {item.description}
                                </TimelineDescription>
                            )}
                        </div>
                    </TimelineItem>
                );
            })}
        </SdkTimeline>,
    );

    return (
        <div className={className ? `plus-timeline ${className}` : 'plus-timeline'}>
            {list}
            {isLoading && (
                <div className="plus-timeline__loading" role="status">
                    <span aria-hidden="true" className="plus-timeline__spinner">
                        <Spinner size={16} label="" />
                    </span>
                    {loadingLabel}
                </div>
            )}
        </div>
    );
}

Timeline.propTypes = {
    /** Events to show, in the order given. */
    items: PropTypes.arrayOf(
        PropTypes.shape({
            /** Unique identifier for the event. */
            id: PropTypes.string.isRequired,
            /** What happened, in a few words. Names the event for screen readers and agents. */
            title: PropTypes.string.isRequired,
            /** Date text people read. */
            date: PropTypes.string.isRequired,
            /** Machine-readable date for the time element. */
            dateTime: PropTypes.string,
            /** Optional details below the date. */
            description: PropTypes.node,
            /** Whether the event has passed, is current, or is coming up. */
            status: PropTypes.oneOf(TIMELINE_STATUSES),
        }),
    ).isRequired,
    /** Accessible name for the list of events. */
    label: PropTypes.string.isRequired,
    /** Renders as a feed of articles with Page Up and Page Down navigation when true. */
    feed: PropTypes.bool,
    /** Shows the loading row below the list and marks a feed as busy. */
    isLoading: PropTypes.bool,
    /** Text shown beside the spinner while older events load. */
    loadingLabel: PropTypes.string,
    /** Additional CSS class for the outer wrapper. */
    className: PropTypes.string,
};

export default Timeline;
