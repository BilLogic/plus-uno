import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import TagInput from './TagInput';

const entry = () => screen.getByRole('combobox', { name: 'Topics' });

/** Keeps its tags in a parent that hands over a new list of options on every render. */
const Host = ({ makeOptions }) => {
    const [tags, setTags] = useState([]);
    return <TagInput label="Topics" options={makeOptions()} value={tags} onValueChange={setTags} />;
};

describe('TagInput, whatever list of options it is given', () => {
    it.each([
        ['no options', () => <TagInput label="Topics" />],
        ['an empty list', () => <TagInput label="Topics" options={[]} />],
        ['a new empty list on every render', () => <Host makeOptions={() => []} />],
        ['a new list on every render', () => <Host makeOptions={() => [{ value: 'goals', label: 'Goals' }]} />],
    ])('takes a typed tag with %s', async (_, field) => {
        const user = userEvent.setup();
        render(field());
        await user.type(entry(), 'Fractions{Enter}');
        expect(screen.getByRole('button', { name: 'Remove Fractions' })).toBeInTheDocument();
        await user.type(entry(), 'Decimals{Enter}');
        expect(screen.getByRole('button', { name: 'Remove Decimals' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Remove Fractions' }));
        expect(screen.queryByRole('button', { name: 'Remove Fractions' })).toBeNull();
    });
});
