import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ButtonItem } from '@/components';
import { ComponentExample, exampleSlug } from '@/storybook-docs/ds-docs-layout.jsx';
import { TypeCard, TypeGrid } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { BesideAiPanel, CODE, CoversAiPanel, FloatsNoBlanket, OneFloatingPanel, PanelOnBlanket, ReadingNoFooter, ReadingWithFooter, TwoFloatingPanels } from './PanelCases.jsx';
import { PanelCloseAction, PanelDownAction, PanelMoreAction, PanelUpAction } from './Panel';
import { DetailsPanel } from './panelDemo.jsx';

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

const panelMdx = readFileSync(join(__dirname, 'Panel.mdx'), 'utf8');
const panelScss = readFileSync(join(__dirname, 'Panel.scss'), 'utf8');

describe('Panel Show code', () => {
    it('prints each floating example as PLUS parts, with no docs helper or stage', () => {
        expect(Object.keys(CODE)).toHaveLength(7);
        Object.entries(CODE).forEach(([name, code]) => {
            expect(code, name).not.toMatch(/panelDemo|CaseSurface|FloatStage/);
            // The one Don't that is not a Panel is the same details opened in a Modal.
            expect(code, name).toContain(name === 'DetailsInModal' ? '<Modal' : '<PanelContainer');
        });
    });
});

describe('Panel live cases', () => {
    it('ReadingNoFooter renders header and body with no footer button', () => {
        render(<ReadingNoFooter />);
        expect(screen.getByRole('heading', { name: 'Ben Okafor · Thu 5:00 PM' })).toBeInTheDocument();
        expect(screen.getByText(/Math · 60 minutes/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
    });

    it('ReadingWithFooter shows the anti-pattern Done button in the footer while reading', () => {
        render(<ReadingWithFooter />);
        expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    });

    it('FloatsNoBlanket and OneFloatingPanel open one Panel with no Blanket, while PanelOnBlanket adds one', () => {
        for (const Case of [FloatsNoBlanket, OneFloatingPanel]) {
            const { unmount } = render(<Case />);
            expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1);
            expect(document.querySelector('.plus-modal-blanket')).toBeNull();
            unmount();
        }
        render(<PanelOnBlanket />);
        expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1);
        expect(document.querySelector('.plus-modal-blanket')).not.toBeNull();
    });

    it('TwoFloatingPanels opens two Panels at once', () => {
        render(<TwoFloatingPanels />);
        expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2);
    });

    it('BesideAiPanel and CoversAiPanel are live Panels: the floating Panel clears or covers the docked one', () => {
        for (const Case of [BesideAiPanel, CoversAiPanel]) {
            const { unmount } = render(<Case />);
            expect(screen.getByRole('heading', { name: 'Assistant' })).toBeInTheDocument();
            expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2);
            expect(document.querySelector('svg[role="img"]')).toBeNull();
            unmount();
        }
    });

    it('anchors each live type card to its own unique id in Panel.mdx', () => {
        const typeCards = [...panelMdx.matchAll(/<TypeCard\s+[^>]*to="#([^"]+)"[^>]*title="([^"]+)"/g)]
            .map(([, to, title]) => ({ to, title }));
        const exampleTitles = [...panelMdx.matchAll(/<ComponentExample\s+[^>]*title="([^"]+)"/g)]
            .map(([, title]) => title);
        const examplesTab = panelMdx.split('<DocsTab tab="examples">')[1].split('</DocsTab>')[0];
        const headingSlugs = [
            ...exampleTitles.map(exampleSlug),
            ...[...examplesTab.matchAll(new RegExp('^#{2,3}\\s+([^\\n<]+)', 'gm'))].map(([, h]) => exampleSlug(h)),
        ];

        expect(new Set(headingSlugs).size).toBe(headingSlugs.length);
        // The card is the example, so its anchor is its own: no heading below may repeat it.
        const ids = [...typeCards.map(({ to }) => to), ...headingSlugs];
        expect(new Set(ids).size).toBe(ids.length);
        expect(panelMdx).toMatch(/<TypeGrid( wide)? live>/);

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
});

describe('Panel header and stepping footer', () => {
    it('renders Panel icon actions as plain (subtle) icon buttons, compact but for the 32 stepping pair', () => {
        render(
            <div>
                <PanelCloseAction />
                <PanelMoreAction />
                <PanelUpAction />
                <PanelDownAction />
            </div>,
        );
        for (const name of ['Close', 'More actions', 'Previous', 'Next']) {
            const button = screen.getByRole('button', { name });
            expect(button, name).toHaveClass('plus-btn--subtle');
            expect(button.classList.contains('plus-btn--compact'), name).toBe(name === 'Close' || name === 'More actions');
            expect(button, name).not.toHaveClass('plus-btn--default');
        }
    });

    it('keeps DetailsPanel header to title and plain Close, puts Edit on its block heading, puts plain Previous and Next in a reading footer, and renders plain More beside Close only when it holds items', () => {
        const { rerender } = render(<DetailsPanel onEdit={() => {}} />);
        const header = document.querySelector('.plus-panel-header');
        const body = document.querySelector('.plus-panel-body');
        const footer = document.querySelector('.plus-panel-footer');

        expect(within(header).getAllByRole('button')).toHaveLength(1);
        expect(within(header).getByRole('button', { name: 'Close' })).toHaveClass('plus-btn--subtle');
        expect(within(header).queryByRole('button', { name: 'Edit' })).toBeNull();
        expect(within(header).queryByRole('button', { name: 'Previous' })).toBeNull();
        expect(within(header).queryByRole('button', { name: 'Next' })).toBeNull();
        expect(within(header).queryByRole('button', { name: 'More actions' })).toBeNull();

        const sessionHeading = within(body).getByRole('heading', { name: 'Session' });
        expect(within(sessionHeading.parentElement).getByRole('button', { name: 'Edit' })).toBeInTheDocument();

        expect(footer).not.toBeNull();
        expect(within(footer).getByRole('button', { name: 'Previous' })).toHaveClass('plus-btn--subtle');
        expect(within(footer).getByRole('button', { name: 'Next' })).toHaveClass('plus-btn--subtle');
        expect(within(header).queryByRole('button', { name: 'More actions' })).toBeNull();

        rerender(<DetailsPanel onEdit={() => {}} moreActions={[]} />);
        expect(within(header).queryByRole('button', { name: 'More actions' })).toBeNull();

        rerender(<DetailsPanel onEdit={() => {}} moreActions={<ButtonItem>Open as page</ButtonItem>} />);
        expect(within(header).getByRole('button', { name: 'More actions' })).toHaveClass('plus-btn--subtle');
        expect(within(footer).queryByRole('button', { name: 'More actions' })).toBeNull();
    });

    it('aligns PanelHeader actions to the first line of the title', () => {
        const headerRule = panelScss.match(/\.plus-panel-header\s*\{[^}]*\}/)?.[0] ?? '';
        expect(headerRule).toContain('@include first-line-row;');
        expect(headerRule).not.toContain('align-items: center');
        expect(panelScss).toMatch(/\.plus-panel-header-actions\s*\{[^}]*@include first-line-control\(var\(--_first-line\), var\(--panel-inline-sm\)\);/);
    });

    it('documents plain "…" as panel-only and stepping as the exception to "reading has no footer"', () => {
        expect(panelMdx).toContain('The plain "…" (`appearance="subtle"`) is for panels only: page, Section and Card headers keep the gray (`default`) one.');
        expect(panelMdx).toContain('stepping is the exception to "reading has no footer"');
    });
});
