import { expect, open, run, test } from '../lib.mjs';

test('Add tutors can be pressed again after adding one', async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Add tutors').click();
    await p.settle();
    await p.getByRole('textbox', { name: 'First name' }).fill('Robin');
    await p.getByRole('textbox', { name: 'Last name' }).fill('Abara');
    await p.getByRole('textbox', { name: /email/ }).fill('robin@example.edu');
    await p.getByRole('dialog').getByRole('button', { name: 'Add tutor', exact: true }).click();
    // Longer than a Flag that leaves on its own.
    await p.settle(9500);
    const at = await p.btn('Add tutors').boundingBox();
    await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    await p.settle(600);
    expect(await p.getByRole('dialog').count(), 'the press landed on the "Added Robin Abara" Flag, which stays until it is dismissed');
});
await run();
