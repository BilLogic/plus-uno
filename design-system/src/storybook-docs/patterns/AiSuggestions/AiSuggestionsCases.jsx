import React from 'react';
import { CaseSurface } from '@/storybook-docs/lib/case-surface.jsx';
import { showCode } from '@/storybook-docs/lib/show-code.js';
import { FigureStack } from '@/storybook-docs/ds-docs-layout.jsx';
import { SuggestionMarks } from './aiSuggestionsDemo.jsx';
import * as Example from './AiSuggestionsExamples.jsx';
import examplesSource from './AiSuggestionsExamples.jsx?raw';

/**
 * The live do and don't examples on the AI suggestions pattern page: each one
 * is an example from `AiSuggestionsExamples.jsx`, staged on a `CaseSurface`,
 * and Show code prints the example's own source.
 */

export const CODE = showCode(examplesSource, ['SourceKept', 'SourceLost', 'DismissedRecorded', 'DismissedCounted']);

/** Do: the AI source stays after the decision, beside the note that a person approved. */
export const SourceKeptCase = () => <CaseSurface><Example.SourceKept /></CaseSurface>;

/** Don't: the source dropped once a person approves. */
export const SourceLostCase = () => <CaseSurface><Example.SourceLost /></CaseSurface>;

/** Do: a dismissed flag recorded as Not a violation. */
export const DismissedRecordedCase = () => <CaseSurface><Example.DismissedRecorded /></CaseSurface>;

/** Don't: a dismissed flag left as a mark against the tutor. */
export const DismissedCountedCase = () => <CaseSurface><Example.DismissedCounted /></CaseSurface>;

/** The four sources a suggestion can carry, each as its own mark. */
export const WhoSuggestedFigure = () => (
    <FigureStack gap="md">
        <SuggestionMarks source="ai" />
        <SuggestionMarks source="research" />
        <SuggestionMarks source="supervisor" />
        <SuggestionMarks source="ai" note={{ appearance: 'success', text: 'Supervisor approved' }} />
    </FigureStack>
);
