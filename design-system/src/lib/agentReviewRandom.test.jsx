// @vitest-environment jsdom
import React, { useMemo, useState } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { announce } from '@ui-sdk/core';
import { useAgentReview } from './agentReview';
import { useOpenSurface } from './overlay';

vi.mock('@ui-sdk/core', async (load) => ({ ...(await load()), announce: vi.fn() }));

/**
 * Random orders of everything that can happen during a review, since its bugs
 * have been where two events overlap. A model beside the page knows what the
 * person did and what the server answered, and every step is checked against
 * it. A failure prints its seed and steps; put the seed in `ONLY` to run it alone.
 */
const ONLY = null;
const RUNS = 300;
const STEPS = 30;

const VALUES = ['A', 'B', 'C'];
const IDS = ['ana', 'ben', 'cleo', 'dev'];
const FIELDS = { mark: { options: VALUES, isRoutine: ({ to }) => to === 'A' } };
/** The least that shows a review: names and buttons to focus, a result, a field outside and one inside the table. */
let hook;
let page;
const Page = ({ onSave }) => {
    const [records, setRecords] = useState({});
    const [ids, setIds] = useState(IDS);
    const [hasTable, setHasTable] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [menu, setMenu] = useState(null);
    useOpenSurface(isMenuOpen, menu);
    const [isChatOpen, setIsChatOpen] = useState(false);
    useOpenSurface(isChatOpen, null, true);
    page = { records, ids, hasTable, isMenuOpen, isChatOpen, setRecords, setIds, setHasTable, setIsMenuOpen, setIsChatOpen };
    const review = useAgentReview({
        fields: FIELDS, records, onSave, timeout: 20000, assistant: 'Uno',
        // The same until they change, as on a page that holds its lists: the review hears of nothing it would not there.
        subjects: useMemo(() => ids.map((id) => ({ id, name: id })), [ids]), tableIds: useMemo(() => (hasTable ? ids : []), [hasTable, ids]),
    });
    hook = review;
    return (
        <>
            <input id="note" />
            <input id="prompt" />
            <div ref={setMenu} />
            {hasTable && <table key={String(review.view === 'table')} ref={review.refFor('page')} tabIndex={-1}><tbody><tr><td><input id="cell" /></td></tr></tbody></table>}
            {review.changes.map((change) => (
                <p key={change.id}>
                    <span ref={review.refFor(change.id)} tabIndex={-1}>{change.name}</span>
                    {change.state === 'open' && <button type="button" id={change.id}>Decide</button>}
                </p>
            ))}
            {review.isFinished && <div ref={review.refFor('result')} tabIndex={-1}><button type="button" id="result">Undo</button></div>}
        </>
    );
};

/** The same numbers for the same seed. */
const randomFrom = (seed) => {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

/** One page and one person, either in the random order of `random` or through a fixed `script`. */
const run = async ({ random, script, isShownAtOnce = true }, steps) => {
    const any = (list) => list[Math.floor(random() * list.length)];
    // Some pages show a value before it is saved, and some after.
    const showsAtOnce = script ? isShownAtOnce : random() < 0.5;
    // Of those that show it after, some do so a while later.
    const showsLate = !script && !showsAtOnce && random() < 0.5;
    let unshown = [];
    let clock = 0;
    let planNumber = 0;
    const proposedAt = {};
    const keptAt = {};
    const editedAt = {};
    const server = {};
    let calls = [];
    let allowed = [];
    // Failures that must be said, and those that may be.
    const owed = new Map();
    const may = new Map();
    const lastFailed = new Map();
    const isSaved = new Set();
    // Any edit at all, told apart from the page's own values or not.
    const touchedAt = {};
    // A value the page showed late.
    const shownAt = {};
    const wrong = [];
    let lastLost = [];
    let lastHeard = '';
    // What has been said of the Undo now on screen, and how long the person has been free and nothing else has happened.
    let undoSaid = '';
    let quietFor = 0;
    // Since Review changes was pressed, and since a finished review went behind the chat, with nothing but time passing.
    let wentFor = -1;
    let coveredFor = 0;
    let closedFlagAt = -1;
    const undoneAt = {};
    let lastKeyAt = -Infinity;
    const shown = (id) => page.records[id]?.mark ?? null;
    const show = (id, mark) => page.setRecords((all) => ({ ...all, [id]: { mark } }));
    const planOf = (review) => review.changes[0]?.why ?? null;

    const onSave = (id, { mark }) => {
        const at = allowed.findLastIndex((each) => each.id === id && each.mark === mark);
        // Kept for the end of the step, since the hook takes a throw for a failed save.
        if (at === -1) { wrong.push(`saved ${id} as ${mark}, which nobody pressed`); return undefined; }
        const [{ since, verb, from }] = allowed.splice(at, 1);
        if ((editedAt[id] ?? -1) > since) wrong.push(`saved ${id} as ${mark} over a person's edit`);
        if (calls.some((call) => call.id === id)) wrong.push(`sent the ${verb} of ${id} ahead of a save still on its way`);
        if (showsAtOnce) show(id, mark);
        return new Promise((done, reject) => { calls.push({ id, mark, from, verb, sentAt: clock, sentTime: Date.now(), done, reject }); });
    };

    // A person on the page has closed what was over it.
    const leaveMenuAndChat = () => { page.setIsMenuOpen(false); page.setIsChatOpen(false); };
    const isBusy = () => page.isMenuOpen || page.isChatOpen
        || (document.activeElement.id === 'note' && Boolean(document.activeElement.value) && Date.now() - lastKeyAt < 2000)
        || (document.activeElement.id === 'cell' && hook.view === 'table');
    const shapeOf = (review) => JSON.stringify([review.view, planOf(review), review.changes.map(({ state }) => state)]);
    /** "Could not save ana, ben" as `save ana` and `save ben`. */
    const failuresIn = (text) => [...text.matchAll(/Could not (save|undo) ([a-z, ]+)/g)].flatMap(([, verb, list]) => list.split(', ').map((name) => `${verb} ${name.trim()}`));
    const checkFailures = () => {
        // The message stays until the person closes it, so each is checked as it comes.
        const lost = failuresIn(hook.lost);
        const heard = announce.mock.calls.splice(0).map(([text]) => text);
        heard.forEach((text) => {
            if (/undone|Undoing/.test(text) && !failuresIn(text).length) expect(text, 'said twice').not.toBe(lastHeard);
            lastHeard = text;
            if (hook.isFinished && text.endsWith(hook.result)) undoSaid = hook.result;
        });
        const said = heard.flatMap(failuresIn);
        [...hook.unsure.matchAll(/Changes for ([a-z, ]+) may not have saved/g)].flatMap(([, list]) => list.split(', ')).forEach((id) => {
            expect(calls.some((call) => call.id === id), `said ${id} may not have saved, though that is known`).toBe(true);
        });
        // A second save of a record could overtake the first.
        hook.left.forEach(({ record }) => expect(calls.some((call) => call.id === record), `${record} is up for review while a save of it is on its way`).toBe(false));
        [...said, ...lost.filter((key) => !lastLost.includes(key))].forEach((key) => {
            expect(owed.has(key) || may.has(key), `said "Could not ${key}", which is not so`).toBe(true);
            // It may be said again for as long as it is so.
            owed.delete(key);
            may.set(key, true);
        });
        lost.forEach((key) => { if (owed.delete(key)) may.set(key, true); });
        lastLost = lost;
    };

    /** Each step of an Undo is said once it holds still, and the Flag asks for the page to stay open only while an Undo really waits. */
    const checkUndo = () => {
        if (quietFor < 1000) return;
        if (hook.isFinished && hook.changes.some(({ state }) => ['undoing', 'restored'].includes(state))) expect(undoSaid, 'a step of the Undo was never said').toBe(hook.result);
        const waits = calls.filter(({ verb, sentTime }) => verb === 'save' && Date.now() - sentTime >= 30000).map(({ id }) => {
            const undo = allowed.find((each) => each.id === id && each.verb === 'undo' && each.isNeeded);
            if (!undo || !page.ids.includes(id) || (editedAt[id] ?? -1) > undo.since) return false;
            // A value nobody can tell from the page's own.
            return Math.max(touchedAt[id] ?? -1, shownAt[id] ?? -1) < undo.since ? true : null;
        });
        if (waits.includes(true)) expect(hook.isUndoHeld, 'an Undo waits, and the Flag does not say to keep the page open').toBe(true);
        else if (!waits.includes(null)) expect(hook.isUndoHeld, 'the Flag says an Undo waits, and none does').toBe(false);
        // One pressed after they last closed the Flag brings it back.
        if (hook.isUndoHeld && Math.max(...Object.values(undoneAt)) > closedFlagAt) expect(hook.unsure, 'an Undo waits behind a save that hangs, with no Flag').not.toBe('');
    };

    /** Review changes leads to the review and leaves the person there, and a finished review ends behind the chat too. */
    const checkChat = (name) => {
        if (name !== 'time') { wentFor = -1; coveredFor = 0; return; }
        coveredFor = page.isChatOpen && hook.isFinished && !hook.notice ? coveredFor + 200 : 0;
        expect(coveredFor, 'a finished review never ends behind the chat').toBeLessThan(21000);
        if (wentFor < 0) return;
        wentFor += 200;
        if (wentFor < 19000) expect(hook.left.length, 'Review changes, and the review ended').toBeGreaterThan(0);
        if (wentFor === 1000) expect(document.activeElement.textContent, 'Review changes, and focus is not on the first change').toBe(hook.left[0].name);
    };

    /** Does one thing, then checks what must hold whatever came before. */
    const step = async (name, isPress, action) => {
        clock += 1;
        if (name === 'time' && steps.at(-1)?.startsWith('time')) steps.push(`time x${Number(steps.pop().split(' x')[1] ?? 1) + 1}`);
        else steps.push(name);
        const before = { review: hook, shape: shapeOf(hook), focus: document.activeElement, isBusy: isBusy(), hasTable: page.hasTable };
        await act(async () => { await action(); });
        const isField = before.focus.localName === 'input';
        if (isField && !isPress && before.hasTable === page.hasTable) {
            expect(document.activeElement, `${name} took focus from the ${before.focus.id}`).toBe(before.focus);
        }
        // A review with nothing left to decide may run out behind the chat.
        const mayRunOut = page.isChatOpen && (before.review.isFinished || !before.review.notice);
        if (before.isBusy && isBusy() && !isPress && !mayRunOut && before.hasTable === page.hasTable) expect(shapeOf(hook), `${name} changed the review while the person was busy`).toBe(before.shape);
        if (before.review.canUndo && !isPress && planOf(hook) !== null) expect(planOf(hook), `${name} replaced a review that could still be undone`).toBe(planOf(before.review));
        expect(wrong.join('; ')).toBe('');
        checkFailures();
        quietFor = name === 'time' && !isBusy() ? quietFor + 200 : 0;
        checkUndo();
        checkChat(name);
        // It says "undone" only of what was sent and shows. A person's edit or an older value the page shows late may come after.
        hook.changes.forEach((change) => {
            const was = before.review.changes.find((each) => each.id === change.id && each.why === change.why);
            if (change.state !== 'restored' || was?.state === 'restored') return;
            const id = change.record;
            expect(allowed.some((each) => each.id === id && each.isNeeded), `"${hook.result}", but the Undo of ${id} has not been sent`).toBe(false);
            if (Math.max(touchedAt[id] ?? -1, shownAt[id] ?? -1) < (undoneAt[id] ?? 0)) expect([id, shown(id)], `"${hook.result}", but the page shows otherwise`).toEqual([id, change.from]);
        });
    };
    const wait = async (ms) => { for (let t = 0; t < ms; t += 200) await step('time', false, () => vi.advanceTimersByTime(200)); };
    /** The page catches up with the server: the oldest value it has not shown yet. */
    const showNext = () => {
        const [{ id, mark }, ...rest] = unshown;
        unshown = rest;
        shownAt[id] = clock + 1;
        // An older value over a newer save reads as someone else's edit, which wins.
        const newer = calls.find((call) => call.id === id && mark !== call.mark && mark !== call.from);
        if (newer) { touchedAt[id] = clock + 1; newer.isShownOver = true; }
        return step(`${id} shows ${mark}`, false, () => show(id, mark));
    };

    const answer = (call, isDown) => step(`${call.verb} of ${call.id} ${isDown ? 'fails' : 'lands'}`, false, () => {
        calls = calls.filter((each) => each !== call);
        const { id, mark, from, verb, sentAt } = call;
        const isEdited = (editedAt[id] ?? -1) >= sentAt || call.isMaybeEdited;
        if (!isDown) {
            // A page puts its own later save after this one.
            if (!isEdited) {
                server[id] = mark;
                if (showsLate) unshown.push({ id, mark });
                else show(id, mark);
            }
            may.delete(`${verb} ${id}`);
            if (verb === 'undo') isSaved.delete(id);
            call.done();
            return;
        }
        const isUndone = verb === 'save' && allowed.some((each) => each.id === id && each.verb === 'undo' && each.pressedAt > sentAt);
        const isReplaced = (isEdited && call.isReplaced) || call.isShownOver;
        if (!isUndone && !isReplaced) (isEdited || !page.ids.includes(id) ? may : owed).set(`${verb} ${id}`, true);
        // Nothing was saved, so an Undo pressed from here on has nothing to send.
        if (verb === 'save') isSaved.delete(id);
        if (isUndone) allowed = allowed.filter((each) => !(each.id === id && each.verb === 'undo'));
        if (!isEdited && shown(id) === mark) show(id, server[id] ?? null);
        lastFailed.set(id, call);
        call.reject(new Error('offline'));
    });

    /** A person's press: it closes a menu, takes focus, and may save only what it says. */
    const press = (name, buttonId, saves, action, decidedId = null) => step(name, true, async () => {
        leaveMenuAndChat();
        document.getElementById(buttonId)?.focus();
        allowed = allowed.filter((each) => each.verb === 'undo' && !saves.some(({ id }) => id === each.id)).concat(saves);
        await action();
        const dropped = allowed.find((each) => each.verb === 'save' && page.ids.includes(each.id) && !(Math.max(touchedAt[each.id] ?? -1, shownAt[each.id] ?? -1) >= each.since));
        if (dropped) wrong.push(`never saved ${dropped.id} as ${dropped.mark}, which a person kept`);
        allowed = allowed.filter((each) => each.verb === 'undo');
    }).then(() => {
        // Focus is on the next name after the one decided, or on the result.
        if (buttonId === 'note' || !hook.view) return;
        const at = hook.changes.findIndex(({ id }) => id === decidedId);
        const next = hook.changes.find((change, index) => index > at && change.state === 'open') ?? hook.left[0];
        const focused = document.activeElement;
        expect(next ? focused.textContent : focused.firstElementChild?.id, `after ${name}, focus is not on what comes next`).toBe(next ? next.name : 'result');
    });
    /** What a person decides again is not owed any more. For a record that left, their press comes too late and the failure stays so. */
    const decided = (list) => list.forEach(({ record }) => ['save', 'undo'].forEach((verb) => {
        const key = `${verb} ${record}`;
        if (page.ids.includes(record)) may.delete(key);
        owed.delete(key);
    }));
    const keeping = (list) => list.map((change) => ({ id: change.record, mark: change.to, verb: 'save', from: change.from, since: proposedAt[change.why] }));

    const does = {
        propose: (changes = Object.fromEntries(IDS.filter(() => random() < 0.7).map((id) => [id, any(VALUES)]))) => step('propose', false, () => {
            planNumber += 1;
            proposedAt[`plan ${planNumber}`] = clock;
            const plan = Object.entries(changes).map(([record, to]) => ({ record, field: 'mark', to, why: `plan ${planNumber}` }));
            const hangs = calls.some(({ sentTime }) => Date.now() - sentTime >= 30000);
            // Refused, nothing may have changed, which the checks see.
            try { hook.propose(plan); } catch ({ message }) { if (/already waiting/.test(message)) expect(Boolean(hook.notice) || hangs, 'refused for a plan with nothing left to decide').toBe(true); }
        }),
        keep: (id) => {
            const change = id ? hook.left.find(({ record }) => record === id) : any(hook.left);
            return change && press(`keep ${change.record}`, change.id, keeping([change]), () => { decided([change]); keptAt[change.record] = clock; isSaved.add(change.record); hook.keep(change); }, change.id);
        },
        undo: (id) => {
            const change = id ? hook.left.find(({ record }) => record === id) : any(hook.left);
            return change && press(`undo ${change.record}`, change.id, [], () => { decided([change]); hook.undo(change); }, change.id);
        },
        'keep routine': () => {
            const { routine } = hook;
            return routine.length > 0 && press('keep routine', routine[0].id, keeping(routine), () => { decided(routine); routine.forEach(({ record }) => { keptAt[record] = clock; isSaved.add(record); }); hook.keepRoutine(); });
        },
        'undo the rest': () => hook.undoAllLabel && press('undo the rest', hook.left[0].id, [], () => { decided(hook.left); hook.undoAll(); }),
        close: () => hook.view && (hook.view === 'list' || hook.isFinished) && press('close', 'result', [], () => hook.close()),
        'undo saved': () => {
            if (!hook.canUndo) return null;
            // One undone before, whose failure is not shown yet, goes again with the rest.
            const kept = hook.changes.filter(({ state }) => ['kept', 'undoing', 'restored'].includes(state));
            const undos = kept.map((change) => ({ id: change.record, mark: change.from, verb: 'undo', from: change.to, since: keptAt[change.record], pressedAt: clock + 1, isNeeded: isSaved.has(change.record) && !calls.some((call) => call.id === change.record && call.verb === 'undo') }));
            return press('undo saved', 'result', undos, () => { decided(kept); kept.forEach(({ record }) => { undoneAt[record] = clock; }); hook.undoSaved(); });
        },
        'got it': () => (hook.lost || hook.unsure) && press('got it', 'note', [], () => {
            failuresIn(hook.lost).forEach((key) => may.delete(key));
            calls.forEach((call) => { call.isKnownLate ||= hook.unsure !== ''; });
            closedFlagAt = clock;
            hook.dismissLost();
            hook.dismissUnsure();
        }),
        edit: (id = any(page.ids), mark = any([...VALUES, null].filter((value) => value !== shown(id))), isTheirs = true) => {
            return step(`${isTheirs ? 'edit' : 'someone else edits'} ${id} to ${mark}`, isTheirs, () => {
                if (isTheirs) leaveMenuAndChat();
                touchedAt[id] = clock;
                // A value on its way to the page is as good as one on its way to the server.
                const pending = calls.find((call) => call.id === id) ?? unshown.find((each) => each.id === id);
                unshown = unshown.filter((each) => each.id !== id);
                const failed = pending ? null : lastFailed.get(id);
                // The value being saved, or the one a failure puts back: nothing can tell these from the page's own.
                if (pending && (mark === pending.mark || mark === pending.from)) pending.isMaybeEdited = true;
                else if (failed && shown(id) === failed.mark && mark === failed.from) lastFailed.delete(id);
                else if (failed && shown(id) === failed.from && mark === failed.mark) { /* As if the page still showed it. */ }
                else {
                    editedAt[id] = clock;
                    if (pending) pending.isReplaced = true;
                }
                ['save', 'undo'].forEach((verb) => { if (owed.delete(`${verb} ${id}`)) may.set(`${verb} ${id}`, true); });
                server[id] = mark;
                show(id, mark);
            });
        },
        'someone else edits': (id, mark) => does.edit(id, mark, false),
        leaves: (who) => page.ids.length > 2 && step('a record leaves', false, () => {
            const id = who ?? any(page.ids);
            ['save', 'undo'].forEach((verb) => { if (owed.delete(`${verb} ${id}`)) may.set(`${verb} ${id}`, true); });
            page.setIds((all) => all.filter((each) => each !== id));
        }),
        table: () => step('the table changes', false, () => page.setHasTable((has) => !has)),
        shows: () => unshown.length > 0 && showNext(),
        lands: (id) => calls.length > 0 && answer(id ? calls.find((call) => call.id === id) : any(calls), false),
        fails: (id) => calls.length > 0 && answer(id ? calls.find((call) => call.id === id) : any(calls), true),
        time: (ms = any([200, 600, 600, 2400, 2400, 2400, 21000])) => wait(ms),
        // One long step: a result may time out and the next plan show within it.
        'half a minute': () => step('half a minute', true, () => vi.advanceTimersByTime(31000)),
        type: () => step('type', true, () => {
            const field = document.getElementById('note');
            leaveMenuAndChat();
            field.focus();
            field.value = 'Ask';
            lastKeyAt = Date.now();
            field.dispatchEvent(new Event('keydown', { bubbles: true }));
        }),
        'into the table': () => step('into the table', true, () => { leaveMenuAndChat(); document.getElementById('cell')?.focus(); }),
        'opens the chat': () => step('opens the chat', true, () => { page.setIsMenuOpen(false); page.setIsChatOpen(true); document.getElementById('prompt').focus(); }),
        'leaves the chat': () => page.isChatOpen && step('leaves the chat', true, () => { page.setIsChatOpen(false); document.activeElement.blur(); }),
        'reviews changes': () => {
            if (!page.isChatOpen || !hook.notice) return null;
            const isThere = hook.left.length > 0 && !hook.isWaiting;
            return step('reviews changes', true, () => { leaveMenuAndChat(); document.activeElement.blur(); hook.notice.onClick(); })
                .then(() => { wentFor = isThere && hook.left.length > 0 ? 0 : -1; });
        },
        'opens a menu': () => step('opens a menu', true, () => page.setIsMenuOpen(true)),
        free: () => step('free', true, () => { leaveMenuAndChat(); document.activeElement.blur(); }),
    };

    render(<Page onSave={onSave} />);
    const often = ['propose', 'propose', 'keep', 'keep', 'keep routine', 'lands', 'fails', 'undo saved', 'undo saved', 'undo the rest', 'edit'];
    for (const [name, ...given] of script ?? []) {
        const isDone = does[name](...given);
        expect(isDone, `"${name}" can't happen here`).toBeTruthy();
        await isDone;
    }
    for (let i = 0; i < (script ? 0 : STEPS); i += 1) {
        const name = any([...Object.keys(does), ...often]);
        // One that can't happen now makes way for another.
        const isDone = does[name]();
        if (isDone) await isDone;
        else i -= 1;
    }

    // In some runs what is still on its way hangs: the person hears so, and the next plan shows without it.
    if (!script && calls.length > 0 && random() < 0.5) {
        await does.free();
        await does['half a minute']();
        calls.filter((call) => !call.isKnownLate).forEach(({ id }) => expect(hook.unsure, `${id} hangs and nobody said so`).toMatch(new RegExp(`Changes for [a-z, ]*${id}[a-z, ]* may not have saved`)));
        if (hook.canUndo) await does.close();
        await wait(800);
        expect(hook.isWaiting, 'a plan still waits behind a save that hangs').toBe(false);
    }

    // Everything settles and the person is free.
    while (calls.length > 0) await answer(calls[0], false);
    while (unshown.length > 0) await showNext();
    await does.free();
    await wait(800);
    expect([...owed.keys()], 'failed and was never said').toEqual([]);
    if (hook.isWaiting) {
        expect(hook.canUndo, 'a plan still waits').toBe(true);
        await does.close();
        await wait(800);
        expect(hook.isWaiting, 'a plan still waits').toBe(false);
    }
    const dropped = allowed.filter((each) => each.isNeeded && page.ids.includes(each.id) && !((touchedAt[each.id] ?? -1) >= each.since));
    expect(dropped.map(({ id }) => id), 'an Undo that never reached the server').toEqual([]);
    // A person who set the same new value by hand during the plan can't be told from the page showing the save.
    const stuck = hook.changes.filter(({ state, record, to, why }) => state === 'undoing' && !(touchedAt[record] >= proposedAt[why] && shown(record) === to));
    expect(stuck.map(({ record }) => record), 'still "Undoing" once all is settled').toEqual([]);
    page.ids.forEach((id) => expect(server[id] ?? null, `the server and the page differ on ${id}`).toBe(shown(id)));
    // One whose save failed may show the new value still: that is the page's to put back.
    hook.left.filter((change) => !(change.hasFailed && shown(change.record) === change.to)).forEach((change) => expect([change.record, shown(change.record)], 'an open change is behind the page').toEqual([change.record, change.from]));
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

it('whatever order things happen in, the person decides and nothing is lost', async () => {
    const seeds = ONLY === null ? Array.from({ length: RUNS }, (_, index) => index + 1) : [ONLY];
    for (const seed of seeds) {
        const steps = [];
        announce.mockClear();
        try {
            await run({ random: randomFrom(seed) }, steps);
        } catch (error) {
            throw new Error(`Seed ${seed}: ${error.message.split('\n').slice(0, 5).join(' ')}\nSteps: ${steps.join(' > ')}`, { cause: error });
        }
        cleanup();
    }
}, 30000);

// What the random order found at seeds past the ones it runs, cut down to the steps that matter.
it.each([
    ['an Undo of a save still on its way, for a record that has left, is not reported when that save fails', [
        ['propose', { ben: 'B', cleo: 'A' }], ['keep', 'cleo'], ['undo', 'ben'], ['leaves', 'cleo'], ['undo saved'], ['close'], ['fails', 'cleo'],
    ]],
    ['an Undo that failed is not reported again once a person has edited that value', [
        ['propose', { ana: 'A', ben: 'A' }], ['keep routine'], ['lands', 'ana'], ['lands', 'ben'], ['undo saved'],
        ['fails', 'ana'], ['edit', 'ana', 'C'], ['fails', 'ben'], ['undo saved'], ['fails', 'ben'],
    ]],
    ['a plan does not replace a result while its Undo still shows, though an edit has left nothing to undo', [
        ['propose', { ana: 'A', ben: 'B' }], ['keep', 'ana'], ['lands', 'ana'], ['undo', 'ben'], ['type'], ['edit', 'ana', 'B'], ['free'], ['propose', { ben: 'A', cleo: 'A' }],
    ]],
    ['a plan already waiting when a save of the same record hangs shows without that record', [
        ['propose', { ana: 'A', ben: 'B' }], ['keep', 'ana'], ['undo', 'ben'], ['close'], ['propose', { ana: 'B', cleo: 'A' }],
        ['half a minute'], ['time', 600], ['keep', 'cleo'],
    ]],
    ['a save that hangs and then fails is reported, even once a later plan has shown', [
        ['propose', { ana: 'A', ben: 'B' }], ['keep', 'ana'], ['undo', 'ben'], ['half a minute'], ['propose', { ben: 'A', cleo: 'A' }], ['fails', 'ana'],
    ]],
    ['an Undo pressed behind a save that hangs goes after it, even once a later plan has shown', [
        ['propose', { ana: 'A', ben: 'B' }], ['keep', 'ana'], ['undo', 'ben'], ['undo saved'], ['half a minute'],
        ['propose', { ben: 'A', cleo: 'A' }], ['keep', 'ben'], ['lands', 'ana'], ['lands', 'ana'],
    ]],
    ['a save that fails for a record that has left does not take focus to its name', [
        ['propose', { ana: 'A', dev: 'B' }], ['keep', 'dev'], ['opens a menu'], ['leaves', 'dev'], ['fails', 'dev'], ['keep', 'ana'],
    ], false],
    ['a review waits behind the chat for as long as it is open, and Review changes leads to it', [
        ['propose', { ana: 'A', ben: 'B' }], ['opens the chat'], ['time', 21000], ['reviews changes'], ['time', 2000],
    ]],
    ['a plan that waits behind the chat goes once nothing in it can be decided, and the next one is taken', [
        ['opens the chat'], ['propose', { ana: 'A', ben: 'B' }], ['someone else edits', 'ana', 'C'], ['leaves', 'ben'], ['propose', { cleo: 'A', dev: 'A' }], ['reviews changes'], ['time', 1000], ['keep', 'cleo'],
    ]],
    ['a plan behind a save that hangs comes back to decide when that save fails', [
        ['propose', { ana: 'A', ben: 'A' }], ['keep routine'], ['close'], ['opens the chat'], ['propose', { ana: 'B', ben: 'B' }],
        ['half a minute'], ['propose', { cleo: 'A', dev: 'A' }], ['fails', 'ana'], ['reviews changes'], ['time', 1000], ['keep', 'ana'],
    ], false],
    ['a press on Review changes takes focus from no field the person has gone to since', [
        ['propose', { ana: 'A', ben: 'B' }], ['opens the chat'], ['reviews changes'], ['type'], ['time', 3000],
    ]],
])('%s', async (_, script, isShownAtOnce) => {
    announce.mockClear();
    await run({ script, isShownAtOnce }, []);
});
