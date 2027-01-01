import { describe, expect, it } from 'vitest';
import { writtenActionArgs } from '@/storybook-docs/lib/generated-arg-types.js';
import { groupArgTypes } from './propGroups.js';

describe('groupArgTypes', () => {
    const component = { propTypes: { onAddFiles: () => null, label: () => null } };

    it('puts no spy on an event the story did not write, so no optional button appears', () => {
        const argTypes = groupArgTypes(component, { label: { control: 'text' } });
        expect(argTypes.onAddFiles.table.category).toBe('Events');
        expect(writtenActionArgs({ initialArgs: {}, argTypes, id: 'story' })).toEqual({});
    });

    it('still spies on an event the story wrote', () => {
        const argTypes = groupArgTypes(component, { onAddFiles: { description: 'Files added.' } });
        expect(Object.keys(writtenActionArgs({ initialArgs: {}, argTypes, id: 'story' }))).toEqual(['onAddFiles']);
    });
});
