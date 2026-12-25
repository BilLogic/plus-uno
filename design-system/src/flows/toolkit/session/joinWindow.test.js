import { describe, expect, it } from 'vitest';

import { isRoomOpen, roomOpensLater } from './joinWindow.js';

const session = { date: 'Today', time: '3:30 to 4:30' };
const at = (clock, day = '2026-11-19') => `${day}T${clock}:00`;

describe('isRoomOpen', () => {
    it('opens ten minutes before the start and closes when the session ends', () => {
        expect(isRoomOpen(session, at('15:19'))).toBe(false);
        expect(isRoomOpen(session, at('15:20'))).toBe(true);
        expect(isRoomOpen(session, at('16:29'))).toBe(true);
        expect(isRoomOpen(session, at('16:30'))).toBe(false);
    });

    it('stays shut for a session of another day', () => {
        const wednesday = { ...session, date: 'Wed, Nov 18' };
        expect(isRoomOpen(wednesday, at('15:45'))).toBe(false);
        expect(isRoomOpen(wednesday, at('15:45', '2026-11-18'))).toBe(true);
    });
});

describe('roomOpensLater', () => {
    it('names the opening time until the room opens, and only on the session’s day', () => {
        expect(roomOpensLater(session, at('15:19'))).toBe('3:20 PM');
        expect(roomOpensLater(session, at('15:20'))).toBeNull();
        expect(roomOpensLater(session, at('16:45'))).toBeNull();
        expect(roomOpensLater({ ...session, date: 'Wed, Nov 18' }, at('09:00'))).toBeNull();
    });
});
