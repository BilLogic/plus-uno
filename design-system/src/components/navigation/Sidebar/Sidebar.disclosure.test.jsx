import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Sidebar } from '@/components';
import { heard } from '@/lib/heard';

const groups = [
    { id: 'home', items: [{ id: 'home', text: 'Home', icon: 'house' }] },
    {
        id: 'toolkit',
        title: 'Toolkit',
        items: [
            { id: 'sessions', text: 'Sessions', icon: 'calendar' },
            { id: 'students', text: 'Students', icon: 'user' },
        ],
    },
];

const sessions = ['One', 'Two', 'Three', 'Four', 'Five'].map((label) => ({ id: `t-${label}`, label }));

const renderSidebar = (props) => render(
    <Sidebar
        storageKey={null}
        groups={groups}
        activeId="home"
        tabs={{ sessions }}
        onSelect={() => {}}
        onSelectTab={() => {}}
        onToggle={() => {}}
        account={{ id: 'a1', name: 'Mara Lindqvist', role: 'Tutor' }}
        {...props}
    />,
);

describe('Sidebar disclosures', () => {
    it('opens and closes a group from the keyboard and reports it in aria-expanded', async () => {
        const user = userEvent.setup();
        renderSidebar();
        const title = screen.getByRole('button', { name: 'Toolkit' });
        expect(title).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Students' })).toBeInTheDocument();

        title.focus();
        await user.keyboard('{Enter}');
        expect(title).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('button', { name: 'Students' })).toBeNull();

        await user.keyboard(' ');
        expect(title).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Students' })).toBeInTheDocument();
    });

    it('shows the rest of the open tabs from the keyboard, reports it in aria-expanded and points aria-controls at the tab list', async () => {
        const user = userEvent.setup();
        renderSidebar();
        const more = screen.getByRole('button', { name: 'Show 2 more' });
        expect(more).toHaveAttribute('aria-expanded', 'false');
        expect(more.getAttribute('aria-controls')).toBe(screen.getByRole('list', { name: 'Open Sessions' }).id);
        expect(screen.queryByRole('button', { name: 'Five' })).toBeNull();

        more.focus();
        await user.keyboard('{Enter}');
        const less = screen.getByRole('button', { name: 'Show less' });
        expect(less).toHaveAttribute('aria-expanded', 'true');
        // Every aria-controls on the page names an element that exists.
        document.querySelectorAll('[aria-controls]').forEach((el) => {
            expect(document.getElementById(el.getAttribute('aria-controls'))).not.toBeNull();
        });
        expect(screen.getByRole('button', { name: 'Five' })).toBeInTheDocument();

        await user.keyboard(' ');
        expect(screen.getByRole('button', { name: 'Show 2 more' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('still points "Show less" at the tab list after the list was hidden and shown again', async () => {
        const user = userEvent.setup();
        renderSidebar();
        await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
        await user.click(screen.getByRole('button', { name: 'Hide Sessions tabs' }));
        expect(screen.queryByRole('button', { name: 'Show less' })).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Show Sessions tabs' }));
        const less = screen.getByRole('button', { name: 'Show less' });
        expect(less.getAttribute('aria-controls')).toBe(screen.getByRole('list', { name: 'Open Sessions' }).id);
    });

    it('counts every tab that shows, the selected one past the first three included', async () => {
        const user = userEvent.setup();
        renderSidebar({ activeId: 't-Five' });
        await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
        await waitFor(() => expect(heard()).toBe('Showing 5 of 5 tabs'));
        await user.click(screen.getByRole('button', { name: 'Show less' }));
        await waitFor(() => expect(heard()).toBe('Showing 4 of 5 tabs'));
    });

    it('says the count when the selected tab is the only one past the first three, so no tab is added', async () => {
        const user = userEvent.setup();
        renderSidebar({ activeId: 't-Four', tabs: { sessions: sessions.slice(0, 4) } });
        await user.click(screen.getByRole('button', { name: 'Show 1 more' }));
        await waitFor(() => expect(heard()).toBe('Showing 4 of 4 tabs'));
    });

    it('opens the account menu from the keyboard and renders the items of each group in a list', async () => {
        const user = userEvent.setup();
        renderSidebar();
        const group = screen.getByRole('group', { name: 'Toolkit' });
        expect(group.querySelector('ul.plus-container-sidebar__list')).not.toBeNull();
        const trigger = screen.getByRole('button', { name: /account menu/ });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        trigger.focus();
        await user.keyboard('{Enter}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(await screen.findByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
    });

    it('exposes a Sidebar group to an agent to read and toggle', async () => {
        const agent = createAgent();
        renderSidebar();
        const groupEntry = agent.snapshot().find((c) => c.component === 'collapsible' && c.label === 'Toolkit');
        expect(groupEntry).toBeDefined();
        expect(groupEntry.open).toBe(true);

        await agent.act({ steps: [{ ref: groupEntry.ref, action: 'close' }] });
        expect(screen.queryByRole('button', { name: 'Students' })).toBeNull();
        expect(agent.snapshot().find((c) => c.ref === groupEntry.ref).open).toBe(false);
    });
});

describe('Sidebar inner switcher', () => {
    it('draws its caret as an angle at 12, like every other angle and chevron', () => {
        render(
            <Sidebar
                storageKey={null}
                groups={groups}
                activeId="prep"
                onSelect={() => {}}
                onToggle={() => {}}
                account={{ id: 'a1', name: 'Mara Lindqvist', role: 'Tutor' }}
                inner={{
                    areaLabel: 'Sessions',
                    rows: [{ id: 'prep', text: 'Prep' }],
                    switcher: { label: 'Session', value: 's1', options: [{ id: 's1', text: 'Algebra' }] },
                }}
            />,
        );
        const trigger = screen.getByRole('button', { name: 'Session: Algebra' });
        const caret = trigger.querySelector('.fa-angle-down');
        expect(caret).not.toBeNull();
        expect(caret.closest('.plus-icon')).toHaveClass('plus-icon--size-12');
    });
});
