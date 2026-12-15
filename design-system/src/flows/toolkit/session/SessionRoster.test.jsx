import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { PRE_SESSION_ROSTER, ROSTER_OUTCOMES, WALK_IN, WORKING_RECORDED } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import useSessionView from './useSessionView.js';

/**
 * Name and roster changes in the session view: the pop-up's More menu, the
 * preferred name edited in place, a roster change reported to the
 * supervisor, the walk-in prompt and the next session's outcomes, and what
 * Reflect's wrap-up lists of them.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const title = (name) => screen.findByRole('heading', { level: 1, name });
const open = async (user, name) => {
    await user.click(screen.getByRole('button', { name: `Notes and goals, ${name}` }));
    return screen.findByRole('dialog', { name });
};
const more = async (user, dialog) => {
    await user.click(within(dialog).getByRole('button', { name: 'More' }));
    return screen.findAllByRole('menuitem');
};

const renderWorking = (props = {}) => render(
    <div style={{ blockSize: '100vh' }}>
        <SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} {...props} />
    </div>
);

describe('Flows › Toolkit › Session view › Roster changes', () => {
    it('lists Edit preferred name and Report a roster change in the pop-up’s More menu', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        const items = await more(user, dialog);
        expect(items.map((item) => item.textContent)).toEqual(['Edit preferred name', 'Report a roster change']);
    });

    it('Escape closes the open More menu and leaves the pop-up open', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await more(user, dialog);
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('menuitem')).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
    });

    it('edits the preferred name in place, with the legal name under it and Save and Cancel', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        expect(field).toHaveValue('Iris');
        expect(field).toHaveFocus();
        expect(field).toHaveAccessibleDescription('Legal name stays Iris Calloway.');
        expect(within(dialog).getByRole('button', { name: 'Save' })).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        expect(screen.getAllByRole('dialog'), 'still one Modal').toHaveLength(1);
    });

    it('Cancel and Escape leave the editor without closing the pop-up or changing the name', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        await user.type(within(dialog).getByRole('textbox', { name: 'Preferred name' }), 'zzy');
        await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        expect(within(dialog).queryByRole('textbox', { name: 'Preferred name' })).toBeNull();
        expect(within(dialog).getByRole('button', { name: 'More' })).toHaveFocus();

        await user.click((await more(user, dialog))[0]);
        await user.keyboard('{Escape}');
        expect(within(dialog).queryByRole('textbox', { name: 'Preferred name' })).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
    });

    it('saves the preferred name everywhere in the view, with a Flag that offers Undo', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy');
        await user.click(within(dialog).getByRole('button', { name: 'Save' }));

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('button', { name: 'Notes and goals, Izzy Calloway' })).toHaveFocus();
        expect(screen.getByRole('row', { name: /Izzy Calloway/ })).toBeInTheDocument();
        const flag = screen.getByText('Preferred name saved.').closest('.plus-flag');
        expect(flag).toHaveTextContent('Iris shows as Izzy everywhere tutors see them.');

        // The pop-up names her by it too, and keeps the legal name for the next edit.
        const again = await open(user, 'Izzy Calloway');
        await user.click((await more(user, again))[0]);
        expect(within(again).getByRole('textbox', { name: 'Preferred name' })).toHaveValue('Izzy');
        expect(within(again).getByRole('textbox', { name: 'Preferred name' })).toHaveAccessibleDescription('Legal name stays Iris Calloway.');
    });

    it('Report a roster change turns the open Modal into the report, and Not now turns it back', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);

        expect(screen.getAllByRole('dialog'), 'still one Modal').toHaveLength(1);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        expect(report).toHaveAccessibleDescription('Goes to Sam R. to approve. Lena stays on this roster until then.');
        const group = within(report).getByRole('radiogroup', { name: 'What changed?' });
        expect(within(group).getAllByRole('radio').map((r) => r.closest('.plus-form-radio-wrapper').textContent)).toEqual([
            'Moved to another class', 'Left the school', 'Same student as another record', 'Something else',
        ]);
        await waitFor(() => expect(within(group).getAllByRole('radio')[0]).toHaveFocus());
        expect(within(group).getAllByRole('radio')[0], 'the group keeps its tab stop').toHaveAttribute('tabindex', '0');
        expect(within(report).getByRole('textbox', { name: /Anything to add\?/ })).toBeInTheDocument();
        expect(within(report).queryByRole('button', { name: 'Go back' })).toBeNull();
        expect(within(report).queryByRole('button', { name: 'Cancel' })).toBeNull();
        expect(within(report).queryByRole('tab')).toBeNull();

        await user.click(within(report).getByRole('button', { name: 'Not now' }));
        const back = screen.getByRole('dialog', { name: 'Lena Duarte' });
        expect(within(back).getByRole('tab', { name: 'Tips and notes' })).toBeInTheDocument();
        expect(within(back).getByRole('button', { name: 'More' })).toHaveFocus();
    });

    it('sends a move to the supervisor: the pop-up closes, a Flag confirms and the row is tagged Move pending', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await user.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await user.type(within(report).getByRole('textbox', { name: /Anything to add\?/ }), 'Her schedule changed this week.');
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('button', { name: 'Notes and goals, Lena Duarte' })).toHaveFocus();
        const flag = screen.getByText('Sent to Sam R.').closest('.plus-flag');
        expect(flag).toHaveTextContent('Lena stays on this roster until it’s approved.');
        const row = screen.getByRole('row', { name: /Lena Duarte/ });
        const tag = within(row).getByText('Move pending');
        expect(tag.closest('.plus-status')).toHaveClass('plus-status--warning');
        expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('Sent to Sam R. at 3:52 PM. Lena stays here until it’s approved.');
    });

    it('asks which record for the same student, from the school’s own students, and tags the one picked', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await user.click(within(report).getByRole('radio', { name: 'Same student as another record' }));
        expect(report).toHaveAccessibleDescription('Goes to Sam R. to approve. Only Lincoln Middle students show here.');
        const matcher = within(report).getByRole('radiogroup', { name: 'Which record?' });
        const records = within(matcher).getAllByRole('radio');
        expect(records).toHaveLength(2);
        expect(records[0]).toHaveAccessibleName('Lena Duarte');
        expect(records[0]).toHaveAccessibleDescription('Grade 7 · Mr. Osei · last seen Nov 12');
        expect(within(matcher).queryByText('Selected')).toBeNull();
        await user.click(records[0]);
        expect(within(records[0].closest('.plus-form-radio-wrapper')).getByText('Selected')).toBeInTheDocument();
        expect(within(report).queryByRole('textbox', { name: 'Which class now?' })).toBeNull();
    });

    it('keeps the report open and marks what is missing when Send has nothing to send', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        expect(within(report).getByText('Pick what changed')).toBeInTheDocument();
        expect(within(report).getAllByRole('radio')[0]).toHaveFocus();

        await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        expect(within(report).getByRole('textbox', { name: 'Which class now?' })).toHaveFocus();
        expect(within(report).getByText('Add the class')).toBeInTheDocument();
        expect(screen.queryByText('Sent to Sam R.')).toBeNull();
    });

    it('tags a walk-in Added today and asks whether this is their usual class; an answer sends the prompt away', async () => {
        const user = userEvent.setup();
        renderWorking({ walkIns: [WALK_IN], initialRecorded: { ...WORKING_RECORDED, 'ana-silva': WALK_IN.recorded } });
        await title('Work with students');
        const row = screen.getByRole('row', { name: /Ana Silva/ });
        const tag = within(row).getByText('Added today');
        expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('Jordan added Ana at 3:41 PM. Ana stays on this roster.');

        const prompt = screen.getByRole('heading', { name: 'Is this Ana’s usual class?' }).closest('[role="alert"]');
        expect(prompt).toHaveTextContent('Helps your supervisor keep Ms. Whitaker’s roster right.');
        const answers = within(prompt).getByRole('radiogroup', { name: 'Is this Ana’s usual class?' });
        expect(within(answers).getAllByRole('radio').map((r) => r.closest('.plus-form-radio-wrapper').textContent)).toEqual([
            'Yes, usual class', 'Only visiting today', 'Not sure',
        ]);
        expect(screen.queryByRole('button', { name: /Add student/ })).toBeNull();

        await user.click(within(answers).getByRole('radio', { name: 'Only visiting today' }));
        expect(screen.queryByRole('heading', { name: 'Is this Ana’s usual class?' })).toBeNull();
        expect(within(screen.getByRole('row', { name: /Ana Silva/ })).getByText('Added today').closest('[tabindex="0"]')).toHaveFocus();
    });

    it('shows last session’s outcomes above Students, each dismissed on its own', async () => {
        const user = userEvent.setup();
        renderWorking({ roster: PRE_SESSION_ROSTER.filter((s) => s.id !== 'lena-duarte'), outcomes: ROSTER_OUTCOMES });
        await title('Work with students');
        const approved = screen.getByText("Sam R. approved: Lena Duarte moved to Mr. Osei's class.").closest('[role="alert"]');
        expect(approved).toHaveClass('success');
        const declined = screen.getByText('Sam R. declined your request for Wren Haddad: “The schedule change starts in January.”').closest('[role="alert"]');
        expect(declined).toHaveClass('warning');
        expect(screen.queryByRole('row', { name: /Lena Duarte/ })).toBeNull();

        await user.click(within(approved).getByRole('button', { name: 'Dismiss message' }));
        await waitFor(() => expect(screen.queryByText(/Sam R. approved/)).toBeNull());
        expect(screen.getByText(/Sam R. declined/)).toBeInTheDocument();
    });

    it('lists the session’s roster changes in Reflect’s wrap-up', async () => {
        const Host = () => {
            const view = useSessionView({
                'lincoln-middle-nov-18': {
                    stage: 'reflect',
                    recorded: WORKING_RECORDED,
                    draft: { screen: 'wrap-up' },
                    names: { 'iris-calloway': { name: 'Izzy', was: 'Iris', at: '3:44 PM' } },
                    reports: { 'lena-duarte': { change: 'moved', detail: "Mr. Osei's class", match: null, note: '', at: '3:52 PM' } },
                },
            });
            return <div style={{ blockSize: '100vh' }}><SessionFlow view={view} /></div>;
        };
        const user = userEvent.setup();
        render(<Host />);
        await user.click(await screen.findByRole('button', { name: /Roster changes you sent/ }));
        const rows = within(screen.getByRole('list', { name: 'Roster changes' })).getAllByRole('listitem');
        expect(rows.map((r) => r.textContent)).toEqual([
            expect.stringContaining("Lena DuarteMove to Mr. Osei's class · sent 3:52 PMPending"),
            expect.stringContaining('Izzy CallowayPreferred name, was Iris · saved 3:44 PMSaved'),
        ]);
    });

    it('names the student by the preferred name in the goal check-in and in Reflect', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy{Enter}');
        await open(user, 'Izzy Calloway');
        await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
        expect(screen.getByRole('dialog', { name: 'Izzy C.' })).toBeInTheDocument();
        await user.keyboard('{Escape}');

        await user.click(screen.getByRole('button', { name: 'Next: Reflect' }));
        await title(/Session information/);
        expect(screen.getAllByText('Izzy Calloway').length).toBeGreaterThan(0);
        expect(screen.queryByText('Iris Calloway')).toBeNull();
    });

    it('Undo on the Flag puts the name back', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy{Enter}');
        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(screen.getByRole('button', { name: 'Notes and goals, Iris Calloway' })).toBeInTheDocument();
        expect(screen.queryByText('Preferred name saved.')).toBeNull();
    });
});
