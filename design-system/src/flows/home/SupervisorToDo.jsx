import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    ButtonItem,
    DateTag,
    DropdownMenu,
    FilterButton,
    Heading,
    Icon,
    IconButton,
    SectionMessage,
    Skeleton,
    SplitButton,
    Tag,
    Tile,
} from '@/components';
import { Section } from '@/templates';

import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_TODO_KINDS,
} from './fixtures.js';

export const PART_PATTERNS = ['Filtering', 'Common actions'];

/**
 * Supervisor To do: the supervisor's list of decisions and jobs, each row ending in the action that settles it.
 * Kind filters the list and shows a count per kind in its menu.
 */
const SupervisorToDo = ({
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
}) => {
    const isControlled = activeKindProp !== undefined;
    const [internalKind, setInternalKind] = useState(defaultKind);
    const activeKind = isControlled ? activeKindProp : internalKind;

    const isCallOffsControlled = callOffsStatusProp !== undefined;
    const [internalCallOffsStatus, setInternalCallOffsStatus] = useState(defaultCallOffsStatus);
    const callOffsStatus = isCallOffsControlled ? callOffsStatusProp : internalCallOffsStatus;

    const filterMenuProps = isFilterOpenProp !== undefined
        ? { isOpen: isFilterOpenProp, onOpenChange: onFilterOpenChange }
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

    const counts = {
        all: items.length,
        coaching: items.filter((i) => i.kind === 'coaching').length,
        training: items.filter((i) => i.kind === 'training').length,
        'session-management': items.filter((i) => i.kind === 'session-management').length,
        tutors: items.filter((i) => i.kind === 'tutors').length,
    };

    const visibleItems = callOffsStatus === 'failed'
        ? items.filter((i) => !i.isCallOff)
        : items;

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

    const renderActions = (item) => {
        if (item.isSplit) {
            return (
                <SplitButton>
                    <Button
                        appearance="default"
                        onClick={() => onAction?.(item.splitAction.value, item)}
                    >
                        {item.splitAction.label}
                    </Button>
                    <DropdownMenu
                        trigger={(
                            <IconButton
                                icon={<Icon name="angle-down" size={12} />}
                                label="More reminder options"
                                appearance="default"
                            />
                        )}
                    >
                        <ButtonItem onClick={() => onAction?.('remind-email', item)}>
                            Remind by email
                        </ButtonItem>
                    </DropdownMenu>
                </SplitButton>
            );
        }

        if (item.actions && item.actions.length > 0) {
            return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                    {item.actions.map((act) => (
                        <Button
                            key={act.value}
                            appearance={act.appearance || 'default'}
                            onClick={() => onAction?.(act.value, item)}
                        >
                            {act.label}
                        </Button>
                    ))}
                </div>
            );
        }

        return null;
    };

    return (
        <Section
            header={(
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 'var(--inline-md)',
                        inlineSize: '100%',
                    }}
                >
                    <Heading as="h2">To do</Heading>
                    {!isLoading && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            {activeKind !== 'all' && (
                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                    {`${filteredItems.length} of ${items.length} items`}
                                </span>
                            )}
                            <DropdownMenu
                                {...filterMenuProps}
                                placement="bottom-start"
                                trigger={(
                                    <FilterButton
                                        label="Kind"
                                        text={activeKindLabel}
                                        aria-label={`Kind: ${activeKindLabel}`}
                                    />
                                )}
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
                        </div>
                    )}
                </div>
            )}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
                }}
            >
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
                        border: 'var(--border-width-default) solid var(--ds-border)',
                    }}
                >
                    {isLoading ? (
                        Array.from({ length: 4 }).map((_, idx) => (
                            <div
                                key={idx}
                                role="listitem"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    paddingBlock: 'var(--pad-y-md)',
                                    borderBlockEnd: idx < 3 ? 'var(--border-width-default) solid var(--ds-border)' : 'none',
                                    gap: 'var(--inline-md)',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flex: '1 1 auto' }}>
                                    <Skeleton shape="circle" width="var(--control-md)" height="var(--control-md)" />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: '1 1 auto' }}>
                                        <Skeleton shape="text" width="var(--width-1400)" height="var(--control-sm)" />
                                        <Skeleton shape="text" width="var(--width-2500)" height="var(--control-sm)" />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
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
                                            minInlineSize: 0,
                                            flex: '1 1 auto',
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
                                                <Tag text={item.type} />
                                                <span
                                                    style={{
                                                        font: 'var(--body-default)',
                                                        fontWeight: 'var(--type-weight-semibold)',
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
                                            flexShrink: 0,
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
            </div>
        </Section>
    );
};

SupervisorToDo.propTypes = {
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
            isSplit: PropTypes.bool,
            splitAction: PropTypes.shape({
                label: PropTypes.string,
                value: PropTypes.string,
            }),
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
};

export default SupervisorToDo;
