import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { heard } from '@/lib/heard';
import { useAnnounceLoaded } from './useAnnounceLoaded';
import FeedbackRating from '@/components/ai/FeedbackRating';
import SortableList from '@/components/text-and-data-display/SortableList';

const quiet = () => new Promise((resolve) => { setTimeout(resolve, 250); });

const Load = () => {
    const [status, setStatus] = useState('loading');
    useAnnounceLoaded(status, 'Lesson loaded');
    return <button type="button" onClick={() => setStatus('ready')}>Finish</button>;
};

describe('what is announced is what happened', () => {
    it('says a load is over, only once it was loading', async () => {
        render(<Load />);
        await quiet();
        expect(heard()).not.toContain('Lesson loaded');
        await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
        await waitFor(() => expect(heard()).toContain('Lesson loaded'));
    });

    it('says no rating the page refused', async () => {
        render(<FeedbackRating value={null} onFeedback={() => {}} />);
        await userEvent.click(screen.getByRole('button', { name: 'Not helpful' }));
        await quiet();
        expect(heard()).not.toContain('Marked as not helpful');
    });

    it('says no removal the page refused, and does say one it made', async () => {
        const items = [{ id: 'a', label: 'Slope' }, { id: 'b', label: 'Ratios' }];
        const List = ({ accepts }) => {
            const [shown, setShown] = useState(items);
            return (
                <SortableList
                    label="Lessons"
                    items={shown}
                    onRemove={(id) => { if (accepts) setShown(shown.filter((item) => item.id !== id)); }}
                />
            );
        };
        const { rerender } = render(<List accepts={false} />);
        await userEvent.click(screen.getByRole('button', { name: /Remove Slope/ }));
        await quiet();
        expect(heard()).not.toContain('Slope removed');
        rerender(<List accepts />);
        await userEvent.click(screen.getByRole('button', { name: /Remove Slope/ }));
        await waitFor(() => expect(heard()).toContain('Slope removed'));
    });
});
