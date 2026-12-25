import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Card,
    Icon,
    Link,
    ProgressBar,
    Sidebar,
    Skeleton,
    VisuallyHidden,
    Frame,
    Page,
    Section,
    Tile,
} from '@/components';

import { LINK_OUTDENT } from '../../shared/linkOutdent.js';
import { INBOX_COUNT, MODULES_DONE, ONBOARDING_PAGE, modulesPageOf } from './fixtures.js';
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

/**
 * The tutor Sidebar with Onboarding selected. The Toolkit stays locked until
 * all 15 steps are done, as the card says, so the lessons left count toward the
 * lock too; the row draws no count, so none shows.
 */
const OnboardingSidebar = ({ account, lessonsLeft, modulesLeft, inboxCount, onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="onboarding"
        lessonsLeft={lessonsLeft}
        modulesLeft={modulesLeft + lessonsLeft}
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
 * The two columns under the card: the steps on two thirds, "Also before your
 * first session" on the rest. The steps column never narrows past the content
 * minimum, which a Dynamic table keeps, unless the page itself is narrower, so where two thirds would be narrower
 * the side column gives up the difference, and where both cannot sit side by
 * side the side column moves under the steps.
 */
const Columns = ({ children, side }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-xl)', alignItems: 'flex-start' }}>
        <div style={{ ...column, flex: '2 1 0', minInlineSize: 'min(100%, var(--content-min-width))' }}>{children}</div>
        <div style={{ ...column, flex: '1 1 0', minInlineSize: 'var(--width-1400)' }}>{side}</div>
    </div>
);

Columns.propTypes = {
    children: PropTypes.node,
    side: PropTypes.node,
};

const spread = { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 'var(--stack-sm) var(--inline-lg)' };

/**
 * The card at the top: the next step and the page's one main button, then how
 * far along the tutor is and what the time left unlocks, over a bar for all 15
 * steps.
 */
const NextStepCard = ({ next, progress, onOpen }) => (
    <Card
        surface="raised"
        gap="lg"
        title={(
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                <Tile size={48} icon="book" style={{ flexShrink: 0 }} />
                <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <span style={{ ...subtle, fontVariantNumeric: 'tabular-nums' }}>{next.detail}</span>
                    <span>{next.step.title}</span>
                </span>
            </span>
        )}
        actions={<Button appearance="primary" text={next.action} onClick={() => onOpen?.(next.step)} />}
    >
        <div style={{ ...column, gap: 'var(--stack-md)' }}>
            <div style={{ ...spread, font: 'var(--body-sm)', fontVariantNumeric: 'tabular-nums' }}>
                <span style={{ color: 'var(--ds-text)' }}>{progress.done}</span>
                <span style={{ color: 'var(--ds-text-subtle)' }}>{progress.left}</span>
            </div>
            <ProgressBar value={progress.percent} ariaLabel={progress.barLabel} />
        </div>
    </Card>
);

NextStepCard.propTypes = {
    next: PropTypes.shape({
        detail: PropTypes.string.isRequired,
        action: PropTypes.string.isRequired,
        step: PropTypes.shape({ title: PropTypes.string.isRequired }).isRequired,
    }).isRequired,
    progress: PropTypes.shape({
        done: PropTypes.string.isRequired,
        left: PropTypes.string.isRequired,
        percent: PropTypes.number.isRequired,
        barLabel: PropTypes.string.isRequired,
    }).isRequired,
    onOpen: PropTypes.func,
};

/** One row of "Also before your first session": its icon, title, detail and one action. */
const AlsoRow = ({ item, onAction }) => (
    <li style={{ display: 'flex', gap: 'var(--inline-lg)', alignItems: 'flex-start' }}>
        {/* A box as tall as the title's line, so the icon sits on that line's middle. */}
        <span style={{ display: 'flex', alignItems: 'center', font: 'var(--body-default)', blockSize: '1lh' }}><Icon name={item.icon} color="subtle" /></span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
            <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>{item.title}</span>
            <span style={subtle}>{item.meta}</span>
            {item.external ? (
                <Link href={item.href} isOpenInNewWindow>{item.action}</Link>
            ) : (
                // The link-styled Button has side padding and an edge; pull it back so its label starts on the text edge.
                <span style={{ marginInlineStart: LINK_OUTDENT }}>
                    <Button appearance="link" text={item.action} onClick={() => onAction?.(item)} />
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

/** The card while onboarding loads: shapes where the step, its button, the progress line and the bar will be. */
const NextStepSkeleton = () => (
    <div aria-hidden="true">
        <Card surface="raised">
            <div style={{ ...column, gap: 'var(--stack-lg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                    <Skeleton shape="rect" width={48} height={48} />
                    <div style={{ ...column, flex: 1, gap: 'var(--stack-sm)' }}>
                        <Skeleton shape="text" width={128} height={16} />
                        <Skeleton shape="text" width={104} height={20} />
                    </div>
                    <Skeleton shape="rect" width={80} height={32} />
                </div>
                <div style={{ ...column, gap: 'var(--stack-md)' }}>
                    <div style={spread}>
                        <Skeleton shape="text" width={104} height={16} />
                        <Skeleton shape="text" width={240} height={16} />
                    </div>
                    <Skeleton shape="rect" width="100%" height={8} />
                </div>
            </div>
        </Card>
    </div>
);

/** The page's data for a state; `modulesDone` and `lessonsDone` redraw the in-progress state with that many done, and with nothing left it is the done state. */
const pageOf = (state, modulesDone, lessonsDone) => {
    if (state !== 'modules' || (modulesDone == null && lessonsDone == null)) return { state, data: ONBOARDING_PAGE[state] };
    const data = modulesPageOf(modulesDone ?? MODULES_DONE, lessonsDone);
    return data.next ? { state, data } : { state: 'done', data: ONBOARDING_PAGE.done };
};

const pageStack = { display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' };

/**
 * The body of the Onboarding page (everything inside the Frame), in one of
 * its drawn states.
 */
export const OnboardingPageBody = ({
    state: givenState = 'modules',
    modulesDone,
    lessonsDone,
    onOpenModule,
    onContinueModule,
    onOpenLesson,
    onStartLesson,
    onAlsoAction,
    onPickFirstSession,
    onStartLeadModule,
}) => {
    const { state, data } = pageOf(givenState, modulesDone, lessonsDone);
    // A load announces both ends: the region keeps "Onboarding loaded" once the page is in.
    const wasLoading = useRef(false);
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        if (state === 'loading') {
            wasLoading.current = true;
            setLoaded(false);
        } else if (wasLoading.current) {
            wasLoading.current = false;
            setLoaded(state !== 'error');
        }
    }, [state]);

    let content;
    if (state === 'loading') {
        content = (
            <div style={pageStack} aria-busy="true">
                <NextStepSkeleton />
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
                <NextStepCard
                    next={data.next}
                    progress={data.progress}
                    onOpen={data.next.kind === 'lesson' ? onStartLesson : onContinueModule}
                />
                <Columns side={<AlsoBefore items={data.also} onAction={onAlsoAction} />}>
                    <OnboardingStepsTable
                        modules={data.modules}
                        lessons={data.lessons}
                        onOpenModule={onOpenModule}
                        onOpenLesson={onOpenLesson}
                        onStartLesson={onStartLesson}
                    />
                </Columns>
            </div>
        );
    }

    // One status region in every state, so a change of its text is announced.
    return (
        <Page title="Onboarding">
            {content}
            <VisuallyHidden role="status">{state === 'loading' ? 'Loading onboarding…' : (loaded ? 'Onboarding loaded' : '')}</VisuallyHidden>
        </Page>
    );
};

OnboardingPageBody.propTypes = {
    /** Which drawn state the page opens in: `modules` (in progress), `done`, `lead` (a lead tutor) or `loading`. */
    state: PropTypes.oneOf(Object.keys(ONBOARDING_PAGE)),
    /** For `modules`: how many of the ten modules are done, which sets the next step, the count, the rows and the one open. Defaults to the drawn four. */
    modulesDone: PropTypes.number,
    /** For `modules`: how many of the five lessons are done. Defaults to the drawn two; with every module done too, the page shows `done`. */
    lessonsDone: PropTypes.number,
    /** A done or current module's title: called with the row. */
    onOpenModule: PropTypes.func,
    /** The card's Continue or Start on a module: called with the module's row. */
    onContinueModule: PropTypes.func,
    /** A lesson's title: called with the row. */
    onOpenLesson: PropTypes.func,
    /** A lesson's Start, on the card or in its row: called with the row. */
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
 * the five lessons open beside them. One card at the top names the next step,
 * opens it, and says how far along the tutor is and what is left before the
 * Toolkit unlocks. Once every step is done the certificate takes its place; a
 * lead tutor sees Lead Tutor Onboarding above their record. Everything is read
 * from the onboarding fixtures in memory; an action reports its row through a
 * callback, and nothing opens yet.
 */
const OnboardingPage = ({ state = 'modules', modulesDone, lessonsDone, onInbox = () => {}, ...bodyProps }) => {
    const { data } = pageOf(state, modulesDone, lessonsDone);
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
            <OnboardingPageBody state={state} modulesDone={modulesDone} lessonsDone={lessonsDone} {...bodyProps} />
        </Frame>
    );
};

OnboardingPage.propTypes = {
    ...OnboardingPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default OnboardingPage;
