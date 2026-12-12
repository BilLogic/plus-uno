import React from 'react';
import PropTypes from 'prop-types';

import { Button, DynamicTable, Skeleton, StatusTag, Tooltip } from '@/components';
import { Table } from '@/templates';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Disabled', 'Indicators', 'Loading'];

/** How each step status reads in the Status column. */
const STATUS = {
    done: { text: 'Done', appearance: 'success' },
    'in-progress': { text: 'In progress', appearance: 'info' },
    locked: { text: 'Locked', appearance: 'neutral' },
    'not-started': { text: 'Not started', appearance: 'neutral' },
};

const subtle = { color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' };
const titleCell = { display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' };

const headOf = (noun) => ({
    cells: [
        { key: 'title', content: noun },
        { key: 'time', content: 'Time' },
        { key: 'status', content: 'Status' },
        { key: 'action', content: 'Action', isLabelHidden: true, align: 'end' },
    ],
});

/** A locked title: it takes focus, so its tooltip naming the prerequisite reaches the keyboard too. */
const LockedTitle = ({ id, title, tip }) => (
    <>
        <Tooltip text={tip}>
            <span tabIndex={0} aria-describedby={id} style={{ color: 'var(--ds-text-subtlest)' }}>{title}</span>
        </Tooltip>
        <span id={id} className="visually-hidden">{tip}</span>
    </>
);

LockedTitle.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
};

const stepRow = (step, { onOpen, onAction }) => {
    const status = STATUS[step.status];
    return {
        key: step.id,
        cells: [
            {
                key: step.number,
                content: (
                    <span style={titleCell}>
                        <span style={subtle}>{step.number}</span>
                        {step.status === 'locked' ? (
                            <LockedTitle id={`${step.id}-lock-tip`} title={step.title} tip={step.lockTip} />
                        ) : (
                            <Button appearance="link" text={step.title} onClick={() => onOpen?.(step)} />
                        )}
                    </span>
                ),
            },
            { key: step.minutes, content: <span style={subtle}>{step.time}</span> },
            { key: status.text, content: <StatusTag appearance={status.appearance}>{status.text}</StatusTag> },
            {
                key: 'action',
                content: step.action ? (
                    <Button spacing="compact" text={step.action} onClick={() => onAction?.(step)} />
                ) : null,
            },
        ],
    };
};

/** One loading row: the number, the title, the time and the status, at their own widths. */
const skeletonRow = (key, titleWidth) => ({
    key,
    cells: [
        {
            key: 'title',
            content: (
                <span style={titleCell}>
                    <Skeleton shape="text" width={20} height={12} />
                    <Skeleton shape="text" width={titleWidth} height={16} />
                </span>
            ),
        },
        { key: 'time', content: <Skeleton shape="text" width={44} height={12} /> },
        { key: 'status', content: <Skeleton shape="rect" width={48} height={20} /> },
        { key: 'action', content: null },
    ],
});

const MODULE_SKELETON_WIDTHS = [120, 120, 180, 220, 120, 96, 136, 144, 152, 188];
const LESSON_SKELETON_WIDTHS = [176, 128, 204, 228, 132];

/**
 * One of the two step tables: a heading with its count, then the steps with
 * their number, title, time, status and the one action a row has.
 */
const StepsTable = ({ title, noun, meta, rows, isLoading, skeletonWidths, onOpen, onAction }) => (
    <Table title={title} description={isLoading ? undefined : meta}>
        <DynamicTable
            label={title}
            head={headOf(noun)}
            rows={isLoading
                ? skeletonWidths.map((width, i) => skeletonRow(`loading-${i}`, width))
                : rows.map((step) => stepRow(step, { onOpen, onAction }))}
        />
    </Table>
);

StepsTable.propTypes = {
    title: PropTypes.string.isRequired,
    noun: PropTypes.string.isRequired,
    meta: PropTypes.string,
    rows: PropTypes.arrayOf(PropTypes.object),
    isLoading: PropTypes.bool,
    skeletonWidths: PropTypes.arrayOf(PropTypes.number).isRequired,
    onOpen: PropTypes.func,
    onAction: PropTypes.func,
};

const stepShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    number: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    minutes: PropTypes.number.isRequired,
    time: PropTypes.string.isRequired,
    status: PropTypes.oneOf(Object.keys(STATUS)).isRequired,
    action: PropTypes.string,
    lockTip: PropTypes.string,
});

/** The modules table on its own, for the finished steps folded under the certificate. */
export const ModulesTable = ({ modules, isLoading = false, onOpenModule, onContinueModule }) => (
    <StepsTable
        title="Onboarding modules"
        noun="Module"
        meta={modules?.meta}
        rows={modules?.rows ?? []}
        isLoading={isLoading}
        skeletonWidths={MODULE_SKELETON_WIDTHS}
        onOpen={onOpenModule}
        onAction={onContinueModule}
    />
);

ModulesTable.propTypes = {
    modules: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    isLoading: PropTypes.bool,
    onOpenModule: PropTypes.func,
    onContinueModule: PropTypes.func,
};

/** The lessons table on its own, for the finished steps folded under the certificate. */
export const LessonsTable = ({ lessons, isLoading = false, onOpenLesson, onStartLesson }) => (
    <StepsTable
        title="Lessons"
        noun="Lesson"
        meta={lessons?.meta}
        rows={lessons?.rows ?? []}
        isLoading={isLoading}
        skeletonWidths={LESSON_SKELETON_WIDTHS}
        onOpen={onOpenLesson}
        onAction={onStartLesson}
    />
);

LessonsTable.propTypes = {
    lessons: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    isLoading: PropTypes.bool,
    onOpenLesson: PropTypes.func,
    onStartLesson: PropTypes.func,
};

/**
 * Onboarding steps: the ten modules in strict order, then the five lessons
 * open alongside them. A done or current module opens; a later one is locked,
 * and its title says which module unlocks it.
 */
const OnboardingSteps = ({
    modules,
    lessons,
    isLoading = false,
    onOpenModule,
    onContinueModule,
    onOpenLesson,
    onStartLesson,
}) => (
    <div data-testid="onboarding-steps" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', minInlineSize: 0 }}>
        <ModulesTable modules={modules} isLoading={isLoading} onOpenModule={onOpenModule} onContinueModule={onContinueModule} />
        <LessonsTable lessons={lessons} isLoading={isLoading} onOpenLesson={onOpenLesson} onStartLesson={onStartLesson} />
    </div>
);

OnboardingSteps.propTypes = {
    /** The modules: `meta` ("4 of 10 done") and one row per module, in order. */
    modules: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    /** The lessons: `meta` ("2 of 5 done") and one row per lesson. */
    lessons: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    /** Onboarding is loading: each table keeps its heading and draws skeleton rows. */
    isLoading: PropTypes.bool,
    /** A done or current module's title: called with the row. */
    onOpenModule: PropTypes.func,
    /** The current module's Continue module (or Start module): called with the row. */
    onContinueModule: PropTypes.func,
    /** A lesson's title: called with the row. */
    onOpenLesson: PropTypes.func,
    /** A lesson's Start: called with the row. */
    onStartLesson: PropTypes.func,
};

export default OnboardingSteps;
