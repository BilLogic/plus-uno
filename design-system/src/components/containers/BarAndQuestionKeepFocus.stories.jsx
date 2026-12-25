import React, { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import AiQuestionBlock from '@/components/ai/AiQuestionBlock';
import Button from '@/components/buttons/Button';
import DynamicTable from '@/components/text-and-data-display/DynamicTable';

/** The bulk bar and a rewritten question take their own controls away; focus goes where work continues. */
export default {
    title: 'Components/Containers/Keeping focus through the bulk bar and a new question',
    tags: ['!dev', '!autodocs'],
};

const head = { cells: [{ key: 'name', content: 'Name', isSortable: true }] };
const rows = ['Maya', 'Iris'].map((name) => ({ key: name, cells: [{ key: 'name', content: name }] }));

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const Table = ({ initial = [], label = 'Remind', later }) => {
    const [selected, setSelected] = useState(initial);
    useEffect(() => {
        if (!later) return undefined;
        const press = () => setSelected(later);
        document.addEventListener('page-selects', press);
        return () => document.removeEventListener('page-selects', press);
    }, [later]);
    const clear = () => setSelected([]);
    const actions = [label, 'Excuse', 'Export', 'Archive'].map((text) => ({ label: text, onClick: clear }));
    return (
        <DynamicTable head={head} rows={rows} isSelectable selectedRowKeys={selected} onSelectionChange={setSelected} bulkActions={actions} aria-label="Students" />
    );
};

const onSelectAll = (canvas) => waitFor(() => expect(canvas.getByRole('checkbox', { name: 'Select all rows' })).toHaveFocus());

export const BulkActionClears = {
    render: () => <Table initial={['Maya']} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        (await canvas.findByRole('button', { name: 'Remind' })).focus();
        await userEvent.keyboard('{Enter}');
        await onSelectAll(canvas);
    },
};

export const BulkMenuActionClears = {
    render: () => <Table initial={['Maya']} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'More actions' }));
        await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Archive' }));
        await wait(300);
        await expect(canvasElement.contains(document.activeElement)).toBe(true);
    },
};

export const BarComesUnderASortButton = {
    render: () => <Table later={['Maya']} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        (await canvas.findByRole('button', { name: /Name/ })).focus();
        document.dispatchEvent(new Event('page-selects'));
        await onSelectAll(canvas);
    },
};

const Rewriting = ({ changes = 'status' }) => {
    const [state, setState] = useState({ status: 'ready', name: 'Maya' });
    useEffect(() => {
        const rewrite = () => {
            const name = changes === 'name' ? 'Iris' : 'Maya';
            setState({ status: 'generating', name });
            setTimeout(() => setState({ status: 'ready', name }), 300);
        };
        document.addEventListener('page-rewrites', rewrite);
        return () => document.removeEventListener('page-rewrites', rewrite);
    }, [changes]);
    return (
        <>
            <AiQuestionBlock {...state} question="What helped today?" />
            <Button text="Elsewhere" />
        </>
    );
};

const rewrite = async (canvas) => {
    (await canvas.findByRole('textbox')).focus();
    document.dispatchEvent(new Event('page-rewrites'));
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
};

export const QuestionRewritten = {
    render: () => <Rewriting />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await rewrite(canvas);
        await expect(canvas.getByRole('group', { name: 'AI question about Maya' })).toHaveFocus();
        await waitFor(() => expect(canvas.getByRole('textbox')).toHaveFocus());
    },
};

export const MovedOnWhileRewriting = {
    render: () => <Rewriting />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await rewrite(canvas);
        canvas.getByRole('button', { name: 'Elsewhere' }).focus();
        await canvas.findByRole('textbox');
        await wait(100);
        await expect(canvas.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    },
};

export const AnotherStudentsQuestion = {
    render: () => <Rewriting changes="name" />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await rewrite(canvas);
        const box = await canvas.findByRole('textbox');
        await wait(100);
        await expect(box).not.toHaveFocus();
    },
};
