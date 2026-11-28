import React, { useState } from 'react';
import { Button, ButtonGroup, StatusTag, Tag, TextField } from '@/components';
import { Card } from '@/templates';
import { FigureRow, FigureStack } from '@/storybook-docs/ds-docs-layout.jsx';

/**
 * The AI suggestions pattern's example: one AI flag a supervisor decides.
 * The suggestion card, the provenance mark and the evidence block are not
 * components yet, so each is composed here from Card, Tag, StatusTag, Button
 * and TextField.
 *
 *   AcceptEditDismiss   source, reason, evidence, then Accept / Edit / Dismiss and what each leaves behind
 */

/** The width the picture lays out at, in px: docs geometry. */
export const STAGE = 560; // docs-literal

/** What each decision leaves beside the source; the source itself never goes. */
const NOTES = {
    accepted: { appearance: 'success', text: 'Supervisor approved' },
    edited: { appearance: 'info', text: 'Supervisor edited' },
    dismissed: { appearance: 'neutral', text: 'Not a violation' },
};

/** The states in which a person has decided; every other state is still open. */
const DECIDED = ['accepted', 'edited', 'dismissed'];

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

/**
 * TODO(swap): the suggestion card. It becomes the suggestion card when that
 * component ships; the order (source, reason, evidence, decision) stays.
 */
export const AcceptEditDismiss = () => {
    const [decision, setDecision] = useState('open');
    const [reason, setReason] = useState('The session started at 4:00 and the tutor\'s first message is at 4:09.');
    const [draft, setDraft] = useState(reason);
    const editing = decision === 'editing';
    const decided = DECIDED.includes(decision);

    let footer; // a decided suggestion has no footer: nothing is left to choose
    if (editing) {
        footer = (
            <ButtonGroup label="Edit">
                <Button appearance="subtle" text="Cancel" onClick={() => setDecision('open')} />
                <Button appearance="primary" text="Save" onClick={() => { setReason(draft); setDecision('edited'); }} />
            </ButtonGroup>
        );
    } else if (!decided) {
        footer = (
            <ButtonGroup label="Decision">
                <Button appearance="subtle" text="Dismiss" onClick={() => setDecision('dismissed')} />
                <Button text="Edit" onClick={() => { setDraft(reason); setDecision('editing'); }} />
                <Button appearance="primary" text="Accept" onClick={() => setDecision('accepted')} />
            </ButtonGroup>
        );
    }

    return (
        <Card
            surface="default"
            title="Maya joined Leo's session late"
            description={editing ? undefined : reason}
            footer={footer}
        >
            <FigureStack gap="sm">
                <SuggestionMarks source="ai" confidence="High" note={NOTES[decision]} />
                {editing && <TextField label="Reason" value={draft} onChange={(e) => setDraft(e.target.value)} />}
                <EvidenceStandIn />
            </FigureStack>
        </Card>
    );
};
