import { describe, expect, it } from 'vitest';
import { formatJoinTime, formatRowTime, formatTime, formatTimeRange } from './sessionTimes.js';

describe('sessionTimes formatter', () => {
    it('formats a single time', () => {
        expect(formatTime('15:30')).toBe('3:30 PM');
        expect(formatTime('14:00')).toBe('2:00 PM');
        expect(formatTime('11:00')).toBe('11:00 AM');
        expect(formatTime('08:00')).toBe('8:00 AM');
        expect(formatTime('12:00')).toBe('12:00 PM');
        expect(formatTime('00:00')).toBe('12:00 AM');
    });

    it('formats a same-period range', () => {
        expect(formatTimeRange('14:15', '15:15')).toBe('2:15–3:15 PM');
        expect(formatTimeRange('13:00', '14:00')).toBe('1:00–2:00 PM');
        expect(formatTimeRange('15:30', '16:30')).toBe('3:30–4:30 PM');
    });

    it('formats a range crossing noon', () => {
        expect(formatTimeRange('11:00', '12:00')).toBe('11:00 AM–12:00 PM');
        expect(formatTimeRange('11:30', '12:30')).toBe('11:30 AM–12:30 PM');
    });

    it('formats a morning range', () => {
        expect(formatTimeRange('08:00', '09:00')).toBe('8:00–9:00 AM');
        expect(formatTimeRange('10:00', '11:00')).toBe('10:00–11:00 AM');
        expect(formatTimeRange('09:30', '10:30')).toBe('9:30–10:30 AM');
    });

    it('formats rows from tables with formatRowTime', () => {
        // Mine row with row.start
        expect(formatRowTime({ start: '14:15', time: '2:15 to 3:15' })).toBe('2:15–3:15 PM');
        expect(formatRowTime({ start: '15:30', time: '3:30 to 4:30' })).toBe('3:30–4:30 PM');
        // Open/All row with row.sortTime
        expect(formatRowTime({ sortTime: '12:30', time: '12:30 to 1:30' })).toBe('12:30–1:30 PM');
        expect(formatRowTime({ sortTime: '10:00', time: '10:00 to 11:00' })).toBe('10:00–11:00 AM');
        expect(formatRowTime({ sortTime: '11:00', time: '11:00 to 12:00' })).toBe('11:00 AM–12:00 PM');
        // Special row: All day
        expect(formatRowTime({ start: '00:00', time: 'All day' })).toBe('All day');
    });

    it('formats join time 15 minutes before start with formatJoinTime', () => {
        expect(formatJoinTime('14:15')).toBe('2:00 PM');
        expect(formatJoinTime('15:30')).toBe('3:15 PM');
    });
});
