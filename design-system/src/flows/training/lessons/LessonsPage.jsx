import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    Flag,
    FlagGroup,
    Illustration,
    Sidebar,
    Skeleton,
    Tabs,
    VisuallyHidden,
    Card,
    Frame,
    Page,
    Section,
} from '@/components';

import AlsoAssignedTable from './AlsoAssignedTable';
import { CertificateProgressButton, CertificateProgressLine } from './CertificateProgress';
import { INBOX_COUNT, LESSONS_COUNT, SKILL_GROUPS, TUTOR } from './fixtures';
import LessonsTopCard, { TOP_CARD } from './LessonsTopCard';
import SkillGroup from './SkillGroup';

export { TOP_CARD };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Empty', 'Indicators', 'Navigation'];

/** The groups the tutor Sidebar draws on Lessons. */
const LESSONS_SIDEBAR_GROUPS = [
    { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
    {
        id: 'toolkit',
        items: [
            { id: 'reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 unseen feedback items' },
        ],
    },
];

/**
 * The Sidebar as the boards draw it for a tutor on Lessons:
 * Home, Slack, Training (Lessons, Onboarding, Clips), Toolkit (Sessions, Students, Reflections, Feedback 2).
 */
const LessonsSidebar = ({
    onInbox,
    lessonsLeft,
    modulesLeft,
    inboxCount,
    account,
}) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="lessons"
        lessonsLeft={lessonsLeft}
        modulesLeft={modulesLeft}
        account={account}
        inboxCount={inboxCount}
        onInbox={onInbox}
        groups={LESSONS_SIDEBAR_GROUPS}
    />
);

LessonsSidebar.propTypes = {
    onInbox: PropTypes.func,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    inboxCount: PropTypes.number,
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
};

/** The load's hidden status, always mounted, its text set after mount: "Loading lessons…", then "Lessons loaded". */
const useLoadStatus = (status) => {
    const [loadStatus, setLoadStatus] = useState('');
    const wasLoading = useRef(false);
    useEffect(() => {
        if (status === 'loading') {
            wasLoading.current = true;
            setLoadStatus('Loading lessons…');
        } else if (wasLoading.current) {
            wasLoading.current = false;
            setLoadStatus(status === 'ready' ? 'Lessons loaded' : '');
        }
    }, [status]);
    return loadStatus;
};

/**
 * The body of the Lessons page (everything inside the Frame):
 * Top card, Also assigned table, and All lessons with status filters and grouped cards.
 */
export const LessonsPageBody = ({
    lessons = [],
    assigned = [],
    status = 'ready',
    filter: controlledFilter,
    justCompleted = false,
    onDismissFlag,
    groups = SKILL_GROUPS,
    onResume,
    onStart,
    onOpenLesson,
    onOpenClips,
    onRetry,
    onFilterChange,
}) => {
    const loadStatus = useLoadStatus(status);
    const [localFilter, setLocalFilter] = useState('all');
    const [flagVisible, setFlagVisible] = useState(true);

    const currentFilter = controlledFilter !== undefined ? controlledFilter : localFilter;
    const handleFilterChange = (key) => {
        setLocalFilter(key);
        onFilterChange?.(key);
    };

    const doneCount = lessons.filter((l) => l.status === 'done').length;
    const todoCount = lessons.filter((l) => l.status !== 'done').length;
    const counts = {
        all: lessons.length,
        todo: todoCount,
        done: doneCount,
    };

    const everyLessonDone = lessons.length > 0 && doneCount === lessons.length;

    // Top card and Also assigned table derivation
    let topLesson = null;
    let tableLessons = [];

    if (!everyLessonDone && status === 'ready') {
        const inProgress = lessons.find((l) => l.status === 'in-progress' || (l.progress != null && l.progress > 0 && l.status !== 'done'));
        if (inProgress) {
            topLesson = { ...inProgress, eyebrow: 'Continue' };
            // The lesson on the top card is not listed a second time.
            tableLessons = assigned.filter((l) => l.id !== inProgress.id);
        } else if (assigned && assigned.length > 0) {
            topLesson = assigned[0];
            tableLessons = assigned.slice(1);
        } else {
            const nextUndone = lessons.find((l) => l.status !== 'done');
            if (nextUndone) {
                topLesson = {
                    ...nextUndone,
                    eyebrow: 'Suggested next',
                    source: nextUndone.source || 'Nothing is assigned right now',
                };
            }
        }
    }

    // Full per-group counts before status filtering so "N of M done" stays accurate on To do / Done tabs
    const groupCountsMap = {};
    for (const lesson of lessons) {
        if (!groupCountsMap[lesson.groupId]) {
            groupCountsMap[lesson.groupId] = { done: 0, total: 0 };
        }
        groupCountsMap[lesson.groupId].total += 1;
        if (lesson.status === 'done') {
            groupCountsMap[lesson.groupId].done += 1;
        }
    }

    // Filter catalog
    const filteredLessons = lessons.filter((lesson) => {
        if (currentFilter === 'done') return lesson.status === 'done';
        if (currentFilter === 'todo') return lesson.status !== 'done';
        return true;
    });

    const groupLessonsMap = {};
    for (const lesson of filteredLessons) {
        if (!groupLessonsMap[lesson.groupId]) {
            groupLessonsMap[lesson.groupId] = [];
        }
        groupLessonsMap[lesson.groupId].push(lesson);
    }

    const groupsToShow = groups.filter((g) => groupLessonsMap[g.id] && groupLessonsMap[g.id].length > 0);

    return (
        <Page title="Lessons">
            <VisuallyHidden role="status">{status === 'error' ? '' : loadStatus}</VisuallyHidden>
            {justCompleted && flagVisible ? (
                <FlagGroup position="top-end" containerPosition="absolute">
                    <Flag
                        id="lesson-complete-flag"
                        appearance="success"
                        title="Lesson complete"
                        onOpenChange={(open) => {
                            if (open) return;
                            setFlagVisible(false);
                            onDismissFlag?.();
                        }}
                    />
                </FlagGroup>
            ) : null}

            {status === 'loading' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                    <Card surface="raised">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-xl)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)', flex: 1 }}>
                                <Skeleton shape="rect" width={48} height={48} style={{ borderRadius: 'var(--radius-md)' }} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: 1 }}>
                                    <Skeleton shape="text" width="20%" height={12} />
                                    <Skeleton shape="text" width="60%" height={20} />
                                    <Skeleton shape="text" width="40%" height={14} />
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                        <Skeleton shape="rect" width={120} height={8} style={{ borderRadius: 'var(--radius-full)' }} />
                                        <Skeleton shape="text" width="25%" height={12} />
                                    </div>
                                </div>
                            </div>
                            <Skeleton shape="rect" width={100} height={40} style={{ borderRadius: 'var(--radius-sm)' }} />
                        </div>
                    </Card>
                    <Section
                        isLoading
                        title="All lessons"
                        views={(
                            <Tabs appearance="pill" value={currentFilter} aria-label="Filter lessons">
                                <Tabs.Tab value="all">All</Tabs.Tab>
                                <Tabs.Tab value="todo">To do</Tabs.Tab>
                                <Tabs.Tab value="done">Done</Tabs.Tab>
                            </Tabs>
                        )}
                    >
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--grid-gutter)' }}>
                            {[1, 2, 3, 4].map((i) => (
                                <Card key={i} surface="sunken" image={<Skeleton shape="rect" width="100%" height={130} />}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <Skeleton shape="text" width="80%" height={16} />
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                            <Skeleton shape="text" width="25%" height={14} />
                                            <Skeleton shape="rect" width={64} height={20} style={{ borderRadius: 'var(--radius-sm)' }} />
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </Section>
                </div>
            ) : status === 'error' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                    <Section
                        title="All lessons"
                        views={(
                            <Tabs appearance="pill" value={currentFilter} aria-label="Filter lessons">
                                <Tabs.Tab value="all">All</Tabs.Tab>
                                <Tabs.Tab value="todo">To do</Tabs.Tab>
                                <Tabs.Tab value="done">Done</Tabs.Tab>
                            </Tabs>
                        )}
                    >
                        <EmptyState
                            role="alert"
                            image={<Illustration scene="couldnt-load" size={240} />}
                            header="Lessons didn't load"
                            description="Check your connection and try again."
                            primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
                        />
                    </Section>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                    {topLesson ? <LessonsTopCard lesson={topLesson} onResume={onResume} onStart={onStart} /> : null}

                    {tableLessons.length > 0 ? (
                        <AlsoAssignedTable assigned={tableLessons} onStart={onStart} />
                    ) : null}

                    <Section
                        title="All lessons"
                        description={lessons.length > 0 ? <CertificateProgressLine lessons={lessons} /> : `${doneCount} of ${lessons.length} done`}
                        actions={lessons.length > 0 ? <CertificateProgressButton lessons={lessons} /> : null}
                        views={(
                            <Tabs appearance="pill" value={currentFilter} onValueChange={handleFilterChange} aria-label="Filter lessons">
                                <Tabs.Tab value="all">{`All ${counts.all}`}</Tabs.Tab>
                                <Tabs.Tab value="todo">{`To do ${counts.todo}`}</Tabs.Tab>
                                <Tabs.Tab value="done">{`Done ${counts.done}`}</Tabs.Tab>
                            </Tabs>
                        )}
                    >
                        {filteredLessons.length === 0 ? (
                            currentFilter === 'done' ? (
                                <EmptyState
                                    header="No lessons done yet"
                                    description="Lessons show up here once you finish them."
                                    primaryAction={<Button appearance="primary" text="Show all" onClick={() => handleFilterChange('all')} />}
                                />
                            ) : (
                                <EmptyState
                                    image={<Illustration scene="all-caught-up" size={240} />}
                                    header="Nothing left to do"
                                    description={`You finished all ${lessons.length} lessons. Open any one from All to practice again.`}
                                    primaryAction={<Button appearance="primary" text="Show all" onClick={() => handleFilterChange('all')} />}
                                />
                            )
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-lg)' }}>
                                {groupsToShow.map((group) => (
                                    <SkillGroup
                                        key={group.id}
                                        group={group}
                                        lessons={groupLessonsMap[group.id]}
                                        doneCount={groupCountsMap[group.id]?.done}
                                        totalCount={groupCountsMap[group.id]?.total}
                                        onOpenLesson={onOpenLesson}
                                        onOpenClips={onOpenClips}
                                    />
                                ))}
                            </div>
                        )}
                    </Section>
                </div>
            )}
        </Page>
    );
};

LessonsPageBody.propTypes = {
    lessons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        groupId: PropTypes.string.isRequired,
        length: PropTypes.string.isRequired,
        status: PropTypes.string,
        hasAi: PropTypes.bool,
        progress: PropTypes.number,
        timeLeft: PropTypes.string,
        source: PropTypes.string,
    })),
    assigned: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        details: PropTypes.string,
        length: PropTypes.string,
        hasAi: PropTypes.bool,
        isOnboarding: PropTypes.bool,
    })),
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    filter: PropTypes.oneOf(['all', 'todo', 'done']),
    justCompleted: PropTypes.bool,
    onDismissFlag: PropTypes.func,
    groups: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        tagline: PropTypes.string,
        color: PropTypes.string,
    })),
    onResume: PropTypes.func,
    onStart: PropTypes.func,
    onOpenLesson: PropTypes.func,
    /** "Clips in this competency": called with the skill group's id. */
    onOpenClips: PropTypes.func,
    onRetry: PropTypes.func,
    onFilterChange: PropTypes.func,
};

/**
 * Derives the Sidebar lessons count from the lessons list, assigned lessons and status.
 */
export const deriveLessonsCount = ({ lessons = [], assigned = [], status = 'ready' } = {}) => {
    const doneCount = lessons.filter((l) => l.status === 'done').length;
    const everyLessonDone = lessons.length > 0 && doneCount === lessons.length;

    let derivedLessonsCount = 0;
    if (status === 'loading' || status === 'error') {
        derivedLessonsCount = LESSONS_COUNT;
    } else if (everyLessonDone) {
        derivedLessonsCount = 0;
    } else if (assigned && assigned.length > 0) {
        // An assigned lesson in progress is already counted.
        const inProgressCount = lessons.some((l) => l.status === 'in-progress' && !assigned.some((a) => a.id === l.id)) ? 1 : 0;
        derivedLessonsCount = assigned.length + inProgressCount;
    }
    return derivedLessonsCount;
};

/**
 * Training › Lessons: the tutor's catalog of 27 lessons across 8 skill groups.
 * Top card (Continue, Start next, Suggested next, or none when all are done),
 * "Also assigned to you" table paged three rows at a time, and "All lessons"
 * with status filters and grouped cards.
 */
const LessonsPage = ({
    lessons = [],
    assigned = [],
    status = 'ready',
    filter: controlledFilter,
    justCompleted = false,
    onDismissFlag,
    groups = SKILL_GROUPS,
    account = TUTOR,
    inboxCount = INBOX_COUNT,
    lessonsCount,
    lessonsLeft,
    modulesLeft = 0,
    onResume,
    onStart,
    onOpenLesson,
    onOpenClips,
    onRetry,
    onFilterChange,
    onInbox = () => {},
}) => {
    const derivedLessonsCount = deriveLessonsCount({ lessons, assigned, status });
    const effectiveLessonsCount = lessonsCount !== undefined
        ? lessonsCount
        : (lessonsLeft !== undefined ? lessonsLeft : derivedLessonsCount);

    return (
        <Frame
            sidebarDocked
            sidebar={(
                <LessonsSidebar
                    onInbox={onInbox}
                    account={account}
                    lessonsLeft={effectiveLessonsCount}
                    modulesLeft={modulesLeft}
                    inboxCount={inboxCount}
                />
            )}
        >
            <LessonsPageBody
                lessons={lessons}
                assigned={assigned}
                status={status}
                filter={controlledFilter}
                justCompleted={justCompleted}
                onDismissFlag={onDismissFlag}
                groups={groups}
                onResume={onResume}
                onStart={onStart}
                onOpenLesson={onOpenLesson}
                onOpenClips={onOpenClips}
                onRetry={onRetry}
                onFilterChange={onFilterChange}
            />
        </Frame>
    );
};

LessonsPage.propTypes = {
    ...LessonsPageBody.propTypes,
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    inboxCount: PropTypes.number,
    lessonsCount: PropTypes.number,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    onInbox: PropTypes.func,
};

export default LessonsPage;
