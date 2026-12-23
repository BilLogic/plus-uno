import React, { useRef, useState } from 'react';

import { Button, FooterActions, LinkButton, Sidebar, Skeleton, Frame } from '@/components';
import { StepStage } from '@/lib/navigationMotion';
import { BrowserWindow } from './docs-page-parts.jsx';
import { ScreenStage } from './fit-stage.jsx';
import { typeStyle } from './type-style.js';
import { ACCOUNT } from './docs-demo-parts.jsx';

/**
 * The multi-step task, shared by the Frame, Form and Common actions pages: one
 * task in the Frame's inner sidebar. Its steps are the rows (done ones tick and
 * stay pressable; steps past the answers are off), the Page holds the task's
 * name and the step's body, and the footer along the bottom holds Save and exit
 * as a link at the left edge, with Back (from the second step) and Next (Finish on the last step) in
 * tracks 3 and 4: FooterActions' filled buttons at default spacing, 32 high,
 * in a 52 bar under its hairline.
 */

/** The browser body's height on the docs page: docs geometry, in px. */
export const WINDOW_HEIGHT = 440; // docs-literal
/** The width the window lays out at on a docs page, wide enough that the Sidebar docks. */
export const TASK_STAGE = 1100; // docs-literal: keeps the Frame at or above 1024 inside the window's border
/** A Modal or Panel footer's height: 48px (--footer-height, one spacious button). */
export const BAR_TOKEN = '--footer-height';
/** The task's footer under its hairline: 52px (--frame-footer-height) */
export const TASK_BAR_TOKEN = '--frame-footer-height';

export const TASK_STEPS = ['Student', 'Schedule', 'Goals', 'Materials', 'Review'];

/** One step list for a stepper in a Modal: visited steps come back, the rest wait. */
export const stepItems = (labels, at, go) => labels.map((label, i) => ({
    id: label.toLowerCase(),
    label,
    status: i < at ? 'visited' : i === at ? 'current' : 'unvisited',
    ...(i < at ? { onClick: () => go(i) } : {}),
}));

/** The inner sidebar's rows for a task: done steps tick, steps past the answers are off. */
export const taskRows = (labels, at, furthest) => labels.map((label, i) => ({
    id: label.toLowerCase(),
    text: label,
    done: i < furthest,
    disabled: i > furthest,
    disabledText: 'Answer the steps before it first.',
}));

/**
 * One task in the Frame: the Sidebar's inner mode lists the steps, the Page
 * holds the title and the body, and the footer holds Save and exit with Back
 * and Next. `onSaveAndExit` and `onBack` (the inner sidebar's Back) are called
 * when pressed; nothing here leaves the task.
 */
export const MultiStepTask = ({
    count = 5,
    start = 1,
    labels: given,
    title = 'Plan a tutoring term',
    areaLabel = 'Home',
    onSaveAndExit,
    onLeave,
    children,
}) => {
    const labels = given ?? TASK_STEPS.slice(0, count);
    const [at, setAt] = useState(start);
    const [furthest, setFurthest] = useState(start);
    const last = at === labels.length - 1;
    const titleRef = useRef(null);
    const go = (index) => {
        setAt(index);
        setFurthest((f) => Math.max(f, index));
    };
    // A new step opens at its top, with focus on the title.
    const move = (index) => {
        go(index);
        titleRef.current?.focus();
        titleRef.current?.scrollIntoView({ block: 'nearest' });
    };
    return (
        <div style={{ blockSize: '100%' }}>
            <Frame
                surfaceDirect
                sidebarDocked
                sidebar={(
                    <Sidebar
                        user="tutor"
                        account={ACCOUNT}
                        storageKey={null}
                        activeId={labels[at].toLowerCase()}
                        onSelect={(id) => go(labels.findIndex((label) => label.toLowerCase() === id))}
                        inner={{ areaLabel, rows: taskRows(labels, at, furthest), label: 'Steps' }}
                        onBack={onLeave ?? (() => {})}
                    />
                )}
            >
                {/* The footer runs to the Frame's foot over the surface's bottom pad. */}
                <div data-probe="task-page" style={{ display: 'flex', flexDirection: 'column', blockSize: 'calc(100% + var(--page-pad))', minBlockSize: 0, marginBlockEnd: 'calc(-1 * var(--page-pad))' }}>
                    <div
                        data-probe="task-body"
                        style={{
                            flex: '1 1 auto',
                            minBlockSize: 0,
                            overflowY: 'auto',
                            padding: 'var(--page-pad)',
                            // The hairline sits on the body's edge, so the footer below it starts at the hairline.
                            borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                            boxSizing: 'border-box',
                        }}
                    >
                        <div style={{ maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}>
                            <h1 ref={titleRef} tabIndex={-1} style={{ margin: 0, marginBlockEnd: 'var(--stack-md)', ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>{title}</h1>
                            <StepStage step={at} axis="down" maxSteps={labels.length} labels={labels}>
                                {(typeof children === 'function' ? children(at) : children) ?? <Skeleton preset="text" lines={4} />}
                            </StepStage>
                        </div>
                    </div>
                    <div
                        role="group"
                        aria-label="Task actions"
                        data-probe="bar"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            blockSize: `var(${TASK_BAR_TOKEN})`,
                            flex: '0 0 auto',
                            boxSizing: 'border-box',
                            overflow: 'hidden',
                            paddingInline: 'var(--page-pad)',
                            background: 'var(--ds-surface)',
                        }}
                    >
                        <FooterActions
                            data-probe="bar-column"
                            style={{ inlineSize: '100%', maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}
                            leadingAction={<LinkButton text="Save and exit" href="#save-and-exit" appearance="link" spacing="default" onClick={(event) => { event.preventDefault(); onSaveAndExit?.(); }} />}
                        >
                            {at > 0 && <Button text="Back" spacing="default" onClick={() => move(at - 1)} />}
                            {/* Its own key per step, so the rest of a double press reaches nothing. */}
                            <Button key={`next-${at}`} text={last ? 'Finish' : 'Next'} appearance="primary" spacing="default" onClick={() => !last && move(at + 1)} />
                        </FooterActions>
                    </div>
                </div>
            </Frame>
        </div>
    );
};

/** The task in its window: on a docs page it reflows with the canvas and scales below the Page's floor (or scrolls horizontally when `scrollable`). */
export const MultiStepTaskType = ({ address = 'app.plus.org/terms/new', scrollable = false, ...props }) => (
    <ScreenStage width={TASK_STAGE} fluid scrollable={scrollable}>
        <BrowserWindow address={address} height={WINDOW_HEIGHT}>
            <MultiStepTask {...props} />
        </BrowserWindow>
    </ScreenStage>
);
