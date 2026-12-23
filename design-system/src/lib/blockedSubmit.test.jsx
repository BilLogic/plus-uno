import React, { useRef, useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Button, RadioGroup, SectionMessage, TextField } from '@/components';
import { useBlockedSubmit } from './blockedSubmit';

/**
 * Which field a blocked submit goes to, and what is announced. Where things
 * end up on screen is measured in a browser, in BlockedSubmit.stories.jsx.
 */
const Form = ({ children, onSend = () => {} }) => {
    const form = useRef(null);
    const submit = useBlockedSubmit(form);
    const [tried, setTried] = useState(false);
    return (
        <section ref={form}>
            {children(tried)}
            <Button text="Send" onClick={() => { setTried(true); onSend(submit); }} />
        </section>
    );
};
const field = (label, tried, message = `Enter ${label}`) => <TextField label={label} invalid={tried} errorMessage={tried ? message : undefined} />;
const send = (user) => user.click(screen.getByRole('button', { name: 'Send' }));
const first = (submit) => submit.showFirstField();

describe('useBlockedSubmit', () => {
    it('goes to the first marked field in the order the page draws them, and announces no message as well', async () => {
        const user = userEvent.setup();
        render(<Form onSend={first}>{(tried) => <><TextField label="Filled" />{field('Site', tried)}{field('Date', tried)}</>}</Form>);
        await send(user);
        expect(screen.getByRole('textbox', { name: 'Site' })).toHaveFocus();
        expect(screen.getByRole('textbox', { name: 'Site' })).toHaveAccessibleDescription('Enter Site');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('skips a field a person cannot reach', async () => {
        const user = userEvent.setup();
        render(<Form onSend={first}>{(tried) => <><div inert aria-hidden="true">{field('Leaving', tried)}</div>{field('Here', tried)}</>}</Form>);
        await send(user);
        expect(screen.getByRole('textbox', { name: 'Here' })).toHaveFocus();
    });

    it('takes a radio group to its first choice, once a group and not twice', async () => {
        const user = userEvent.setup();
        render(<Form onSend={first}>{(tried) => <RadioGroup legend="Format" options={['One', 'Two']} error={tried ? 'Choose one' : undefined} />}</Form>);
        await send(user);
        expect(screen.getByRole('radio', { name: 'One' })).toHaveFocus();
        expect(screen.getByRole('radiogroup', { name: 'Format' })).toHaveAccessibleDescription('Choose one');
        expect(screen.queryByRole('group')).toBeNull();
    });

    it('finds a field whose section is still being drawn', async () => {
        const user = userEvent.setup();
        const Late = ({ tried }) => {
            const [open, setOpen] = useState(false);
            React.useEffect(() => { if (tried) setTimeout(() => setOpen(true), 60); }, [tried]);
            return open ? field('Inside', true) : null;
        };
        render(<Form onSend={first}>{(tried) => <Late tried={tried} />}</Form>);
        await send(user);
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Inside' })).toHaveFocus());
    });

    it('stays in its own copy when a page draws the form twice', async () => {
        const user = userEvent.setup();
        const copy = (tried) => <TextField id="same" label="Reason" invalid={tried} errorMessage={tried ? 'Choose one' : undefined} />;
        render(<><div data-testid="a"><Form onSend={first}>{copy}</Form></div><div data-testid="b"><Form onSend={first}>{copy}</Form></div></>);
        const second = within(screen.getByTestId('b'));
        await user.click(second.getByRole('button', { name: 'Send' }));
        expect(second.getByRole('textbox')).toHaveFocus();
    });

    it('announces a message again once the person has moved on', async () => {
        const user = userEvent.setup();
        const Words = ({ tried }) => {
            const [message, setMessage] = useState('Enter an email');
            return <TextField label="Email" invalid={tried} errorMessage={tried ? message : undefined} onBlur={() => setMessage('Enter a full email')} />;
        };
        render(<Form onSend={first}>{(tried) => <Words tried={tried} />}</Form>);
        await send(user);
        expect(screen.queryByRole('alert')).toBeNull();
        await new Promise((resolve) => { setTimeout(resolve, 200); });
        await user.tab();
        expect(await screen.findByRole('alert')).toHaveTextContent('Enter a full email');
    });

    it('leaves focus on the button and the message an alert when the server refuses', async () => {
        const user = userEvent.setup();
        render(<Form onSend={(submit) => submit.showMessage()}>{(tried) => (tried ? <SectionMessage appearance="danger" title="Not sent">Try again.</SectionMessage> : null)}</Form>);
        await send(user);
        expect(screen.getByRole('button', { name: 'Send' })).toHaveFocus();
        expect(screen.getAllByRole('alert')).toHaveLength(1);
    });
});
