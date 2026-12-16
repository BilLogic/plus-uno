import { describe, expect, it } from 'vitest';
import { formatJoinTime, formatRowTime } from './sessionTimes.js';

describe('sessionTimes', () => {
    it('formats row times with formatRowTime', () => {
        expect(formatRowTime({ time: '2:15 to 3:15' })).toBe('2:15–3:15 PM');
        expect(formatRowTime({ time: '3:30 to 4:30' })).toBe('3:30–4:30 PM');
        expect(formatRowTime({ time: '12:30 to 1:30' })).toBe('12:30–1:30 PM');
        expect(formatRowTime({ time: '10:00 to 11:00' })).toBe('10:00–11:00 AM');
        expect(formatRowTime({ time: '11:00 to 12:00' })).toBe('11:00 AM–12:00 PM');
        expect(formatRowTime({ time: 'All day' })).toBe('All day');
    });

    it('formats join time with formatJoinTime taking minutes from caller', () => {
        expect(formatJoinTime('14:15', 15)).toBe('2:00 PM');
        expect(formatJoinTime('15:30', 15)).toBe('3:15 PM');
        expect(formatJoinTime('12:00', 15)).toBe('11:45 AM');
    });
});
