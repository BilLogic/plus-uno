import React, { useEffect, useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import Breadcrumb from '@/components/navigation/Breadcrumb';
import Button from '@/components/buttons/Button';

/** Test-only: a Breadcrumb whose levels change under a keyboard user keeps their place (#4297, F19). */
export default {
    title: 'Components/Containers/Breadcrumb keeps place',
    component: Breadcrumb,
    tags: ['!dev', '!autodocs'],
};

const LEVELS = ['Home', 'Training', 'Lessons', 'Fractions', 'Number lines'].map((text) => ({ text, href: `#${text}` }));

/** The "=" key adds a level and "-" takes one away, so focus stays where the person left it. */
const Changing = ({ from }) => {
    const [count, setCount] = useState(from);
    useEffect(() => {
        const onKey = (event) => {
            if (event.key === '=') setCount((n) => n + 1);
            if (event.key === '-') setCount((n) => n - 1);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);
    return <Breadcrumb items={LEVELS.slice(0, count)} />;
};

const onIt = (element) => waitFor(() => expect(document.activeElement).toBe(element()));

export const FocusedLevelFolds = {
    render: () => <Changing from={4} />,
    play: async ({ canvas }) => {
        canvas.getByRole('link', { name: 'Training' }).focus();
        await userEvent.keyboard('=');
        await onIt(() => canvas.getByRole('button', { name: 'Show hidden levels' }));
    },
};

export const FocusedFoldUnfolds = {
    render: () => <Changing from={5} />,
    play: async ({ canvas }) => {
        canvas.getByRole('button', { name: 'Show hidden levels' }).focus();
        await userEvent.keyboard('-');
        await onIt(() => canvas.getByRole('link', { name: 'Training' }));
    },
};

export const FocusElsewhereStays = {
    render: () => (
        <>
            <Button text="Elsewhere" />
            <Changing from={4} />
        </>
    ),
    play: async ({ canvas }) => {
        const elsewhere = canvas.getByRole('button', { name: 'Elsewhere' });
        elsewhere.focus();
        await userEvent.keyboard('=');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Show hidden levels' })).toBeVisible());
        await expect(document.activeElement).toBe(elsewhere);
    },
};
