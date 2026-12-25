import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import {
    Stepper,
    StepperItem,
    StepperList,
    StepperTrigger,
} from '@ui-sdk/react/stepper';
import Icon from '../../images-and-icons/Icon';
import './ProgressTracker.scss';

export const PROGRESS_TRACKER_SPACINGS = ['default', 'compact', 'spacious'];
export const PROGRESS_TRACKER_ORIENTATIONS = ['horizontal', 'vertical'];
export const PROGRESS_TRACKER_STATUSES = ['disabled', 'unvisited', 'current', 'visited', 'visited-current'];

/**
 * @param {string} status
 * @returns {React.ReactNode}
 */
const markerFor = (status) => {
    if (status === 'visited' || status === 'visited-current') {
        return (
            <Icon
                name="circle-check"
                label="Completed"
                className="plus-progress-tracker__icon plus-progress-tracker__icon--visited"
            />
        );
    }
    return <span className="plus-progress-tracker__dot" aria-hidden="true" />;
};

const isCurrentStep = ({ status }) => status === 'current' || status === 'visited-current';

/**
 * The steps of a journey, each done, current or upcoming.
 *
 * When `onValueChange` is given or any non-`disabled`, non-current item has
 * `href` or `onClick`, every step renders inside a roving-focus trigger so
 * one Tab stop enters the tracker and arrow keys move between steps; steps
 * that cannot open stay focusable with `aria-disabled="true"`. Otherwise
 * every step renders as plain text with no Tab stop. `status` alone drives
 * how a step looks. Every done step's check is named "Completed". A
 * `visited-current` step is done and the one in view, as when a finished task
 * is reviewed: the check on the selected ground, announced as completed and
 * as the current step.
 *
 * @param {object} props
 * @param {{ id: string, label: string, status: 'disabled'|'unvisited'|'current'|'visited'|'visited-current', href?: string, onClick?: (event?: Event) => void }[]} props.items
 * @param {'default'|'compact'|'spacious'} [props.spacing='default']
 * @param {'horizontal'|'vertical'} [props.orientation='horizontal']
 * @param {string} [props.label='Progress tracker'] - Accessible name for the step list.
 * @param {(id: string, details: object) => void} [props.onValueChange] - Called when a reachable step is opened.
 */
const ProgressTracker = ({
    items,
    spacing = 'default',
    orientation = 'horizontal',
    label = 'Progress tracker',
    onValueChange,
}) => {
    const linkRefs = useRef(new Map());
    const followingLink = useRef(false);

    const currentId = items.find(isCurrentStep)?.id ?? null;

    const itemCanOpen = (item) => item.status !== 'disabled' && !isCurrentStep(item)
        && Boolean(item.href || item.onClick || onValueChange);

    const interactive = Boolean(onValueChange) || items.some(itemCanOpen);

    const handleValueChange = (id, details) => {
        const item = items.find((entry) => entry.id === id);
        if (!item) {
            return;
        }
        if (followingLink.current) {
            return;
        }
        // An agent's change has no event, so nothing has followed the link yet.
        if (item.href && !details.event) {
            followingLink.current = true;
            try {
                linkRefs.current.get(id)?.click();
            } finally {
                followingLink.current = false;
            }
        }
        item.onClick?.(details.event);
        onValueChange?.(id, details);
    };

    const setLinkRef = (triggerRef, id) => (node) => {
        if (typeof triggerRef === 'function') {
            triggerRef(node);
        } else if (triggerRef) {
            triggerRef.current = node;
        }
        if (node) {
            linkRefs.current.set(id, node);
        } else {
            linkRefs.current.delete(id);
        }
    };

    return (
        <Stepper
            linear={false}
            orientation={orientation}
            value={currentId}
            onValueChange={handleValueChange}
            aria-label={label}
            className={[
                'plus-progress-tracker',
                `plus-progress-tracker--${spacing}`,
                `plus-progress-tracker--${orientation}`,
            ].join(' ')}
            // ui-sdk names the root a group; the tracker stays a navigation landmark.
            render={(props) => {
                const rest = { ...props };
                delete rest.role;
                return <nav {...rest} />;
            }}
        >
            <StepperList className="plus-progress-tracker__list">
                {items.map((item) => {
                    const isCurrent = isCurrentStep(item);
                    const canOpen = itemCanOpen(item);
                    const completed = item.status === 'visited' || item.status === 'visited-current';
                    const className = [
                        'plus-progress-tracker__item',
                        `plus-progress-tracker__item--${item.status}`,
                        canOpen ? 'plus-progress-tracker__item--reachable' : '',
                    ].filter(Boolean).join(' ');
                    const content = (
                        <>
                            {markerFor(item.status)}
                            {/* Keeps "Completed" and the label apart in a step's accessible name. */}
                            {' '}
                            <span className="plus-progress-tracker__label">{item.label}</span>
                        </>
                    );

                    return (
                        <StepperItem
                            key={item.id}
                            value={item.id}
                            disabled={!canOpen && !isCurrent}
                            completed={completed}
                            className="plus-progress-tracker__item-wrap"
                        >
                            {/* With no current step ui-sdk marks the first one, so `aria-current` comes from `status`. */}
                            {interactive ? (
                                <StepperTrigger
                                    className={className}
                                    render={(triggerProps) => {
                                        if (canOpen && item.href) {
                                            const linkProps = { ...triggerProps };
                                            delete linkProps.type;
                                            const handleKeyDown = (event) => {
                                                if (event.key === ' ' || event.key === 'Spacebar') {
                                                    event.preventDefault();
                                                    if (!event.repeat) {
                                                        event.currentTarget.click();
                                                    }
                                                }
                                                triggerProps.onKeyDown?.(event);
                                            };
                                            return (
                                                <a
                                                    {...linkProps}
                                                    ref={setLinkRef(triggerProps.ref, item.id)}
                                                    href={item.href}
                                                    aria-current={isCurrent ? 'step' : undefined}
                                                    onKeyDown={handleKeyDown}
                                                >
                                                    {content}
                                                </a>
                                            );
                                        }
                                        return (
                                            <button
                                                {...triggerProps}
                                                aria-current={isCurrent ? 'step' : undefined}
                                            >
                                                {content}
                                            </button>
                                        );
                                    }}
                                />
                            ) : (
                                <span
                                    className={className}
                                    aria-current={isCurrent ? 'step' : undefined}
                                    aria-disabled={item.status === 'disabled' ? 'true' : undefined}
                                >
                                    {content}
                                </span>
                            )}
                        </StepperItem>
                    );
                })}
            </StepperList>
        </Stepper>
    );
};

ProgressTracker.propTypes = {
    items: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            label: PropTypes.string.isRequired,
            status: PropTypes.oneOf(PROGRESS_TRACKER_STATUSES).isRequired,
            href: PropTypes.string,
            onClick: PropTypes.func,
        }),
    ).isRequired,
    spacing: PropTypes.oneOf(PROGRESS_TRACKER_SPACINGS),
    orientation: PropTypes.oneOf(PROGRESS_TRACKER_ORIENTATIONS),
    label: PropTypes.string,
    /** Called with `(id, details)` when a reachable step is opened. */
    onValueChange: PropTypes.func,
};

export default ProgressTracker;
