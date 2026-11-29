import React from 'react';
import { Button, ButtonGroup, ProvenanceIndicator, StatusTag } from '@/components';
import { Card } from '@/templates';

/**
 * The AI suggests, you decide page's do and don't examples, as PLUS parts only. Show
 * code prints each one from this file; the surface that holds them lives in
 * `AiSuggestionsCases.jsx`.
 */

/** Do: after Accept, the source stays and a note says a person approved it. */
export const SourceKept = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <ProvenanceIndicator source="ai" decision="approved" />
    </Card>
);

/** Don't: after Accept, the source is gone and the item reads as a person's own. */
export const SourceLost = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <StatusTag appearance="success">Approved</StatusTag>
    </Card>
);

/** Do: a dismissed AI flag is recorded as Not a violation, with its source. */
export const DismissedRecorded = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <ProvenanceIndicator source="ai" />
        <StatusTag appearance="neutral">Not a violation</StatusTag>
    </Card>
);

/** Don't: a dismissed AI flag left to count against the tutor, with the choices renamed. */
export const DismissedCounted = () => (
    <Card
        title="Maya joined Leo's session late"
        description="The first message is at 4:09."
        footer={(
            <ButtonGroup label="Decision">
                <Button appearance="subtle" text="Skip" />
                <Button appearance="primary" text="Approve" />
            </ButtonGroup>
        )}
    >
        <StatusTag appearance="danger">Unexcused</StatusTag>
    </Card>
);


/** Do: the source, and the confidence as a band. */
export const BandShown = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <ProvenanceIndicator source="ai" />
        <StatusTag appearance="neutral">High confidence</StatusTag>
    </Card>
);

/** Don't: a raw number, with no source. */
export const RawNumber = () => (
    <Card title="Maya joined Leo's session late" description="Confidence 0.87" />
);
