import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReportCard, { EMPTY_ANSWERS } from '@/flows/toolkit/report/ReportCard.jsx';
import ReportSent from '@/flows/toolkit/report/ReportSent.jsx';
import { REPORT_SESSION } from '@/flows/toolkit/fixtures.js';
import * as stories from './ReportCard.stories.jsx';

export const ANATOMY = [
    { label: 'Reason question', selector: '[id$="-reasons"] .plus-fieldset-legend', component: 'Page-specific', description: 'Group legend "Why didn\'t it happen?" with "Select all that apply."', side: 'start', at: 'middle' },
    { label: 'Reason options', selector: '[id$="-reasons"]', component: 'CheckboxGroup, inline', description: 'Multi-select reasons; each option shows an example in its Tooltip', side: 'start', at: 'end', holds: true },
    { label: 'What happened?', selector: '[id$="-what-happened"]', component: 'TextArea', description: 'Required explanation with placeholder "Say what happened"', side: 'end', at: 'middle' },
    { label: 'Anything to add?', selector: '[id$="-anything-to-add"]', component: 'TextArea', description: 'Optional follow-up note marked "(optional)"', side: 'end', at: 'middle' },
    { label: 'Is there a recording?', selector: '[id$="-has-recording"]', component: 'RadioGroup, soft, inline', description: 'Single-select question asking whether a Zoom recording exists: Yes or No', side: 'end', at: 'end' },
];

export const RULES = [
    'This form lives only in Reflections: it opens from Session information when no attendance was recorded, and from a "Report what happened" row in the Reflections table. It has its own page title and no step tracker, and never appears alongside student reflections.',
    '"What happened?" is required for every reason and "Anything to add?" is marked "(optional)", marking only the minority case.',
    '"Is there a recording?" is asked for every reason.',
    'After Submit the same confirmation Modal as Reflection opens. A double press on Submit does not close it.',
    'Canceled or called-off sessions appear as read-only rows on the schedule and do not owe a reflection or use this form.',
    'Save and exit and the Sidebar back arrow keep every answer until the report is sent. A recording added under Yes is hidden by No, comes back with Yes, and is not sent while it is hidden.',
    'The footer holds Save and exit and Submit only. There is no Back: the Sidebar back arrow returns to Reflections.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16379:34670"
        part="ReportCard"
        flow="Toolkit"
        component={ReportCard}
        stories={stories}
        partWidth="fill"
        defaultProps={{
            session: REPORT_SESSION,
            answers: EMPTY_ANSWERS,
            onAnswersChange: fn(),
            showErrors: false,
            showRecordingError: false,
        }}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Report card',
    component: ReportCard,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: {
        session: REPORT_SESSION,
        answers: EMPTY_ANSWERS,
        onAnswersChange: fn(),
        showErrors: false,
        showRecordingError: false,
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Report card',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="report-form"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Empty = {
    tags: ['!dev'],
    name: 'Empty',
    args: {
        session: REPORT_SESSION,
        answers: EMPTY_ANSWERS,
        showErrors: false,
        showRecordingError: false,
    },
    render: (args) => <ReportCard {...args} />,
};

export const RecordingNo = {
    tags: ['!dev'],
    name: 'Recording: No',
    args: {
        session: REPORT_SESSION,
        answers: {
            ...EMPTY_ANSWERS,
            reasons: ['Technical difficulties'],
            whatHappened: 'School closed early for an assembly; no students joined Zoom after 3:30 PM.',
            hasRecording: 'no',
        },
        showErrors: false,
    },
    render: (args) => <ReportCard {...args} />,
};

export const RecordingYes = {
    tags: ['!dev'],
    name: 'Recording: Yes',
    args: {
        session: REPORT_SESSION,
        answers: {
            ...EMPTY_ANSWERS,
            reasons: ['Participant absence'],
            whatHappened: 'Waited 20 minutes in Zoom; no students joined.',
            hasRecording: 'yes',
        },
        showErrors: false,
    },
    render: (args) => <ReportCard {...args} />,
};

export const SubmitWithGaps = {
    tags: ['!dev'],
    name: 'Submit with gaps',
    args: {
        session: REPORT_SESSION,
        answers: EMPTY_ANSWERS,
        showErrors: true,
    },
    render: (args) => <ReportCard {...args} />,
};

export const Sent = {
    tags: ['!dev'],
    name: 'Sent',
    render: () => (
        <div style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 1.5)' }}>
            <ReportCard session={REPORT_SESSION} answers={EMPTY_ANSWERS} onAnswersChange={fn()} />
            <ReportSent session={REPORT_SESSION} onLeave={fn()} />
        </div>
    ),
};
