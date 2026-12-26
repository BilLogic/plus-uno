import React, { useEffect, useRef, useState } from 'react';
import { focusStepTitle } from '@/flows/shared/focusStepTitle';
import PropTypes from 'prop-types';

import { useToldAgain } from '../../shared/useToldAgain.js';
import OnboardingModuleView from './OnboardingModuleView.jsx';
import OnboardingPage from './OnboardingPage.jsx';
import { MODULES_DONE, ONBOARDING_PAGE } from './fixtures.js';
import { COVER_STEP_ID } from './moduleSteps.js';

/** The patterns the Onboarding journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Common actions', 'Navigation'];

/**
 * The Onboarding journey: the page and a module wired together with in-memory
 * state.
 *
 * - The top card's Continue or a module row's title opens the module on Before you
 *   start, or where the tutor left off. A module with no content yet does not
 *   open and calls `onModuleUnavailable`.
 * - A lesson's Start, on the card or in its row, calls `onStartLesson`; the
 *   journey has no lesson view of its own.
 * - Start module, Next and Back move through the steps, and Next stays on a quiz
 *   question until its answer is right; the Sidebar ticks each
 *   one passed. Steps past the tutor's answers are off; one done before stays
 *   open.
 * - Reflect is a written answer; Finish module completes the module, from the
 *   quiz summary when it asks for no reflection. Onboarding
 *   then shows it done and the next module open, and Module done offers Start
 *   next module and Back to onboarding.
 * - A done module opens read-only with its answers kept.
 * - Save and exit and the Sidebar's back row return to Onboarding. A failed save
 *   (`saveOutcome="failure"`) keeps the tutor on the module with a warning, told
 *   again each time it fails; Saved stays hidden until a save works.
 */
const OnboardingFlow = ({
    moduleContent = {},
    profile,
    state = 'modules',
    saveOutcome = 'success',
    initialScreen = 'onboarding',
    initialModuleId = null,
    initialModulesDone = MODULES_DONE,
    initialKept = {},
    onExit,
    onModuleUnavailable,
    onStartLesson,
}) => {
    const firstModuleId = initialModuleId ?? Object.keys(moduleContent)[0] ?? null;
    const [screen, setScreen] = useState(initialScreen);
    const [moduleId, setModuleId] = useState(initialScreen === 'module' ? firstModuleId : null);
    const [places, setPlaces] = useState({});
    // How many times each module's save has failed since it last worked.
    const [failedSaves, setFailedSaves] = useState({});
    const [modulesDone, setModulesDone] = useState(initialModulesDone);
    // What each module's tutor has written, kept for when a done module is reopened.
    const [kept, setKept] = useState(initialKept);
    const rootRef = useRef(null);
    const previousScreen = useRef(`${initialScreen}/${initialScreen === 'module' ? firstModuleId ?? '' : ''}`);

    // A new screen or a new module starts at its title, never on the first render.
    const shownPlace = `${screen}/${moduleId ?? ''}`;
    useEffect(() => {
        if (previousScreen.current === shownPlace) return;
        previousScreen.current = shownPlace;
        focusStepTitle(rootRef.current);
    }, [shownPlace]);

    const content = moduleId ? moduleContent[moduleId] : null;
    const place = (moduleId && places[moduleId]) || { stepId: COVER_STEP_ID, doneIds: [] };
    const completed = Boolean(content) && content.number <= modulesDone;
    const failed = failedSaves[moduleId] ?? 0;
    const isTold = useToldAgain(failed);
    const saveWorked = () => setFailedSaves((all) => ({ ...all, [moduleId]: 0 }));
    const keep = (patch) => setKept((all) => ({ ...all, [moduleId]: { ...all[moduleId], ...patch } }));

    const open = (row) => {
        if (!moduleContent[row.id]) {
            onModuleUnavailable?.(row.id);
            return;
        }
        // A done module opens from its start, read-only.
        if (row.status === 'done') setPlaces((all) => ({ ...all, [row.id]: { stepId: COVER_STEP_ID, doneIds: [] } }));
        setModuleId(row.id);
        setScreen('module');
    };

    const moveTo = (stepId, doneId) => setPlaces((all) => {
        const before = all[moduleId] ?? { stepId: COVER_STEP_ID, doneIds: [] };
        const doneIds = doneId && !before.doneIds.includes(doneId) ? [...before.doneIds, doneId] : before.doneIds;
        return { ...all, [moduleId]: { stepId, doneIds } };
    });

    const complete = (reflection) => {
        keep({ reflection });
        saveWorked();
        setModulesDone((done) => Math.max(done, content.number));
    };

    const startNext = (nextId) => {
        if (!moduleContent[nextId]) {
            onModuleUnavailable?.(nextId);
            return;
        }
        setModuleId(nextId);
    };

    const exitToOnboarding = () => {
        setScreen('onboarding');
    };

    const saveAndExit = () => {
        if (saveOutcome === 'failure') {
            setFailedSaves((all) => ({ ...all, [moduleId]: failed + 1 }));
            return;
        }
        saveWorked();
        exitToOnboarding();
        onExit?.();
    };

    return (
        <div ref={rootRef} style={{ blockSize: '100%' }}>
            {screen === 'module' && content ? (
                <OnboardingModuleView
                    key={moduleId}
                    module={content}
                    profile={profile}
                    currentStepId={place.stepId}
                    doneIds={place.doneIds}
                    saved={Object.keys(places).includes(moduleId) && failed === 0}
                    saveFailed={failed > 0 && isTold}
                    completed={completed}
                    initialAnswers={kept[moduleId]?.answers}
                    initialReflection={kept[moduleId]?.reflection}
                    onAnswersChange={(answers) => keep({ answers })}
                    onReflectionChange={(reflection) => keep({ reflection })}
                    onComplete={complete}
                    onStartNextModule={startNext}
                    onNext={(stepId) => moveTo(stepId, place.stepId)}
                    onBack={(stepId) => moveTo(stepId)}
                    onOpenStep={(stepId) => moveTo(stepId)}
                    onSaveAndExit={saveAndExit}
                    onExitToOnboarding={exitToOnboarding}
                    lessonsLeft={ONBOARDING_PAGE[state].lessonsLeft}
                />
            ) : (
                <OnboardingPage state={state} modulesDone={state === 'modules' ? modulesDone : undefined} onOpenModule={open} onContinueModule={open} onStartLesson={(row) => onStartLesson?.(row.id)} />
            )}
        </div>
    );
};

OnboardingFlow.propTypes = {
    /** Map of module id to its content (see `moduleFixtures.js`). */
    moduleContent: PropTypes.objectOf(PropTypes.object),
    /** The tutor's profile, for the blocks that depend on it. */
    profile: PropTypes.object,
    /** Which drawn state the Onboarding page opens in. */
    state: OnboardingPage.propTypes.state,
    /** Save outcome: `success` or `failure`. */
    saveOutcome: PropTypes.oneOf(['success', 'failure']),
    /** Which screen the journey opens on: `onboarding` or `module`. */
    initialScreen: PropTypes.oneOf(['onboarding', 'module']),
    /** The module `initialScreen="module"` opens; defaults to the first with content. */
    initialModuleId: PropTypes.string,
    /** How many of the ten modules are done when the journey opens; defaults to the drawn four. */
    initialModulesDone: PropTypes.number,
    /** What the tutor wrote in modules finished before the journey opens, by module id: `{ answers, reflection }`. */
    initialKept: PropTypes.objectOf(PropTypes.object),
    /** Called after Save and exit saves. */
    onExit: PropTypes.func,
    /** Called with a module id that has no content yet. */
    onModuleUnavailable: PropTypes.func,
    /** A lesson's Start: called with the lesson id. */
    onStartLesson: PropTypes.func,
};

export default OnboardingFlow;
