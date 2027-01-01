import React from 'react';
import { expect, within } from 'storybook/test';
import { tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import TextField from './TextField';
import { groupArgTypes } from '@/lib/propGroups.js';
import { Label, Caption } from '@/storybook-docs/form-demos.jsx';

export default {
    title: 'Components/Forms and inputs/Label and caption',
    component: Label,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'The label above a field, with an optional `(optional)` or `(required)` marker for the minority case in a form, and the caption below it, in the tone its state names. Every field in Forms and inputs draws both for you.',
            },
        },
    },
    argTypes: groupArgTypes(Label, {
        text: { description: 'The label above the field.', control: 'text', table: { category: 'Content' } },
        labelMarker: { description: 'Adds `(optional)` or `(required)` after the label, for the few fields in a form that differ from the rest.', control: 'radio', options: ['optional', 'required'], table: { category: 'Behavior' } },
        htmlFor: { table: { disable: true } },
    }),
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', maxWidth: '480px' /* demo frame */ };
const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-xl) var(--inline-xl)', alignItems: 'flex-start' };
const cell = { minWidth: '160px' /* demo frame */ };

export const Overview = () => (
    <div style={stack}>
        <Label text="Field label" />
        <Caption text="Helper or validation copy beneath the label." state="default" />
    </div>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formLabelCaption }
    }
};
Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Field label').closest('label')).toBeInTheDocument();
    await expect(canvas.getByText('Helper or validation copy beneath the label.')).toBeInTheDocument();
};

export const LabelPlain = () => <Label text="Email address" />;
LabelPlain.play = async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('label')).toHaveTextContent(/^Email address$/);
};

export const LabelOptional = () => <Label text="Notes" labelMarker="optional" />;
LabelOptional.play = async ({ canvasElement }) => {
    const label = canvasElement.querySelector('label');
    await expect(label).toHaveTextContent(/^Notes \(optional\)$/);
    await expect(getComputedStyle(label).color).toBe(tokenColor(canvasElement, '--ds-text'));
};

export const LabelRequired = () => <Label text="Email address" labelMarker="required" />;
LabelRequired.play = async ({ canvasElement }) => {
    const label = canvasElement.querySelector('label');
    await expect(label).toHaveTextContent(/^Email address \(required\)$/);
    await expect(getComputedStyle(label).color).toBe(tokenColor(canvasElement, '--ds-text'));
};

export const CaptionVariants = () => (
    <div style={row}>
        <section style={cell}>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-xl)' }}>Default</h6>
            <Caption text="caption" state="default" />
        </section>
        <section style={cell}>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-xl)' }}>Success</h6>
            <Caption text="caption" state="success" />
        </section>
        <section style={cell}>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-xl)' }}>Danger</h6>
            <Caption text="caption" state="danger" />
        </section>
        <section style={cell}>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-xl)' }}>Warning</h6>
            <Caption text="caption" state="warning" />
        </section>
    </div>
);
/** Each caption state takes its own text color: help is subtle, the others carry their status. */
CaptionVariants.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const colors = {
        Default: '--ds-text-subtle',
        Success: '--ds-text-success',
        Danger: '--ds-text-danger',
        Warning: '--ds-text-warning',
    };
    for (const [heading, token] of Object.entries(colors)) {
        const section = canvas.getByRole('heading', { name: heading }).closest('section');
        await expect(getComputedStyle(section.querySelector('.plus-field-caption__message')).color, `${heading} caption`).toBe(tokenColor(canvasElement, token));
    }
};

/** One story per caption tone, for the Examples tab. */
export const CaptionHelp = () => <Caption text="Include the area code." state="default" />;
export const CaptionSuccess = () => <Caption text="Number verified." state="success" />;
export const CaptionDanger = () => <Caption text="Enter a 10-digit number." state="danger" />;
export const CaptionWarning = () => <Caption text="This number looks like a landline." state="warning" />;

/** Label, control and caption stacked as the fields draw them, one per caption state. */
export const Layout = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
        <section>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-2xl)' }}>Default</h6>
            <div style={stack}>
                <TextField id="layout-email" type="email" label="Email address" required placeholder="Enter your email" caption="We'll never share your email with anyone else." />
            </div>
        </section>
        <section>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-2xl)' }}>Success</h6>
            <div style={stack}>
                <TextField id="layout-username" label="Username" required defaultValue="john_doe" successMessage="Username is available." />
            </div>
        </section>
        <section>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-2xl)' }}>Error</h6>
            <div style={stack}>
                <TextField id="layout-password" type="password" label="Password" required defaultValue="123" invalid errorMessage="Password must be at least 8 characters long." />
            </div>
        </section>
        <section>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-2xl)' }}>Warning</h6>
            <div style={stack}>
                <TextField id="layout-phone" type="tel" label="Phone number" defaultValue="555-0123" warningMessage="Include a country code for international numbers." />
            </div>
        </section>
        <section>
            <h6 className="heading-sm" style={{ marginBottom: 'var(--stack-2xl)' }}>Disabled</h6>
            <div style={stack}>
                <TextField id="layout-account-type" label="Account type" required defaultValue="Premium" disabled />
            </div>
        </section>
    </div>
);
Layout.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText(/Email address/)).toHaveAttribute('id', 'layout-email');
    await expect(canvas.getByLabelText(/Password/)).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByLabelText(/Account type/)).toBeDisabled();
    await expect(canvas.getByRole('alert')).toHaveTextContent('Password must be at least 8 characters long.');
};

export const Interactive = {
    args: { text: 'Notes', labelMarker: 'optional' },
    render: (args) => (
        <div style={stack}>
            <Label {...args} />
            <Caption text="Anything we should know before the session." state="default" />
        </div>
    ),
};
