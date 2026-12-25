import { describe, expect, it } from 'vitest';
import {
    formatHour, formatJoinTime, formatRowTime, formatTime, formatTimeRange, rowHours,
} from './sessionTimes.js';

describe('sessionTimes', () => {
    it('formats single times with formatTime', () => {
        expect(formatTime('14:15')).toBe('2:15 PM');
        expect(formatTime('1:40')).toBe('1:40 PM');
        expect(formatTime('9:10')).toBe('9:10 AM');
        expect(formatTime('12:00')).toBe('12:00 PM');
        expect(formatTime(new Date('2026-11-19T13:52:00'))).toBe('1:52 PM');
        expect(formatTime('3:30 PM')).toBe('3:30 PM');
    });

    it('formats hours with formatHour', () => {
        expect(formatHour(8)).toBe('8 AM');
        expect(formatHour(11)).toBe('11 AM');
        expect(formatHour(12)).toBe('12 PM');
        expect(formatHour(13)).toBe('1 PM');
        expect(formatHour(16)).toBe('4 PM');
    });

    it('formats time ranges with formatTimeRange', () => {
        expect(formatTimeRange('2:15 to 3:15')).toBe('2:15–3:15 PM');
        expect(formatTimeRange('10:00 to 11:00')).toBe('10:00–11:00 AM');
        expect(formatTimeRange('11:00 to 12:00')).toBe('11:00 AM–12:00 PM');
        expect(formatTimeRange('12:30 to 1:30')).toBe('12:30–1:30 PM');
        expect(formatTimeRange('11:30 to 12:30')).toBe('11:30 AM–12:30 PM');
        expect(formatTimeRange('7:40 to 8:40')).toBe('7:40–8:40 PM');
        expect(formatTimeRange('All day')).toBe('All day');
        expect(formatTimeRange('10:00')).toBe('10:00');
    });

    it('formats row times with formatRowTime', () => {
        expect(formatRowTime({ time: '2:15 to 3:15' })).toBe('2:15–3:15 PM');
        expect(formatRowTime({ time: '3:30 to 4:30' })).toBe('3:30–4:30 PM');
        expect(formatRowTime({ time: '12:30 to 1:30' })).toBe('12:30–1:30 PM');
        expect(formatRowTime({ time: '10:00 to 11:00' })).toBe('10:00–11:00 AM');
        expect(formatRowTime({ time: '11:00 to 12:00' })).toBe('11:00 AM–12:00 PM');
        expect(formatRowTime({ time: 'All day' })).toBe('All day');
        expect(formatRowTime({ start: '15:30', time: '3:30 to 4:30' })).toBe('3:30–4:30 PM');
    });

    it('computes start and end hours with rowHours, including evening sessions', () => {
        expect(rowHours({ start: '15:30', time: '3:30 to 4:30' })).toEqual([15.5, 16.5]);
        expect(rowHours({ start: '19:00', time: '7:00 to 8:30' })).toEqual([19, 20.5]);
        expect(rowHours({ time: '11:00 to 12:00' })).toEqual([11, 12]);
        expect(rowHours({ time: 'All day' })).toBeNull();
    });

    it('formats join time with formatJoinTime taking minutes from caller', () => {
        expect(formatJoinTime('14:15', 15)).toBe('2:00 PM');
        expect(formatJoinTime('15:30', 15)).toBe('3:15 PM');
        expect(formatJoinTime('12:00', 15)).toBe('11:45 AM');
    });
});
