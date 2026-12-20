import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from '@/components';

const groups = [{ id: 'home', items: [{ id: 'home', text: 'Home', icon: 'house' }] }];

const BELL = 'Inbox, 4 unread notifications';

const draw = (props) => render(
    <Sidebar
        storageKey={null}
        groups={groups}
        activeId="home"
        onSelect={() => {}}
        onToggle={() => {}}
        account={{ id: 'a1', name: 'Mara Lindqvist', role: 'Tutor' }}
        inboxCount={4}
        onInbox={() => {}}
        {...props}
    />,
);

describe('Sidebar inbox bell', () => {
    afterEach(() => vi.restoreAllMocks());

    it('selects the bell with `inboxOpen`', () => {
        draw({ inboxOpen: true });
        expect(screen.getByRole('button', { name: BELL })).toHaveAttribute('aria-pressed', 'true');
    });

    it('still selects the bell with the deprecated `isInboxOpen`', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        draw({ isInboxOpen: true });
        expect(screen.getByRole('button', { name: BELL })).toHaveAttribute('aria-pressed', 'true');
    });

    it('leaves the bell unselected by default, with its name unchanged', () => {
        draw({});
        expect(screen.getByRole('button', { name: BELL })).not.toHaveAttribute('aria-pressed', 'true');
    });
});
