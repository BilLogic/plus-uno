import React, { useRef, useState } from 'react';
import {
    Breadcrumb,
    Button,
    EmptyState,
    Fieldset,
    Flag,
    FlagGroup,
    SearchField,
    Select,
    Sidebar,
    Skeleton,
    StaticTable,
    StatusTag,
    TextField,
    Card,
    Frame,
    Page,
    Section,
    Table,
    useBlockedSubmit,
} from '@/components';
import { expect } from 'storybook/test';
import { ACCOUNT } from '@/storybook-docs/lib/docs-demo-parts.jsx';

export default {
    title: 'Patterns/Overview/Code examples',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const STATUSES = ['All', 'Needs review', 'Reviewed'];

export const Filtering = {
    tags: ['pattern:Filtering'],
    render: function QuickFilterExample() {
        const [status, setStatus] = useState('All');
        return (
            <Section
                title="Sessions"
                filters={[{
                    key: 'status',
                    label: 'Status',
                    text: status,
                    isSelected: status !== 'All',
                    onClick: () => setStatus(STATUSES[(STATUSES.indexOf(status) + 1) % STATUSES.length]),
                }]}
            >
                <p role="status">Showing: {status}</p>
            </Section>
        );
    },
};

export const Search = {
    tags: ['pattern:Search'],
    render: function SearchExample() {
        const [query, setQuery] = useState('');
        return (
            <Section
                title="Students"
                search={<SearchField placeholder="Search students" mode="active" spacing="compact" value={query} onValueChange={setQuery} />}
            >
                <p role="status">{['Ana Ruiz', 'Ben Okafor'].filter((name) => name.toLowerCase().includes(query.toLowerCase())).join(', ')}</p>
            </Section>
        );
    },
};

export const CommonActions = {
    tags: ['pattern:CommonActions'],
    render: function ActionsExample() {
        return (
            <Card title="Review notes" footer={
                <>
                    <Button text="Discard" spacing="compact" />
                    <Button text="Save notes" spacing="compact" />
                </>
            }>
                <TextField label="Notes" defaultValue="Start with unit rates." />
            </Card>
        );
    },
};

export const Forms = {
    tags: ['pattern:Forms'],
    render: function FormExample() {
        const [name, setName] = useState('');
        const [error, setError] = useState(null);
        const form = useRef(null);
        const { showFirstField } = useBlockedSubmit(form);
        const check = (value) => (value.trim() ? null : 'Enter the student’s name.');
        const submit = (event) => {
            event.preventDefault();
            const problem = check(name);
            setError(problem);
            if (problem) showFirstField();
        };
        // A page that is one form: the page-level Section header is its title, with no PageHeader.
        return (
            <Frame sidebar={<Sidebar user="tutor" activeId="students" account={ACCOUNT} />}>
                <Page>
                    <Section level="page" title="Add a student">
                        <form ref={form} noValidate onSubmit={submit}>
                            <Fieldset legend="Student details">
                                <TextField label="Student name" value={name} required
                                    invalid={Boolean(error)} errorMessage={error}
                                    onChange={(event) => { setName(event.target.value); if (error) setError(check(event.target.value)); }}
                                    onBlur={() => setError(check(name))}
                                    caption="Use the name the student goes by." />
                            </Fieldset>
                            <Button text="Add student" appearance="primary" type="submit" />
                        </form>
                    </Section>
                </Page>
            </Frame>
        );
    },
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('heading', { level: 1 }).map((h) => h.textContent), 'one h1: the page-level Section header').toEqual(['Add a student']);
    },
};

export const Navigation = {
    tags: ['pattern:Navigation'],
    render: function NavigationExample() {
        return <Breadcrumb items={[{ text: 'Sessions', href: '#sessions' }]} />;
    },
};

export const Indicators = {
    tags: ['pattern:Indicators'],
    render: function IndicatorExample() {
        return <StatusTag appearance="warning">Needs review</StatusTag>;
    },
};

export const Notifications = {
    tags: ['pattern:Notifications'],
    render: function NotificationExample() {
        const [logged, setLogged] = useState(false);
        return (
            <>
                <Button text="Log session" appearance="primary" onClick={() => setLogged(true)} />
                <FlagGroup>
                    <Flag icon="circle-check" title="Session logged" open={logged} onOpenChange={(open) => !open && setLogged(false)}>
                        Maya's supervisor will see it Friday.
                    </Flag>
                </FlagGroup>
            </>
        );
    },
};

export const Empty = {
    tags: ['pattern:Empty'],
    render: function EmptyExample() {
        return (
            <Table title="Sessions" empty emptyState={
                <EmptyState spacing="compact" header="No matching sessions" description="Try another search or reset the filters."
                    secondaryAction={<Button text="Reset filters" />} />
            }>
                <StaticTable headers={['Student', 'Status']} rows={[]} />
            </Table>
        );
    },
};

export const Loading = {
    tags: ['pattern:Loading'],
    render: function LoadingExample() {
        return <div role="status" aria-label="Loading session notes"><Skeleton preset="paragraph" /></div>;
    },
};

export const Errors = {
    tags: ['pattern:Errors'],
    render: function ErrorExample() {
        return <TextField label="Student name" invalid errorMessage="Enter the student name." />;
    },
};

export const Disabled = {
    tags: ['pattern:Disabled'],
    render: function DisabledExample() {
        return (
            <div>
                <Select label="Group" options={[]} value={null} onValueChange={() => {}} disabled caption="Choose a school first." />
                <Button text="Save review" />
            </div>
        );
    },
};

export const ReadOnly = {
    tags: ['pattern:ReadOnly'],
    render: function ReadOnlyExample() {
        return <TextField label="Student ID" value="S-1042" readOnly caption="Assigned by the school." />;
    },
};

export const Overflow = {
    tags: ['pattern:Overflow'],
    render: function OverflowExample() {
        return (
            <Section title="Fractions, decimals and percentages: weekly review for the seventh grade group">
                <p>The section title wraps so the full topic stays readable.</p>
            </Section>
        );
    },
};
