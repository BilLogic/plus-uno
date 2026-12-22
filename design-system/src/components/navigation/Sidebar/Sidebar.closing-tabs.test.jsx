import React, { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Sidebar } from '@/components';

const groups = [{
    id: 'toolkit',
    title: 'Toolkit',
    items: [
        { id: 'sessions', text: 'Sessions', icon: 'calendar' },
        { id: 'students', text: 'Students', icon: 'user' },
    ],
}];

const tabsOf = (...labels) => labels.map((label) => ({ id: `t-${label}`, label }));

const Closable = () => {
    const [tabs, setTabs] = useState({ sessions: tabsOf('One', 'Two', 'Three'), students: tabsOf('Ana') });
    return (
        <Sidebar
            storageKey={null}
            groups={groups}
            activeId="sessions"
            tabs={tabs}
            onSelect={() => {}}
            onSelectTab={() => {}}
            onCloseTab={(tab, item) => setTabs((all) => ({ ...all, [item.id]: all[item.id].filter(({ id }) => id !== tab.id) }))}
            onCloseAllTabs={(item) => setTabs((all) => ({ ...all, [item.id]: [] }))}
            onToggle={() => {}}
            account={{ id: 'a1', name: 'Mara Lindqvist', role: 'Tutor' }}
        />
    );
};

const button = (name) => screen.getByRole('button', { name });
const focused = (name) => waitFor(() => expect(button(name)).toHaveFocus());

describe('closing Sidebar tabs', () => {
    it('with Delete and Backspace, focus goes to the next tab, the one before, then the row', async () => {
        const user = userEvent.setup();
        render(<Closable />);
        act(() => button('Two').focus());
        await user.keyboard('{Delete}');
        await focused('Three');
        await user.keyboard('{Backspace}');
        await focused('One');
        await user.keyboard('{Delete}');
        await focused('Sessions');
    });

    it('with Close, focus goes to the next tab, the one before, then the row', async () => {
        const user = userEvent.setup();
        render(<Closable />);
        act(() => button('Close Two').focus());
        await user.keyboard('{Enter}');
        await focused('Three');
        await user.tab();
        await user.keyboard('{Enter}');
        await focused('One');
        await user.click(button('Close One'));
        await focused('Sessions');
    });

    it('with Close all, focus goes to the row', async () => {
        const user = userEvent.setup();
        render(<Closable />);
        act(() => button('Close all 3 sessions tabs').focus());
        await user.keyboard('{Enter}');
        await focused('Sessions');
    });

    it('one tab per press: a key held down closes no second tab', async () => {
        const user = userEvent.setup();
        render(<Closable />);
        act(() => button('One').focus());
        await user.keyboard('{Delete>4/}');
        await focused('Two');
        expect(button('Three')).toBeInTheDocument();
    });
});
