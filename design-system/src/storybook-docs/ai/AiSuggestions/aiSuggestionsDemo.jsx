import React from 'react';
import { Button, StatusTag, Tag } from '@/components';
import { Card } from '@/templates';
import { FigureRow } from '@/storybook-docs/ds-docs-layout.jsx';
import SuggestionCard from '../SuggestionCard/SuggestionCard.jsx';

/**
 * The AI suggestions page's example: one AI flag a supervisor decides.
 * The decision lives in `SuggestionCard`. The provenance mark and the evidence
 * block are not swapped in here yet, so each is composed from Card, Tag,
 * StatusTag and Button.
 *
 *   AcceptEditDismiss   the suggestion card: source, reason, evidence, then Accept / Edit / Dismiss and what each leaves behind
 */

/** The width the picture lays out at, in px: docs geometry. */
export const STAGE = 560; // docs-literal

/** Who suggested it: the source Tag each kind of suggestion carries. */
const SOURCES = {
    ai: { type: 'agent', text: 'Suggested by AI' },
    research: { type: 'team', text: 'Suggested by the Research team' },
    supervisor: { type: 'person', text: 'Suggested by your supervisor' },
};

/**
 * TODO(swap): the provenance mark and its notes. They become the provenance
 * indicator when that component ships; the source Tag, the confidence band
 * (an AI flag's only) and the note stay as they read here.
 */
export const SuggestionMarks = ({ source = 'ai', confidence, note }) => (
    <FigureRow gap="sm" justify="start">
        <Tag type={SOURCES[source].type} text={SOURCES[source].text} />
        {confidence && <StatusTag appearance="neutral">{`${confidence} confidence`}</StatusTag>}
        {note && <StatusTag appearance={note.appearance}>{note.text}</StatusTag>}
    </FigureRow>
);

/**
 * TODO(swap): the evidence block. It becomes the evidence block when that
 * component ships; the excerpt and the recording link stay as they read here.
 */
export const EvidenceStandIn = () => (
    <Card surface="sunken" title="Evidence" description="Maya, 4:09: Sorry, my link was slow today.">
        <Button appearance="link" text="Open recording" />
    </Card>
);

/** One AI flag a supervisor decides: the suggestion card, with the evidence stand-in in its slot. */
export const AcceptEditDismiss = () => (
    <SuggestionCard
        item={{ id: 'flag-1' }}
        kind="flag"
        confidence="High"
        title="Maya joined Leo's session late"
        reason="The session started at 4:00 and the tutor's first message is at 4:09."
        evidence={<EvidenceStandIn />}
    />
);
