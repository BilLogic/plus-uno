import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Banner from '../../messaging/Banner';
import Button from '../../buttons/Button';
import EmptyState from '../../messaging/EmptyState';
import FooterActions from '../../buttons/FooterActions';
import PageHeader from '../../layout-and-structure/PageHeader';
import SearchField from '../../forms-and-inputs/SearchField';
import Sidebar from '../../navigation/Sidebar';
import StaticTable from '../../text-and-data-display/StaticTable';
import StatusTag from '../../tags/StatusTag';
import TextField from '../../forms-and-inputs/TextField';
import Frame from '../Frame';
import Page from './';
import Section from '../Section';
import Table from '../../text-and-data-display/Table';
import { usePanelControl } from '../Frame/PanelControl';
import { PanelBody, PanelContainer, PanelFooter, PanelHeader } from '../Panel';
import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { ACCOUNT } from '@/storybook-docs/lib/template-demo.jsx';

export default {
    title: 'Components/Containers/Page/Reference screens',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

const STATUS_CYCLE = ['All', 'Needs review', 'Reviewed'];

/** A list keeps search and quick filters in the Section header rows, including when no rows match. */
export const ListWithFilters = {
    name: 'List with filters',
    tags: ['reference:list'],
    render: function ListReferenceScreen() {
        const [query, setQuery] = useState('');
        const [status, setStatus] = useState('All');
        const sessions = [
            { student: 'Ana Ruiz', status: 'Needs review' },
            { student: 'Ben Okafor', status: 'Reviewed' },
            { student: 'Chloe Tran', status: 'Needs review' },
        ];
        const rows = sessions.filter((row) => row.student.toLowerCase().includes(query.toLowerCase()) && (status === 'All' || row.status === status));
        const reset = () => { setQuery(''); setStatus('All'); };
        return (
            <Frame sidebar={<Sidebar user="supervisor" activeId="admin-sessions" account={ACCOUNT} />}>
                <Page
                    header={<PageHeader title="Session review queue" />}
                    banner={<Banner appearance="announcement">Review notes are visible to the session tutor.</Banner>}
                >
                    <Table
                        title="Sessions"
                        isTitleHidden
                        search={<SearchField mode="active" spacing="compact" placeholder="Search students" value={query} onValueChange={setQuery} />}
                        filters={[{
                            key: 'status',
                            label: 'Status',
                            text: status,
                            isSelected: status !== 'All',
                            onClick: () => setStatus(STATUS_CYCLE[(STATUS_CYCLE.indexOf(status) + 1) % STATUS_CYCLE.length]),
                        }]}
                        count={rows.length === sessions.length ? `${sessions.length} sessions` : `${rows.length} of ${sessions.length}`}
                        onClearAll={reset}
                        hasNoMatches={!rows.length}
                        empty={!rows.length}
                        label="Sessions"
                        emptyState={
                            <EmptyState spacing="compact" header="No matching sessions" description="Try another search or reset the filters."
                                secondaryAction={<Button text="Reset filters" onClick={reset} />} />
                        }
                    >
                        <StaticTable
                            headers={['Student', 'Status']}
                            rows={rows.map((row) => [
                                row.student,
                                <StatusTag appearance={row.status === 'Reviewed' ? 'success' : 'warning'}>{row.status}</StatusTag>,
                            ])}
                        />
                    </Table>
                </Page>
            </Frame>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getAllByRole('row')).toHaveLength(4);
        const header = canvasElement.querySelector('.plus-template-section-header');
        const heights = [...header.querySelectorAll('.plus-section-rows button, .plus-section-rows input')]
            .filter((el) => !el.closest('.plus-section-row__views'))
            .map((el) => Math.round((el.closest('.plus-search-field') ?? el).getBoundingClientRect().height));
        await expect(heights.length, 'search and filter controls in row 3').toBeGreaterThan(1);
        heights.forEach((h) => expect(h, 'header controls draw 32').toBe(32));
        await userEvent.click(canvas.getByRole('button', { name: 'Status: All' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Status: Needs review' }));
        await waitFor(() => expect(canvas.getAllByRole('row')).toHaveLength(2));
        await waitFor(() => expect(canvas.getByText('Ben Okafor')).toBeVisible());
        await expect(canvas.getByRole('button', { name: 'Status: Reviewed' })).toHaveAttribute('aria-pressed', 'true');
        const search = canvas.getByRole('searchbox', { name: 'Search students' });
        await userEvent.type(search, 'Ana');
        await expect(canvas.getByText('No matching sessions')).toBeVisible();
        await expect(canvas.queryByRole('table')).toBeNull();
        await expect(canvas.queryAllByRole('columnheader')).toHaveLength(0);
        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await expect(canvas.getAllByRole('row')).toHaveLength(4);
    },
};

const ReviewPanel = ({ value, onSave }) => {
    const panel = usePanelControl();
    const [notes, setNotes] = useState(value);
    return (
        <PanelContainer>
            <PanelHeader title="Review notes" />
            <PanelBody>
                <TextField label="Notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
            </PanelBody>
            <PanelFooter>
                <FooterActions>
                    <Button text="Discard" onClick={() => { setNotes(value); panel.setOpen(false); }} />
                    <Button text="Save notes" appearance="primary" onClick={() => { onSave(notes); panel.setOpen(false); }} />
                </FooterActions>
            </PanelFooter>
        </PanelContainer>
    );
};

const EditNotes = () => {
    const panel = usePanelControl();
    return <Button text="Edit notes" aria-expanded={panel.open} aria-controls={panel.open ? panel.panelId : undefined} onClick={() => panel.setOpen(true)} />;
};

/** A detail page keeps the record visible under a floating Details Panel for editing. */
export const DetailWithPanel = {
    name: 'Detail with panel',
    tags: ['reference:detail'],
    render: function DetailReferenceScreen() {
        const [saved, setSaved] = useState('Start with unit rates.');
        return (
            <FitStage width={1600} scrollable>
                <Frame sidebar={<Sidebar user="supervisor" activeId="admin-sessions" account={ACCOUNT} />} style={{ blockSize: '100vh' }} defaultPanelOpen panelStorageKey={null}
                    panelLabel="Session review notes" panel={<ReviewPanel value={saved} onSave={setSaved} />}>
                    <Page
                        header={<PageHeader title="Ana Ruiz · Session review" actions={<EditNotes />} />}
                        banner={<Banner appearance="announcement">Saved notes are shared with the tutor.</Banner>}
                    >
                        <Section title="Session summary">
                            <p>Math · Fractions and unit rates</p>
                            <StatusTag appearance="warning">Needs review</StatusTag>
                        </Section>
                        <Section title="Saved notes"><p role="status">{saved}</p></Section>
                    </Page>
                </Frame>
            </FitStage>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = () => canvas.getByRole('complementary', { name: 'Session review notes' });
        await waitFor(() => expect(panel()).toHaveClass('plus-frame__panel--overlay'));
        await expect(canvasElement.querySelector('.plus-frame__blanket')).toBeNull();
        const discard = within(panel()).getByRole('button', { name: 'Discard' });
        const save = within(panel()).getByRole('button', { name: 'Save notes' });
        await expect(discard.getBoundingClientRect().right).toBeLessThanOrEqual(save.getBoundingClientRect().left);
        await userEvent.type(canvas.getByRole('textbox', { name: 'Notes' }), ' Discard this.');
        await userEvent.click(discard);
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Session review notes' })).toBeNull());
        await userEvent.click(canvas.getByRole('button', { name: 'Edit notes' }));
        await expect(canvas.getByRole('textbox', { name: 'Notes' })).toHaveValue('Start with unit rates.');
        await userEvent.clear(canvas.getByRole('textbox', { name: 'Notes' }));
        await userEvent.type(canvas.getByRole('textbox', { name: 'Notes' }), 'Practice ratios next.');
        await userEvent.click(within(panel()).getByRole('button', { name: 'Save notes' }));
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Session review notes' })).toBeNull());
        await expect(canvas.getAllByRole('status').at(-1).textContent).toBe('Practice ratios next.');
        await userEvent.click(canvas.getByRole('button', { name: 'Edit notes' }));
        await userEvent.type(canvas.getByRole('textbox', { name: 'Notes' }), ' Discard this.');
        await userEvent.click(within(panel()).getByRole('button', { name: 'Discard' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Edit notes' }));
        await expect(canvas.getByRole('textbox', { name: 'Notes' })).toHaveValue('Practice ratios next.');
    },
};
