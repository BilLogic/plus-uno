import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    ButtonItem,
    DateTag,
    DropdownMenu,
    FilterButton,
    Icon,
    SectionMessage,
    Skeleton,
    Tag,
    Tile,
    Section,
} from '@/components';
import { useWindowNarrow } from '@/lib/pageWidth';

import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_TODO_KINDS,
} from './fixtures.js';
import { useSendOnce } from '../shared/useSendOnce.js';

export const PART_PATTERNS = ['Filtering', 'Common actions'];

const personOf = (item) => item.avatar?.name || (item.title?.includes(' · ') ? item.title.split(' · ')[0] : item.title) || '';
const sessionOf = (item) => (item.title?.includes(' · ') ? item.title.split(' · ').slice(1).join(' · ') : '');

/** What a row action does when it decides a request or messages tutors: an agent needs a person for these. */
const actionConfirm = (value, { avatar, tutorCount }) => {
    const whose = avatar?.name ? `${avatar.name}’s` : 'the';
    if (value === 'excuse') return `Excuses ${whose} call-off\nKeeps it off this term’s unexcused count`;
    if (value === 'unexcused') return `Marks ${whose} call-off Unexcused\nAdds 1 to this term’s unexcused count`;
    if (value === 'approve') return `Approves ${whose} weekly change\nOpens the seat to fill-ins`;
    if (value === 'decline') return `Declines ${whose} weekly change\nLeaves the schedule as it is`;
    if (value === 'remind-slack') return `Messages the tutors on Slack\nAsks ${tutorCount ? `all ${tutorCount}` : 'each one'} for the reflections they owe`;
    return undefined;
};

/**
 * To do section (Supervisor): the supervisor's list of decisions and jobs, each row ending in the action that settles it.
 * Kind filters the list and shows a count per kind in its menu.
 */
const ToDoSectionSupervisor = ({
    items = DEFAULT_SUPERVISOR_TODO_ITEMS,
    activeKind: activeKindProp,
    defaultKind = 'all',
    onKindChange,
    onAction,
    callOffsStatus: callOffsStatusProp,
    defaultCallOffsStatus = 'ready',
    onRetry,
    isLoading = false,
    isFilterOpen: isFilterOpenProp,
    defaultFilterOpen = false,
    onFilterOpenChange,
    moreNotice,
    seeAllLabel,
    onSeeAll,
}) => {
    const isNarrow = useWindowNarrow();
    const sendOnce = useSendOnce();
    const isControlled = activeKindProp !== undefined;
    const [internalKind, setInternalKind] = useState(defaultKind);
    const activeKind = isControlled ? activeKindProp : internalKind;

    const isCallOffsControlled = callOffsStatusProp !== undefined;
    const [internalCallOffsStatus, setInternalCallOffsStatus] = useState(defaultCallOffsStatus);
    const callOffsStatus = isCallOffsControlled ? callOffsStatusProp : internalCallOffsStatus;

    const filterMenuProps = isFilterOpenProp !== undefined
        ? { open: isFilterOpenProp, onOpenChange: onFilterOpenChange }
        : { defaultOpen: defaultFilterOpen, onOpenChange: onFilterOpenChange };

    const handleKindSelect = (kindId) => {
        if (!isControlled) {
            setInternalKind(kindId);
        }
        onKindChange?.(kindId);
    };

    const handleRetry = () => {
        if (!isCallOffsControlled) {
            setInternalCallOffsStatus('ready');
        }
        onRetry?.();
    };

    const visibleItems = callOffsStatus === 'failed'
        ? items.filter((item) => item.type !== 'Call-off' && !item.dependsOnCallOffs && !item.isCallOff)
        : items;

    const counts = {
        all: visibleItems.length,
        coaching: visibleItems.filter((i) => i.kind === 'coaching').length,
        training: visibleItems.filter((i) => i.kind === 'training').length,
        'session-management': visibleItems.filter((i) => i.kind === 'session-management').length,
        tutors: visibleItems.filter((i) => i.kind === 'tutors').length,
    };

    const filteredItems = activeKind === 'all'
        ? visibleItems
        : visibleItems.filter((i) => i.kind === activeKind);

    const activeKindOption = SUPERVISOR_TODO_KINDS.find((k) => k.id === activeKind);
    const activeKindLabel = activeKindOption ? activeKindOption.label : 'All';

    const renderLeading = (item) => {
        if (item.avatar) {
            return (
                <Avatar
                    initials={item.avatar.initials}
                    name={item.avatar.name}
                    size={32}
                />
            );
        }
        if (item.tile) {
            return (
                <Tile
                    size={32}
                    icon={item.tile.icon}
                    appearance="subtle"
                />
            );
        }
        return null;
    };

    const personCounts = items.reduce((acc, it) => {
        const p = personOf(it);
        if (p) acc[p] = (acc[p] || 0) + 1;
        return acc;
    }, {});

    const renderActions = (item) => {
        if (item.actions && item.actions.length > 0) {
            return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                    {item.actions.map((act) => {
                        const isExcuseAction = act.value === 'excuse' || act.value === 'unexcused' || act.label === 'Excuse' || act.label === 'Unexcused';
                        let actionAriaLabel;
                        if (isExcuseAction) {
                            const person = personOf(item);
                            const session = sessionOf(item);
                            const repeats = (personCounts[person] ?? 0) > 1;
                            if (person) {
                                actionAriaLabel = repeats && session ? `${act.label}: ${person}, ${session}` : `${act.label}: ${person}`;
                            }
                        }
                        // Menu waits on its drawn items.
                        return (
                            <Button
                                key={act.value}
                                appearance={act.appearance || 'default'}
                                aria-label={actionAriaLabel}
                                onClick={(event) => sendOnce(event, `${item.id}:${act.value}`, () => onAction?.(act.value, item))}
                                data-agent-confirm={actionConfirm(act.value, item)}
                            >
                                {act.label}
                            </Button>
                        );
                    })}
                </div>
            );
        }

        return null;
    };

    const sectionFilters = isLoading ? undefined : [
        {
            key: 'kind',
            label: 'Kind',
            text: activeKindLabel,
            isSelected: activeKind !== 'all',
            menu: (trigger) => (
                <DropdownMenu
                    {...filterMenuProps}
                    placement="bottom-start"
                    trigger={trigger}
                >
                    {SUPERVISOR_TODO_KINDS.map((kind) => (
                        <ButtonItem
                            key={kind.id}
                            isSelected={activeKind === kind.id}
                            onClick={() => handleKindSelect(kind.id)}
                            elemAfter={(
                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                    {counts[kind.id] ?? 0}
                                </span>
                            )}
                        >
                            {kind.label}
                        </ButtonItem>
                    ))}
                </DropdownMenu>
            ),
        },
    ];

    const sectionCount = activeKind !== 'all'
        ? `${filteredItems.length} of ${visibleItems.length} items`
        : undefined;

    return (
        <Section
            title="To do"
            filters={sectionFilters}
            count={sectionCount}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
                }}
            >
                {isLoading && (
                    <div
                        data-testid="todo-loading-filter-skeleton"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-md)',
                        }}
                    >
                        <Skeleton
                            shape="rect"
                            width="var(--width-1000)"
                            height="var(--control-md)"
                            radius="element-radius-md"
                        />
                        <Skeleton
                            shape="rect"
                            width="var(--width-500)"
                            height="var(--control-sm)"
                            radius="element-radius-full"
                        />
                    </div>
                )}

                {callOffsStatus === 'failed' && (
                    <SectionMessage
                        appearance="warning"
                        dismissible={false}
                        actions={[
                            {
                                text: 'Try again',
                                onClick: handleRetry,
                            },
                        ]}
                    >
                        Call-offs didn&apos;t load. Nothing was decided. Tutors still see their request as pending.
                    </SectionMessage>
                )}

                <div
                    data-testid="supervisor-todo-list"
                    role="list"
                    style={{
                        backgroundColor: 'var(--ds-surface-sunken)',
                        borderRadius: 'var(--radius-xl)',
                        paddingInline: 'var(--pad-x-lg)',
                        border: 'none',
                    }}
                >
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, idx) => (
                            <div
                                key={idx}
                                role="listitem"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: isNarrow ? 'wrap' : undefined,
                                    paddingBlock: 'var(--pad-y-md)',
                                    borderBlockEnd: idx < 4 ? 'var(--border-width-default) solid var(--ds-border)' : 'none',
                                    gap: 'var(--inline-md)',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', ...(isNarrow ? { flex: '1 1 0', minInlineSize: 'min(100%, var(--width-1000))' } : { flex: '1 1 auto' }) }}>
                                    <Skeleton shape="circle" width="var(--control-md)" height="var(--control-md)" />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: '1 1 auto', minInlineSize: isNarrow ? 0 : undefined }}>
                                        <Skeleton shape="text" width="var(--width-1400)" height="var(--control-sm)" />
                                        <Skeleton shape="text" width="var(--width-2500)" height="var(--control-sm)" />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)', marginInlineStart: 'auto' }}>
                                    <Skeleton shape="rect" width="var(--width-500)" height="var(--control-sm)" />
                                    <Skeleton shape="rect" width="var(--width-500)" height="var(--control-md)" />
                                </div>
                            </div>
                        ))
                    ) : (
                        filteredItems.map((item, index) => {
                            const isLast = index === filteredItems.length - 1;
                            return (
                                <div
                                    key={item.id}
                                    role="listitem"
                                    data-testid={`supervisor-todo-row-${item.id}`}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        flexWrap: 'wrap',
                                        gap: 'var(--inline-md)',
                                        paddingBlock: 'var(--pad-y-md)',
                                        borderBlockEnd: isLast ? 'none' : 'var(--border-width-default) solid var(--ds-border)',
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--inline-md)',
                                            // With no room left for the text, the due date and the actions wrap under it.
                                            minInlineSize: 'min(100%, var(--width-1000))',
                                            flex: '1 1 0',
                                        }}
                                    >
                                        <div style={{ flexShrink: 0 }}>
                                            {renderLeading(item)}
                                        </div>
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 'var(--stack-sm)',
                                                minInlineSize: 0,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 'var(--inline-sm)',
                                                    flexWrap: 'wrap',
                                                }}
                                            >
                                                <Tag color="gray">{item.type}</Tag>
                                                <span
                                                    style={{
                                                        font: 'var(--body-default)',
                                                        fontWeight: 'var(--type-weight-medium)',
                                                        color: 'var(--ds-text)',
                                                    }}
                                                >
                                                    {item.title}
                                                </span>
                                            </div>
                                            <p
                                                style={{
                                                    margin: 0,
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                }}
                                            >
                                                {item.detail}
                                            </p>
                                        </div>
                                    </div>

                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--inline-sm)',
                                            flexWrap: 'wrap',
                                            justifyContent: 'flex-end',
                                            flex: '0 0 auto',
                                            maxInlineSize: '100%',
                                            marginInlineStart: 'auto',
                                        }}
                                    >
                                        {item.due && (
                                            <DateTag appearance={item.dueAppearance || 'neutral'}>
                                                {item.due}
                                            </DateTag>
                                        )}
                                        {renderActions(item)}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {(moreNotice || seeAllLabel) && !isLoading && (
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-sm)',
                            font: 'var(--body-sm)',
                            color: 'var(--ds-text-subtle)',
                        }}
                    >
                        {moreNotice && <span>{moreNotice}</span>}
                        {seeAllLabel && (
                            <Button
                                appearance="link"
                                onClick={onSeeAll}
                            >
                                {seeAllLabel}
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </Section>
    );
};

ToDoSectionSupervisor.propTypes = {
    /** The list of to do items. */
    items: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            kind: PropTypes.string.isRequired,
            type: PropTypes.string.isRequired,
            title: PropTypes.string.isRequired,
            detail: PropTypes.string.isRequired,
            due: PropTypes.string,
            dueAppearance: PropTypes.string,
            avatar: PropTypes.shape({
                initials: PropTypes.string,
                name: PropTypes.string,
            }),
            tile: PropTypes.shape({
                icon: PropTypes.string,
            }),
            actions: PropTypes.arrayOf(
                PropTypes.shape({
                    label: PropTypes.string.isRequired,
                    value: PropTypes.string.isRequired,
                    appearance: PropTypes.string,
                }),
            ),
            /** How many tutors a reminder goes to. */
            tutorCount: PropTypes.number,
            dependsOnCallOffs: PropTypes.bool,
            isCallOff: PropTypes.bool,
        }),
    ),
    /** Controlled active filter kind. */
    activeKind: PropTypes.string,
    /** Uncontrolled default filter kind. */
    defaultKind: PropTypes.string,
    /** Called when the kind filter changes. */
    onKindChange: PropTypes.func,
    /** Called when an item action is clicked: (actionValue, item). */
    onAction: PropTypes.func,
    /** Call-offs status: 'ready' | 'failed'. */
    callOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    /** Default call-offs status for uncontrolled usage. */
    defaultCallOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    /** Retry handler when call-offs failed to load. */
    onRetry: PropTypes.func,
    /** Whether the list is loading (renders skeleton). */
    isLoading: PropTypes.bool,
    /** Controlled state for kind filter menu open. */
    isFilterOpen: PropTypes.bool,
    /** Default state for kind filter menu open. */
    defaultFilterOpen: PropTypes.bool,
    /** Called when filter menu open state changes. */
    onFilterOpenChange: PropTypes.func,
    /** Text shown when additional items exist beyond the visible list. */
    moreNotice: PropTypes.string,
    /** Label for the see-all link. */
    seeAllLabel: PropTypes.string,
    /** Callback when see-all link is clicked. */
    onSeeAll: PropTypes.func,
};

export default ToDoSectionSupervisor;
