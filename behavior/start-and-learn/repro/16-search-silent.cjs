/** Searching clips changes or empties the list without a word. */
const { check, wait, heard } = require('./lib.cjs');

const search = (word) => async (s) => { const p = await s.page('clips-many'); await heard(p); await p.getByPlaceholder('Search clips').pressSequentially(word, { delay: 40 }); await wait(p, 1200); return !(await heard(p)).length && 'nothing announced'; };
(async () => { await Promise.all([check('A search that narrows the clips is announced', 3, search('silence')), check('A search with no match is announced', 3, search('zzz'))]); })();
