/** Back from a lesson, the Lessons Flow forgets the tab. The whole app keeps it. */
const { check, btn, wait } = require('./lib.cjs');

check('The To do tab is still picked after a lesson', 3, async (s) => { const p = await s.page('lessons'); await p.getByRole('tab', { name: /^To do/ }).click(); await wait(p); await p.getByRole('button', { name: /Prompting Students to Explain/ }).last().click(); await wait(p, 600); await btn(p, 'Lessons').first().click(); await wait(p, 600); const t = await p.getByRole('tab', { selected: true }).innerText(); return !t.startsWith('To do') && `the tab is "${t}"`; });
