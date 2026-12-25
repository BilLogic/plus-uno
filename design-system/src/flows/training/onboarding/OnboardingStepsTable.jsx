import React from 'react';
import PropTypes from 'prop-types';

import {
    DynamicTable,
    Image,
    ROW_ACTION_WIDTH,
    RowAction,
    RowLink,
    Skeleton,
    StatusTag,
    Table,
} from '@/components';

import { DescribedText } from '@/flows/shared/describedControls.jsx';
import { useWindowNarrow } from '@/lib/pageWidth';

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
// The step number keeps one width, so two-digit numbers do not push their title right.
const number = { ...subtle, inlineSize: 'var(--image-sm)', flex: 'none' };
const titleCell = { display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' };

// The cover slot: 16:9, as wide as the large image size, so its height stays
// under the compact Button that sets the row height. It is drawn on every
// row of the table, empty or not, so titles start at the same left edge.
const coverSlot = {
    flex: 'none',
    inlineSize: 'var(--image-lg)',
    aspectRatio: '16 / 9',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
};
const coverImage = { inlineSize: '100%', blockSize: '100%', objectFit: 'cover' };

/** A step's cover thumbnail, decorative: the title names the row. */
const Cover = ({ src }) => (
    <span style={coverSlot} aria-hidden="true">
        {src ? <Image src={src} alt="" style={coverImage} /> : null}
    </span>
);

Cover.propTypes = { src: PropTypes.string };

// The columns. Every column but the title sets a width, so the two tables
// line up and the title takes the room left. The widths are steps of the
// smallest width token: a time, the widest status tag, and a row's action.
const WIDTH = {
    time: 'calc(var(--width-500) * 1.2)',
    status: 'calc(var(--width-500) * 1.6)',
    action: ROW_ACTION_WIDTH,
};

const headOf = (noun) => ({
    cells: [
        { key: 'title', content: noun },
        { key: 'time', content: 'Time', width: WIDTH.time },
        { key: 'status', content: 'Status', width: WIDTH.status },
        { key: 'action', content: 'Action', isLabelHidden: true, align: 'end', width: WIDTH.action },
    ],
});

/** A locked title: it takes focus, so its tooltip naming the prerequisite reaches the keyboard too. */
const LockedTitle = ({ id, title, tip }) => (
    <DescribedText id={id} tip={tip} style={{ color: 'var(--ds-text-subtlest)' }}>{title}</DescribedText>
);

LockedTitle.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
};

const stepRow = (step, { onOpen, onAction, hasCovers }) => {
    const status = STATUS[step.status];
    return {
        key: step.id,
        // A locked step opens nothing, so its row is not one to press.
        onClick: step.status === 'locked' ? undefined : () => onOpen?.(step),
        cells: [
            {
                key: step.number,
                content: (
                    <span style={titleCell}>
                        <span style={number}>{step.number}</span>
                        {hasCovers ? <Cover src={step.cover} /> : null}
                        {step.status === 'locked' ? (
                            <LockedTitle id={`${step.id}-lock-tip`} title={step.title} tip={step.lockTip} />
                        ) : (
                            <RowLink href={`#step-${step.id}`} onOpen={() => onOpen?.(step)}>{step.title}</RowLink>
                        )}
                    </span>
                ),
            },
            { key: step.minutes, content: <span style={subtle}>{step.time}</span> },
            { key: status.text, content: <StatusTag appearance={status.appearance}>{status.text}</StatusTag> },
            {
                key: 'action',
                content: step.action ? (
                    <RowAction
                        word={step.action}
                        label={`${step.action}: ${step.title}`}
                        onClick={() => onAction?.(step)}
                    />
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
        { key: 'status', content: <Skeleton shape="text" width={48} height={20} /> },
        { key: 'action', content: null },
    ],
});

const MODULE_SKELETON_WIDTHS = [120, 120, 180, 220, 120, 96, 136, 144, 152, 188];
const LESSON_SKELETON_WIDTHS = [176, 128, 204, 228, 132];

/**
 * One of the two step tables: a heading with its count, then the steps with
 * their number, title, time, status and the one action a row has. Folded
 * under the certificate it draws no heading or count, since the fold names
 * it; the table keeps its name for screen readers.
 */
const StepsTable = ({ title, noun, meta, rows, isLoading, isFolded = false, skeletonWidths, onOpen, onAction }) => {
    // On a small screen the covers drop out, so the titles have their room beside the action.
    const isNarrow = useWindowNarrow();
    return (
        <Table title={isFolded ? undefined : title} description={isLoading || isFolded ? undefined : meta}>
            <DynamicTable
                // A table with no action to press, loading or finished, has nothing to keep in view.
                isEndFrozen={rows?.some((step) => step.action)}
                label={title}
                head={headOf(noun)}
                rows={isLoading
                    ? skeletonWidths.map((width, i) => skeletonRow(`loading-${i}`, width))
                    : rows.map((step) => stepRow(step, { onOpen, onAction, hasCovers: !isNarrow && rows.some((row) => row.cover) }))}
            />
        </Table>
    );
};

StepsTable.propTypes = {
    title: PropTypes.string.isRequired,
    noun: PropTypes.string.isRequired,
    meta: PropTypes.string,
    rows: PropTypes.arrayOf(PropTypes.object),
    isLoading: PropTypes.bool,
    isFolded: PropTypes.bool,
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
    /** The step's cover picture (a URL); without one its title keeps its place. */
    cover: PropTypes.string,
    lockTip: PropTypes.string,
});

/** The modules table on its own, for the finished steps folded under the certificate. */
export const ModulesTable = ({ modules, isLoading = false, isFolded = false, onOpenModule }) => (
    <StepsTable
        title="Onboarding modules"
        noun="Module"
        meta={modules?.meta}
        rows={modules?.rows ?? []}
        isLoading={isLoading}
        isFolded={isFolded}
        skeletonWidths={MODULE_SKELETON_WIDTHS}
        onOpen={onOpenModule}
    />
);

ModulesTable.propTypes = {
    modules: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    isLoading: PropTypes.bool,
    /** Folded under the certificate: no heading or count, the table keeps its name. */
    isFolded: PropTypes.bool,
    onOpenModule: PropTypes.func,
};

/** The lessons table on its own, for the finished steps folded under the certificate. */
export const LessonsTable = ({ lessons, isLoading = false, isFolded = false, onOpenLesson, onStartLesson }) => (
    <StepsTable
        title="Lessons"
        noun="Lesson"
        meta={lessons?.meta}
        rows={lessons?.rows ?? []}
        isLoading={isLoading}
        isFolded={isFolded}
        skeletonWidths={LESSON_SKELETON_WIDTHS}
        onOpen={onOpenLesson}
        onAction={onStartLesson}
    />
);

LessonsTable.propTypes = {
    lessons: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    isLoading: PropTypes.bool,
    /** Folded under the certificate: no heading or count, the table keeps its name. */
    isFolded: PropTypes.bool,
    onOpenLesson: PropTypes.func,
    onStartLesson: PropTypes.func,
};

/**
 * Onboarding steps: the ten modules in strict order, then the five lessons
 * open alongside them. A done or current module opens from its title; a later
 * one is locked, and its title says which module unlocks it. The step the
 * page's card starts has no button of its own here.
 */
const OnboardingStepsTable = ({
    modules,
    lessons,
    isLoading = false,
    onOpenModule,
    onOpenLesson,
    onStartLesson,
}) => (
    <div data-testid="onboarding-steps" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', minInlineSize: 0 }}>
        <ModulesTable modules={modules} isLoading={isLoading} onOpenModule={onOpenModule} />
        <LessonsTable lessons={lessons} isLoading={isLoading} onOpenLesson={onOpenLesson} onStartLesson={onStartLesson} />
    </div>
);

OnboardingStepsTable.propTypes = {
    /** The modules: `meta` ("4 of 10 done") and one row per module, in order. */
    modules: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    /** The lessons: `meta` ("2 of 5 done") and one row per lesson. */
    lessons: PropTypes.shape({ meta: PropTypes.string, rows: PropTypes.arrayOf(stepShape) }),
    /** Onboarding is loading: each table keeps its heading and draws skeleton rows. */
    isLoading: PropTypes.bool,
    /** A done or current module's title: called with the row. */
    onOpenModule: PropTypes.func,
    /** A lesson's title: called with the row. */
    onOpenLesson: PropTypes.func,
    /** A lesson's Start: called with the row. */
    onStartLesson: PropTypes.func,
};

export default OnboardingStepsTable;
