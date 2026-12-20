import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The default export's `parameters` block of a story file. */
const defaultParameters = (file) => {
    const source = readFileSync(join(__dirname, file), 'utf8');
    const match = source.match(/export default \{[\s\S]*?\n {4}parameters: \{([^}]*)\}/);
    return match ? match[1] : '';
};

describe('Training screen stories fill the window', () => {
    it.each([
        'onboarding/Onboarding.stories.jsx',
        'clips/Clips.stories.jsx',
        'lessons/Lessons.stories.jsx',
        'module/Module.stories.jsx',
    ])('%s sets fullPage: true on its default export', (file) => {
        expect(defaultParameters(file), file).toMatch(/fullPage: true/);
    });

    it.each([
        'onboarding/Onboarding.stories.jsx',
        'clips/Clips.stories.jsx',
        'lessons/Lessons.stories.jsx',
        'module/Module.stories.jsx',
    ])('%s turns fullPage off on no story', (file) => {
        expect(readFileSync(join(__dirname, file), 'utf8'), file).not.toMatch(/fullPage: false/);
    });
});
