import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sidebar } from '@/components';

const MESSAGE = 'Complete your assigned training to unlock the Toolkit';
const draw = (props) => <Sidebar storageKey={null} activeId="onboarding" {...props} />;

describe('Sidebar while the Toolkit is locked', () => {
    it('says once, in text on the group, what unlocks it, and stops once it unlocks', () => {
        const { rerender } = render(draw({ user: 'tutor', modulesLeft: 1 }));
        const toolkit = () => screen.getByRole('group', { name: 'Toolkit' });
        expect(within(toolkit()).getAllByText(MESSAGE)).toHaveLength(1);
        expect(toolkit()).toHaveAccessibleDescription(MESSAGE);
        expect(screen.getByRole('group', { name: 'Training' })).not.toHaveAccessibleDescription();

        rerender(draw({ user: 'tutor', modulesLeft: 0 }));
        expect(screen.queryByText(MESSAGE)).toBeNull();
        expect(toolkit()).not.toHaveAccessibleDescription();
        expect(screen.getByRole('button', { name: 'Toolkit' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('never shows to a supervisor, whose Toolkit does not lock', () => {
        render(draw({ user: 'supervisor', modulesLeft: 3 }));
        expect(screen.queryByText(MESSAGE)).toBeNull();
    });

    it('names the group it is about, and leaves the line out of a group with no title', () => {
        const items = [{ id: 'reports', text: 'Reports', icon: 'flag' }];
        render(draw({
            modulesLeft: 2,
            groups: [
                { id: 'data', title: 'Reports area', lockedDuringOnboarding: true, items },
                { id: 'bare', lockedDuringOnboarding: true, items: [{ ...items[0], id: 'bare-row' }] },
            ],
        }));
        expect(screen.getByText('Complete your assigned training to unlock the Reports area')).toBeInTheDocument();
        expect(screen.queryByText(/undefined/)).toBeNull();
        for (const row of screen.getAllByRole('button', { name: 'Reports' })) expect(row).toHaveAttribute('aria-disabled', 'true');
    });
});
