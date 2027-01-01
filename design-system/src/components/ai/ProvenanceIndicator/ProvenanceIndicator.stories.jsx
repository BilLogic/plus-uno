import React from 'react';
import { expect, within } from 'storybook/test';

import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import ProvenanceIndicator, { PROVENANCE_DECISIONS, PROVENANCE_SOURCES } from './ProvenanceIndicator';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `ProvenanceIndicator` — who suggested an item, and what a supervisor did
 * with it: a source Tag, then a note once the item is approved or edited.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and the vitest file beside it checks the same props.
 * Every assertion is one a person could make: the words on screen, the words a
 * screen reader hears, the note beside the source. Never a class name.
 */

export default {
    title: 'AI UI/Components/Provenance indicator',
    component: ProvenanceIndicator,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A small mark saying who suggested an item: the AI, the Research team or a supervisor, '
                    + 'with a note when a supervisor approved or edited it.',
            },
        },
    },
    argTypes: groupArgTypes(ProvenanceIndicator, {
        source: { control: 'inline-radio', options: PROVENANCE_SOURCES },
        decision: { control: 'inline-radio', options: PROVENANCE_DECISIONS },
        name: { control: 'text' },
        className: { control: false },
    }),
};

const column = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' };

/* ----------------------------------------------------------------- stories */

/** The three sources, each with its short visible label. */
export const Sources = () => (
    <div style={column}>
        <ProvenanceIndicator source="ai" />
        <ProvenanceIndicator source="research-team" />
        <ProvenanceIndicator source="supervisor" />
    </div>
);

/**
 * Each source shows its short label and is announced in full: "Suggested by
 * AI", "Suggested by the Research team", "Suggested by your supervisor". The
 * visible label is hidden from assistive technology so the words are heard once.
 */
Sources.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const [label, spoken] of [
        ['AI', 'Suggested by AI'],
        ['Research team', 'Suggested by the Research team'],
        ['Supervisor', 'Suggested by your supervisor'],
    ]) {
        await expect(canvas.getByText(label), `${label} is on screen`).toBeVisible();
        await expect(canvas.getByText(spoken), `${spoken} is announced`).toBeInTheDocument();
        await expect(canvas.getByText(label).closest('[aria-hidden="true"]'), `${label} is not read twice`).not.toBeNull();
    }
    // The AI is a plain Tag led by the generate icon, not the agent Tag.
    await expect(canvas.getByText('AI').closest('[aria-hidden="true"]').querySelector('svg'), 'the AI leads with its icon').not.toBeNull();
};

/** What a supervisor's decision leaves beside an AI item. */
export const Decisions = () => (
    <div style={column}>
        <ProvenanceIndicator source="ai" />
        <ProvenanceIndicator source="ai" decision="approved" />
        <ProvenanceIndicator source="ai" decision="edited" />
    </div>
);

/**
 * An approved or edited item keeps its source and gains a note one `inline-sm`
 * away: "Supervisor approved" or "Supervisor edited".
 */
Decisions.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByText('Suggested by AI')).toHaveLength(3);
    const approved = canvas.getByText('Supervisor approved');
    const edited = canvas.getByText('Supervisor edited');
    await expect(approved).toBeVisible();
    await expect(edited).toBeVisible();

    const root = approved.closest('.plus-provenance');
    await expect(px(getComputedStyle(root).columnGap), 'the note sits one inline-sm from the source')
        .toBe(tokenLength(canvasElement, '--inline-sm'));
    await expect(approved.closest('[aria-hidden="true"]'), 'the note is read').toBeNull();
};

/** A supervisor's own suggestion never shows a decision note. */
export const SupervisorNeverDecided = () => (
    <div style={column}>
        <ProvenanceIndicator source="supervisor" decision="approved" />
        <ProvenanceIndicator source="supervisor" decision="edited" />
    </div>
);

SupervisorNeverDecided.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('Supervisor approved')).toBeNull();
    await expect(canvas.queryByText('Supervisor edited')).toBeNull();
    await expect(canvas.getAllByText('Suggested by your supervisor')).toHaveLength(2);
};

/** A team or supervisor can be named in place of the generic label. */
export const Named = () => (
    <div style={column}>
        <ProvenanceIndicator source="supervisor" name="Ms. Rivera" />
        <ProvenanceIndicator source="research-team" name="Learning science" decision="approved" />
    </div>
);

Named.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Ms. Rivera')).toBeVisible();
    await expect(canvas.getByText('Suggested by Ms. Rivera')).toBeInTheDocument();
    await expect(canvas.getByText('Learning science')).toBeVisible();
    await expect(canvas.getByText('Suggested by Learning science')).toBeInTheDocument();
    await expect(canvas.queryByText('Supervisor')).toBeNull();
    await expect(canvas.queryByText('Research team')).toBeNull();
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => <ProvenanceIndicator {...args} />;
Interactive.args = { source: 'ai', decision: 'none' };

/** The controls drive `source`, `decision` and `name`. */
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Suggested by AI')).toBeInTheDocument();
};

/** At rest: the source alone. An indicator is a label, not a control, so this is its one state. */
export const Rest = () => <ProvenanceIndicator source="research-team" />;

Rest.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.getByText('Suggested by the Research team')).toBeInTheDocument();
};
