import { describe, expect, it } from 'vitest';
import { checkDirection, mount } from '@ui-sdk/core/testing';
import { treeTable } from './treeTableBehavior';

const ROWS = [
    { id: 'a', parentId: null, isParent: true, expanded: false },
    { id: 'b', parentId: null, isParent: false, expanded: false },
];
const MARKUP = '<root><row id="a">Unit 1</row><row id="b">Unit 2</row></root>';

describe('treeTable, reading direction', () => {
    it('opens a branch with ArrowRight left to right, and with ArrowLeft right to left', async () => {
        await checkDirection(treeTable, { rows: ROWS }, MARKUP);
    });
});
