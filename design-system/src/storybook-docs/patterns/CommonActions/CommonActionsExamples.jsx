import React from 'react';
import { Button, ButtonGroup, DynamicTable, Fieldset, FooterActions, Modal, ROW_ACTION_WIDTH, RowAction, StatusTag, TextField } from '@/components';

/**
 * The Common actions page's do and don't examples, as PLUS parts only. Show
 * code prints each one from this file; the surface and stand-in screen that
 * hold them live in `CommonActionsCases.jsx`.
 */

const buttonRow = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--stack-md)',
    marginBlockStart: 'var(--stack-lg)',
};

/** Stands in for a save that takes two seconds. */
const saveSession = () => new Promise((done) => {
    setTimeout(done, 2000);
});

export const SendReturned = () => (
    <Button appearance="primary" text="Save session" onClick={() => saveSession()} />
);

export const SendDropped = () => (
    <Button appearance="primary" text="Save session" onClick={() => { saveSession(); }} />
);

export const OnePrimary = () => (
    <>
        <Fieldset legend="Session">
            <TextField label="Student" defaultValue="Ana Ruiz" />
        </Fieldset>
        <div style={buttonRow}>
            <Button appearance="primary" text="Save session" />
            <Button appearance="default" text="Save draft" />
        </div>
    </>
);

export const TwoPrimaries = () => (
    <>
        <Fieldset legend="Session">
            <TextField label="Student" defaultValue="Ana Ruiz" />
        </Fieldset>
        <div style={buttonRow}>
            <Button appearance="primary" text="Save session" />
            <Button appearance="primary" text="Save draft" />
        </div>
    </>
);

export const PageButtonsLeft = () => (
    <>
        <Fieldset legend="Session">
            <TextField label="Student" defaultValue="Ana Ruiz" />
            <TextField label="Site" defaultValue="Lincoln Middle" />
        </Fieldset>
        <div style={{ ...buttonRow, justifyContent: 'flex-start' }}>
            <Button appearance="primary" text="Save session" />
            <Button appearance="subtle" text="Cancel" />
        </div>
    </>
);

export const PageButtonsFarRight = () => (
    <>
        <Fieldset legend="Session">
            <TextField label="Student" defaultValue="Ana Ruiz" />
            <TextField label="Site" defaultValue="Lincoln Middle" />
        </Fieldset>
        <div style={{ ...buttonRow, justifyContent: 'flex-end' }}>
            <Button appearance="subtle" text="Cancel" />
            <Button appearance="primary" text="Save session" />
        </div>
    </>
);

export const ModalFooterTracks = () => (
    <Modal
        open
        width="4-col"
        title="Log a session"
        footer={(
            <FooterActions>
                <Button text="Discard" />
                <Button text="Save session" appearance="primary" />
            </FooterActions>
        )}
    >
        <TextField label="Student" defaultValue="Ana Ruiz" />
    </Modal>
);

export const ModalFooterInset = () => (
    <Modal
        open
        width="4-col"
        title="Log a session"
        footer={(
            <ButtonGroup label="Actions">
                <Button text="Discard" spacing="compact" />
                <Button text="Save session" appearance="primary" spacing="compact" />
            </ButtonGroup>
        )}
    >
        <TextField label="Student" defaultValue="Ana Ruiz" />
    </Modal>
);

const reflections = [
    { date: 'Tue, Nov 3', due: 'Overdue', word: 'Write', label: 'Write the reflection for Tue, Nov 3' },
    { date: 'Mon, Nov 9', due: 'Overdue', word: 'Explain', label: 'Explain absence for Mon, Nov 9' },
    { date: 'Tue, Nov 17' },
];

const statusOf = ({ due }) => <StatusTag appearance={due ? 'danger' : 'success'}>{due ?? 'Submitted'}</StatusTag>;

export const OneWordPerRow = () => (
    <DynamicTable
        label="Reflections"
        head={{ cells: [{ content: 'Date' }, { content: 'Status' }, { content: 'Action', isLabelHidden: true, width: ROW_ACTION_WIDTH }] }}
        rows={reflections.map((row) => ({
            key: row.date,
            href: `#reflection-${row.date}`,
            onOpen: () => {},
            cells: [
                { content: row.date },
                { content: statusOf(row) },
                { content: <RowAction word={row.word} label={row.label} onClick={() => {}} /> },
            ],
        }))}
    />
);

export const ButtonOnEveryRow = () => (
    <DynamicTable
        label="Reflections"
        head={{ cells: [{ content: 'Date' }, { content: 'Status' }, { content: 'Action', isLabelHidden: true }] }}
        rows={reflections.map((row) => ({
            key: row.date,
            cells: [
                { content: row.date },
                { content: statusOf(row) },
                { align: 'number', content: <Button spacing="compact" text={{ Write: 'Write reflection', Explain: 'Explain absence' }[row.word] ?? 'View'} /> },
            ],
        }))}
    />
);
