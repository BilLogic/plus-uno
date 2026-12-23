// A table cell and an Accordion, on the page and in a Modal, with layers two and three deep.
import { run } from '../lib/probe.mjs';
const down = async (p, is, names, back, floor) => {
    for (const name of names) { await p.btn(name).click(); await p.rest(280); }
    is(`${names.at(-1)}: open`, (await p.layers()).length, names.length + floor);
    const seen = [];
    for (let i = 0; i < names.length; i += 1) { await p.press('Escape'); await p.rest(300); seen.push(`${(await p.layers()).length} ${await p.at()}`); }
    is(`${names.at(-1)}: one at a time`, seen, back.map((name, i) => `${names.length - 1 - i + floor} button ${name}`));
};
const walk = (where, floor) => async (p, is) => {
    if (floor) { await p.btn('Open modal').click(); await p.rest(400); }
    await down(p, is, [`Cell menu ${where}`], [`Cell menu ${where}`], floor);
    await down(p, is, [`Cell popup ${where}`, 'Cell inner'], ['Cell inner', `Cell popup ${where}`], floor);
    await down(p, is, [`Cell note ${where}`], [`Cell note ${where}`], floor);
    await p.btn(`Notes ${where}`).click(); await p.rest(400);
    await down(p, is, [`Fold menu ${where}`], [`Fold menu ${where}`], floor);
    await down(p, is, [`Fold popup ${where}`, 'Fold inner'], ['Fold inner', `Fold popup ${where}`], floor);
    await p.btn(`Fold popup ${where}`).click(); await p.rest(250); await p.evaluate((name) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === name)?.click(), `Notes ${where}`); await p.rest(500);
    is('folding its section takes the popup along', (await p.layers()).length <= floor + 1, true); await p.press('Escape'); await p.rest(400);
    is('focus is somewhere', await p.at(), /^(?!body)/);
};
await run('cells', [
    ['on the page', ['Popup:1,2,5', 'InlineMessage:1,2'], 'CellsAndFolds', walk('page', 0)],
    ['in a modal', ['Popup:1,2,5', 'InlineMessage:1,2', 'Modal:1,2'], 'CellsAndFolds', walk('modal', 1)],
    ['tooltip in a cell', ['Tooltip:1,2'], 'CellsAndFolds', async (p, is) => { await p.btn('Open modal').click(); await p.rest(400); await p.btn('Cell note modal').focus(); await p.press('Tab'); await p.rest(200); is('tip', (await p.layers()).filter((l) => l.startsWith('tooltip')).length, 1); await p.press('Escape'); await p.rest(300); is('modal stays', (await p.layers()), ['dialog Holds a table']); }],
    ['drag from the modal onto the blanket', ['Modal:4'], 'ModalLab', async (p, is) => { await p.btn('Open modal').click(); await p.getByLabel('Name').fill('Ada Park'); const b = await p.getByLabel('Name').boundingBox(); await p.mouse.move(b.x + 40, b.y + 8); await p.mouse.down(); await p.mouse.move(6, 500, { steps: 6 }); await p.mouse.up(); await p.rest(400); is('selecting text past the edge keeps it open', (await p.layers()).length, 1); await p.mouse.move(6, 500); await p.mouse.down(); await p.mouse.move(b.x + 40, b.y + 8, { steps: 6 }); await p.mouse.up(); await p.rest(400); is('a press that began outside', (await p.layers()).length <= 1, true); }],
]);
