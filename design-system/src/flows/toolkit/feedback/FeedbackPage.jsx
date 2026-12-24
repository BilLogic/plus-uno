import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    FilterButton,
    Heading,
    Illustration,
    PageHeader,
    PopupSelect,
    Sidebar,
    Skeleton,
    VisuallyHidden,
    Frame,
    Page,
    Section,
} from '@/components';

import { TUTOR } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS, REFLECTIONS_SIDEBAR_TABS } from '../reflections/ReflectionsPage.jsx';
import FeedbackItem, { UNANSWERED } from './FeedbackItem.jsx';
import FeedbackStreak from './FeedbackStreak.jsx';
import { FEEDBACK_BY_PERIOD, FEEDBACK_PAGE, FEEDBACK_PERIODS, SUPERVISOR } from './fixtures.js';

export { FeedbackItem, FeedbackStreak };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Indicators', 'Forms', 'Overflow', 'Loading', 'Errors', 'Empty', 'Navigation'];

/**
 * The AI items in a drawn state still waiting for the tutor's rating. Loading
 * and error count the period they keep in the select; example items are
 * never rated, so a new tutor has none.
 */
export const itemsToRate = (state) => {
    const drawn = FEEDBACK_PAGE[state];
    const data = drawn.status ? FEEDBACK_BY_PERIOD[drawn.period] : drawn;
    return [...data.doingWell, ...data.tryNext].filter((item) => item.isRateable && !item.isExample).length;
};

/** The Toolkit rows with the Feedback row's count set to `count`, or taken off when it is 0. */
const groupsWithCount = (count) => REFLECTIONS_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.map(({ count: drawnCount, countLabel, ...row }) => {
        if (row.id !== 'feedback') return { ...row, count: drawnCount, countLabel };
        return count ? { ...row, count, countLabel: `${count} unseen feedback ${count === 1 ? 'item' : 'items'}` } : row;
    }),
}));

/**
 * The tutor Sidebar on Feedback: the same rows as on Reflections, with the
 * Feedback row selected. Its count is the AI items waiting for a rating; a
 * new tutor has none.
 */
const FeedbackSidebar = ({ onInbox, count }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="feedback"
        lessonsLeft={2}
        account={TUTOR}
        inboxCount={3}
        onInbox={onInbox}
        groups={groupsWithCount(count)}
        tabs={REFLECTIONS_SIDEBAR_TABS}
    />
);

FeedbackSidebar.propTypes = {
    onInbox: PropTypes.func.isRequired,
    count: PropTypes.number.isRequired,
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
            onValueChange={onChange}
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

/** When feedback fails to load: what happened and Try again, in the empty-state slot as the Errors pattern places a load failure. */
const LoadError = ({ onRetry }) => (
    <div role="alert">
        <EmptyState
            spacing="compact"
            image={<Illustration scene="couldnt-load" size={160} />}
            header="Your feedback didn’t load"
            description="Check your connection, then try again."
            primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
        />
    </div>
);

LoadError.propTypes = {
    onRetry: PropTypes.func.isRequired,
};

/** One list, Doing well or Try next, its items closed but for the one the page has open. */
const ItemList = ({ title, items, openId, onOpen, works, onWorkChange, itemProps }) => (
    <Section title={title} named>
        <div style={column('--stack-md')}>
            {items.map((item) => (
                <FeedbackItem
                    key={item.id}
                    item={item}
                    open={openId === item.id}
                    onOpenChange={(open) => onOpen(open ? item.id : null)}
                    work={works[item.id] ?? UNANSWERED}
                    onWorkChange={(change) => onWorkChange(item.id, change)}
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
    works: PropTypes.object.isRequired,
    onWorkChange: PropTypes.func.isRequired,
    itemProps: PropTypes.object.isRequired,
};

/** The period's feedback: the streak, or for a new tutor what is coming, then Doing well and Try next. */
const Wrap = ({ data, ...listProps }) => {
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
            <ItemList title="Doing well" items={data.doingWell} openId={openId} onOpen={setOpenId} {...listProps} />
            <ItemList title="Try next" items={data.tryNext} openId={openId} onOpen={setOpenId} {...listProps} />
        </>
    );
};

Wrap.propTypes = {
    data: PropTypes.object.isRequired,
};

/**
 * The body of the Feedback page (everything inside the Frame): the page
 * header with the Period select, then the period's feedback, or the loading
 * or error state in its place. What the tutor did in each item (replies,
 * drafts, ratings) is held here by item, so it stays when an item folds and
 * when another period shows.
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
    const [works, setWorks] = useState({});
    const changeWork = (id, change) => setWorks((all) => ({ ...all, [id]: { ...UNANSWERED, ...all[id], ...change } }));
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
            {/* A period starts its items closed, so the list remounts with it; what was done in them is held above. */}
            {!data.status && <Wrap key={period ?? 'new'} data={data} works={works} onWorkChange={changeWork} itemProps={itemProps} />}
        </Page>
    );
};

FeedbackPageBody.propTypes = {
    /** The drawn state the page opens in: `current` (the current period), `earlier` (an earlier period), `new` (a new tutor's example items), `noRecordings` (supervisor items only), `loading` or `error`. */
    state: PropTypes.oneOf(Object.keys(FEEDBACK_PAGE)),
    /** Called with the period's key when the tutor picks another in "Period:". */
    onPeriodChange: PropTypes.func,
    /** Try again, when feedback failed to load. */
    onRetry: PropTypes.func,
    /** A rating on an AI item: called with the item and `{ rating }` for Helpful, or `{ rating, comment }` on Send after Not helpful or Inaccurate. */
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
 * with a reply. Everything is read from the Feedback fixtures; an action
 * reports through a callback. What the tutor does stays while the page is
 * open, and a reload starts over.
 */
const FeedbackPage = ({ onInbox = () => {}, ...bodyProps }) => (
    <Frame sidebarDocked sidebar={<FeedbackSidebar onInbox={onInbox} count={itemsToRate(bodyProps.state ?? 'current')} />}>
        <FeedbackPageBody {...bodyProps} />
    </Frame>
);

FeedbackPage.propTypes = {
    ...FeedbackPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default FeedbackPage;
