import React, { useRef, useState } from 'react';

import {
    Button,
    Fieldset,
    SectionMessage,
    Select,
    Skeleton,
    TextField,
    Modal,
    Page,
    Section,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
} from '@/components';
import { PresenceSlot } from '@/lib/listMotion';
import { SwapInPlace } from '@/lib/swapMotion';
import { BrowserWindow } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { InAppFrame } from '@/storybook-docs/lib/docs-demo-parts.jsx';
import { FooterCells } from '@/storybook-docs/lib/full-bleed-footer.jsx';
import { MultiStepTaskType, WINDOW_HEIGHT } from '@/storybook-docs/lib/multi-step-task.jsx';
import { typeStyle } from '../../lib/type-style.js';

/**
 * The Forms pattern's host examples. There is no Form component: a form is the
 * fields, grouped in a Fieldset, inside a host (a page, a Panel, a Modal or a
 * multi-step task), and the host owns the footer. The Modal and Panel pages
 * reuse these demos. Everything here composes real PLUS components; the full-bleed footer
 * and the in-place sending button are composed from Button, because the Modal
 * and the Panel have no footer prop for either yet.
 */

/** The Modal's stand-in screen on the docs page: docs geometry, in px. */
/** A page form needs more room than the other windows: the fields, the footer below them, and a server message above. */
const PAGE_HEIGHT = 540; // docs-literal

/** The Frame docks its Sidebar from 1024 of its own width, so the page example's stage is a little wider than the window's border. */
export const PAGE_WIDTH = 1060; // docs-literal

export const SCREEN = { width: 1024, height: 580 }; // docs-literal

const SITES = [
    { value: 'lincoln', label: 'Lincoln Middle' },
    { value: 'roosevelt', label: 'Roosevelt K-8' },
    { value: 'north', label: 'North High' },
];

/** The form's fields, the same in every host. `errors` marks a field; `values` and `onChange` make it live. */
export const FormFields = ({ values, onChange, errors = {}, onBlurField, subjectWaits = false, setRef }) => (
    <Fieldset legend="Session">
        <TextField
            label="Student"
            required
            value={values.student}
            onChange={(e) => onChange({ ...values, student: e.target.value })}
            onBlur={() => onBlurField?.('student')}
            invalid={Boolean(errors.student)}
            errorMessage={errors.student}
            caption="First and last name, as on the roster."
            inputRef={setRef?.('student')}
        />
        <Select
            label="Site"
            required
            options={SITES}
            value={values.site}
            onValueChange={(v) => onChange({ ...values, site: v })}
            disabled={subjectWaits}
            invalid={Boolean(errors.site)}
            errorMessage={errors.site}
            caption={subjectWaits ? 'Choose a student first.' : undefined}
        />
        <TextField
            label="Notes"
            labelMarker="optional"
            value={values.notes}
            onChange={(e) => onChange({ ...values, notes: e.target.value })}
        />
    </Fieldset>
);

export const EMPTY = { student: '', site: '', notes: '' };
export const FILLED = { student: 'Ana Ruiz', site: 'lincoln', notes: '' };

/** Every required field the form is missing, as `{ field: message }`. */
export const missing = (values) => ({
    ...(values.student.trim() ? {} : { student: 'Enter the student’s name.' }),
    ...(values.site ? {} : { site: 'Choose a site.' }),
});

/** A docs picture's after-state: the missing fields, all of them or only those named. */
const marksFor = (values, marked) => {
    const found = missing(values);
    if (marked === true) return found;
    return Object.fromEntries(Object.entries(found).filter(([name]) => [].concat(marked).includes(name)));
};

/** A server's refusal, shown at the top of the form. */
export const SERVER_MESSAGE = 'The session was not saved. Ana Ruiz already has a session at 4:00 PM on Thursday. Pick another time.';

/** The message slot at the top of a form: a danger SectionMessage, announced when it appears. */
export const FormMessage = ({ children }) => (
    <div data-probe="message">
        <SectionMessage appearance="danger" title="Could not save">{children}</SectionMessage>
    </div>
);

/** Left-aligned under the fields, Primary first, Cancel Subtle: a form on its own page. */
export const PageFooter = ({ sending, onSave }) => (
    <div data-probe="footer" style={{ display: 'flex', gap: 'var(--stack-md)', marginBlockStart: 'var(--stack-3xl)' }}>
        <Button text="Save session" appearance="primary" isLoading={sending} onClick={onSave} />
        <Button text="Cancel" appearance="subtle" onClick={() => {}} />
    </div>
);

/**
 * FooterActions: two spacious buttons split 50/50 across the 4 tracks inside
 * the container padding. Primary is furthest right. A sending button swaps its
 * label for a spinner in place, so the tracks never change size, and only that
 * button disables.
 */
export const FullBleedFooter = ({ sending, onSave, onCancel, primary = 'Save session', cancel = 'Discard', cancelAppearance = 'default' }) => (
    <FooterCells>
        <Button text={cancel} appearance={cancelAppearance} shouldFitContainer disabled={sending} onClick={onCancel} />
        <Button text={primary} appearance="primary" shouldFitContainer isLoading={sending} onClick={onSave} />
    </FooterCells>
);

/** A page body made of placeholder bars, so the form is what reads. */
export const Behind = () => (
    <Section title="Sessions">
        <Skeleton preset="text" lines={3} />
    </Section>
);

/** The fields' state, with the blur, submit and server rules each host shares. */
const useFormState = ({ initial = EMPTY, sendingForever = false, server = false, marked = false, sending: sendingNow = false } = {}) => {
    const [values, setValuesState] = useState(initial);
    // `marked` draws the state after a press or a blur, for a docs picture that cannot run a play.
    const [errors, setErrors] = useState(() => (marked ? marksFor(initial, marked) : {}));
    const [sending, setSending] = useState(sendingNow);
    const [serverError, setServerError] = useState(server);
    const refs = useRef({});
    const setRef = (name) => (el) => { refs.current[name] = el; };
    const setValues = (nextValues) => {
        setValuesState(nextValues);
        // Once a field is marked invalid, recheck while typing so it clears the moment it is fixed.
        setErrors((prev) => {
            const activeKeys = Object.keys(prev).filter((key) => Boolean(prev[key]));
            if (activeKeys.length === 0) return prev;
            const nowMissing = missing(nextValues);
            const next = { ...prev };
            for (const key of activeKeys) {
                next[key] = nowMissing[key];
            }
            return next;
        });
    };
    const onBlurField = (name) => setErrors((e) => ({ ...e, [name]: missing(values)[name] }));
    const submit = () => {
        const found = missing(values);
        setErrors(found);
        const first = Object.keys(found)[0];
        if (first) { refs.current[first]?.focus(); return false; }
        if (sendingForever) setSending(true);
        return true;
    };
    return { values, setValues, errors, sending, serverError, setServerError, setRef, onBlurField, submit };
};

/**
 * A page that is one form: drawn in the Frame with the Sidebar docked, on a Page
 * with no PageHeader. The form's title is the page-level Section header (the
 * page's one h1), then the fields and the left-aligned footer follow with no
 * Section around them.
 */
export const FormInPage = ({ initial, server, subjectWaits, sendingForever, marked, sending }) => {
    const f = useFormState({ initial, server, sendingForever, marked, sending });
    return (
        <BrowserWindow address="app.plus.org/sessions/new" height={PAGE_HEIGHT}>
            <InAppFrame height="100%" activeTabId="sessions" panelStorageKey={null}>
                <Page>
                    <Section level="page" title="Log a session">
                        <PresenceSlot show={Boolean(f.serverError)}>
                            <FormMessage>{SERVER_MESSAGE}</FormMessage>
                        </PresenceSlot>
                        <FormFields values={f.values} onChange={f.setValues} errors={f.errors} onBlurField={f.onBlurField} subjectWaits={subjectWaits} setRef={f.setRef} />
                        <PageFooter sending={f.sending} onSave={f.submit} />
                    </Section>
                </Page>
            </InAppFrame>
        </BrowserWindow>
    );
};

/** A form in a Panel: the page stays in view, the footer is full bleed and shows only while editing. */
export const FormInPanel = () => {
    const f = useFormState();
    return (
        <BrowserWindow address="app.plus.org/students" height={WINDOW_HEIGHT}>
            <div style={{ display: 'flex', blockSize: '100%', background: 'var(--ds-surface)' }}>
                <div style={{ flex: '1 1 auto', minInlineSize: 0, padding: 'var(--page-pad)' }}><Behind /></div>
                <PanelContainer width="var(--panel-width-default)">
                    <PanelHeader title="Ana Ruiz" actions={<PanelCloseAction onClick={() => {}} />} />
                    <PanelBody data-probe="body">
                        <FormFields values={f.values} onChange={f.setValues} errors={f.errors} onBlurField={f.onBlurField} setRef={f.setRef} />
                    </PanelBody>
                    <PanelFooter>
                        <FullBleedFooter onSave={f.submit} onCancel={() => {}} primary="Save" />
                    </PanelFooter>
                </PanelContainer>
            </div>
        </BrowserWindow>
    );
};

/**
 * A form in a Modal, 8-col: header and footer pinned, the body scrolling between.
 * A blocked submit keeps it open, a server refusal puts a danger message at the
 * top of the body. Close keeps the draft; Discard with edits asks first in the
 * same Modal.
 */
export const FormInModal = ({ initial, server, sendingForever, marked, sending, height = 'hug', stageHeight = SCREEN.height, screenHeight = stageHeight }) => {
    const f = useFormState({ initial, server, sendingForever, marked, sending });
    const [confirming, setConfirming] = useState(false);
    const dirty = f.values.student !== '' || f.values.notes !== '';
    const discard = () => { if (dirty) setConfirming(true); };
    return (
        // A Modal with no page behind it is not a website, so it sits bare in a stage, not in a browser window.
        <div style={{ position: 'relative', overflow: 'hidden', blockSize: stageHeight }}>
            {confirming ? (
                <Modal
                    type="confirm"
                    inline="static"
                    open
                    screenWidth={SCREEN.width}
                    screenHeight={screenHeight}
                    width="6-col"
                    title="Discard changes?"
                    onOpenChange={(open) => !open && setConfirming(false)}
                    footer={(
                        <FullBleedFooter
                            primary="Discard"
                            cancel="Back"
                            onCancel={() => setConfirming(false)}
                            onSave={() => { f.setValues(EMPTY); setConfirming(false); }}
                        />
                    )}
                >
                    <SectionMessage appearance="warning">Your edits to this session will be lost.</SectionMessage>
                </Modal>
            ) : (
                <Modal
                    inline="static"
                    open
                    screenWidth={SCREEN.width}
                    screenHeight={screenHeight}
                    width="8-col"
                    height={height}
                    title="Log a session"
                    // Close asks nothing: the draft is kept. Only Discard, which loses it, asks first.
                    onOpenChange={() => {}}
                    footer={<FullBleedFooter sending={f.sending} onSave={f.submit} onCancel={discard} />}
                >
                    <PresenceSlot show={Boolean(f.serverError)}>
                        <FormMessage>{SERVER_MESSAGE}</FormMessage>
                    </PresenceSlot>
                    <FormFields values={f.values} onChange={f.setValues} errors={f.errors} onBlurField={f.onBlurField} setRef={f.setRef} />
                </Modal>
            )}
        </div>
    );
};

/** A form in steps: the multi-step task, the form's groups one per step in the body. */
export const FormInSteps = ({ start = 0 }) => {
    const f = useFormState();
    const [schedule, setSchedule] = useState({ date: 'Thu, Oct 24', time: '4:00 PM' });
    return (
        <MultiStepTaskType address="app.plus.org/sessions/new" labels={['Student', 'Schedule', 'Notes', 'Review']} start={start} title="Log a session">
            {(stepIndex) => {
                if (stepIndex === 0) {
                    return <FormFields values={f.values} onChange={f.setValues} errors={f.errors} onBlurField={f.onBlurField} setRef={f.setRef} />;
                }
                if (stepIndex === 1) {
                    return (
                        <Fieldset legend="Schedule">
                            <TextField
                                label="Session date"
                                required
                                value={schedule.date}
                                onChange={(e) => setSchedule((s) => ({ ...s, date: e.target.value }))}
                            />
                            <TextField
                                label="Start time"
                                required
                                value={schedule.time}
                                onChange={(e) => setSchedule((s) => ({ ...s, time: e.target.value }))}
                            />
                        </Fieldset>
                    );
                }
                if (stepIndex === 2) {
                    return (
                        <Fieldset legend="Notes">
                            <TextField
                                label="Session notes"
                                labelMarker="optional"
                                value={f.values.notes}
                                onChange={(e) => f.setValues({ ...f.values, notes: e.target.value })}
                                caption="Shared with the site supervisor after the session."
                            />
                        </Fieldset>
                    );
                }
                const siteLabel = SITES.find((s) => s.value === f.values.site)?.label ?? (f.values.site || 'Lincoln Middle');
                return (
                    <Fieldset legend="Review">
                        <p style={{ margin: 0, ...typeStyle('body-default'), color: 'var(--ds-text)' }}>
                            {`${f.values.student || 'Ana Ruiz'} · ${siteLabel} · ${schedule.date} at ${schedule.time}`}
                        </p>
                    </Fieldset>
                );
            }}
        </MultiStepTaskType>
    );
};
