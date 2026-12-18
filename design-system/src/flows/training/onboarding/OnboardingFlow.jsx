import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import OnboardingModuleView from './OnboardingModuleView.jsx';
import OnboardingPage from './OnboardingPage.jsx';
import { COVER_STEP_ID } from './moduleSteps.js';

/** The patterns the Onboarding journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Common actions', 'Navigation'];

/**
 * The Onboarding journey: the page and a module wired together with in-memory
 * state.
 *
 * - A module row's title or its Continue module opens the module on Before you
 *   start, or where the tutor left off. A module with no content yet does not
 *   open and calls `onModuleUnavailable`.
 * - Start module, Next and Back move through the steps; the Sidebar ticks each
 *   one passed.
 * - Save and exit and the Sidebar's back row return to Onboarding. A failed save
 *   (`saveOutcome="failure"`) keeps the tutor on the module with a warning.
 */
const OnboardingFlow = ({
    moduleContent = {},
    profile,
    state = 'modules',
    saveOutcome = 'success',
    initialScreen = 'onboarding',
    initialModuleId = null,
    onExit,
    onModuleUnavailable,
}) => {
    const firstModuleId = initialModuleId ?? Object.keys(moduleContent)[0] ?? null;
    const [screen, setScreen] = useState(initialScreen);
    const [moduleId, setModuleId] = useState(initialScreen === 'module' ? firstModuleId : null);
    const [places, setPlaces] = useState({});
    const [saveFailed, setSaveFailed] = useState(false);
    const rootRef = useRef(null);
    const previousScreen = useRef(screen);

    // Focus lands on the page's h1 after a change of screen, never on the first render.
    useEffect(() => {
        if (previousScreen.current === screen) return;
        previousScreen.current = screen;
        const h1 = rootRef.current?.querySelector('h1');
        if (h1) {
            h1.tabIndex = -1;
            h1.focus();
        }
    }, [screen]);

    const content = moduleId ? moduleContent[moduleId] : null;
    const place = (moduleId && places[moduleId]) || { stepId: COVER_STEP_ID, doneIds: [] };

    const open = (row) => {
        if (!moduleContent[row.id]) {
            onModuleUnavailable?.(row.id);
            return;
        }
        setModuleId(row.id);
        setSaveFailed(false);
        setScreen('module');
    };

    const moveTo = (stepId, doneId) => setPlaces((all) => {
        const before = all[moduleId] ?? { stepId: COVER_STEP_ID, doneIds: [] };
        const doneIds = doneId && !before.doneIds.includes(doneId) ? [...before.doneIds, doneId] : before.doneIds;
        return { ...all, [moduleId]: { stepId, doneIds } };
    });

    const exitToOnboarding = () => {
        setSaveFailed(false);
        setScreen('onboarding');
    };

    const saveAndExit = () => {
        if (saveOutcome === 'failure') {
            setSaveFailed(true);
            return;
        }
        exitToOnboarding();
        onExit?.();
    };

    return (
        <div ref={rootRef}>
            {screen === 'module' && content ? (
                <OnboardingModuleView
                    module={content}
                    profile={profile}
                    currentStepId={place.stepId}
                    doneIds={place.doneIds}
                    saved={Object.keys(places).includes(moduleId) && !saveFailed}
                    saveFailed={saveFailed}
                    onNext={(stepId) => moveTo(stepId, place.stepId)}
                    onBack={(stepId) => moveTo(stepId)}
                    onOpenStep={(stepId) => moveTo(stepId)}
                    onSaveAndExit={saveAndExit}
                    onExitToOnboarding={exitToOnboarding}
                />
            ) : (
                <OnboardingPage state={state} onOpenModule={open} onContinueModule={open} />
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
    /** Called after Save and exit saves. */
    onExit: PropTypes.func,
    /** Called with a module id that has no content yet. */
    onModuleUnavailable: PropTypes.func,
};

export default OnboardingFlow;
