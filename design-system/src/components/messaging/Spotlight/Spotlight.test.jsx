import React, { useRef } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Accordion } from '@/components';
import { OverlayContainer } from '@/lib/overlay';
import Spotlight, { SpotlightAction, SpotlightProvider, SpotlightTarget } from './Spotlight';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

function renderSpotlight(extraProps = {}) {
    return render(
        <SpotlightProvider>
            <SpotlightTarget><button type="button">Target</button></SpotlightTarget>
            <Spotlight headline="Headline" {...extraProps}>Body text</Spotlight>
        </SpotlightProvider>
    );
}

describe('Spotlight', () => {
    it('renders the headline, body and a dismiss control by default', () => {
        renderSpotlight();
        expect(screen.getByText('Headline')).toBeInTheDocument();
        expect(screen.getByText('Body text')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
    });

    it.each([true, false])('hides with the section around it, reports no dismissal, and comes back (dismissible %s)', async (dismissible) => {
        const onOpenChange = vi.fn();
        const body = (
            <SpotlightProvider>
                <SpotlightTarget><button type="button">Target</button></SpotlightTarget>
                <Spotlight headline="Headline" dismissible={dismissible} onOpenChange={onOpenChange}>Body text</Spotlight>
            </SpotlightProvider>
        );
        const ui = (value) => <Accordion items={[{ value: 'a', header: 'Notes', body }]} value={value} />;
        const { rerender } = render(ui('a'));
        await screen.findByText('Headline');
        rerender(ui(null));
        await waitFor(() => expect(screen.queryByText('Headline')).toBeNull());
        rerender(ui('a'));
        await screen.findByText('Headline');
        expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('omits the dismiss control when dismissible is false', () => {
        renderSpotlight({ dismissible: false });
        expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    });

    it('calls onOpenChange when the dismiss control is clicked', async () => {
        const onDismiss = vi.fn();
        const { getByRole } = renderSpotlight({ onOpenChange: onDismiss });
        getByRole('button', { name: 'Dismiss' }).click();
        expect(onDismiss).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'close-press', event: expect.anything() }));
    });

    it('renders the step count when given', () => {
        renderSpotlight({ stepCount: '2 of 4' });
        expect(screen.getByText('2 of 4')).toBeInTheDocument();
    });

    it('draws no step count for 0, with or without an action', () => {
        const { unmount } = renderSpotlight({ stepCount: 0 });
        expect(document.querySelector('.plus-spotlight-footer')).toBeNull();
        unmount();
        renderSpotlight({ stepCount: 0, primaryAction: <button type="button">Next</button> });
        expect(document.querySelector('.plus-spotlight-footer')).toHaveTextContent(/^Next$/);
    });

    it('portals to document.body in the app, and stays inside an OverlayContainer when bounded', async () => {
        const { container: appRoot, unmount } = renderSpotlight({ headline: 'App spotlight' });
        expect(appRoot.querySelector('.plus-spotlight')).toBeNull();
        expect(document.body.querySelector('.plus-spotlight')).not.toBeNull();
        unmount();

        const canvas = document.createElement('div');
        document.body.appendChild(canvas);
        render(
            <OverlayContainer container={canvas}>
                <SpotlightProvider>
                    <SpotlightTarget><button type="button">Target</button></SpotlightTarget>
                    <Spotlight headline="Docs spotlight" placement="bottom">Body text</Spotlight>
                </SpotlightProvider>
            </OverlayContainer>,
        );
        const popup = canvas.querySelector('.plus-spotlight');
        expect(popup).not.toBeNull();
        await waitFor(() => expect(popup.closest('[data-side]')).toHaveAttribute('data-side', 'bottom'));
        canvas.remove();
    });
});

describe('SpotlightAction', () => {
    it('renders a link when href is given', () => {
        render(<SpotlightAction href="/x">Go</SpotlightAction>);
        expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('href', '/x');
    });

    it('renders a button otherwise', () => {
        render(<SpotlightAction>Go</SpotlightAction>);
        expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument();
    });
});

describe('Spotlight dismissal, target forms, and agent layer', () => {
    it('calls onOpenChange on Escape and outside press when dismissible, and ignores them when dismissible={false}', async () => {
        const user = userEvent.setup();
        const onDismiss = vi.fn();
        function Controlled({ dismissible }) {
            const [open, setOpen] = React.useState(true);
            return (
                <div>
                    <button type="button" id="t">Target</button>
                    <button type="button">Outside</button>
                    <Spotlight
                        target={() => document.getElementById('t')}
                        headline="Tip"
                        open={open}
                        dismissible={dismissible}
                        onOpenChange={(open, details) => { if (open) return; onDismiss(details.reason); setOpen(false); }}
                    >
                        Body
                    </Spotlight>
                </div>
            );
        }
        const { rerender } = render(<Controlled key="1" dismissible />);
        await user.keyboard('{Escape}');
        expect(onDismiss).toHaveBeenCalledTimes(1);
        expect(onDismiss).toHaveBeenLastCalledWith('escape-key');

        rerender(<Controlled key="2" dismissible />);
        await user.click(screen.getByRole('button', { name: 'Outside' }));
        expect(onDismiss).toHaveBeenCalledTimes(2);
        expect(onDismiss).toHaveBeenLastCalledWith('outside-press');

        rerender(<Controlled key="3" dismissible={false} />);
        await user.keyboard('{Escape}');
        await user.click(screen.getByRole('button', { name: 'Outside' }));
        expect(onDismiss).toHaveBeenCalledTimes(2);
    });

    it('accepts target as a ref, a function, or an element, and supports open', () => {
        function RefTarget() {
            const ref = useRef(null);
            return (
                <>
                    <button ref={ref} type="button">Ref target</button>
                    <Spotlight target={ref} headline="From ref" open={false}>Body</Spotlight>
                </>
            );
        }
        render(<RefTarget />);
        expect(screen.queryByRole('dialog', { name: 'From ref' })).toBeNull();

        const el = document.createElement('button');
        document.body.appendChild(el);
        render(<Spotlight target={el} headline="From element">Body</Spotlight>);
        expect(screen.getByRole('dialog', { name: 'From element' })).toBeInTheDocument();
        el.remove();
    });

    it('exposes name and open to a ui-sdk agent, and calls onOpenChange when closed by setOpen(false)', async () => {
        const agent = createAgent();
        const onDismiss = vi.fn();
        // An app's own state, which the close updates.
        const App = () => {
            const [open, setOpen] = React.useState(true);
            return (
                <SpotlightProvider>
                    <SpotlightTarget><button type="button">Target</button></SpotlightTarget>
                    <Spotlight headline="Headline" open={open} onOpenChange={(next, details) => { onDismiss(next, details); setOpen(next); }}>Body text</Spotlight>
                </SpotlightProvider>
            );
        };
        render(<App />);
        const entry = agent.snapshot().find((item) => item.component === 'popover');
        expect(entry).toBeDefined();
        expect(entry.open).toBe(true);
        expect(entry.actions).toContain('setOpen');

        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [false] }] });
        expect(onDismiss).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.queryByText('Headline')).toBeNull());
    });
});
