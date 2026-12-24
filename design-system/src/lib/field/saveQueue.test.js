import { describe, expect, it, vi } from 'vitest';
import { createSaveQueue, SAVE_FAILED } from './index';

const setup = (options = {}) => {
    const replies = [];
    const send = vi.fn(() => new Promise((resolve, reject) => { replies.push({ resolve, reject }); }));
    const done = vi.fn();
    const settle = () => new Promise((resolve) => { setTimeout(resolve); });
    const queue = createSaveQueue({ done, ...options });
    return {
        send,
        done,
        queue: {
            get sending() { return queue.sending; },
            save: (value, reason) => queue.save(value, { send, reason }),
        },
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

    it('sends waiting saves one at a time, in order, and is done once', async () => {
        const { queue, send, done, reply } = setup();
        queue.save('a');
        queue.save('ab');
        queue.save('abc', 'blur');
        expect(send.mock.calls).toEqual([['a']]);
        await reply();
        expect(send.mock.calls).toEqual([['a'], ['ab']]);
        expect(done).not.toHaveBeenCalled();
        await reply();
        expect(send.mock.calls).toEqual([['a'], ['ab'], ['abc']]);
        expect(done).not.toHaveBeenCalled();
        await reply();
        expect(done.mock.calls).toEqual([[{ value: 'abc', reason: 'blur', error: null }]]);
        expect(queue.sending).toBeNull();
    });

    it('skips consecutive duplicate waiting values, and sends a revisit after another confirmed value', async () => {
        const { queue, send, done, reply } = setup();
        queue.save('a');
        queue.save('ab');
        queue.save('ab');
        queue.save('a');
        await reply();
        await reply();
        await reply();
        expect(send.mock.calls).toEqual([['a'], ['ab'], ['a']]);
        expect(done.mock.calls).toEqual([[{ value: 'a', reason: undefined, error: null }]]);
    });

    it('each waiting value keeps the handler captured when it was confirmed', async () => {
        const finish = [];
        const first = vi.fn(() => new Promise((resolve) => { finish.push(resolve); }));
        const second = vi.fn(() => new Promise((resolve) => { finish.push(resolve); }));
        const done = vi.fn();
        const queue = createSaveQueue({ done });

        queue.save('B', { send: first });
        queue.save('BC', { send: first });
        queue.save('D', { send: second });

        expect(first.mock.calls).toEqual([['B']]);
        expect(second).not.toHaveBeenCalled();

        finish.shift()();
        await vi.waitFor(() => expect(first).toHaveBeenCalledTimes(2));
        expect(second).not.toHaveBeenCalled();

        finish.shift()();
        await vi.waitFor(() => expect(second).toHaveBeenCalledTimes(1));

        finish.shift()();
        await vi.waitFor(() => expect(done).toHaveBeenCalledTimes(1));
        expect(first.mock.calls).toEqual([['B'], ['BC']]);
        expect(second.mock.calls).toEqual([['D']]);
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

    it('reports a failed save to onError even when a newer one is waiting', async () => {
        const onError = vi.fn();
        const { queue, send, done, fail, reply } = setup({ onError });
        queue.save('a', 'enter');
        queue.save('ab', 'blur');

        await fail(new Error('Offline'));
        expect(onError).toHaveBeenCalledWith({ value: 'a', reason: 'enter', error: 'Offline' });
        expect(send.mock.calls).toEqual([['a'], ['ab']]);
        expect(done).not.toHaveBeenCalled();

        await reply();
        expect(done.mock.calls).toEqual([[{ value: 'ab', reason: 'blur', error: null }]]);
    });

    it('reports a failed save to console.error when a newer one is waiting and no onError is provided', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const { queue, done, fail, reply } = setup();
            queue.save('a');
            queue.save('ab');
            await fail(new Error('Offline'));
            expect(errorSpy).toHaveBeenCalledWith('Offline');
            await reply();
            expect(done.mock.calls).toEqual([[{ value: 'ab', reason: undefined, error: null }]]);
        } finally {
            errorSpy.mockRestore();
        }
    });

    it('sends a newer value after a refused one, and forgets the refusal', async () => {
        const onError = vi.fn();
        const { queue, done, reply } = setup({ onError });
        queue.save('');
        queue.save('a');
        await reply('Enter a name.');
        expect(onError).toHaveBeenCalledWith({ value: '', reason: undefined, error: 'Enter a name.' });
        await reply();
        expect(done.mock.calls).toEqual([[{ value: 'a', reason: undefined, error: null }]]);
    });
});
