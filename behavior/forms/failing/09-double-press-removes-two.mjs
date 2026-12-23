import { doublePress, is, log } from '../lib.mjs';

export const title = 'A double-click on a remove button removes one thing';
export default async (open) => {
    const seen = {};
    for (const [name, button] of [['files', 'Remove a1.pdf'], ['tagsMulti', 'Remove Student 1'], ['tagsInput', 'Remove Tag 1']]) {
        const page = await open(`case=${name}`);
        await doublePress(page, page.getByRole('button', { name: button }));
        seen[name] = (await log(page)).length;
    }
    is(seen, { files: 1, tagsMulti: 1, tagsInput: 1 }, 'removed by one double-click');
};
