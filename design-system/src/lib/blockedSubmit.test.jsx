import React, { useRef, useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Button, Fieldset, RadioGroup, SectionMessage, TextField, useBlockedSubmit } from '@/components';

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
        expect(screen.getByRole('radio', { name: 'One' })).toHaveAccessibleDescription('Choose one');
        expect(screen.getByRole('radiogroup', { name: 'Format' })).not.toHaveAccessibleDescription();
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

    it('keeps a second press quiet while a field is still being drawn', async () => {
        const user = userEvent.setup();
        const Late = ({ presses }) => {
            const [open, setOpen] = useState(false);
            React.useEffect(() => { if (presses === 2) setTimeout(() => setOpen(true), 60); }, [presses]);
            return open ? field('Inside', true) : null;
        };
        const Twice = () => {
            const form = useRef(null);
            const { showFirstField } = useBlockedSubmit(form);
            const [presses, setPresses] = useState(0);
            return <section ref={form}><Late presses={presses} /><Button text="Send" onClick={() => { setPresses((n) => n + 1); showFirstField(); }} /></section>;
        };
        render(<Twice />);
        await send(user);
        await send(user);
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Inside' })).toHaveFocus());
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('moves a group error to the focused choice, keeps it through re-renders, and gives it back', async () => {
        const user = userEvent.setup();
        const Group = ({ tried }) => {
            const [step, setStep] = useState(0);
            const options = [{ value: 'one', label: 'One', description: step ? 'Changed help' : 'Help' }, { value: 'two', label: 'Two' }];
            return (
                <Fieldset legend="Format" aria-describedby={step ? 'about more' : 'about'} error={tried && step < 2 ? 'Choose one' : undefined}>
                    <p id="about">About it.</p><p id="more">More.</p>
                    <RadioGroup aria-label="Format choices" options={options} />
                    <button type="button" onFocus={() => {}} onClick={() => setStep((n) => n + 1)}>Step</button>
                </Fieldset>
            );
        };
        render(<Form onSend={first}>{(tried) => <Group tried={tried} />}</Form>);
        await send(user);
        const choice = screen.getByRole('radio', { name: 'One' });
        const group = screen.getByRole('group', { name: 'Format' });
        const step = () => act(() => screen.getByRole('button', { name: 'Step' }).click());
        expect(choice).toHaveFocus();
        expect(choice).toHaveAccessibleDescription(/^Help.*Choose one$/);
        expect(group).toHaveAccessibleDescription('About it.');

        await step();
        await waitFor(() => expect(group).toHaveAccessibleDescription('About it. More.'));
        expect(choice).toHaveAccessibleDescription(/^Changed help.*Choose one$/);

        await user.tab();
        expect(choice).toHaveAccessibleDescription('Changed help');
        expect(group).toHaveAccessibleDescription('About it. More. Choose one');

        await send(user);
        expect(choice).toHaveAccessibleDescription(/Choose one$/);
        await step();
        await waitFor(() => expect(choice).toHaveAccessibleDescription('Changed help'));
        expect(group).toHaveAccessibleDescription('About it. More.');
    });

    it('moves a message the page draws itself, such as a warning on a group, to the focused control the same way', async () => {
        const user = userEvent.setup();
        const show = ({ showField }) => showField(screen.getByRole('button', { name: 'Good' }));
        render(
            <Form onSend={show}>
                {(tried) => (
                    <div role="group" aria-label="Rate it" aria-describedby={tried ? 'why' : undefined}>
                        <button type="button">Good</button>
                        {tried ? <p id="why" data-group-message="">Rate it to go on.</p> : null}
                    </div>
                )}
            </Form>,
        );
        await send(user);
        const choice = screen.getByRole('button', { name: 'Good' });
        const group = screen.getByRole('group', { name: 'Rate it' });
        expect(choice).toHaveFocus();
        expect(choice).toHaveAccessibleDescription('Rate it to go on.');
        expect(group).not.toHaveAttribute('aria-describedby');
        await user.tab();
        expect(choice).not.toHaveAttribute('aria-describedby');
        expect(group).toHaveAccessibleDescription('Rate it to go on.');
    });

    it('gives a group error to a control that replaces the focused one, on the next press', async () => {
        const user = userEvent.setup();
        const Swapped = ({ tried }) => {
            const [key, setKey] = useState('a');
            return (
                <Fieldset legend="Name" error={tried ? 'Enter a name' : undefined}>
                    <TextField key={key} label="First" />
                    <button type="button" onClick={() => setKey('b')}>Swap</button>
                </Fieldset>
            );
        };
        render(<Form onSend={first}>{(tried) => <Swapped tried={tried} />}</Form>);
        await send(user);
        const before = screen.getByRole('textbox', { name: 'First' });
        expect(before).toHaveAccessibleDescription('Enter a name');
        await user.tab();
        await send(user);
        await waitFor(() => expect(before).toHaveFocus());
        await act(() => screen.getByRole('button', { name: 'Swap' }).click());
        const after = screen.getByRole('textbox', { name: 'First' });
        expect(after).not.toBe(before);
        await waitFor(() => expect([after, screen.getByRole('group', { name: 'Name' })]
            .filter((el) => (el.getAttribute('aria-describedby') ?? '') !== '')).toHaveLength(1));
        await send(user);
        await waitFor(() => expect(after).toHaveFocus());
        expect(after).toHaveAccessibleDescription('Enter a name');
    });

    it('moves a group error along when Enter in one of its fields goes to the next', async () => {
        const user = userEvent.setup();
        const Names = () => {
            const form = useRef(null);
            const { showFirstField } = useBlockedSubmit(form);
            const [names, setNames] = useState({ First: '', Last: '' });
            const [tried, setTried] = useState(false);
            const isMissing = tried && Object.values(names).some((name) => !name);
            return (
                <form ref={form} onSubmit={(event) => { event.preventDefault(); setTried(true); showFirstField(); }}>
                    <Fieldset legend="Name" error={isMissing ? 'Enter both names' : undefined}>
                        {Object.keys(names).map((label) => (
                            <TextField key={label} label={label} value={names[label]} invalid={tried && !names[label]}
                                onChange={(event) => setNames({ ...names, [label]: event.target.value })} />
                        ))}
                    </Fieldset>
                    <Button text="Send" type="submit" />
                </form>
            );
        };
        render(<Names />);
        await send(user);
        const [one, two] = screen.getAllByRole('textbox');
        expect(one).toHaveAccessibleDescription('Enter both names');
        await user.type(one, 'Ana{Enter}');
        await waitFor(() => expect(two).toHaveFocus());
        expect(two).toHaveAccessibleDescription('Enter both names');
        expect(one).not.toHaveAccessibleDescription();
        expect(screen.getByRole('group', { name: 'Name' })).not.toHaveAccessibleDescription();
    });

    it('leaves no trace of a radio group error that an answer clears', async () => {
        const user = userEvent.setup();
        const Radios = ({ tried }) => {
            const [value, setValue] = useState(null);
            return <RadioGroup legend="Format" options={['One', 'Two']} value={value} onValueChange={setValue} error={tried && !value ? 'Choose one' : undefined} />;
        };
        render(<Form onSend={first}>{(tried) => <Radios tried={tried} />}</Form>);
        await send(user);
        const choice = screen.getByRole('radio', { name: 'One' });
        expect(choice).toHaveAccessibleDescription('Choose one');
        await user.keyboard(' ');
        expect(screen.queryByText('Choose one')).toBeNull();
        expect(choice).toHaveFocus();
        await waitFor(() => expect(choice).not.toHaveAttribute('aria-describedby'));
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
