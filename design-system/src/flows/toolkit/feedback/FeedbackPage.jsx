import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    FilterButton,
    Heading,
    PageHeader,
    PopupSelect,
    Sidebar,
    Skeleton,
    VisuallyHidden,
} from '@/components';
import { Frame, Page, Section } from '@/templates';

import { TUTOR } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS, REFLECTIONS_SIDEBAR_TABS } from '../reflections/ReflectionsPage.jsx';
import FeedbackItem from './FeedbackItem.jsx';
import FeedbackStreak from './FeedbackStreak.jsx';
import { FEEDBACK_BY_PERIOD, FEEDBACK_PAGE, FEEDBACK_PERIODS, SUPERVISOR } from './fixtures.js';

export { FeedbackItem, FeedbackStreak };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Indicators', 'Forms', 'Overflow', 'Loading', 'Errors', 'Empty', 'Navigation'];

/** The Toolkit rows with the Feedback count taken off, for a tutor who has no feedback yet. */
const GROUPS_WITHOUT_COUNT = REFLECTIONS_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.map(({ count, countLabel, ...item }) => item),
}));

/**
 * The tutor Sidebar on Feedback: the same rows as on Reflections, with the
 * Feedback row selected. Its count is the unseen feedback items; a new
 * tutor has none.
 */
const FeedbackSidebar = ({ onInbox, hasCount }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="feedback"
        lessonsLeft={2}
        account={TUTOR}
        inboxCount={3}
        onInbox={onInbox}
        groups={hasCount ? REFLECTIONS_SIDEBAR_GROUPS : GROUPS_WITHOUT_COUNT}
        tabs={REFLECTIONS_SIDEBAR_TABS}
    />
);

FeedbackSidebar.propTypes = {
    onInbox: PropTypes.func.isRequired,
    hasCount: PropTypes.bool.isRequired,
};

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/** "Period:" at the end of the page header: the two-week window the page shows. */
const PeriodSelect = ({ value, onChange }) => {
    const period = FEEDBACK_PERIODS.find((p) => p.value === value);
    return (
        <PopupSelect
            label="Period"
            trigger={<FilterButton label="Period" text={period.label} />}
            value={value}
            options={FEEDBACK_PERIODS}
            onChange={onChange}
            isSearchable={false}
            placement="bottom-end"
            marker="check"
        />
    );
};

PeriodSelect.propTypes = {
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
};

/** While feedback loads: the shapes of the streak and of both lists, and a status that says so. */
const Loading = () => (
    <>
        <VisuallyHidden role="status">Loading feedback…</VisuallyHidden>
        <div aria-busy="true" aria-hidden="true" style={column('--stack-3xl')}>
            <div style={column('--stack-md')}>
                <Skeleton shape="circle" width={28} />
                <Skeleton shape="text" width={256} />
                <Skeleton shape="text" width={280} />
                <Skeleton shape="text" width={500} />
            </div>
            <div style={column('--stack-md')}>
                <Skeleton shape="text" width={96} />
                <Skeleton shape="rect" width="52%" height={48} />
            </div>
            <div style={column('--stack-md')}>
                <Skeleton shape="text" width={73} />
                <Skeleton shape="rect" width="62%" height={48} />
                <Skeleton shape="rect" width="48%" height={48} />
            </div>
        </div>
    </>
);

/** When feedback fails to load: what happened and Try again. */
const LoadError = ({ onRetry }) => (
    <div role="alert">
        <EmptyState
            header="Couldn’t load your feedback"
            description="Check your connection, then try again."
            secondaryAction={<Button iconBefore="rotate-right" text="Try again" onClick={onRetry} />}
        />
    </div>
);

LoadError.propTypes = {
    onRetry: PropTypes.func.isRequired,
};

/** One list, Doing well or Try next, its items closed but for the one the page has open. */
const ItemList = ({ title, items, openId, onOpen, itemProps }) => (
    <Section title={title} named>
        <div style={column('--stack-md')}>
            {items.map((item) => (
                <FeedbackItem
                    key={item.id}
                    item={item}
                    isOpen={openId === item.id}
                    onOpenChange={(open) => onOpen(open ? item.id : null)}
                    {...itemProps}
                />
            ))}
        </div>
    </Section>
);

ItemList.propTypes = {
    title: PropTypes.string.isRequired,
    items: PropTypes.arrayOf(PropTypes.object).isRequired,
    openId: PropTypes.string,
    onOpen: PropTypes.func.isRequired,
    itemProps: PropTypes.object.isRequired,
};

/** The period's feedback: the streak, or for a new tutor what is coming, then Doing well and Try next. */
const Wrap = ({ data, itemProps }) => {
    const [openId, setOpenId] = useState(data.defaultOpenId ?? null);
    return (
        <>
            {data.isNew ? (
                <div style={column('--stack-sm')}>
                    <Heading size="lg" as="h2">Your first feedback arrives after your first two weeks of sessions</Heading>
                    <p className="body-default" style={{ margin: 0 }}>Here is an example of what it will look like.</p>
                </div>
            ) : (
                <FeedbackStreak {...data.streak} />
            )}
            <ItemList title="Doing well" items={data.doingWell} openId={openId} onOpen={setOpenId} itemProps={itemProps} />
            <ItemList title="Try next" items={data.tryNext} openId={openId} onOpen={setOpenId} itemProps={itemProps} />
        </>
    );
};

Wrap.propTypes = {
    data: PropTypes.object.isRequired,
    itemProps: PropTypes.object.isRequired,
};

/**
 * The body of the Feedback page (everything inside the Frame): the page
 * header with the Period select, then the period's feedback, or the loading
 * or error state in its place.
 */
export const FeedbackPageBody = ({
    state = 'current',
    onPeriodChange = () => {},
    onRetry = () => {},
    onRate = () => {},
    onReply = () => {},
    onLearnMore = () => {},
}) => {
    const drawn = FEEDBACK_PAGE[state];
    const [period, setPeriod] = useState(drawn.period);
    const data = period === drawn.period ? drawn : FEEDBACK_BY_PERIOD[period];
    const itemProps = { supervisor: SUPERVISOR, tutorName: TUTOR.name, onRate, onReply, onLearnMore };

    const pickPeriod = (next) => {
        setPeriod(next);
        onPeriodChange(next);
    };

    const header = (
        <PageHeader
            title="Feedback"
            actions={period ? <PeriodSelect value={period} onChange={pickPeriod} /> : null}
        />
    );

    return (
        <Page header={header}>
            {data.status === 'loading' && <Loading />}
            {data.status === 'error' && <LoadError onRetry={onRetry} />}
            {/* A period starts its items closed, so the list remounts with it. */}
            {!data.status && <Wrap key={period ?? 'new'} data={data} itemProps={itemProps} />}
        </Page>
    );
};

FeedbackPageBody.propTypes = {
    /** The drawn state the page opens in: `current` (board 1), `earlier` (1.1), `new` (1.2), `noRecordings` (1.3), `loading` (1.4) or `error` (1.5). */
    state: PropTypes.oneOf(Object.keys(FEEDBACK_PAGE)),
    /** Called with the period's key when the tutor picks another in "Period:". */
    onPeriodChange: PropTypes.func,
    /** Try again, when feedback failed to load. */
    onRetry: PropTypes.func,
    /** Submit rating on an AI item: called with the item and `{ rating, answer }`. */
    onRate: PropTypes.func,
    /** Send reply on a supervisor item: called with the item and the reply text. */
    onReply: PropTypes.func,
    /** A Learn more lesson or clip: called with the item and the link. */
    onLearnMore: PropTypes.func,
};

/**
 * Toolkit › Feedback: the tutor's two-week wrap, in the Frame with the PLUS
 * Sidebar. The reflection streak, then Doing well and Try next items from
 * AI and the supervisor; an AI item is rated, a supervisor item answered
 * with a reply. Everything is read from the Feedback fixtures in memory; an
 * action reports through a callback, and nothing is saved.
 */
const FeedbackPage = ({ onInbox = () => {}, ...bodyProps }) => (
    <Frame sidebarDocked sidebar={<FeedbackSidebar onInbox={onInbox} hasCount={bodyProps.state !== 'new'} />}>
        <FeedbackPageBody {...bodyProps} />
    </Frame>
);

FeedbackPage.propTypes = {
    ...FeedbackPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default FeedbackPage;
