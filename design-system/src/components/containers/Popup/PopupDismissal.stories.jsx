import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { inTestRunner, pressKey } from '@/storybook-docs/lib/test-viewport.js';

import { Button, Popup, Modal } from '@/components';
/**
 * Getting a `Popup` shut again.
 *
 * A click-triggered popup, the default trigger, has to close on a click
 * elsewhere and on Escape, and a manual one (`show` set by the caller) has to
 * ignore both. Something that opens, looks right in a screenshot, and cannot be
 * closed by the route everyone expects is a defect a render assertion cannot
 * see: an open popup renders identically whether or not a click away will
 * dismiss it, so the cover has to be an interaction.
 *
 * The popup portals out of the story canvas, so these queries run against the
 * document. The exit transition keeps the node for a frame, so disappearance is
 * waited for rather than asserted.
 */

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', alignItems: 'flex-start' };

/** The overlay is a portal; `within(canvasElement)` cannot see it. */
const documentOf = (canvasElement) => within(canvasElement.ownerDocument.body);

async function expectPopupGone(canvasElement, text) {
    await waitFor(() => expect(documentOf(canvasElement).queryByText(text)).toBeNull());
}

export default {
    title: 'Components/Containers/Popup/Dismissal',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Interaction cover: a click-triggered popup has to close on a '
                    + 'click away and on Escape, and a manual one has to ignore both.',
            },
        },
    },
};

/** The two routes out that a click popup advertises by being a click popup: a click elsewhere and Escape. */
export const ClickAwayAndEscape = () => (
    <div style={stack}>
        <Popup trigger={<Button appearance="primary" text="Session 12" />} title="Session 12">
            Ran 45 minutes over.
        </Popup>
        <p data-testid="pd-elsewhere">Somewhere else on the page.</p>
    </div>
);

ClickAwayAndEscape.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Session 12' });

    // Route one: click away.
    await userEvent.click(trigger);
    await waitFor(() => expect(doc.getByText('Ran 45 minutes over.')).toBeTruthy());

    await userEvent.click(canvas.getByTestId('pd-elsewhere'));
    await expectPopupGone(canvasElement, 'Ran 45 minutes over.');

    // Route two: Escape.
    await userEvent.click(trigger);
    await waitFor(() => expect(doc.getByText('Ran 45 minutes over.')).toBeTruthy());

    await userEvent.keyboard('{Escape}');
    await expectPopupGone(canvasElement, 'Ran 45 minutes over.');
};

/**
 * And the case the default must NOT reach into.
 *
 * With `triggerType="manual"` the caller owns `show`. A root close it did not
 * ask for would dismiss a popup the caller still believes is open, which is
 * the state desync #207 found in `Dropdown` pointing the other way.
 */
export const ManualIgnoresRootClose = () => (
    <div style={stack}>
        <Popup
            trigger={<Button appearance="primary" text="Pinned" />}
            title="Pinned"
            triggerType="manual"
            placement="bottom"
            open
        >
            Stays until the caller says otherwise.
        </Popup>
        <p data-testid="pd-manual-elsewhere">Somewhere else on the page.</p>
    </div>
);

ManualIgnoresRootClose.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);

    await waitFor(() => expect(doc.getByText('Stays until the caller says otherwise.')).toBeTruthy());

    await userEvent.click(canvas.getByTestId('pd-manual-elsewhere'));
    await userEvent.keyboard('{Escape}');

    // Still there. `show` is the caller's, and nothing here may overrule it.
    await expect(doc.getByText('Stays until the caller says otherwise.')).toBeTruthy();
};

/**
 * What the TRIGGER says, apart from what the panel does.
 *
 * A trigger announces that a panel exists and whether it is open (`aria-haspopup`,
 * `aria-expanded`), and a string trigger is a real control with a role and an
 * accessible name, not a bare span: a keyboard tab stop that does nothing on
 * Enter is silent to a screen reader.
 *
 * Both are invisible to a render assertion and to a screenshot: a trigger with
 * no `aria-expanded` looks exactly like one that has it.
 */
export const TriggerSemantics = () => (
    <div style={stack}>
        <Popup trigger="Learn more" title="Scoring">
            Sessions are scored on the rubric agreed at intake.
        </Popup>
    </div>
);

TriggerSemantics.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);

    // A string trigger is a real button, found BY ROLE and BY ITS OWN TEXT.
    // Neither query can succeed against a `span` with a tabindex: it has no
    // role to match and no accessible name to match on.
    const trigger = canvas.getByRole('button', { name: 'Learn more' });

    await expect(trigger.tagName).toBe('BUTTON');
    await expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');

    // Enter, not a click — implicit activation is a property of the `button`
    // element, and it is exactly what the old `tabIndex` span did not have.
    trigger.focus({ focusVisible: true });
    await expectWholeRing(canvasElement, trigger, 'a text trigger', { radius: 4 });
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(doc.getByText('Sessions are scored on the rubric agreed at intake.')).toBeTruthy());

    // …and the state the trigger reports moves with it.
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));

    await userEvent.keyboard('{Escape}');
    await expectPopupGone(canvasElement, 'Sessions are scored on the rubric agreed at intake.');
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
};

/**
 * A Modal the popup raised does not count as "away".
 *
 * The AI chat popup raises a confirm (clear chat). The Modal portals to the
 * document, outside the popup, so ui-sdk hears a press in it as an outside
 * press. The popup stays open under the Modal's Blanket instead.
 */
const RaisedModal = () => {
    const [open, setOpen] = React.useState(false);
    return (
        <div style={stack}>
            <Popup trigger={<Button appearance="primary" text="Chat" />} title="Chat">
                <Button text="Clear chat" onClick={() => setOpen(true)} />
            </Popup>
            <Modal
                type="confirm"
                open={open}
                title="Clear this chat?"
                body="The popup stays open under this Modal."
                primaryButton={{ text: 'Done', onClick: () => setOpen(false) }}
                onOpenChange={(open) => !open && setOpen(false)}
            />
        </div>
    );
};

export const StaysOpenUnderModal = () => <RaisedModal />;

StaysOpenUnderModal.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = documentOf(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Chat' }));
    await userEvent.click(await doc.findByRole('button', { name: 'Clear chat' }));
    await userEvent.click(await doc.findByText('The popup stays open under this Modal.'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(doc.queryByText('The popup stays open under this Modal.')).toBeNull());
    await expect(doc.getByRole('button', { name: 'Clear chat' }), 'Escape closed only the Modal').toBeTruthy();
    // Reopen by keyboard: focus moves into the Modal and must not close the popup either.
    doc.getByRole('button', { name: 'Clear chat' }).focus();
    await userEvent.keyboard('{Enter}');
    await doc.findByText('The popup stays open under this Modal.');
    await userEvent.click(doc.getByText('The popup stays open under this Modal.'));
    await expect(doc.getByRole('button', { name: 'Clear chat', hidden: true }), 'the popup survived a press in the Modal').toBeTruthy();
    await userEvent.click(doc.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(doc.queryByText('The popup stays open under this Modal.')).toBeNull());
    await expect(doc.getByRole('button', { name: 'Clear chat' }), 'still open after the Modal').toBeTruthy();
};

const OpenInItsContainer = () => {
    const [mount, setMount] = React.useState(null);
    return (
        <div style={stack}>
            <Button text="Before the popup" />
            <div ref={setMount} style={{ position: 'relative', blockSize: '160px' /* demo frame */ }}>
                {mount && (
                    <Popup container={mount} defaultOpen trigger={<Button text="Session 12" />} title="Session 12" placement="bottom-start">
                        <Button text="Open notes" />
                    </Popup>
                )}
            </div>
        </div>
    );
};

/** Open from the start in the container that holds its trigger, Tab still runs trigger, popup, what follows. */
export const TabOrderOfAPopupOpenFromTheStart = {
    tags: ['!dev'],
    render: () => <OpenInItsContainer />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        const inside = await canvas.findByRole('button', { name: 'Open notes' });
        const trigger = canvas.getByRole('button', { name: 'Session 12' });
        await waitFor(() => expect(trigger.compareDocumentPosition(inside) & Node.DOCUMENT_POSITION_FOLLOWING, 'the trigger is first').toBeTruthy());
        canvas.getByRole('button', { name: 'Before the popup' }).focus();
        await pressKey('Tab');
        await expect(trigger).toHaveFocus();
        await pressKey('Tab');
        await expect(inside).toHaveFocus();
        await pressKey('Shift+Tab');
        await expect(trigger).toHaveFocus();
        await pressKey('Shift+Tab');
        await expect(canvas.getByRole('button', { name: 'Before the popup' })).toHaveFocus();
    },
};
