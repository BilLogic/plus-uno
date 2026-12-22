import React, { useState } from 'react';
import {
    Button,
    Dialog,
    FooterActions,
    ProgressTracker,
    SectionMessage,
    TextField,
    Modal,
} from '@/components';

/**
 * The Modal page's do and don't examples, as PLUS parts only. Show code prints
 * each one from this file; the stand-in screen they are drawn on lives in
 * `ModalCases.jsx`. Each Modal is the code a consumer writes: `open` is its
 * open state, and Close sets it back.
 */

const DeleteFooter = () => (
    <FooterActions>
        <Button text="Keep session" />
        <Button text="Delete session" appearance="danger" data-agent-confirm="Deletes the session for Ana and her tutor" />
    </FooterActions>
);

export const ConfirmNarrow = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Delete session" appearance="danger" onClick={() => setOpen(true)} />
            <Modal
                type="confirm"
                open={open}
                onOpenChange={(open) => !open && setOpen(false)}
                width="4-col"
                title="Delete session?"
                body="This removes Thursday’s session for Ana and her tutor."
                footer={<DeleteFooter />}
            />
        </>
    );
};

export const ConfirmWide = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Delete session" appearance="danger" onClick={() => setOpen(true)} />
            <Modal
                type="confirm"
                open={open}
                onOpenChange={(open) => !open && setOpen(false)}
                width="10-col"
                title="Delete session?"
                body="This removes Thursday’s session for Ana and her tutor."
                footer={<DeleteFooter />}
            />
        </>
    );
};

export const ConfirmsInside = () => {
    const [open, setOpen] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const close = () => {
        setOpen(false);
        setIsConfirming(false);
    };
    return (
        <>
            <Button text="Session details" onClick={() => setOpen(true)} />
            <Modal
                type={isConfirming ? 'confirm' : 'default'}
                open={open}
                onOpenChange={(open) => !open && close()}
                title={isConfirming ? 'Delete session?' : 'Session details'}
                body={isConfirming ? (
                    <SectionMessage appearance="warning" dismissible={false}>
                        This removes Thursday’s session for Ana and her tutor. This cannot be undone.
                    </SectionMessage>
                ) : 'Thursday · 4:00–5:00 PM with Ana Ruiz.'}
                footer={(
                    <FooterActions>
                        <Button text={isConfirming ? 'Back' : 'Keep session'} onClick={isConfirming ? () => setIsConfirming(false) : close} />
                        <Button
                            text="Delete session"
                            appearance="danger"
                            onClick={isConfirming ? close : () => setIsConfirming(true)}
                            data-agent-confirm={isConfirming ? 'Deletes the session for Ana and her tutor' : undefined}
                        />
                    </FooterActions>
                )}
            />
        </>
    );
};

export const ModalOnModal = () => {
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    return (
        <>
            <Button text="Session details" onClick={() => setDetailsOpen(true)} />
            <Modal
                open={detailsOpen}
                onOpenChange={(open) => !open && setDetailsOpen(false)}
                title="Session details"
                body="Thursday · 4:00–5:00 PM with Ana Ruiz."
                footer={(
                    <FooterActions>
                        <Button text="Keep session" onClick={() => setDetailsOpen(false)} />
                        <Button text="Delete session" appearance="danger" onClick={() => setConfirmOpen(true)} />
                    </FooterActions>
                )}
            />
            <Modal
                type="confirm"
                open={confirmOpen}
                onOpenChange={(open) => !open && setConfirmOpen(false)}
                width="4-col"
                title="Delete session?"
                body="This removes Thursday’s session for Ana and her tutor."
                footer={<DeleteFooter />}
            />
        </>
    );
};

const SESSION_NOTES = [
    'Ana solved two-step linear equations with fractions.',
    'Reviewed common denominators before moving to word problems.',
    'Asked for extra practice sets on ratio tables for next Thursday.',
    'Checked quiz corrections from Monday and noted two sign errors.',
    'Confirmed 4:30 PM start time works for both student and parent.',
    'Assigned practice set 5 in the algebra workbook.',
];

const NotesList = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
        {SESSION_NOTES.map((line) => <p key={line} className="body-default" style={{ margin: 0 }}>{line}</p>)}
    </div>
);

export const FooterPinned = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Session notes" onClick={() => setOpen(true)} />
            <Modal
                open={open}
                onOpenChange={(open) => !open && setOpen(false)}
                height="fill"
                title="Session notes"
                body={<NotesList />}
                footer={(
                    <FooterActions>
                        <Button text="Discard" onClick={() => setOpen(false)} />
                        <Button text="Save" appearance="primary" onClick={() => setOpen(false)} />
                    </FooterActions>
                )}
            />
        </>
    );
};

export const ButtonInBody = () => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Session notes" onClick={() => setOpen(true)} />
            <Modal
                open={open}
                onOpenChange={(open) => !open && setOpen(false)}
                height="fill"
                showBottomButtons={false}
                title="Session notes"
                body={(
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                        <NotesList />
                        <Button text="Save" appearance="primary" onClick={() => setOpen(false)} />
                    </div>
                )}
            />
        </>
    );
};

const STEPS = ['Student', 'When', 'Review'];

const stepItems = (at, go) => STEPS.map((label, i) => ({
    id: label.toLowerCase(),
    label,
    status: i < at ? 'visited' : i === at ? 'current' : 'unvisited',
    ...(i < at ? { onClick: () => go(i) } : {}),
}));

export const StepsWithBackAndNext = () => {
    const [open, setOpen] = useState(false);
    const [at, setAt] = useState(0);
    const [student, setStudent] = useState('Ana Ruiz');
    const [slot, setSlot] = useState('Thursday · 4:30 PM');
    const last = at === STEPS.length - 1;
    return (
        <>
            <Button text="Schedule a session" onClick={() => setOpen(true)} />
            <Modal
                open={open}
                onOpenChange={(open) => !open && setOpen(false)}
                title="Schedule a session"
                body={(
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                        <ProgressTracker label="Steps" orientation="horizontal" items={stepItems(at, setAt)} />
                        {at === 0 && <TextField label="Student" value={student} onChange={(e) => setStudent(e.target.value)} />}
                        {at === 1 && <TextField label="Time" value={slot} onChange={(e) => setSlot(e.target.value)} />}
                        {at === 2 && <p className="body-default" style={{ margin: 0 }}>{`${student} · ${slot}`}</p>}
                    </div>
                )}
                footer={(
                    <FooterActions>
                        <Button text="Back" disabled={at === 0} onClick={() => setAt(at - 1)} />
                        <Button
                            text={last ? 'Schedule' : 'Next'}
                            appearance="primary"
                            onClick={() => (last ? setOpen(false) : setAt(at + 1))}
                        />
                    </FooterActions>
                )}
            />
        </>
    );
};

export const NumberedTabsAsSteps = () => {
    const [open, setOpen] = useState(false);
    const [student, setStudent] = useState('Ana Ruiz');
    const [slot, setSlot] = useState('Thursday · 4:30 PM');
    return (
        <>
            <Button text="Schedule a session" onClick={() => setOpen(true)} />
            <Modal
                open={open}
                onOpenChange={(open) => !open && setOpen(false)}
                title="Schedule a session"
                tabs={[
                    { key: 'student', label: '1. Student', content: <TextField label="Student" value={student} onChange={(e) => setStudent(e.target.value)} /> },
                    { key: 'when', label: '2. When', content: <TextField label="Time" value={slot} onChange={(e) => setSlot(e.target.value)} /> },
                    { key: 'review', label: '3. Review', content: <p className="body-default" style={{ margin: 0 }}>{`${student} · ${slot}`}</p> },
                ]}
                footer={(
                    <FooterActions>
                        <Button text="Save" appearance="primary" onClick={() => setOpen(false)} />
                    </FooterActions>
                )}
            />
        </>
    );
};

const LONG_BODY =
    'Review the session summary before publishing it to the student profile. Note which two-step equation problems Maya K. solved independently, which steps still needed a prompt, and which practice set is assigned for Thursday at 4:00 PM at Lincoln Middle. Families and lead tutors read this note together before the next check-in. ' +
    'Make sure the attendance record, warm-up check, and exit ticket results match what you covered during the call before confirming. ' +
    'The body scrolls once the content runs past the cap.';

export const DialogWidthMatchesContent = () => (
    <Dialog
        width="6-col"
        title="Remove this session?"
        body="The student is told it was canceled."
        secondaryButton={{ text: 'Keep session' }}
        primaryButton={{ text: 'Remove', appearance: 'danger' }}
        onClose={() => {}}
    />
);

export const DialogWidthTooWide = () => (
    <Dialog
        width="10-col"
        title="Remove this session?"
        body="The student is told it was canceled."
        secondaryButton={{ text: 'Keep session' }}
        primaryButton={{ text: 'Remove', appearance: 'danger' }}
        onClose={() => {}}
    />
);

export const DialogWithCloseButton = () => (
    <Dialog
        title="Session details"
        description="Monday, 4:00 PM"
        body="Lincoln Middle with Jordan, 45 minutes."
        primaryButton={{ text: 'Done' }}
        onClose={() => {}}
    />
);

export const DialogWithoutCloseButton = () => (
    <Dialog
        showCloseButton={false}
        title="Session details"
        description="Monday, 4:00 PM"
        body="Lincoln Middle with Jordan, 45 minutes."
        primaryButton={{ text: 'Done' }}
        onClose={() => {}}
    />
);

export const DialogDividersScrolling = () => (
    <Dialog
        dividers
        title="Session notes"
        body={LONG_BODY}
        primaryButton={{ text: 'Done' }}
        onClose={() => {}}
    />
);

export const DialogDividersShortBody = () => (
    <Dialog
        dividers
        title="Session notes"
        body="One short note."
        primaryButton={{ text: 'Done' }}
        onClose={() => {}}
    />
);

export const DialogWithFooterAction = () => (
    <Dialog
        title="Remove this session?"
        body="The student is told it was canceled."
        secondaryButton={{ text: 'Keep session' }}
        primaryButton={{ text: 'Remove', appearance: 'danger' }}
        onClose={() => {}}
    />
);

export const DialogWithoutFooterAction = () => (
    <Dialog
        title="Remove this session?"
        body="The student is told it was canceled."
        onClose={() => {}}
    />
);
