import React from 'react';
import { Button, ButtonGroup, StatusTag, Tag } from '@/components';
import { Card } from '@/templates';

/**
 * The AI suggestions page's do and don't examples, as PLUS parts only. Show
 * code prints each one from this file; the surface that holds them lives in
 * `AiSuggestionsCases.jsx`.
 */

const markRow = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 'var(--inline-md)',
};

/** Do: after Accept, the source stays and a note says a person approved it. */
export const SourceKept = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <div style={markRow}>
            <Tag type="agent" text="Suggested by AI" />
            <StatusTag appearance="success">Supervisor approved</StatusTag>
        </div>
    </Card>
);

/** Don't: after Accept, the source is gone and the item reads as a person's own. */
export const SourceLost = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <div style={markRow}>
            <StatusTag appearance="success">Approved</StatusTag>
        </div>
    </Card>
);

/** Do: a dismissed AI flag is recorded as Not a violation, with its source. */
export const DismissedRecorded = () => (
    <Card title="Maya joined Leo's session late" description="The first message is at 4:09.">
        <div style={markRow}>
            <Tag type="agent" text="Suggested by AI" />
            <StatusTag appearance="neutral">Not a violation</StatusTag>
        </div>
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
