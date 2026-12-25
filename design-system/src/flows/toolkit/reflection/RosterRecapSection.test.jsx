import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import RosterRecapSection from './RosterRecapSection.jsx';

afterEach(() => {
    cleanup();
});

const MOVE = { id: 'lena-move', student: 'Lena Duarte', change: "Move to Mr. Osei's class · sent 3:52 PM", status: 'pending' };
const NAME = { id: 'iris-name', student: 'Izzy Calloway', change: 'Preferred name, was Iris · saved 3:44 PM', status: 'saved' };

describe('RosterRecapSection', () => {
    it('describes moves and saved name changes when both are present', () => {
        render(<RosterRecapSection rosterChanges={[MOVE, NAME]} supervisor="Sam R." />);
        expect(screen.getByTestId('roster-recap-helper')).toHaveTextContent(
            /^Sam R\. decides on moves\. Name changes are already saved\.$/,
        );
    });

    it('only mentions moves when all changes are pending', () => {
        render(<RosterRecapSection rosterChanges={[MOVE]} supervisor="Alex Chen" />);
        expect(screen.getByTestId('roster-recap-helper')).toHaveTextContent(
            /^Alex Chen decides on moves\.$/,
        );
    });

    it('only mentions saved name changes when none are pending', () => {
        render(<RosterRecapSection rosterChanges={[NAME]} supervisor="Sam R." />);
        expect(screen.getByTestId('roster-recap-helper')).toHaveTextContent(
            /^Name changes are already saved\.$/,
        );
    });
});
