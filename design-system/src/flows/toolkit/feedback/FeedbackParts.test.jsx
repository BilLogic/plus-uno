import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ANATOMY as ItemAnatomy, PartPageStory as ItemStory } from '@/screens/toolkit/feedback/FeedbackItem.stories.jsx';
import { ANATOMY as StreakAnatomy, PartPageStory as StreakStory } from '@/screens/toolkit/feedback/FeedbackStreak.stories.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** Every anatomy marker on a Part page points at something the live Part draws. */
const expectAnatomyResolves = (anatomy) => {
    expect(anatomy.length).toBeGreaterThan(0);
    for (const item of anatomy) {
        expect(document.querySelector(item.selector), `"${item.label}" (${item.selector})`).toBeInTheDocument();
    }
};

describe('Flows › Toolkit › Feedback Parts', () => {
    it('renders the Feedback item Part page, and every anatomy selector resolves', () => {
        render(<ItemStory.render />);
        expect(document.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="feedback-item"]')).toBeInTheDocument();
        expectAnatomyResolves(ItemAnatomy);
    });

    it('renders the Feedback streak Part page, and every anatomy selector resolves', () => {
        render(<StreakStory.render />);
        expect(document.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="feedback-streak"]')).toBeInTheDocument();
        expectAnatomyResolves(StreakAnatomy);
    });

    it('renders FeedbackItem meter with --chart-warning for try items and --ds-background-neutral-hovered for track', () => {
        render(<ItemStory.render />);
        const meters = document.querySelectorAll('[data-testid="feedback-item-meter"]');
        expect(meters.length).toBeGreaterThan(0);
        // Find a try meter (with unfilled segments)
        const trySegments = [...document.querySelectorAll('[data-testid="feedback-item-meter"] span[aria-hidden="true"] span')];
        const warningSegments = trySegments.filter((s) => s.style.background === 'var(--chart-warning)');
        const trackSegments = trySegments.filter((s) => s.style.background === 'var(--ds-background-neutral-hovered)');
        expect(warningSegments.length).toBeGreaterThan(0);
        expect(trackSegments.length).toBeGreaterThan(0);
    });
});
