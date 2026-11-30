import React from 'react';
import { CaseSurface } from '@/storybook-docs/lib/case-surface.jsx';
import { showCode } from '@/storybook-docs/lib/show-code.js';
import { FigureStack } from '@/storybook-docs/ds-docs-layout.jsx';
import { ProvenanceIndicator } from '@/components';
import * as Example from './AiSuggestionsExamples.jsx';
import examplesSource from './AiSuggestionsExamples.jsx?raw';

/**
 * The live do and don't examples on the AI suggests, you decide page: each one
 * is an example from `AiSuggestionsExamples.jsx`, staged on a `CaseSurface`,
 * and Show code prints the example's own source.
 */

export const CODE = showCode(examplesSource, ['SourceKept', 'SourceLost', 'DismissedRecorded', 'DismissedCounted', 'BandShown', 'RawNumber']);

/** Do: the AI source stays after the decision, beside the note that a person approved. */
export const SourceKeptCase = () => <CaseSurface><Example.SourceKept /></CaseSurface>;

/** Don't: the source dropped once a person approves. */
export const SourceLostCase = () => <CaseSurface><Example.SourceLost /></CaseSurface>;

/** Do: a dismissed flag recorded as Not a violation. */
export const DismissedRecordedCase = () => <CaseSurface><Example.DismissedRecorded /></CaseSurface>;

/** Don't: a dismissed flag left as a mark against the tutor. */
export const DismissedCountedCase = () => <CaseSurface><Example.DismissedCounted /></CaseSurface>;

/** Do: confidence as a band beside the source. */
export const BandShownCase = () => <CaseSurface><Example.BandShown /></CaseSurface>;

/** Don't: a raw confidence number. */
export const RawNumberCase = () => <CaseSurface><Example.RawNumber /></CaseSurface>;

/** The sources a suggestion can carry, and an AI item a supervisor decided, each as its own mark. */
export const WhoSuggestedFigure = () => (
    <FigureStack gap="md">
        <ProvenanceIndicator source="ai" />
        <ProvenanceIndicator source="research-team" />
        <ProvenanceIndicator source="supervisor" />
        <ProvenanceIndicator source="ai" decision="approved" />
    </FigureStack>
);
