import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    Heading,
    Illustration,
    Image,
    PageHeader,
    SectionMessage,
    Sidebar,
    Skeleton,
    VisuallyHidden,
} from '@/components';
import { StepStage } from '@/templates';

import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import ModuleBlocks from './ModuleBlocks.jsx';
import { COVER_STEP_ID, stepsOf } from './moduleSteps.js';

/** The patterns this view follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Errors', 'Loading', 'Notifications', 'Common actions', 'Navigation', 'Disabled'];

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap });
const meta = { color: 'var(--ds-text-subtle)' };

/** The cover step: the module's 16:9 cover (none when it has none yet), its counts, and what it covers. */
const CoverStep = ({ module }) => {
    const counts = [
        `Module ${module.number} of ${module.total}`,
        module.time,
        `${module.sections.length} reading sections`,
        `${module.questions} questions`,
    ].join(' · ');
    return (
        <div style={column('var(--stack-2xl)')}>
            {module.cover ? (
                <div
                    data-testid="module-cover"
                    style={{ aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 'var(--radius-md)' }}
                >
                    <Image src={module.cover} alt="" style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }} />
                </div>
            ) : null}
            <div style={column('var(--stack-sm)')}>
                <div className="body-sm" style={meta}>{counts}</div>
                <Heading as="h2" size="lg">Before you start</Heading>
            </div>
            <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>{module.overview}</p>
            <div style={column('var(--stack-md)')}>
                <Heading as="h3" size="md">In this module</Heading>
                <ul className="body-md" style={{ ...column('var(--stack-sm)'), margin: 0, paddingInlineStart: 'var(--inline-xl)', color: 'var(--ds-text)' }}>
                    {module.covers.map((line) => <li key={line}>{line}</li>)}
                </ul>
            </div>
        </div>
    );
};

CoverStep.propTypes = { module: PropTypes.object.isRequired };

/** A reading section: "Section 1 of 4", its heading, then its blocks. */
const ReadingStep = ({ module, section, profile }) => (
    <div style={column('var(--stack-2xl)')}>
        <div style={column('var(--stack-sm)')}>
            <div className="body-sm" style={meta}>
                {`Section ${module.sections.indexOf(section) + 1} of ${module.sections.length}`}
            </div>
            <Heading as="h2" size="lg">{section.title}</Heading>
        </div>
        <ModuleBlocks section={section} profile={profile} />
    </div>
);

ReadingStep.propTypes = {
    module: PropTypes.object.isRequired,
    section: PropTypes.object.isRequired,
    profile: PropTypes.object,
};

/**
 * The body of the Onboarding module page: the Sidebar in inner mode, the module
 * title over the current step, and the footer group.
 */
export const OnboardingModuleViewBody = ({
    module,
    profile,
    currentStepId,
    doneIds,
    status = 'ready',
    saved = false,
    saveFailed = false,
    onBack,
    onNext,
    onSaveAndExit,
    onExitToOnboarding,
    onOpenStep,
    onRetry,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const h1Ref = useRef(null);
    const isReady = status === 'ready';
    const steps = useMemo(() => stepsOf(module), [module]);

    const [internalStepId, setInternalStepId] = useState(currentStepId ?? COVER_STEP_ID);
    const activeId = currentStepId ?? internalStepId;
    const lastStepId = useRef(activeId);

    // Focus moves to the page's h1 when the step changes, never on the first render.
    useEffect(() => {
        if (lastStepId.current === activeId) return;
        lastStepId.current = activeId;
        if (h1Ref.current) {
            h1Ref.current.tabIndex = -1;
            h1Ref.current.focus();
        }
    }, [activeId]);

    const index = Math.max(0, steps.findIndex((step) => step.id === activeId));
    const current = steps[index];
    const previous = steps[index - 1];
    const next = steps[index + 1];
    // Every step before the current one is done, unless the caller says which are.
    const done = doneIds ?? steps.slice(0, index).map((step) => step.id);

    const go = (stepId) => setInternalStepId(stepId);
    const handleSelect = (stepId) => {
        const step = steps.find((candidate) => candidate.id === stepId);
        if (!step || step.kind === 'upcoming') return;
        go(stepId);
        onOpenStep?.(stepId);
    };

    const sidebarInner = useMemo(() => ({
        areaLabel: 'Onboarding',
        label: 'Module sections',
        rows: isReady ? steps.map((step) => ({
            id: step.id,
            text: step.title,
            done: done.includes(step.id),
            disabled: step.kind === 'upcoming',
            disabledText: step.kind === 'upcoming' ? 'Opens after the reading' : undefined,
        })) : [],
    // `done` is rebuilt each render; its content is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [isReady, steps, done.join('|')]);

    useEffect(() => {
        onSidebarChange?.({ inner: sidebarInner });
        return () => onSidebarChange?.(null);
    }, [onSidebarChange, sidebarInner]);

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId={isReady ? activeId : undefined}
            inner={sidebarInner}
            onBack={onExitToOnboarding}
            onSelect={handleSelect}
        />
    );

    if (status === 'loading') {
        return (
            <FlowShell hasOwnFrame={hasOwnFrame} sidebar={sidebar} header={<Skeleton shape="text" width="60%" height={32} />}>
                <div role="status" aria-busy="true" style={column('var(--stack-md)')}>
                    <VisuallyHidden>Loading module…</VisuallyHidden>
                    <Skeleton shape="rect" width="100%" height={240} radius="element-radius-md" />
                    <Skeleton shape="text" width="30%" height={16} />
                    <Skeleton shape="text" width="50%" height={24} />
                    <div style={column('var(--stack-sm)')}>
                        <Skeleton shape="text" width="100%" height={16} />
                        <Skeleton shape="text" width="90%" height={16} />
                        <Skeleton shape="text" width="60%" height={16} />
                    </div>
                </div>
            </FlowShell>
        );
    }

    if (status === 'error') {
        return (
            <FlowShell
                hasOwnFrame={hasOwnFrame}
                sidebar={sidebar}
                header={<VisuallyHidden><h1>Module</h1></VisuallyHidden>}
            >
                <EmptyState
                    image={<Illustration scene="couldnt-load" size={240} />}
                    header="Couldn't load this module"
                    description="Check your connection and try again."
                    primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
                />
            </FlowShell>
        );
    }

    const isCover = current.kind === 'cover';
    const section = module.sections.find((candidate) => candidate.id === current.id);
    const nextWaits = !next || next.kind === 'upcoming';

    return (
        <FlowShell
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebar}
            header={(
                <PageHeader
                    disableTitleStyles
                    title={<Heading ref={h1Ref} size="xxl" as="h1">{module.title}</Heading>}
                />
            )}
            actionsLabel="Module steps"
            leadingAction={(
                <SaveAndExit
                    appearance="link"
                    spacing="default"
                    saved={saved && !saveFailed}
                    onExit={onSaveAndExit}
                />
            )}
            actions={[
                previous ? (
                    <Button
                        key="back"
                        appearance="default"
                        spacing="default"
                        text="Back"
                        onClick={() => { go(previous.id); onBack?.(previous.id); }}
                    />
                ) : null,
                <Button
                    key="next"
                    appearance="primary"
                    spacing="default"
                    text={isCover ? 'Start module' : 'Next'}
                    isDisabled={nextWaits}
                    onClick={() => { go(next.id); onNext?.(next.id); }}
                />,
            ]}
        >
            {/* Focusable so the keyboard can scroll the page when its content has nothing to focus. */}
            <div tabIndex={0} aria-label={current.title} style={{ outlineOffset: 'var(--focus-ring-width)' }}>
                <StepStage step={index} axis="down">
                    <div style={column('var(--stack-2xl)')}>
                        {isCover ? <CoverStep module={module} /> : <ReadingStep module={module} section={section} profile={profile} />}
                        {saveFailed ? (
                            <SectionMessage appearance="warning" title="Couldn't save your progress." dismissible={false}>
                                Check your connection, then choose Save and exit again.
                            </SectionMessage>
                        ) : null}
                    </div>
                </StepStage>
            </div>
        </FlowShell>
    );
};

OnboardingModuleViewBody.propTypes = {
    /** The module: title, number, time, cover, what it covers, reading sections of typed blocks, and the steps after the reading. */
    module: PropTypes.shape({
        id: PropTypes.string,
        number: PropTypes.number.isRequired,
        total: PropTypes.number.isRequired,
        title: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        cover: PropTypes.string,
        overview: PropTypes.string.isRequired,
        covers: PropTypes.arrayOf(PropTypes.string).isRequired,
        questions: PropTypes.number.isRequired,
        sections: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string.isRequired,
            title: PropTypes.string.isRequired,
            blocks: PropTypes.arrayOf(PropTypes.object).isRequired,
        })).isRequired,
        upcoming: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, title: PropTypes.string.isRequired })),
    }).isRequired,
    /** The tutor's profile: a block that depends on it shows only the version that fits. */
    profile: PropTypes.object,
    /** The open step's id; omit it and the view keeps its own place, starting on Before you start. */
    currentStepId: PropTypes.string,
    /** The ids of the steps the Sidebar ticks; by default every step before the open one. */
    doneIds: PropTypes.arrayOf(PropTypes.string),
    /** Page status: `ready`, `loading` or `error`. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Whether progress is saved: shows Saved beside Save and exit. */
    saved: PropTypes.bool,
    /** Whether Save and exit failed: shows the warning and hides Saved. */
    saveFailed: PropTypes.bool,
    /** Called with the step id it goes back to. */
    onBack: PropTypes.func,
    /** Called with the step id it goes on to. */
    onNext: PropTypes.func,
    /** Called by Save and exit. */
    onSaveAndExit: PropTypes.func,
    /** Called by the inner Sidebar's back row to return to Onboarding. */
    onExitToOnboarding: PropTypes.func,
    /** Called with a step id when its Sidebar row is chosen. */
    onOpenStep: PropTypes.func,
    /** Called by Try again in the error state. */
    onRetry: PropTypes.func,
    /** Optional: called with `{ inner }`, the inner Sidebar config, when hosted in an outer Frame (null on leaving). */
    onSidebarChange: PropTypes.func,
    /** When false, skips rendering Frame around the view so the host app Frame can be used. */
    hasOwnFrame: PropTypes.bool,
};

/**
 * The Onboarding module page: Frame with the Sidebar in inner mode listing the
 * module's steps and a back arrow to Onboarding; the page at reading width with
 * the module title over the open step; and the footer group with Save and exit,
 * Back and Next. Before you start shows the cover and what the module covers;
 * a reading section draws its content blocks, keeping only those that fit the
 * tutor's profile.
 */
const OnboardingModuleView = (props) => <OnboardingModuleViewBody {...props} hasOwnFrame />;

const { hasOwnFrame: _hasOwnFrame, onSidebarChange: _onSidebarChange, ...viewPropTypes } = OnboardingModuleViewBody.propTypes;
OnboardingModuleView.propTypes = viewPropTypes;

export default OnboardingModuleView;
