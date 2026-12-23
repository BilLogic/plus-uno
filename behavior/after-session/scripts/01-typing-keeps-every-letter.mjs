// A text area on a PLUS form keeps every letter, however fast the letters come.
import { check, REFLECTION, REPORT } from './lib.mjs';

const TEXT = 'the quick brown fox jumps over 13 lazy dogs';
const typed = (id, name, delay) => async ({ page, story, wait }) => {
    await story(id);
    const field = page.getByRole('textbox', { name }).first();
    await field.fill('');
    await field.focus();
    await page.keyboard.type(TEXT, { delay });
    await wait(400);
    const value = await field.inputValue();
    return { holds: value === TEXT, saw: value };
};

await check({
    'Report, all at once (a text expander)': typed(`${REPORT}report-what-happened`, /What happened/, 0),
    'Session note, all at once': typed(`${REFLECTION}students`, /Session note/, 0),
    'Report, 5 ms between letters': typed(`${REPORT}report-what-happened`, /What happened/, 5),
});
