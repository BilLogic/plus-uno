/**
 * The playground's props table, told from the component's generated data.
 *
 * Storybook 11 reads a component's TypeScript types, not its propTypes, so its own
 * docgen server calls most props `any` and marks them required. `components.json` is read from
 * the source and is what the Code tab and agents show, so a row for a real prop takes
 * its type, default, required mark and description from there. A story's own control
 * and options stay as written.
 */
import { action } from 'storybook/actions';
import * as library from '@/components';
import generated from '../../../agent-views/components.json';

/* Matched by the component itself, not its name, which a build can shorten. */
const RECORDS = new Map(
    generated.components.filter((record) => library[record.name]).map((record) => [library[record.name], record]),
);

/* The control Storybook infers from a type's name; other types keep the one it had. */
const CONTROL_TYPES = { bool: 'boolean', number: 'number', string: 'string', func: 'function' };

const valueOf = (value) => (value !== '' && Number.isFinite(Number(value)) ? Number(value) : value);

export function generatedArgType(prop, argType = {}) {
    const values = prop.values?.length ? prop.values.map(valueOf) : null;
    const known = values ? { name: 'enum', value: values } : CONTROL_TYPES[prop.type] && { name: CONTROL_TYPES[prop.type] };
    return {
        ...argType,
        description: prop.description || argType.description,
        type: { ...argType.type, ...known, required: prop.required },
        table: {
            ...argType.table,
            type: { summary: values ? values.map((v) => (typeof v === 'string' ? `'${v}'` : v)).join(' | ') : prop.type },
            defaultValue: prop.default == null ? undefined : { summary: prop.default },
        },
    };
}

export function generatedArgTypes({ component, argTypes }) {
    const record = RECORDS.get(component);
    const rows = { ...argTypes };
    for (const prop of record?.props ?? []) {
        // Every prop gets a row, so none is left to Storybook's own reader.
        rows[prop.name] = generatedArgType(prop, rows[prop.name] ?? { name: prop.name, generated: true });
    }
    return rows;
}

/**
 * A spy for each `on…` control a story wrote, as Storybook's `actions.argTypesRegex` gives.
 * That setting cannot tell those from the rows added above, and a spy on each of them would
 * stand in for a handler the story's render passes itself.
 */
export function writtenActionArgs({ initialArgs, argTypes, id }) {
    const written = Object.entries(argTypes).filter(([name, argType]) => /^on[A-Z]/.test(name) && !argType.generated && !(name in initialArgs));
    return Object.fromEntries(written.map(([name]) => [name, action(name, { implicit: true, id })]));
}

/**
 * The rows a playground lists: the component's props and the controls its story wrote.
 * Storybook's docgen server also offers whatever it reads off the element underneath
 * (`ref`, `role`, `aria-*`), typed `any` and marked required. Undefined, which lists
 * everything, for a component with no generated record.
 */
export const playgroundRows = ({ component, argTypes }) => (RECORDS.has(component) ? Object.keys(argTypes) : undefined);
