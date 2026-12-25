import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import ReflectionFlow from './ReflectionFlow.jsx';
import RosterRecapSection from './RosterRecapSection.jsx';

const realMatchMedia = window.matchMedia;

beforeEach(() => {
    window.matchMedia = (query) => ({ matches: query.includes('767'), media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} });
});
afterEach(() => {
    cleanup();
    window.matchMedia = realMatchMedia;
});

describe('Reflection on a phone', () => {
    it('drops the column headings over the attendance menus', () => {
        render(<ReflectionFlow initialScreen="session-information" />);

        expect(screen.queryByTestId('session-info-columns')).toBeNull();
    });

    it('puts a roster change’s words on their own line', () => {
        render(<RosterRecapSection open rosterChanges={[{ id: 'a', student: 'Lena Duarte', change: 'Move to Mr. Osei’s class', status: 'pending' }]} />);

        expect(screen.getByTestId('roster-recap-change-row')).toHaveStyle({ flexWrap: 'wrap' });
    });
});
