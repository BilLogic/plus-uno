import React, { useState } from 'react';
import { Button, ButtonGroup, StatusTag, Tag, TextField } from '@/components';
import { Card } from '@/templates';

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

const marks = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-md)' };
const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' };

/**
 * TODO(swap): the provenance mark. It becomes the provenance indicator when
 * that component ships; the source Tag and the note stay as they read here.
 */
const ProvenanceMark = ({ note }) => (
    <div style={marks}>
        <Tag type="agent" text="Suggested by AI" />
        <StatusTag appearance="neutral">High confidence</StatusTag>
        {note && <StatusTag appearance={note.appearance}>{note.text}</StatusTag>}
    </div>
);

/**
 * TODO(swap): the evidence block. It becomes the evidence block when that
 * component ships; the excerpt and the recording link stay as they read here.
 */
const EvidenceStandIn = () => (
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
    const decided = decision in NOTES;

    let footer;
    if (editing) {
        footer = (
            <ButtonGroup label="Edit">
                <Button appearance="subtle" text="Cancel" onClick={() => setDecision('open')} />
                <Button appearance="primary" text="Save" onClick={() => { setReason(draft); setDecision('edited'); }} />
            </ButtonGroup>
        );
    } else if (decided) {
        footer = <Button appearance="link" text="Undo" onClick={() => setDecision('open')} />;
    } else {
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
            <div style={stack}>
                <ProvenanceMark note={NOTES[decision]} />
                {editing && <TextField label="Reason" value={draft} onChange={(e) => setDraft(e.target.value)} />}
                <EvidenceStandIn />
            </div>
        </Card>
    );
};
