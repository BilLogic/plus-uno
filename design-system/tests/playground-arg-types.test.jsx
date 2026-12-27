import { describe, expect, it } from 'vitest';
import { Button, Checkbox } from '@/components';
import { generatedArgTypes, playgroundRows, writtenActionArgs } from '../src/storybook-docs/lib/generated-arg-types.js';
import generated from '../agent-views/components.json';

const record = (name) => generated.components.find((c) => c.name === name);

describe('playground props table', () => {
    it.each([['Button', Button], ['Checkbox', Checkbox]])('gives every %s prop its real type, default, required mark and description', (name, component) => {
        const rows = generatedArgTypes({ component, argTypes: {} });
        for (const prop of record(name).props) {
            const row = rows[prop.name];
            expect(row.description).toBe(prop.description);
            expect(row.type.required).toBe(prop.required);
            expect(row.table.type.summary).not.toBe('any');
            expect(row.table.defaultValue?.summary ?? null).toBe(prop.default ?? null);
        }
    });

    it('keeps the control a story wrote', () => {
        const control = { type: 'inline-radio' };
        const rows = generatedArgTypes({ component: Button, argTypes: { size: { control, options: ['small'] } } });
        expect(rows.size.control).toBe(control);
        expect(rows.size.options).toEqual(['small']);
    });

    it('lists only the component props and the story controls, not what the element underneath takes', () => {
        const argTypes = generatedArgTypes({ component: Button, argTypes: { note: {} } });
        expect(playgroundRows({ component: Button, argTypes })).toEqual(Object.keys(argTypes));
        expect(playgroundRows({ component: () => null, argTypes: {} })).toBeUndefined();
    });

    it('puts a spy on a handler the story wrote a control for, never on a generated row', () => {
        const argTypes = generatedArgTypes({ component: Button, argTypes: { onPress: {}, onSeed: {} } });
        expect(argTypes.onClick).toBeDefined();
        expect(Object.keys(writtenActionArgs({ initialArgs: { onSeed: undefined }, argTypes, id: 'a--b' }))).toEqual(['onPress']);
    });
});
