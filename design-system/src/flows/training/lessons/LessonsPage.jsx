import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    Flag,
    Sidebar,
    Skeleton,
    Tabs,
} from '@/components';
import { Card, Frame, Page, Section } from '@/templates';

import AlsoAssignedTable from './AlsoAssignedTable';
import LessonsTopCard from './LessonsTopCard';
import SkillGroup from './SkillGroup';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Empty', 'Indicators', 'Navigation'];

/** Default curriculum skill groups when none are passed in. */
const DEFAULT_SKILL_GROUPS = [
    {
        id: 'motivation-to-learn',
        title: 'Motivation to Learn',
        tagline: 'Students who want to learn keep going after a mistake.',
        competency: 'social-emotional',
        character: 'social-emotional',
        color: 'orange',
        clipHref: '#clips-motivation-to-learn',
    },
    {
        id: 'build-relationships',
        title: 'Build Relationships',
        tagline: 'Students learn more from a tutor they trust.',
        competency: 'relationships',
        character: 'relationships',
        color: 'magenta',
        clipHref: '#clips-build-relationships',
    },
    {
        id: 'understand-content',
        title: 'Understand Content',
        tagline: 'Know what a student understands before you move on.',
        competency: 'mastering-content',
        character: 'mastering-content',
        color: 'teal',
        clipHref: '#clips-understand-content',
    },
    {
        id: 'understand-bias',
        title: 'Understand Bias',
        tagline: 'Everyone has biases; noticing them changes how you teach.',
        competency: 'advocacy',
        character: 'advocacy',
        color: 'lime',
        clipHref: '#clips-understand-bias',
    },
    {
        id: 'be-respectful-of-differences',
        title: 'Be Respectful of Differences',
        tagline: 'Respect for who students are keeps them in the room.',
        competency: 'advocacy',
        character: 'advocacy',
        color: 'lime',
        clipHref: '#clips-be-respectful-of-differences',
    },
    {
        id: 'manage-and-understand-feelings',
        title: 'Manage and Understand Feelings',
        tagline: 'Feelings about math shape how students try.',
        competency: 'social-emotional',
        character: 'social-emotional',
        color: 'orange',
        clipHref: '#clips-manage-and-understand-feelings',
    },
    {
        id: 'stay-organized',
        title: 'Stay Organized',
        tagline: 'A well-run session leaves time for the hard part.',
        competency: 'technology',
        character: 'technology',
        color: 'brown',
        clipHref: '#clips-stay-organized',
    },
    {
        id: 'understand-math-content',
        title: 'Understand Math Content',
        tagline: 'Precise words help students think precisely.',
        competency: 'mastering-content',
        character: 'mastering-content',
        color: 'teal',
        clipHref: '#clips-understand-math-content',
    },
];

const DEFAULT_ACCOUNT = { id: 'jordan-diaz', name: 'Jordan Diaz', role: 'Tutor' };

/**
 * The Sidebar as the boards draw it for a tutor on Lessons:
 * Home, Slack, Training (Lessons, Onboarding, Clips), Toolkit (Sessions, Students, Reflections, Feedback 2).
 */
const LessonsSidebar = ({ onInbox, lessonsLeft, account = DEFAULT_ACCOUNT }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="lessons"
        lessonsLeft={lessonsLeft}
        account={account}
        inboxCount={3}
        onInbox={onInbox}
        groups={[
            {
                id: 'home',
                items: [
                    { id: 'home', text: 'Home', icon: 'house' },
                    { id: 'inbox', text: 'Inbox', icon: 'inbox', count: 3, countLabel: '3 unread notifications' },
                    { id: 'slack', text: 'Slack', icon: 'fa-brands fa-slack', href: 'https://slack.com/', external: true },
                ],
            },
            { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
            {
                id: 'toolkit',
                items: [
                    { id: 'reflections', text: 'Reflections', icon: 'file-lines' },
                    { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 unseen feedback items' },
                ],
            },
        ]}
    />
);

LessonsSidebar.propTypes = {
    onInbox: PropTypes.func,
    lessonsLeft: PropTypes.number,
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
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
    groups = DEFAULT_SKILL_GROUPS,
    account = DEFAULT_ACCOUNT,
    onResume,
    onStart,
    onOpenLesson,
    onRetry,
    onFilterChange,
    onInbox = () => {},
}) => {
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
            tableLessons = assigned;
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

    // Sidebar lessons count
    let lessonsLeftCount = 0;
    if (status === 'loading' || status === 'error') {
        lessonsLeftCount = 2;
    } else if (everyLessonDone) {
        lessonsLeftCount = 0;
    } else if (assigned && assigned.length > 0) {
        const inProgressCount = lessons.some((l) => l.status === 'in-progress') ? 1 : 0;
        lessonsLeftCount = assigned.length + inProgressCount;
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
        <Frame sidebarDocked sidebar={<LessonsSidebar onInbox={onInbox} account={account} lessonsLeft={lessonsLeftCount} />}>
            <Page title="Lessons">
                {justCompleted && flagVisible ? (
                    <div style={{ position: 'absolute', top: 'var(--page-pad)', insetInlineEnd: 'var(--page-pad)' }}>
                        <Flag
                            appearance="success"
                            title="Lesson complete"
                            autohide={false}
                            onDismiss={() => setFlagVisible(false)}
                        />
                    </div>
                ) : null}

                {status === 'loading' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }} aria-busy="true">
                        <Card surface="raised">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-xl)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)', flex: 1 }}>
                                    <Skeleton shape="rect" width={48} height={48} />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: 1 }}>
                                        <Skeleton shape="text" width="20%" height={12} />
                                        <Skeleton shape="text" width="60%" height={20} />
                                        <Skeleton shape="text" width="40%" height={14} />
                                    </div>
                                </div>
                                <Skeleton shape="rect" width={100} height={40} />
                            </div>
                        </Card>
                        <Section
                            title="All lessons"
                            views={(
                                <Tabs appearance="pill" activeKey={currentFilter} aria-label="Filter lessons">
                                    <Tabs.Tab eventKey="all">All</Tabs.Tab>
                                    <Tabs.Tab eventKey="todo">To do</Tabs.Tab>
                                    <Tabs.Tab eventKey="done">Done</Tabs.Tab>
                                </Tabs>
                            )}
                        >
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--grid-gutter)' }}>
                                {[1, 2, 3, 4].map((i) => (
                                    <Card key={i} surface="sunken" image={<Skeleton shape="rect" width="100%" height={130} />}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <Skeleton shape="text" width="80%" height={16} />
                                            <Skeleton shape="text" width="40%" height={14} />
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        </Section>
                    </div>
                ) : status === 'error' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                        <Section
                            title="All lessons"
                            views={(
                                <Tabs appearance="pill" activeKey={currentFilter} aria-label="Filter lessons">
                                    <Tabs.Tab eventKey="all">All</Tabs.Tab>
                                    <Tabs.Tab eventKey="todo">To do</Tabs.Tab>
                                    <Tabs.Tab eventKey="done">Done</Tabs.Tab>
                                </Tabs>
                            )}
                        >
                            <EmptyState
                                header="Couldn't load lessons"
                                description="Check your connection and try again."
                                primaryAction={<Button text="Try again" onClick={onRetry} />}
                            />
                        </Section>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                        {topLesson ? <LessonsTopCard lesson={topLesson} onResume={onResume} onStart={onStart} /> : null}

                        {tableLessons.length > 0 ? (
                            <AlsoAssignedTable assigned={tableLessons} onStart={onStart} />
                        ) : null}

                        <Section
                            title={(
                                <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
                                    <span>All lessons</span>
                                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums', fontWeight: 'var(--type-weight-regular)' }}>
                                        {`${doneCount} of ${lessons.length} done`}
                                    </span>
                                </span>
                            )}
                            views={(
                                <Tabs appearance="pill" activeKey={currentFilter} onSelect={handleFilterChange} aria-label="Filter lessons">
                                    <Tabs.Tab eventKey="all">{`All ${counts.all}`}</Tabs.Tab>
                                    <Tabs.Tab eventKey="todo">{`To do ${counts.todo}`}</Tabs.Tab>
                                    <Tabs.Tab eventKey="done">{`Done ${counts.done}`}</Tabs.Tab>
                                </Tabs>
                            )}
                        >
                            {filteredLessons.length === 0 ? (
                                <EmptyState
                                    header="Nothing left to do"
                                    description="You finished all 27 lessons. Open any one from All to practice again."
                                    primaryAction={<Button text="Show all" onClick={() => handleFilterChange('all')} />}
                                />
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                                    {groupsToShow.map((group) => (
                                        <SkillGroup
                                            key={group.id}
                                            group={group}
                                            lessons={groupLessonsMap[group.id]}
                                            onOpenLesson={onOpenLesson}
                                        />
                                    ))}
                                </div>
                            )}
                        </Section>
                    </div>
                )}
            </Page>
        </Frame>
    );
};

LessonsPage.propTypes = {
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
    groups: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        tagline: PropTypes.string,
        competency: PropTypes.string,
        character: PropTypes.string,
        color: PropTypes.string,
        clipHref: PropTypes.string,
    })),
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    onResume: PropTypes.func,
    onStart: PropTypes.func,
    onOpenLesson: PropTypes.func,
    onRetry: PropTypes.func,
    onFilterChange: PropTypes.func,
    onInbox: PropTypes.func,
};

export default LessonsPage;
