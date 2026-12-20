import React from 'react';
import PropTypes from 'prop-types';

import { Icon, Link, ProgressBar, Sidebar, Skeleton, VisuallyHidden } from '@/components';
import { Frame, Page, Section } from '@/templates';

import { INBOX_COUNT, ONBOARDING_PAGE, modulesPageOf } from './fixtures.js';
import OnboardingModuleCard from './OnboardingModuleCard.jsx';
import CertificateCard from './CertificateCard.jsx';
import OnboardingStepsTable from './OnboardingStepsTable.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Indicators', 'Loading', 'Disabled', 'Navigation'];

/**
 * The rows the tutor Sidebar adds on Onboarding: Clips under Training,
 * Reflections and Feedback under the Toolkit. The Onboarding row draws no
 * count: the page itself shows what is left.
 */
const ONBOARDING_SIDEBAR_GROUPS = [
    {
        id: 'training',
        items: [
            { id: 'onboarding', training: null },
            { id: 'clips', text: 'Clips', icon: 'circle-play' },
        ],
    },
    {
        id: 'toolkit',
        items: [
            { id: 'reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message' },
        ],
    },
];

/** The tutor Sidebar with Onboarding selected; the Toolkit stays locked while modules are left. */
const OnboardingSidebar = ({ account, lessonsLeft, modulesLeft, inboxCount, onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="onboarding"
        lessonsLeft={lessonsLeft}
        modulesLeft={modulesLeft}
        account={account}
        inboxCount={inboxCount}
        onInbox={onInbox}
        groups={ONBOARDING_SIDEBAR_GROUPS}
    />
);

OnboardingSidebar.propTypes = {
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    inboxCount: PropTypes.number,
    onInbox: PropTypes.func,
};

const column = { display: 'flex', flexDirection: 'column', minInlineSize: 0 };
const subtle = { font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' };

/**
 * The two columns under the gate: the steps on two thirds, "Also before your
 * first session" on the rest. The steps column never narrows past the content
 * minimum, which a Dynamic table keeps, so where two thirds would be narrower
 * the side column gives up the difference, and where both cannot sit side by
 * side the side column moves under the steps.
 */
const Columns = ({ children, side }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-xl)', alignItems: 'flex-start' }}>
        <div style={{ ...column, flex: '2 1 0', minInlineSize: 'var(--content-min-width)' }}>{children}</div>
        <div style={{ ...column, flex: '1 1 0', minInlineSize: 'var(--width-1400)' }}>{side}</div>
    </div>
);

Columns.propTypes = {
    children: PropTypes.node,
    side: PropTypes.node,
};

/** The progress gate: steps done of 15 and the time left, the bar, and what opens after the last step. */
const ProgressGate = ({ progress }) => (
    <Section title="Progress">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-md)' }}>
                <span style={{ font: 'var(--metric-lg)', color: 'var(--ds-text)', fontVariantNumeric: 'tabular-nums' }}>{progress.done}</span>
                <span style={{ font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>{progress.label}</span>
            </div>
            <ProgressBar value={progress.percent} ariaLabel={progress.barLabel} />
            {progress.lockLine ? (
                <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                    <Icon name="lock" color="subtle" />
                    {progress.lockLine}
                </p>
            ) : null}
        </div>
    </Section>
);

ProgressGate.propTypes = {
    progress: PropTypes.shape({
        done: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        lockLine: PropTypes.string,
        percent: PropTypes.number.isRequired,
        barLabel: PropTypes.string.isRequired,
    }).isRequired,
};

/** One row of "Also before your first session": its icon, title, detail and one action. */
const AlsoRow = ({ item, onAction }) => (
    <li style={{ display: 'flex', gap: 'var(--inline-lg)', alignItems: 'flex-start' }}>
        <Icon name={item.icon} color="subtle" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
            <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>{item.title}</span>
            <span style={subtle}>{item.meta}</span>
            {item.external ? (
                <Link href={item.href} isOpenInNewWindow>{item.action}</Link>
            ) : (
                <span>
                    <Link
                        href="#"
                        role="button"
                        onClick={(event) => {
                            event.preventDefault();
                            onAction?.(item);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === ' ') {
                                event.preventDefault();
                                onAction?.(item);
                            }
                        }}
                    >
                        {item.action}
                    </Link>
                </span>
            )}
        </div>
    </li>
);

AlsoRow.propTypes = {
    item: PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        meta: PropTypes.string.isRequired,
        action: PropTypes.string.isRequired,
        icon: PropTypes.string.isRequired,
        href: PropTypes.string,
        external: PropTypes.bool,
    }).isRequired,
    onAction: PropTypes.func,
};

const alsoList = { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' };

/** What else is due before the first session, beside the steps. */
const AlsoBefore = ({ items, isLoading = false, onAction }) => (
    <Section title="Also before your first session">
        {isLoading ? (
            <ul style={alsoList} aria-hidden="true">
                {[45, 76].map((width) => (
                    <li key={width} style={{ display: 'flex', gap: 'var(--inline-lg)' }}>
                        <Skeleton shape="rect" width={20} height={20} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Skeleton shape="text" width={width} height={16} />
                            <Skeleton shape="text" width={212} height={12} />
                            <Skeleton shape="text" width={72} height={12} />
                        </div>
                    </li>
                ))}
            </ul>
        ) : (
            <ul style={alsoList}>
                {items.map((item) => <AlsoRow key={item.id} item={item} onAction={onAction} />)}
            </ul>
        )}
    </Section>
);

AlsoBefore.propTypes = {
    items: PropTypes.arrayOf(PropTypes.object),
    isLoading: PropTypes.bool,
    onAction: PropTypes.func,
};

/** The gate while onboarding loads: its heading stays, with shapes where the count, the bar and the lock line will be. */
const ProgressSkeleton = () => (
    <Section title="Progress">
        <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--inline-md)' }}>
                <Skeleton shape="text" width={92} height={36} />
                <Skeleton shape="text" width={188} height={16} />
            </div>
            <Skeleton shape="rect" width="100%" height={8} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                <Skeleton shape="rect" width={16} height={16} />
                <Skeleton shape="text" width={460} height={16} />
            </div>
        </div>
    </Section>
);

/** The page's data for a state; `modulesDone` redraws the in-progress state with that many modules done. */
const pageDataOf = (state, modulesDone) =>
    state === 'modules' && modulesDone != null ? modulesPageOf(modulesDone) : ONBOARDING_PAGE[state];

const pageStack = { display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' };

/**
 * The body of the Onboarding page (everything inside the Frame), in one of
 * its drawn states.
 */
export const OnboardingPageBody = ({
    state = 'modules',
    modulesDone,
    onOpenModule,
    onContinueModule,
    onOpenLesson,
    onStartLesson,
    onAlsoAction,
    onPickFirstSession,
    onStartLeadModule,
}) => {
    const data = pageDataOf(state, modulesDone);
    const stepHandlers = { onOpenModule, onContinueModule, onOpenLesson, onStartLesson };

    let content;
    if (state === 'loading') {
        content = (
            <div style={pageStack} aria-busy="true">
                <ProgressSkeleton />
                <Columns side={<AlsoBefore isLoading />}>
                    <OnboardingStepsTable isLoading />
                </Columns>
            </div>
        );
    } else if (state === 'done') {
        content = (
            <CertificateCard
                certificate={data.certificate}
                modules={data.modules}
                lessons={data.lessons}
                onPickFirstSession={onPickFirstSession}
                onOpenModule={onOpenModule}
                onOpenLesson={onOpenLesson}
            />
        );
    } else if (state === 'lead') {
        content = <OnboardingModuleCard leadModule={data.leadModule} record={data.record} onStartLeadModule={onStartLeadModule} />;
    } else {
        content = (
            <div style={pageStack}>
                <ProgressGate progress={data.progress} />
                <Columns side={<AlsoBefore items={data.also} onAction={onAlsoAction} />}>
                    <OnboardingStepsTable modules={data.modules} lessons={data.lessons} {...stepHandlers} />
                </Columns>
            </div>
        );
    }

    // One status region in every state, so a change of its text is announced.
    return (
        <Page title="Onboarding">
            {content}
            <VisuallyHidden role="status">{state === 'loading' ? 'Loading onboarding…' : ''}</VisuallyHidden>
        </Page>
    );
};

OnboardingPageBody.propTypes = {
    /** Which drawn state the page opens in: `modules` (in progress), `done`, `lead` (a lead tutor) or `loading`. */
    state: PropTypes.oneOf(Object.keys(ONBOARDING_PAGE)),
    /** For `modules`: how many of the ten modules are done, which sets the count, the rows and the one open. Defaults to the drawn four. */
    modulesDone: PropTypes.number,
    /** A done or current module's title: called with the row. */
    onOpenModule: PropTypes.func,
    /** The current module's Continue module: called with the row. */
    onContinueModule: PropTypes.func,
    /** A lesson's title: called with the row. */
    onOpenLesson: PropTypes.func,
    /** A lesson's Start: called with the row. */
    onStartLesson: PropTypes.func,
    /** An in-app action under "Also before your first session" (Edit profile): called with the row. */
    onAlsoAction: PropTypes.func,
    /** The certificate's Pick your first session. */
    onPickFirstSession: PropTypes.func,
    /** Lead Tutor Onboarding's Start module. */
    onStartLeadModule: PropTypes.func,
};

/**
 * Training › Onboarding: the ten modules a new tutor takes in strict order and
 * the five lessons open beside them, behind one progress gate that unlocks the
 * Toolkit. Once every step is done the certificate takes the gate's place; a
 * lead tutor sees Lead Tutor Onboarding above their record. Everything is read
 * from the onboarding fixtures in memory; an action reports its row through a
 * callback, and nothing opens yet.
 */
const OnboardingPage = ({ state = 'modules', modulesDone, onInbox = () => {}, ...bodyProps }) => {
    const data = pageDataOf(state, modulesDone);
    return (
        <Frame
            sidebarDocked
            sidebar={(
                <OnboardingSidebar
                    account={data.account}
                    lessonsLeft={data.lessonsLeft}
                    modulesLeft={data.modulesLeft}
                    inboxCount={INBOX_COUNT}
                    onInbox={onInbox}
                />
            )}
        >
            <OnboardingPageBody state={state} modulesDone={modulesDone} {...bodyProps} />
        </Frame>
    );
};

OnboardingPage.propTypes = {
    ...OnboardingPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default OnboardingPage;
