import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, Icon, LinkButton, ProgressRing, Skeleton, Tabs, Tile } from '@/components';
import { Section } from '@/templates';
import { DEFAULT_TODO_ITEMS } from './fixtures.js';

export const PART_PATTERNS = ['Navigation'];

/**
 * Resolves the Font Awesome Free icon for a To Do item based on kind and source.
 */
const resolveItemIcon = (item) => {
    if (item.kind === 'reflection') return 'file-lines';
    if (item.icon) return item.icon;
    if (item.detail?.includes('AI coach')) return 'wand-magic-sparkles';
    if (item.detail?.includes('research team')) return 'flask';
    if (item.detail?.includes('Sam R.') || item.detail?.includes('From ')) return 'user';
    return 'book-open';
};

/**
 * To do section: the tutor To do list: open items first, then items done this week with a check.
 */
const ToDoSection = ({
    items = DEFAULT_TODO_ITEMS,
    activeFilter: activeFilterProp,
    defaultFilter = 'all',
    onFilterChange,
    onAction,
    onWriteReflection,
    onStartLesson,
    onClaimCertificate,
    isReflectionsOwed = false,
    moreCount = 0,
    onSeeAllSessions,
    status = 'ready',
    hasTabs = true,
}) => {
    // Hooks first: no early return before hooks
    const isControlled = activeFilterProp !== undefined;
    const [internalFilter, setInternalFilter] = useState(defaultFilter);
    const activeFilter = isControlled ? activeFilterProp : internalFilter;

    const handleFilterSelect = (key) => {
        if (!isControlled) {
            setInternalFilter(key);
        }
        onFilterChange?.(key);
    };

    if (status === 'loading') {
        return (
            <Section title="To do">
                <div
                    data-testid="home-todo-list"
                    aria-busy="true"
                    style={{
                        backgroundColor: 'var(--ds-surface-sunken)',
                        borderRadius: 'var(--radius-xl)',
                        padding: 'var(--pad-y-md) var(--pad-x-md)',
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    {[0, 1, 2].map((i) => (
                        <React.Fragment key={i}>
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 'var(--inline-md)',
                                    paddingBlock: 'var(--pad-y-sm)',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                    <Skeleton shape="rect" width="var(--control-sm)" height="var(--control-sm)" radius="element-radius-md" />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <Skeleton shape="text" width="var(--width-1400)" height="var(--height-100)" />
                                        <Skeleton shape="text" width="var(--width-1000)" height="var(--height-100)" />
                                    </div>
                                </div>
                                <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-md)" radius="element-radius-md" />
                            </div>
                            {i < 2 && (
                                <div
                                    style={{
                                        borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                                    }}
                                />
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </Section>
        );
    }

    const counts = {
        all: items.length + moreCount,
        todo: items.filter((i) => i.status !== 'done').length + moreCount,
        done: items.filter((i) => i.status === 'done').length,
    };

    const filteredItems = items.filter((item) => {
        if (!hasTabs) return true;
        if (activeFilter === 'todo') return item.status !== 'done';
        if (activeFilter === 'done') return item.status === 'done';
        return true;
    });

    // In 'all' view (or when hasTabs is false), open items sit above done items
    const sortedItems = (!hasTabs || activeFilter === 'all')
        ? [...filteredItems].sort((a, b) => {
            const aDone = a.status === 'done' ? 1 : 0;
            const bDone = b.status === 'done' ? 1 : 0;
            return aDone - bDone;
        })
        : filteredItems;

    // One primary per list: a row marked isPrimary outranks the owed reflection.
    const hasPrimaryRow = sortedItems.some((item) => item.isPrimary && item.status !== 'done');
    let firstOwedSeen = false;

    return (
        <Section
            title="To do"
            views={hasTabs ? (
                <Tabs
                    appearance="pill"
                    activeKey={activeFilter}
                    onSelect={handleFilterSelect}
                    aria-label="To do views"
                >
                    <Tabs.Tab eventKey="all">
                        All <span style={{ color: 'var(--ds-text-subtle)' }}>{counts.all}</span>
                    </Tabs.Tab>
                    <Tabs.Tab eventKey="todo">
                        To do <span style={{ color: 'var(--ds-text-subtle)' }}>{counts.todo}</span>
                    </Tabs.Tab>
                    <Tabs.Tab eventKey="done">
                        Done <span style={{ color: 'var(--ds-text-subtle)' }}>{counts.done}</span>
                    </Tabs.Tab>
                </Tabs>
            ) : undefined}
        >
            <div
                data-testid="home-todo-list"
                role="list"
                style={{
                    backgroundColor: 'var(--ds-surface-sunken)',
                    borderRadius: 'var(--radius-xl)',
                    padding: 'var(--pad-y-sm) var(--pad-x-md)',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {sortedItems.map((item, index) => {
                    const isDone = item.status === 'done';
                    const isOwed = item.isOwed || item.kind === 'reflection';
                    let isPrimaryAction = false;
                    if (item.isPrimary && !isDone) {
                        isPrimaryAction = true;
                    } else if (isReflectionsOwed && !hasPrimaryRow && isOwed && !isDone && !firstOwedSeen) {
                        isPrimaryAction = true;
                        firstOwedSeen = true;
                    }

                    const handleRowAction = () => {
                        if (item.actionKind === 'reflection') {
                            onWriteReflection?.(item);
                        } else if (item.actionKind === 'lesson') {
                            onStartLesson?.(item.lessonId, item);
                        } else if (item.actionKind === 'certificate') {
                            onClaimCertificate?.(item);
                        }
                        onAction?.(item);
                    };

                    const isCertified = item.kind === 'certified-tutor';
                    const percent = isCertified && item.totalLessons
                        ? Math.round((item.completedLessons / item.totalLessons) * 100)
                        : 0;

                    return (
                        <div
                            key={item.id}
                            role="listitem"
                            data-drill-row={item.id}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--inline-md)',
                                paddingBlock: 'var(--stack-md)',
                                borderBlockEnd: index < sortedItems.length - 1
                                    ? 'var(--border-width-default) solid var(--ds-border)'
                                    : 'none',
                            }}
                        >
                            {/* Kind icon or ProgressRing */}
                            <div style={{ flexShrink: 0 }}>
                                {isDone ? (
                                    <div
                                        style={{
                                            inlineSize: 32,
                                            blockSize: 32,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <Icon name="circle-check" color="success" size={16} label="Done" />
                                    </div>
                                ) : isCertified ? (
                                    <div
                                        style={{
                                            inlineSize: 36,
                                            blockSize: 36,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            position: 'relative',
                                        }}
                                    >
                                        <ProgressRing
                                            value={percent}
                                            size={24}
                                            label={`${item.completedLessons} of ${item.totalLessons} lessons`}
                                        />
                                        <span
                                            style={{
                                                position: 'absolute',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                pointerEvents: 'none',
                                            }}
                                        >
                                            <Icon name="graduation-cap" size={12} color="brand" />
                                        </span>
                                    </div>
                                ) : (
                                    <Tile
                                        content="icon"
                                        size={32}
                                        appearance="subtle"
                                        color="gray"
                                        icon={resolveItemIcon(item)}
                                        label={item.kind === 'reflection' ? 'Reflection' : 'Lesson'}
                                    />
                                )}
                            </div>

                            {/* Title and detail */}
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 'var(--stack-sm)',
                                    flex: '1 1 auto',
                                    minInlineSize: 0,
                                }}
                            >
                                <span
                                    style={{
                                        font: 'var(--body-default)',
                                        fontWeight: isCertified
                                            ? 'var(--type-weight-regular)'
                                            : 'var(--type-weight-medium)',
                                        color: 'var(--ds-text)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {item.title}
                                </span>
                                {item.detail && (
                                    <span
                                        style={{
                                            font: 'var(--body-sm)',
                                            color: 'var(--ds-text-subtle)',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {item.detail}
                                    </span>
                                )}
                            </div>

                            {/* Row Action */}
                            {!isDone && item.actionText && (
                                <div style={{ flexShrink: 0 }}>
                                    <Button
                                        appearance={isPrimaryAction ? 'primary' : 'default'}
                                        text={item.actionText}
                                        onClick={handleRowAction}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}

                {/* More reflections note in Busiest state */}
                {moreCount > 0 && (
                    <div
                        role="listitem"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingBlock: 'var(--stack-md)',
                            borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                        }}
                    >
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                            {`${moreCount} more reflections, oldest first`}
                        </span>
                        <LinkButton
                            appearance="link"
                            text="See all in Sessions"
                            onClick={onSeeAllSessions}
                        />
                    </div>
                )}
            </div>
        </Section>
    );
};

ToDoSection.propTypes = {
    /** Status of the To do section: 'ready' or 'loading'. */
    status: PropTypes.oneOf(['ready', 'loading']),
    /** Controlled active view tab. */
    activeFilter: PropTypes.oneOf(['all', 'todo', 'done']),
    /** Uncontrolled initial active view tab. */
    defaultFilter: PropTypes.oneOf(['all', 'todo', 'done']),
    /** Items array for the list. */
    items: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        kind: PropTypes.string,
        title: PropTypes.string.isRequired,
        detail: PropTypes.string,
        actionText: PropTypes.string,
        actionKind: PropTypes.string,
        status: PropTypes.oneOf(['todo', 'done']),
        isOwed: PropTypes.bool,
        /** The row's action is the To do list's one primary, such as Claim certificate once Certified Tutor is earned. */
        isPrimary: PropTypes.bool,
        completedLessons: PropTypes.number,
        totalLessons: PropTypes.number,
        lessonId: PropTypes.string,
    })),
    /** Called when a tab is selected. */
    onFilterChange: PropTypes.func,
    /** Generic action callback for rows. */
    onAction: PropTypes.func,
    /** Called when Write reflection is clicked. */
    onWriteReflection: PropTypes.func,
    /** Called when Start lesson is clicked. */
    onStartLesson: PropTypes.func,
    /** Called when Claim certificate is clicked on the finished Certified Tutor row. */
    onClaimCertificate: PropTypes.func,
    /** Whether first owed reflection gets primary button styling (Free day). */
    isReflectionsOwed: PropTypes.bool,
    /** Count of additional reflections shown as footnote. */
    moreCount: PropTypes.number,
    /** Called when See all in Sessions link is clicked. */
    onSeeAllSessions: PropTypes.func,
    /** Whether view tabs are shown above the list. */
    hasTabs: PropTypes.bool,
};

export default ToDoSection;
