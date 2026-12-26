/** The asset tiles the design sync puts back on the Claude design system page. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { listArt, mergeArt, prepare } from '../.design-sync/extras/art.mjs';

test('every art file can be prepared, with no <style> for the page to drop', () => {
    for (const file of listArt().flatMap((group) => group.files)) {
        const bytes = prepare(file);
        if (file.endsWith('.svg')) assert.ok(!bytes.includes('<style'), file);
    }
});

test('a tile is set only when its upload matches the file, and other groups are kept', () => {
    const [logos] = listArt();
    const sha256 = createHash('sha256').update(prepare(logos.files[0])).digest('hex');
    const manifest = { 'Logos/plus-mark.png': { blob: 'abc', size: 1, sha256 } };
    const { index, missing } = mergeArt({ groups: ['Other'], assetGroups: { Other: { name: 'Other' } } }, manifest);

    assert.deepEqual(index.assetGroups.Logos.order, ['plus-mark.png']);
    assert.equal(index.assetGroups.Logos.files['plus-mark.png'].blob, 'abc');
    assert.ok(index.assetGroups.Other);
    assert.equal(index.groups.at(-1), 'Other');
    assert.ok(missing.some((m) => m.key.startsWith('Lessons/')));
    assert.ok(!missing.some((m) => m.key === 'Logos/plus-mark.png'));
});
