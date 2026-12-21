import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import LessonCard from './LessonCard';
import { LESSONS_27 } from './fixtures';
import { lessonBanner } from './lessonBanners';

afterEach(cleanup);

const byId = (id) => LESSONS_27.find((lesson) => lesson.id === id);

describe('Training › LessonCard banner', () => {
    it('shows the lesson banner as the card image when the lesson has one', () => {
        const lesson = byId('reacting-to-errors');
        expect(lesson.banner).toBeTruthy();
        const { container } = render(<LessonCard lesson={lesson} />);
        const img = container.querySelector('.plus-container-card-image img');
        expect(img).not.toBeNull();
        expect(img.getAttribute('src')).toBe(lesson.banner);
        expect(img.getAttribute('alt')).toBe('');
    });

    it('gives a 2.0 lesson its original lesson banner', () => {
        expect(lessonBanner('reacting-to-errors-2')).toBe(lessonBanner('reacting-to-errors'));
        expect(byId('reacting-to-errors-2').banner).toBe(byId('reacting-to-errors').banner);
    });

    it('keeps the skill band when the lesson has no banner', () => {
        const lesson = { id: 'no-such-lesson', title: 'No banner', length: '5 min' };
        const { container } = render(<LessonCard lesson={lesson} />);
        expect(container.querySelector('.plus-container-card-image img.plus-image')).toBeNull();
        expect(container.querySelector('.plus-container-card-image > div')).not.toBeNull();
    });
});
