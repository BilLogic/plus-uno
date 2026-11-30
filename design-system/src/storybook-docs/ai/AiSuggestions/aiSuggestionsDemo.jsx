import React from 'react';
import { EvidenceBlock } from '@/components';
import SuggestionCard from '../SuggestionCard/SuggestionCard.jsx';

/**
 * The AI suggests, you decide page's example: one AI flag a supervisor decides, as the
 * suggestion card with an evidence block in its slot.
 *
 *   AcceptEditDismiss   source, reason, evidence, then Accept / Edit / Dismiss and what each leaves behind
 */

/** The width the picture lays out at, in px: docs geometry. */
export const STAGE = 560; // docs-literal

/** The evidence a flag rests on: the claim line, and the recording at that moment. */
export const FlagEvidence = () => (
    <EvidenceBlock
        lines={[{ speaker: 'Maya', time: '4:09', text: 'Sorry, my link was slow today.', isClaim: true }]}
        recording={{ href: 'https://recordings.example/session-12', start: 549, end: 556, time: '4:09' }}
    />
);

/** One AI flag a supervisor decides: the suggestion card, with the evidence block in its slot. */
export const AcceptEditDismiss = () => (
    <SuggestionCard
        item={{ id: 'flag-1' }}
        kind="flag"
        confidence="High"
        title="Maya joined Leo's session late"
        reason="The session started at 4:00 and the tutor's first message is at 4:09."
        evidence={<FlagEvidence />}
    />
);
