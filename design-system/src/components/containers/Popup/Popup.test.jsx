import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComponentExample, exampleSlug } from '@/storybook-docs/ds-docs-layout.jsx';
import { TypeCard, TypeGrid } from '@/storybook-docs/lib/docs-page-parts.jsx';
import {
    AsWideAsTrigger,
    AtCap,
    EndAligned,
    FieldsInModalCase,
    FormInPopupCase,
    NarrowerThanTrigger,
    OneFlatMenu,
    PopupBesidePopup,
    StartAlignedAtEnd,
    LongReadInPopup,
} from './PopupCases.jsx';

vi.mock('@storybook/addon-docs/blocks', async () => {
    const React = await import('react');
    return {
        Canvas: ({ children, of }) => (
            <div data-testid="mock-canvas">
                {of?.render ? <of.render /> : children}
            </div>
        ),
        Story: ({ of }) => (of?.render ? <of.render /> : null),
        Meta: () => null,
        Title: () => null,
    };
});

const popupMdx = readFileSync(join(__dirname, 'Popup.mdx'), 'utf8');

describe('Popup live cases and docs links', () => {
    it('renders FieldsInModalCase with a Dialog and Discard/Save footer', () => {
        render(<FieldsInModalCase />);
        expect(screen.getByRole('heading', { name: 'Add session' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Student' })).toHaveValue('Ana Ruiz');
        expect(screen.getByRole('button', { name: 'Discard' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('renders FormInPopupCase with an open Popup containing a field and Cancel/Save buttons', () => {
        render(<FormInPopupCase />);
        expect(screen.getByRole('textbox', { name: 'Student' })).toHaveValue('Ana Ruiz');
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('renders EndAligned and StartAlignedAtEnd as an open menu off the More trigger', async () => {
        for (const Case of [EndAligned, StartAlignedAtEnd]) {
            const { unmount } = render(<Case />);
            expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
            expect(await screen.findByRole('menuitem', { name: 'Reschedule' })).toBeInTheDocument();
            unmount();
        }
    });

    it('renders the width cases as an open Popup off a trigger', async () => {
        for (const Case of [AsWideAsTrigger, NarrowerThanTrigger, AtCap]) {
            const { unmount } = render(<Case />);
            expect(await screen.findByText(/Notes stay with the session/)).toBeInTheDocument();
            unmount();
        }
    });

    it('renders LongReadInPopup as an open Popup with three paragraphs', async () => {
        render(<LongReadInPopup />);
        expect(await screen.findByText(/A note can be edited for a day/)).toBeInTheDocument();
    });

    it('renders OneFlatMenu as one open menu', async () => {
        render(<OneFlatMenu />);
        expect(await screen.findByRole('menuitem', { name: 'Export notes' })).toBeInTheDocument();
    });

    it('renders PopupBesidePopup as an open menu with a second Popup open beside it', async () => {
        render(<PopupBesidePopup />);
        expect(await screen.findByRole('menuitem', { name: 'Reschedule' })).toBeInTheDocument();
        expect(await screen.findByText('Choose a format.')).toBeInTheDocument();
    });

    it('anchors each live type card to its own unique id in Popup.mdx', () => {
        const typeCards = [...popupMdx.matchAll(/<TypeCard\s+[^>]*to="#([^"]+)"[^>]*title="([^"]+)"/g)]
            .map(([, to, title]) => ({ to, title }));
        const exampleTitles = [...popupMdx.matchAll(/<ComponentExample\s+[^>]*title="([^"]+)"/g)]
            .map(([, title]) => title);
        const examplesTab = popupMdx.split('<DocsTab tab="examples">')[1].split('</DocsTab>')[0];
        const headingSlugs = [
            ...exampleTitles.map(exampleSlug),
            ...[...examplesTab.matchAll(new RegExp('^#{2,3}\\s+([^\\n<]+)', 'gm'))].map(([, h]) => exampleSlug(h)),
        ];

        expect(typeCards).toHaveLength(6);
        expect(new Set(headingSlugs).size).toBe(headingSlugs.length);
        // The card is the example, so its anchor is its own: no heading below may repeat it.
        const ids = [...typeCards.map(({ to }) => to), ...headingSlugs];
        expect(new Set(ids).size).toBe(ids.length);
        expect(popupMdx).toMatch(/<TypeGrid( wide)? live>/);

        const Stub = { render: () => <div /> };
        render(
            <div>
                <TypeGrid live>
                    {typeCards.map(({ to, title }) => (
                        <TypeCard key={title} of={Stub} to={`#${to}`} title={title}>{title}</TypeCard>
                    ))}
                </TypeGrid>
                {exampleTitles.map((title) => (
                    <ComponentExample key={title} of={Stub} title={title} description={title} />
                ))}
            </div>,
        );

        for (const { to, title } of typeCards) {
            expect(document.getElementById(to)).toHaveTextContent(title);
            expect(screen.queryByRole('link', { name: title })).toBeNull();
        }
        for (const title of exampleTitles) {
            expect(within(document.body).getByRole('heading', { level: 3, name: title })).toHaveAttribute('id', exampleSlug(title));
        }
    });

    it('lists every Key state on the page in the generated agent view', () => {
        const section = popupMdx.split(/^## Key states$/m)[1].split(/^## /m)[0];
        const titles = [...section.matchAll(/<ComponentExample[^\n]*? title="([^"]+)"/g)].map((match) => match[1]);
        expect(titles.length).toBeGreaterThanOrEqual(5);
        const view = readFileSync(join(__dirname, 'index.md'), 'utf8');
        for (const title of titles) expect(view, title).toContain(`**${title}.**`);
    });

    it('teaches the focus the Popup component gives, not focus that stays put', () => {
        expect(popupMdx).not.toMatch(/focus stays where it was/);
        expect(popupMdx).toMatch(/Opening it by a press moves focus into it\.\*\* Focus lands on the\s+first focusable element inside, or on the popup itself when there is none/);
    });
});
