// @vitest-environment node
/**
 * Guards `DisabledGroup.stories.jsx` against bundling every group into a
 * single keyboard-open story, which pushes that story over the 15s browser
 * test limit in CI. Each group gets its own story so all assertions stay well
 * inside the limit without dropping any group.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from '@babel/parser';
import { describe, expect, it } from 'vitest';

const STORY_FILE = resolve(__dirname, '../src/components/forms-and-inputs/DisabledGroup.stories.jsx');

const readKeyStories = () => {
    const source = readFileSync(STORY_FILE, 'utf8');
    const ast = parse(source, { sourceType: 'module', plugins: ['jsx'] });

    let groups = [];
    const keyboardStories = [];

    for (const node of ast.program.body) {
        if (node.type === 'VariableDeclaration') {
            for (const decl of node.declarations) {
                if (decl.id?.name === 'GROUPS' && decl.init?.type === 'ObjectExpression') {
                    groups = decl.init.properties.map((p) => p.key.name ?? p.key.value);
                }
            }
        }
        if (node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'VariableDeclaration') {
            for (const decl of node.declaration.declarations) {
                const name = decl.id?.name;
                if (!name?.startsWith('OpenedByKeyboard') || decl.init?.type !== 'ObjectExpression') continue;
                const playProp = decl.init.properties.find((p) => p.key?.name === 'play');
                const call = playProp?.value;
                const args = call?.type === 'CallExpression' && call.callee?.name === 'openThenDisable' ? call.arguments : [];
                const groupArg = args[1];
                const covered = groupArg?.type === 'ArrayExpression'
                    ? groupArg.elements.map((el) => el?.value).filter(Boolean)
                    : null;
                keyboardStories.push({ name, covered });
            }
        }
    }

    return { groups, keyboardStories };
};

describe('DisabledGroup keyboard-open stories', () => {
    it('splits keyboard-open checks into one story per group and covers every group', () => {
        const { groups, keyboardStories } = readKeyStories();
        expect(groups.length).toBeGreaterThan(1);
        expect(keyboardStories.length).toBe(groups.length);

        const coveredGroups = [];
        for (const story of keyboardStories) {
            expect(story.covered, `${story.name} should pass an explicit single-group list to openThenDisable`).toHaveLength(1);
            coveredGroups.push(story.covered[0]);
        }

        expect(coveredGroups.sort()).toEqual([...groups].sort());
    });
});
