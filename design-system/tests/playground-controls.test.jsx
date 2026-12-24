import React from 'react';
import { describe, expect, it } from 'vitest';
import { populateStoryArgTypes } from '../src/storybook-docs/ds-docs-layout.jsx';

describe('populateStoryArgTypes', () => {
    it('populates story argTypes with real type, default, required, and description from components.json', () => {
        const dummyComponent = { displayName: 'Button' };
        const story = {
            component: dummyComponent,
            argTypes: {
                appearance: {
                    options: [undefined, 'default', 'primary'],
                },
            },
        };

        populateStoryArgTypes(story, dummyComponent);

        expect(story.argTypes.appearance.name).toBe('appearance');
        expect(story.argTypes.appearance.type.name).toBe('enum');
        expect(story.argTypes.appearance.type.required).toBe(false);
        expect(story.argTypes.appearance.table.type.summary).toBe('enum');
        expect(story.argTypes.appearance.table.defaultValue.summary).toBe("'default'");
        expect(story.argTypes.appearance.description).toBe('The visual style.');
        expect(story.argTypes.appearance.options).not.toContain(undefined);
        expect(story.argTypes.appearance.options).not.toContain('undefined');
    });
});
