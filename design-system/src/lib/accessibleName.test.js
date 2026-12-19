// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { nameContainingVisibleText } from './accessibleName';

describe('nameContainingVisibleText', () => {
    it('leaves a name that already contains the visible words', () => {
        expect(nameContainingVisibleText('Due date, Session 12: Due tomorrow', 'Due tomorrow'))
            .toBe('Due date, Session 12: Due tomorrow');
        expect(nameContainingVisibleText('Attendance, Hermione Granger: Present', 'Present'))
            .toBe('Attendance, Hermione Granger: Present');
    });

    it('leads with the visible text when the name leaves it out', () => {
        expect(nameContainingVisibleText('Due date, at rest', 'Due tomorrow'))
            .toBe('Due tomorrow, Due date, at rest');
    });

    it('leaves a name alone when the visible content is not a string', () => {
        expect(nameContainingVisibleText('Attendance, at rest', undefined)).toBe('Attendance, at rest');
        expect(nameContainingVisibleText(undefined, 'Present')).toBeUndefined();
    });
});
