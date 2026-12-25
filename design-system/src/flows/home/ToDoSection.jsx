import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Icon,
    LinkButton,
    ProgressRing,
    Skeleton,
    Tabs,
    Tile,
    Section,
} from '@/components';
import { DEFAULT_TODO_ITEMS } from './fixtures.js';
import ToDoRow from './ToDoRow.jsx';

export const PART_PATTERNS = ['Navigation'];

/**
 * The leading square every To do row shares: Tile's 24 size (`--image-sm`).
 * A ring or a check is centered in it, so each row's mark and title start line up.
 */
const LEADING_MARK_BOX = {
    inlineSize: 'var(--image-sm)',
    blockSize: 'var(--image-sm)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
};

/**
 * Resolves the Font Awesome Free icon for a To Do item based on kind and source.
 */
const resolveItemIcon = (item) => {
    if (item.kind === 'reflection') return 'file-lines';
    if (item.icon) return item.icon;
    if (item.fact === 'AI coach') return 'wand-magic-sparkles';
    if (item.fact === 'Research team') return 'flask';
    if (item.kind === 'lesson' && item.fact) return 'user';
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
                                    flexWrap: 'wrap',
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
                                <div style={{ marginInlineStart: 'auto' }}>
                                    <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-md)" radius="element-radius-md" />
                                </div>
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

    return (
        <Section
            title="To do"
            views={hasTabs ? (
                <Tabs
                    appearance="pill"
                    value={activeFilter}
                    onValueChange={handleFilterSelect}
                    aria-label="To do views"
                >
                    <Tabs.Tab value="all">
                        All <span style={{ color: 'var(--ds-text-subtle)' }}>{counts.all}</span>
                    </Tabs.Tab>
                    <Tabs.Tab value="todo">
                        To do <span style={{ color: 'var(--ds-text-subtle)' }}>{counts.todo}</span>
                    </Tabs.Tab>
                    <Tabs.Tab value="done">
                        Done <span style={{ color: 'var(--ds-text-subtle)' }}>{counts.done}</span>
                    </Tabs.Tab>
                </Tabs>
            ) : undefined}
        >
            <ul data-testid="home-todo-list" aria-label="To do" className="plus-todo-list">
                {sortedItems.map((item) => {
                    const isDone = item.status === 'done';
                    const asks = !isDone && Boolean(item.actionText);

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
                    let mark = (
                        <Tile
                            content="icon"
                            size={24}
                            appearance="subtle"
                            color="gray"
                            icon={resolveItemIcon(item)}
                            label={item.kind === 'reflection' ? 'Reflection' : 'Lesson'}
                        />
                    );
                    if (isDone) {
                        mark = <span style={LEADING_MARK_BOX}><Icon name="circle-check" color="success" size={16} label="Done" /></span>;
                    } else if (isCertified) {
                        mark = (
                            <span style={LEADING_MARK_BOX}>
                                <ProgressRing value={percent} size={24} label={`${item.completedLessons} of ${item.totalLessons} lessons`} />
                            </span>
                        );
                    }
                    // What the word says aloud, in the sentence that names it.
                    let label;
                    if (item.actionKind === 'lesson') {
                        label = `Start lesson: ${isCertified && item.fact ? item.fact.replace(/^Next:\s*/i, '') : item.title}`;
                    } else if (item.actionKind === 'certificate') {
                        label = 'Claim certificate';
                    } else {
                        label = `${item.actionText} ${item.title}`;
                    }

                    return (
                        <ToDoRow
                            key={item.id}
                            data-drill-row={item.id}
                            mark={mark}
                            title={item.title}
                            href={asks ? `#todo-${item.id}` : undefined}
                            onOpen={handleRowAction}
                            fact={item.fact}
                            due={item.due}
                            dueTone={item.dueTone}
                            word={asks ? item.actionText : undefined}
                            label={label}
                            onWord={handleRowAction}
                            isQuiet={isDone}
                        />
                    );
                })}

                {/* More reflections note in Busiest state */}
                {moreCount > 0 && (
                    <li
                        role="listitem"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: 'var(--pad-y-md) var(--pad-x-md)',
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
                    </li>
                )}
            </ul>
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
        /** The one fact that matters, beside the title. */
        fact: PropTypes.string,
        /** How long it takes, when it was done, or "Overdue", which takes `dueTone="danger"`. */
        due: PropTypes.string,
        dueTone: PropTypes.oneOf(['warning', 'danger']),
        /** The one word the row asks: Write, Start or Claim. */
        actionText: PropTypes.string,
        actionKind: PropTypes.string,
        status: PropTypes.oneOf(['todo', 'done']),
        isOwed: PropTypes.bool,
        completedLessons: PropTypes.number,
        totalLessons: PropTypes.number,
        lessonId: PropTypes.string,
    })),
    /** Called when a tab is selected. */
    onFilterChange: PropTypes.func,
    /** Generic action callback for rows. */
    onAction: PropTypes.func,
    /** Called for Write on a reflection. */
    onWriteReflection: PropTypes.func,
    /** Called when Start lesson is clicked. */
    onStartLesson: PropTypes.func,
    /** Called when Claim certificate is clicked on the finished Certified Tutor row. */
    onClaimCertificate: PropTypes.func,
    /** Count of additional reflections shown as footnote. */
    moreCount: PropTypes.number,
    /** Called when See all in Sessions link is clicked. */
    onSeeAllSessions: PropTypes.func,
    /** Whether view tabs are shown above the list. */
    hasTabs: PropTypes.bool,
};

export default ToDoSection;
