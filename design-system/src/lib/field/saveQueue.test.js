import { describe, expect, it, vi } from 'vitest';
import { createSaveQueue, SAVE_FAILED } from './index';

const setup = () => {
    const replies = [];
    const send = vi.fn(() => new Promise((resolve, reject) => { replies.push({ resolve, reject }); }));
    const done = vi.fn();
    const settle = () => new Promise((resolve) => { setTimeout(resolve); });
    const queue = createSaveQueue({ done });
    return {
        send,
        done,
        queue: { get sending() { return queue.sending; }, save: (value, reason) => queue.save(value, { send, reason }) },
        reply: (message) => { replies.shift().resolve(message); return settle(); },
        fail: (error) => { replies.shift().reject(error); return settle(); },
    };
};

describe('createSaveQueue', () => {
    it('sends a value once, however often it is asked for', async () => {
        const { queue, send, done, reply } = setup();
        queue.save('a', 'enter');
        queue.save('a', 'blur');
        expect(queue.sending).toEqual({ value: 'a', send, reason: 'enter' });
        await reply();
        expect(send.mock.calls).toEqual([['a']]);
        expect(done.mock.calls).toEqual([[{ value: 'a', reason: 'enter', error: null }]]);
        expect(queue.sending).toBeNull();
    });

    it('sends the latest newer value next, and is done once', async () => {
        const { queue, send, done, reply } = setup();
        queue.save('a');
        queue.save('ab');
        queue.save('abc', 'blur');
        await reply();
        expect(send.mock.calls).toEqual([['a'], ['abc']]);
        expect(done).not.toHaveBeenCalled();
        await reply();
        expect(done.mock.calls).toEqual([[{ value: 'abc', reason: 'blur', error: null }]]);
    });

    it('drops the newer value when the one in hand is asked for again', async () => {
        const { queue, send, reply } = setup();
        queue.save('a');
        queue.save('ab');
        queue.save('a');
        await reply();
        expect(send.mock.calls).toEqual([['a']]);
    });

    it.each([
        ['its own words', new Error('Offline'), 'Offline'],
        ['words for an error without any', undefined, SAVE_FAILED],
    ])('gives a failed save %s', async (_, error, message) => {
        const { queue, done, fail } = setup();
        queue.save('a');
        await fail(error);
        expect(done).toHaveBeenCalledWith(expect.objectContaining({ value: 'a', error: message }));
    });

    it('sends a newer value after a refused one, and forgets the refusal', async () => {
        const { queue, done, reply } = setup();
        queue.save('');
        queue.save('a');
        await reply('Enter a name.');
        await reply();
        expect(done.mock.calls).toEqual([[{ value: 'a', reason: undefined, error: null }]]);
    });

    it('gives each value to the handler it was asked for with', async () => {
        const finish = [];
        const first = vi.fn(() => new Promise((resolve) => { finish.push(resolve); }));
        const second = vi.fn();
        const done = vi.fn();
        const queue = createSaveQueue({ done });
        queue.save('B', { send: first });
        queue.save('BC', { send: first });
        // Asked for again after the page moved on: it is still the first one's.
        queue.save('BC', { send: second });
        finish.shift()();
        await vi.waitFor(() => expect(first).toHaveBeenCalledTimes(2));
        finish.shift()();
        await vi.waitFor(() => expect(done).toHaveBeenCalledTimes(1));
        expect(first.mock.calls).toEqual([['B'], ['BC']]);
        expect(second).not.toHaveBeenCalled();
    });
});
