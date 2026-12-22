import React from 'react';

import {
    Checkbox,
    DatePicker,
    RadioGroup,
    Select,
    TextArea,
    TextField,
    Toggle,
    Page,
    Section,
} from '@/components';
import { BrowserWindow } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { InAppFrame, RECORD_CRUMBS } from '@/storybook-docs/lib/docs-demo-parts.jsx';
import { typeStyle } from '../../lib/type-style.js';

/**
 * The Read-only pattern's examples, drawn with the real fields in their
 * `readOnly` state. Each picture is in the state its heading names, through
 * props: the docs page runs no plays.
 *
 *   ReadOnlyField    a TextField set by someone else, the reason in its caption
 *   ReadOnlyPickers  a Select and a DatePicker without their angle and calendar
 *   ReadOnlyChoices  a Checkbox, a RadioGroup and a Toggle holding their state
 *   OwnedForm        a whole form someone else owns: every field read-only, one caption on the group
 *   LongValue        a long value in a TextArea whose rows show all of it
 *   PlainText        a value nobody changes here: a label and a value, not a field
 */

/** The width the card pictures lay out at, so their words stay legible at card size. Docs geometry, in px. */
export const CARD_STAGE = 600; // docs-literal

const noop = () => {};
const pad = { padding: 'var(--page-pad)', boxSizing: 'border-box' };
export const column = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', maxInlineSize: 'var(--card-min-width-lg)' };
const paddedColumn = { ...pad, ...column };

const NOTE = 'Ana is working on fractions. She asked to review ratios before the quiz on Friday, and she wants a second pass at word problems, especially the ones with two steps. Ms. Ortiz agreed to add a short warm-up each week.';

/** A time someone else set: neutral fill, full contrast, the reason in the caption. */
export const ReadOnlyField = ({ padded = true }) => (
    <div style={padded ? paddedColumn : column}>
        <TextField label="Session time" value="Thursday at 4:00 PM" onChange={noop} readOnly caption="Set by your supervisor." />
    </div>
);

/** A Select and a DatePicker: no angle, no calendar button, the value reads as text. */
export const ReadOnlyPickers = () => (
    <div style={paddedColumn}>
        <Select label="Site" options={[{ value: 'lincoln', label: 'Lincoln Middle' }]} value="lincoln" onValueChange={noop} readOnly caption="Set by your supervisor." />
        <DatePicker aria-label="Date" value="2026-03-05" onValueChange={noop} readOnly />
    </div>
);

/** A Checkbox, a RadioGroup and a Toggle keep their state at full contrast and ignore clicks. */
export const ReadOnlyChoices = () => (
    <div style={paddedColumn}>
        <Checkbox label="Parent notified" checked onCheckedChange={noop} readOnly />
        <RadioGroup legend="Format" value="video" onValueChange={noop} readOnly options={[{ value: 'person', label: 'In person' }, { value: 'video', label: 'Video' }]} />
        <Toggle label="Send a reminder" checked onCheckedChange={noop} readOnly />
    </div>
);

/** The window's height: the title, three fields and the caption, with room under them. Docs geometry, in px. */
const PAGE_HEIGHT = 420; // docs-literal

/**
 * A whole form someone else owns, in a page: drawn in the Frame with the Sidebar
 * docked, straight on the Page like a page form. The title is the page's
 * h1 and the fields follow it, every one read-only, one caption on the group, no Save.
 */
export const OwnedForm = () => (
    <BrowserWindow address="app.plus.org/sessions/ana-ruiz" height={PAGE_HEIGHT}>
        <InAppFrame height="100%" activeTabId="sessions" breadcrumbs={RECORD_CRUMBS} panelStorageKey={null}>
            <Page>
                <Section level="page" title="Session details" description="Set by Lincoln's supervisor.">
                    <div style={column}>
                        <TextField label="Student" value="Ana Ruiz" onChange={noop} readOnly />
                        <TextField label="Time" value="Thursday at 4:00 PM" onChange={noop} readOnly />
                        <Select label="Site" options={[{ value: 'lincoln', label: 'Lincoln Middle' }]} value="lincoln" onValueChange={noop} readOnly />
                    </div>
                </Section>
            </Page>
        </InAppFrame>
    </BrowserWindow>
);

/** Docs geometry: rows enough to show the whole note; a read-only TextArea does not size itself to its value today. */
const LONG_ROWS = 6; // docs-literal

/** A long value is never truncated: the rows are set so all of it shows. */
export const LongValue = () => (
    <div style={paddedColumn}>
        <TextArea label="Session notes" value={NOTE} onChange={noop} readOnly rows={LONG_ROWS} caption="Locked while the import runs." />
    </div>
);

/** A value nobody changes here is plain text: a label and a value in a details Section. */
export const PlainText = ({ padded = true }) => (
    <div style={padded ? pad : undefined}>
        <Section title="Details" description="Lincoln Middle">
            <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: 'var(--stack-sm) var(--inline-lg)', ...typeStyle('body-default'), color: 'var(--ds-text)' }}>
                <dt style={{ color: 'var(--ds-text-subtle)' }}>School</dt>
                <dd style={{ margin: 0 }}>Lincoln Middle School</dd>
                <dt style={{ color: 'var(--ds-text-subtle)' }}>Created</dt>
                <dd style={{ margin: 0 }}>Sep 3, 2026</dd>
            </dl>
        </Section>
    </div>
);
