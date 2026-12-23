/** Letters sent with no gap, as a text expander does, are dropped from a TextArea. */
const { check, btn, wait } = require('./lib.cjs');

const T = 'one two three four five six seven eight';
const type = (delay) => async (s) => { const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 700); const l = p.locator('textarea'); await l.fill(''); await l.focus(); await p.keyboard.type(T, { delay }); await wait(p); const v = await l.inputValue(); return v !== T && `"${v}"`; };
(async () => { await check('Typed with no gap', 10, type(0)); await check('Typed 20 ms apart (faster than people type)', 10, type(20)); })();
