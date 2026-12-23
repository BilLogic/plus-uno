import { failure } from '../lib/failure.mjs';
import { ok } from '../lib/harness.mjs';

const fits = (part) => async (t) => {
    await t.button('Open container').click(); await t.wait(400); await t.page.locator(`[aria-haspopup=${part}]`).first().click(); await t.wait(300);
    const b = await t.page.locator(part === 'menu' ? '[role=menu]' : '.plus-popup').boundingBox(); const { height } = t.page.viewportSize();
    ok(b.y >= 0 && b.y + b.height <= height, `it runs from ${Math.round(b.y)} to ${Math.round(b.y + b.height)} on a screen ${height} tall`);
};

await failure('8. A popup taller than the room beside its trigger runs off the top of the screen', [
    ['Date tag’s calendar in a Modal at 200% zoom', 'bench:part=date&in=modal', fits('dialog'), { zoom: 2 }],
    ['Date tag’s calendar in a Modal on a phone on its side', 'bench:part=date&in=modal', fits('dialog'), { viewport: { width: 740, height: 375 }, touch: true }],
    ['Dropdown menu of 30 rows in a Modal at 200% zoom', 'bench:part=menu&in=modal&rows=30', fits('menu'), { zoom: 2 }],
]);
