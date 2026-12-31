import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { animate, motion, useReducedMotion } from 'motion/react';
import {
    Accordion,
    AiMessage,
    AiNoteCleanup,
    AiSourceTrail,
    Banner,
    Breadcrumb,
    Button,
    ButtonItem,
    Calendar,
    Canvas,
    Carousel,
    Cascader,
    CellGrid,
    ChangeTag,
    Checkbox,
    CheckboxGroup,
    ChoiceGrid,
    CloseButton,
    CommandMenu,
    COLOR_PRESETS,
    ColorPicker,
    DateInput,
    DatePicker,
    DateTimePicker,
    DropdownMenu,
    DynamicTable,
    FileItem,
    FileUpload,
    FilterButton,
    FilterMenu,
    Flag,
    GenerativeBorder,
    Heading,
    HeadingContextProvider,
    IconButton,
    ImageCropper,
    InlineEdit,
    InlineEditableTextfield,
    InlineMessage,
    Link,
    LinkButton,
    LinkIconButton,
    Listbox,
    NavigationMenu,
    NotificationItem,
    OneTimeCode,
    PageHeader,
    Pagination,
    Popup,
    PopupSelect,
    ProgressBar,
    ProgressIndicator,
    ProgressRing,
    ProgressTracker,
    PromptInput,
    PromptStarters,
    PresenceSlot,
    Radio,
    RadioGroup,
    Range,
    Rating,
    SearchField,
    SectionMessage,
    SegmentedControl,
    Select,
    SelectionGrid,
    SettingRow,
    Skeleton,
    SortableTree,
    Spinner,
    SplitButton,
    SplitView,
    SplitViewHandle,
    SplitViewPane,
    Suggestion,
    SwipeList,
    Switch,
    Tabs,
    TagInput,
    TextArea,
    TextField,
    TimeInput,
    TimePicker,
    TimeTracks,
    Toggle,
    ToggleGroup,
    Toolbar,
    ToolbarButton,
    ToolbarSeparator,
    Tooltip,
    Tree,
    TreeSelect,
    TreeTable,
    TriggerMenu,
    Waterfall,
    WheelPicker,
    XYPad,
} from '@/components';
import lessonBanner from '@/assets/images/lessons/banners/generating-trust.webp';
import { OverlayContainer } from '@/lib/overlay';
import { MOTION_SCENES } from './motion-library-scenes.jsx';
import LiveSubject, { opensOnPress } from './motion-library-live.jsx';
import { BEAT, springFor } from '@/storybook-docs/illustrations/motion.jsx';
import { typeStyle } from './lib/type-style.js';
import { ContainedLayer } from './motion-library-scenes.jsx';

const NOOP = () => {};

/** Whether an event's moving part is on screen at this step: an exit runs the other way. */
const shownAt = (step, isExit) => (step === 'landing') !== Boolean(isExit);

/**
 * Takes the real InlineEdit inside it through a refused save: opens it, empties
 * it and confirms, so the component's own `validate` draws its own error. Inert
 * while it does, so no focus or scroll is taken from the reader.
 */
const RefusedSave = ({ refused, children }) => {
    const ref = useRef(null);
    useEffect(() => {
        const root = ref.current;
        if (!refused || !root) return undefined;
        const press = (selector) => root.querySelector(selector)?.click();
        const steps = [
            () => press('.plus-inline-edit__read'),
            () => {
                const input = root.querySelector('input');
                if (!input) return;
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '');
                input.dispatchEvent(new Event('input', { bubbles: true }));
            },
            () => press('button[aria-label="Confirm"]'),
            () => { root.inert = false; },
        ];
        root.inert = true;
        const timers = steps.map((run, index) => setTimeout(run, (index + 1) * 50));
        return () => {
            timers.forEach(clearTimeout);
            root.inert = false;
        };
    }, [refused]);
    // The confirm and cancel buttons hang under the field, so a refused save keeps room for them.
    return <div ref={ref} style={{ width: '100%', paddingBlockEnd: refused ? 'var(--stack-2xl)' : 0 }}>{children}</div>;
};

RefusedSave.propTypes = { refused: PropTypes.bool.isRequired, children: PropTypes.node };

const CALENDAR_BASE_MONTH = '2026-11';
const CALENDAR_NEXT_MONTH = '2026-12';

const CASCADER_OPTIONS = [
    {
        value: 'math',
        label: 'Mathematics',
        children: [
            { value: 'fractions', label: 'Fractions' },
            { value: 'ratios', label: 'Ratios' },
        ],
    },
];

const TREE_OPTIONS = [
    {
        value: 'algebra',
        label: 'Algebra I',
        children: [
            { value: 'linear-eq', label: 'Linear equations' },
            { value: 'quadratics', label: 'Quadratics' },
        ],
    },
];

const SELECT_OPTIONS = [
    { value: 'algebra', label: 'Algebra' },
    { value: 'geometry', label: 'Geometry' },
];

const CARD_FILTER_CATEGORIES = [
    { id: 'status', label: 'Status', options: ['Upcoming', 'Completed'] },
    { id: 'grade', label: 'Grade', options: ['Grade 6', 'Grade 7'] },
];

/**
 * Subject map keyed by component-tier registry row name. Every entry renders
 * the real PLUS component from the `@/components` barrel with props from its
 * source and stories.
 */
export const COMPONENT_SUBJECTS = Object.freeze({
    Accordion: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Accordion
                value={step === 'landing' ? 'goals' : null}
                onValueChange={NOOP}
                items={[
                    {
                        value: 'goals',
                        header: 'Session goals',
                        body: 'Compare fractions using number lines.',
                    },
                    {
                        value: 'notes',
                        header: 'Warm-up check',
                        body: 'Review exit ticket before starting.',
                    },
                ]}
            />
        </div>
    ),

    AiMessage: ({ step, event }) => (
        <div style={{ width: '100%' }}>
            <AiMessage
                parts={[{ type: 'text', text: 'Use a number line to compare 3/4 and 5/6.' }]}
                sources={[{ title: 'Grade 6 Fractions Guide', href: '#fractions', type: 'doc' }]}
                status={step === 'landing' ? 'complete' : 'thinking'}
                feedback={event?.event === 'strong' ? 'up' : event?.event === 'refine' ? 'down' : null}
                onFeedback={NOOP}
            />
        </div>
    ),

    AiSourceTrail: ({ step }) => (
        <div style={{ width: '100%' }}>
            <AiSourceTrail
                read={step === 'landing' ? 1 : 0}
                sources={[
                    {
                        key: 'notes',
                        icon: 'file-lines',
                        label: 'Past session notes',
                        status: 'Reading past notes',
                        lines: [{ text: 'Maya compared fractions on a number line.', hit: true }],
                    },
                    {
                        key: 'goals',
                        icon: 'bullseye',
                        label: 'Student goals',
                        status: 'Reading goals',
                        lines: [{ text: 'Compare fractions' }],
                    },
                ]}
            />
        </div>
    ),

    AiNoteCleanup: ({ step }) => (
        <div style={{ width: '100%' }}>
            <AiNoteCleanup
                status={step === 'landing' ? 'review' : 'working'}
                step={0}
                value="maya did good on fractoins today"
                onValueChange={NOOP}
                segments={['Maya did well on ', { id: 'f', from: 'fractoins', to: 'fractions' }, ' today.']}
            />
        </div>
    ),

    Banner: ({ step, isExit }) => (
        <div style={{ width: '100%' }}>
            <PresenceSlot show={!isExit || step !== 'landing'}>
                <Banner appearance="warning">
                    Practice environment resets tonight at 11:00 PM EST.
                </Banner>
            </PresenceSlot>
        </div>
    ),

    Breadcrumb: ({ step, isExit }) => (
        <Breadcrumb
            label="Session breadcrumb"
            items={
                step === 'landing' && !isExit
                    ? [
                        { text: 'Students', onClick: NOOP },
                        { text: 'Maya Lin', onClick: NOOP },
                    ]
                    : [
                        { text: 'Students', onClick: NOOP },
                    ]
            }
        />
    ),

    Button: ({ step }) => (
        <Button appearance="primary" isSelected={step === 'landing'} onClick={NOOP}>
            Start session
        </Button>
    ),

    Calendar: ({ step, event }) => {
        // Only a month change turns the page; the selected day is always in the month shown.
        const turned = event?.event === 'change' && step === 'landing';
        return (
            <Calendar
                month={turned ? CALENDAR_NEXT_MONTH : CALENDAR_BASE_MONTH}
                value={turned ? '2026-12-14' : '2026-11-16'}
                size={24}
                onMonthChange={NOOP}
                onValueChange={NOOP}
            />
        );
    },

    Canvas: () => (
        <div style={{ width: '100%' }}>
            <Canvas label="Student journey" nodes={[{ id: 'join', label: 'Signs up', x: 8, y: 8 }]} onNodesChange={NOOP} />
        </div>
    ),
    Carousel: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Carousel
                aria-label="Lesson steps"
                autoplay={false}
                peek={false}
                aspectRatio={16 / 7}
                page={step === 'landing' ? 2 : 1}
                onPageChange={NOOP}
                slides={[
                    { media: 'Warm-up check', title: 'Step 1', description: 'Number lines' },
                    { media: 'Guided practice', title: 'Step 2', description: 'Equivalent fractions' },
                ]}
            />
        </div>
    ),

    Cascader: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Cascader
                label="Topic path"
                spacing="compact"
                options={CASCADER_OPTIONS}
                value={step === 'landing' ? ['math', 'fractions'] : []}
                onValueChange={NOOP}
            />
        </div>
    ),

    CellGrid: () => (
        <CellGrid label="Tutors by room" columns={[{ key: 'mon', label: 'Monday' }]} rowLabels={['Room A']} value={[['Ana']]} onValueChange={NOOP} />
    ),
    ChangeTag: ({ step }) => (
        <ChangeTag value={step === 'landing' ? 12 : 8} goodDirection="up" comparison="vs last week" />
    ),

    Checkbox: ({ step }) => (
        <Checkbox
            label="Complete warm-up check"
            checked={step === 'landing'}
            onCheckedChange={NOOP}
        />
    ),

    CheckboxGroup: ({ step }) => (
        <CheckboxGroup
            legend="Session topics"
            options={[
                { label: 'Fractions', value: 'fractions' },
                { label: 'Decimals', value: 'decimals' },
            ]}
            value={step === 'landing' ? ['fractions', 'decimals'] : ['fractions']}
            onValueChange={NOOP}
        />
    ),

    ColorPicker: ({ step }) => (
        <ColorPicker
            label="School color"
            value={COLOR_PRESETS[0].value}
            invalid={step === 'landing'}
            errorMessage="Pick a color no other school uses."
            onValueChange={NOOP}
        />
    ),

    ChoiceGrid: ({ step }) => (
        <div style={{ width: '100%' }}>
            <ChoiceGrid
                name="schedule-choice"
                type="radio"
                size={12}
                rows={[{ id: 'mon', label: 'Monday' }]}
                columns={[
                    { id: 'am', label: 'AM' },
                    { id: 'pm', label: 'PM' },
                ]}
                value={{ mon: step === 'landing' ? 'pm' : 'am' }}
                onValueChange={NOOP}
            />
        </div>
    ),

    CloseButton: () => (
        <CloseButton label="Dismiss item" onClick={NOOP} />
    ),

    DateInput: () => (
        <DateInput label="Start date" locale="en-US" defaultValue="2026-11-02" />
    ),

    DatePicker: ({ step }) => (
        <div style={{ width: '100%' }}>
            <DatePicker
                value={step === 'landing' ? '2026-11-18' : '2026-11-16'}
                spacing="compact"
                onValueChange={NOOP}
            />
        </div>
    ),

    DateTimePicker: ({ step }) => (
        <div style={{ width: '100%' }}>
            <DateTimePicker
                label="Session time"
                spacing="compact"
                dateValue={step === 'landing' ? '2026-11-18' : '2026-11-16'}
                timeValue={step === 'landing' ? '15:00' : '14:30'}
                onValueChange={NOOP}
            />
        </div>
    ),

    DropdownMenu: () => (
        <DropdownMenu
            trigger={(
                <Button iconAfter="angle-down" spacing="compact" onClick={NOOP}>
                    Session actions
                </Button>
            )}
        >
            <ButtonItem onClick={NOOP}>Reschedule</ButtonItem>
            <ButtonItem onClick={NOOP}>Share notes</ButtonItem>
        </DropdownMenu>
    ),

    Field: ({ step }) => (
        <div style={{ width: '100%' }}>
            <DateInput
                label="Session date"
                locale="en-US"
                defaultValue="2026-11-02"
                invalid={step === 'landing'}
                errorMessage="Pick a date"
            />
        </div>
    ),

    FileItem: ({ event, progress }) => (
        <div style={{ width: '100%' }}>
            <FileItem
                name="fractions.pdf"
                meta="1.4 MB"
                status={event?.event === 'progress' ? 'uploading' : 'done'}
                progress={event?.event === 'progress' ? Math.round(20 + progress * 80) : undefined}
                removal="remove"
                onRemove={NOOP}
            />
        </div>
    ),

    FileUpload: ({ event, progress }) => (
        <div style={{ width: '100%' }}>
            <FileUpload label="Worksheet upload" buttonText="Attach worksheet">
                <FileItem
                    name="ticket.pdf"
                    meta="840 KB"
                    status={event?.event === 'progress' ? 'uploading' : 'done'}
                    progress={event?.event === 'progress' ? Math.round(25 + progress * 75) : undefined}
                />
            </FileUpload>
        </div>
    ),

    FilterButton: ({ step }) => (
        <FilterButton
            text={step === 'landing' ? 'Subject: Algebra' : 'Subject'}
            isSelected={step === 'landing'}
            trailingMetric={step === 'landing' ? 2 : 0}
            spacing="compact"
            onClick={NOOP}
        />
    ),

    FilterMenu: ({ step }) => (
        <FilterMenu
            label="Session filters"
            spacing="compact"
            categories={CARD_FILTER_CATEGORIES}
            value={{ status: step === 'landing' ? ['Upcoming'] : [] }}
            onApply={NOOP}
        />
    ),

    Flag: ({ event, step, isExit }) => (
        <div style={{ width: '100%' }}>
            <Flag
                title={event?.event === 'failed' ? "Notes didn't save" : 'Session saved'}
                appearance={
                    event?.event === 'failed'
                        ? 'error'
                        : event?.event === 'milestone'
                            ? 'success'
                            : 'information'
                }
                open={!isExit || step !== 'landing'}
                autohide={false}
                sound={false}
                onOpenChange={NOOP}
            >
                Updated for Maya Lin.
            </Flag>
        </div>
    ),

    GenerativeBorder: ({ step }) => (
        <GenerativeBorder isActive={step === 'landing'} radius="radius-lg">
            <div
                style={{
                    padding: 'var(--card-pad)',
                    background: 'var(--ds-surface)',
                    borderRadius: 'var(--radius-lg)',
                    ...typeStyle('body-sm'),
                    color: 'var(--ds-text)',
                }}
            >
                Drafting session summary…
            </div>
        </GenerativeBorder>
    ),

    IconButton: ({ step }) => (
        <IconButton
            icon="bookmark"
            label="Bookmark session"
            isSelected={step === 'landing'}
            isTooltipDisabled
            onClick={NOOP}
        />
    ),

    InlineEdit: ({ step, event }) => {
        const refused = event?.event === 'rejected';
        const goal = !refused && step === 'landing' ? 'Equivalent fractions' : 'Number lines';
        return (
            <RefusedSave refused={refused && step === 'landing'}>
                <InlineEdit
                    key={`${event?.event}-${step}`}
                    label="Session goal"
                    spacing="compact"
                    defaultValue={goal}
                    readView={() => <span>{goal}</span>}
                    editView={({ validation, validationMessage, value, onChange, id }) => (
                        <TextField
                            id={id}
                            value={value ?? ''}
                            onChange={onChange}
                            spacing="compact"
                            invalid={validation === 'invalid'}
                            errorMessage={validationMessage}
                        />
                    )}
                    validate={(value) => (value.trim() ? undefined : 'Enter a session goal.')}
                    onConfirm={NOOP}
                />
            </RefusedSave>
        );
    },

    InlineEditableTextfield: ({ step, event }) => {
        const refused = event?.event === 'rejected';
        return (
            <RefusedSave refused={refused && step === 'landing'}>
                <InlineEditableTextfield
                    key={`${event?.event}-${step}`}
                    label="Student nickname"
                    spacing="compact"
                    value={!refused && step === 'landing' ? 'Maya L.' : 'Maya'}
                    placeholder="Enter nickname"
                    validate={(value) => (value.trim() ? undefined : 'Enter a nickname.')}
                    onConfirm={NOOP}
                />
            </RefusedSave>
        );
    },

    ImageCropper: () => (
        <ImageCropper label="Lesson banner" src={lessonBanner} />
    ),

    InlineMessage: ({ step, isExit }) => (
        <ContainedLayer style={{ minHeight: 'var(--field-width-sm)', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
            <InlineMessage
                appearance="info"
                label="Grading rubric info"
                title="Mastery check"
                secondaryText="4 of 5 required"
                placement="bottom"
                open={shownAt(step, isExit)}
                onOpenChange={NOOP}
            >
                Retries allowed once.
            </InlineMessage>
        </ContainedLayer>
    ),

    Link: () => (
        <Link href="?path=/docs/components-navigation-link--docs">
            View session summary
        </Link>
    ),

    LinkButton: () => (
        <LinkButton
            href="?path=/docs/components-buttons-link-button--docs"
            appearance="primary"
            spacing="compact"
        >
            Open lesson plan
        </LinkButton>
    ),

    LinkIconButton: () => (
        <LinkIconButton
            href="?path=/docs/components-buttons-link-icon-button--docs"
            icon="arrow-up-right-from-square"
            label="Open in new tab"
        />
    ),

    Listbox: () => (
        <Listbox label="Subject" options={['Algebra', 'Biology', 'Chemistry']} defaultValue="Biology" />
    ),

    NavigationMenu: ({ event, step }) => (
        // The open panel drops below the bar, so the preview keeps room for all of it.
        <div style={{ width: '100%', minHeight: 'var(--field-width-xs)' }}>
            <NavigationMenu
                label="Main"
                items={[
                    { value: 'schools', label: 'For schools', links: [{ label: 'How PLUS works', href: '#how' }, { label: 'Results', href: '#results' }] },
                    { value: 'tutors', label: 'For tutors', links: [{ label: 'Become a tutor', href: '#tutor' }, { label: 'Training', href: '#training' }] },
                ]}
                value={event?.event === 'exit' || step !== 'landing' ? null : 'schools'}
                onValueChange={NOOP}
            />
        </div>
    ),

    NotificationItem: ({ step }) => (
        <div style={{ width: '100%' }}>
            <NotificationItem
                title="Maya Lin submitted Warm-up #4"
                meta="2m ago · Grade 6 Math"
                unread={step !== 'landing'}
                onClick={(e) => e.preventDefault()}
                onMarkRead={NOOP}
            />
        </div>
    ),

    OneTimeCode: ({ step }) => (
        <OneTimeCode
            label="Sign-in code"
            value="123456"
            isLoading={step === 'landing'}
            onValueChange={NOOP}
        />
    ),

    PageHeader: () => (
        <div style={{ width: '100%' }}>
            <PageHeader
                disableTitleStyles
                title={<Heading size="sm" as="div">Upcoming sessions</Heading>}
                actions={<Button spacing="compact" onClick={NOOP}>Schedule</Button>}
            />
        </div>
    ),

    Pagination: ({ step }) => (
        <Pagination
            page={step === 'landing' ? 2 : 1}
            pageCount={4}
            onPageChange={NOOP}
        />
    ),

    CommandMenu: ({ step, isExit }) => (
        <div style={{ width: '100%', minHeight: 'var(--field-width-xs)' }}>
            <CommandMenu
                inline="static"
                open={shownAt(step, isExit)}
                onOpenChange={NOOP}
                placeholder="Search actions"
                actions={[
                    { value: 'check-in', label: 'Start goal check-in', icon: 'bullseye' },
                    { value: 'sessions', label: 'Sessions', icon: 'calendar' },
                ]}
                onAction={NOOP}
            />
        </div>
    ),

    Popup: ({ step, isExit }) => (
        // The popup is drawn in the card's own layer, so the preview keeps room for it under the trigger.
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', width: '100%', minHeight: 'var(--field-width-xs)' }}>
            <Popup
                trigger={<Button spacing="compact" onClick={NOOP}>Session details</Button>}
                title="Room 204"
                placement="bottom"
                open={shownAt(step, isExit)}
                onOpenChange={NOOP}
                rootClose={false}
                initialFocus={false}
            >
                Bring fraction tiles.
            </Popup>
        </div>
    ),

    PopupSelect: ({ step }) => (
        <PopupSelect
            label="Filter status"
            options={SELECT_OPTIONS}
            value={step === 'landing' ? 'geometry' : 'algebra'}
            spacing="compact"
            onValueChange={NOOP}
        />
    ),

    ProgressBar: ({ event, progress, step }) => (
        <div style={{ width: '100%' }}>
            <ProgressBar
                ariaLabel="Lesson completion"
                appearance={event?.event === 'success' && step === 'landing' ? 'success' : 'default'}
                value={event?.event === 'success' ? 100 : Math.round(20 + progress * 65)}
            />
        </div>
    ),

    ProgressIndicator: ({ step }) => (
        <ProgressIndicator
            label="Onboarding steps"
            values={['Welcome', 'Profile', 'Schedule']}
            selectedIndex={step === 'landing' ? 1 : 0}
        />
    ),

    ProgressRing: ({ progress }) => (
        <ProgressRing
            label="Upload progress"
            size={24}
            value={Math.round(15 + progress * 75)}
        />
    ),

    ProgressTracker: ({ event, step }) => (
        <div style={{ width: '100%' }}>
            <ProgressTracker
                label="Session milestones"
                spacing="compact"
                items={[
                    { id: 'warmup', label: 'Warm-up', status: 'visited' },
                    {
                        id: 'practice',
                        label: 'Practice',
                        status: step === 'landing' ? 'visited' : 'current',
                    },
                    {
                        id: 'exit',
                        label: 'Exit ticket',
                        status:
                            event?.event === 'success' && step === 'landing'
                                ? 'visited'
                                : step === 'landing'
                                    ? 'current'
                                    : 'unvisited',
                    },
                ]}
            />
        </div>
    ),

    PromptInput: ({ step }) => (
        <div style={{ width: '100%' }}>
            <PromptInput
                label="Tutor assistant prompt"
                value="Draft three fraction word problems"
                isLoading={step === 'landing'}
                onValueChange={NOOP}
                onSubmit={NOOP}
                onStop={NOOP}
            />
        </div>
    ),

    PromptStarters: () => (
        <PromptStarters
            label="Suggested prompts"
            starters={[
                { id: 'warmup', label: 'Plan a warm-up', text: 'Plan a warm-up' },
                { id: 'recap', label: 'Summarize session notes', text: 'Summarize session notes' },
            ]}
            onSelect={NOOP}
        />
    ),

    Radio: ({ step }) => (
        <Radio
            name="session-length-demo"
            value="45"
            label="45-minute session"
            checked={step === 'landing'}
            onCheckedChange={NOOP}
        />
    ),

    RadioGroup: ({ step }) => (
        <RadioGroup
            name="cadence-demo"
            legend="Session cadence"
            options={[
                { label: 'Weekly', value: 'weekly' },
                { label: 'Twice weekly', value: 'twice' },
            ]}
            value={step === 'landing' ? 'twice' : 'weekly'}
            onValueChange={NOOP}
        />
    ),

    Range: ({ progress }) => (
        <div style={{ width: '100%' }}>
            <Range
                label="Difficulty level"
                min={0}
                max={100}
                value={Math.round(30 + progress * 45)}
                onValueChange={NOOP}
            />
        </div>
    ),

    Rating: ({ step }) => (
        <Rating
            label="Session rating"
            value={step === 'landing' ? 5 : 3}
            showCommentsLabel={false}
            onValueChange={NOOP}
        />
    ),

    SearchField: ({ step, isExit }) => (
        <div style={{ width: '100%' }}>
            <SearchField
                label="Search students"
                placeholder="Search students"
                value={step === 'landing' && !isExit ? 'Maya Lin' : ''}
                onValueChange={NOOP}
            />
        </div>
    ),

    SectionMessage: ({ step, isExit }) => (
        <div style={{ width: '100%' }}>
            <PresenceSlot show={!isExit || step !== 'landing'}>
                <SectionMessage
                    appearance="info"
                    title="Session moved to Thursday"
                    headingLevel={4}
                    actions={[]}
                    dismissible={false}
                >
                    Updated on both tutor and family calendars.
                </SectionMessage>
            </PresenceSlot>
        </div>
    ),

    Select: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Select
                label="Subject area"
                spacing="compact"
                isSearchable={false}
                options={SELECT_OPTIONS}
                value={step === 'landing' ? 'geometry' : 'algebra'}
                onValueChange={NOOP}
            />
        </div>
    ),

    SelectionGrid: ({ step }) => (
        <SelectionGrid label="Students" items={[{ value: 'ana', label: 'Ana' }, { value: 'ben', label: 'Ben' }]} value={step === 'landing' ? ['ana'] : []} onValueChange={NOOP} />
    ),
    SettingRow: ({ step }) => (
        <div style={{ width: '100%' }}>
            <SettingRow
                label="Email reminders"
                description="Send 24 hours before each session."
                control={<Switch aria-label="Email reminders" checked={step === 'landing'} onCheckedChange={NOOP} />}
            />
        </div>
    ),

    Skeleton: ({ step }) => (
        <div style={{ width: '100%' }}>
            {step === 'landing' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    <Skeleton preset="paragraph" lines={2} />
                </div>
            ) : (
                <Skeleton preset="paragraph" lines={3} />
            )}
        </div>
    ),

    SortableTree: () => (
        <SortableTree label="Handbook" items={[{ value: 'a', label: 'Welcome' }, { value: 'b', label: 'Time off' }]} onItemsChange={NOOP} />
    ),
    Spinner: () => <Spinner size={24} label="Loading session" />,

    SplitButton: ({ step }) => (
        <SplitButton>
            <Button appearance="primary" spacing="compact" isSelected={step === 'landing'} onClick={NOOP}>
                Save notes
            </Button>
            <IconButton
                icon="angle-down"
                label="More save options"
                appearance="primary"
                spacing="compact"
                isTooltipDisabled
                onClick={NOOP}
            />
        </SplitButton>
    ),

    SplitView: () => (
        <div style={{ width: '100%', height: 'var(--field-width-xs)' }}>
            <SplitView>
                <SplitViewPane defaultSize={60} minSize={30}><div style={{ padding: 'var(--stack-md)' }}>Session notes</div></SplitViewPane>
                <SplitViewHandle label="Resize transcript" />
                <SplitViewPane minSize={20}><div style={{ padding: 'var(--stack-md)' }}>Transcript</div></SplitViewPane>
            </SplitView>
        </div>
    ),

    Suggestion: ({ step, isExit }) => (
        <PresenceSlot show={!isExit || step !== 'landing'}>
            <Suggestion
                label={!isExit && step === 'landing' ? 'Common denominators' : 'Number line model'}
                type="insert"
                onAccept={NOOP}
            />
        </PresenceSlot>
    ),

    DynamicTable: ({ step }) => (
        // docs-literal: lifts the page minimum width inside a card; no token is a zero width
        <div style={{ width: '100%', '--content-min-width': '0px' }}>
            <DynamicTable
                label="Session roster"
                head={{ cells: [{ key: 'student', content: 'Student' }, { key: 'status', content: 'Status' }] }}
                rows={(step === 'landing'
                    ? [['Maya Lin', 'Present'], ['Leo Park', 'Joined']]
                    : [['Maya Lin', 'Present']]
                ).map(([student, status]) => ({
                    key: student,
                    cells: [{ key: 'student', content: student }, { key: 'status', content: status }],
                }))}
            />
        </div>
    ),

    // The real control applies its choice to the page, so the preview draws its segments alone.
    SwipeList: () => (
        <div style={{ width: '100%' }}>
            <SwipeList label="Inbox" items={[{ id: 'a', label: 'Ana asked for help', description: 'Fractions, 2 minutes ago' }]} endActions={[{ id: 'archive', label: 'Archive' }]} onAction={NOOP} />
        </div>
    ),
    ThemeControl: () => (
        <SegmentedControl label="Color mode" value="light" onValueChange={NOOP} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'auto', label: 'System' }]} />
    ),
    TimeInput: () => (
        <TimeInput label="Start time" locale="en-US" defaultValue="14:30" />
    ),

    TimeTracks: ({ step }) => (
        <div style={{ width: '100%' }}>
        <TimeTracks
            label="Today's sessions"
            min={480}
            max={720}
            step={15}
            format={(minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`}
            tracks={[{ id: 'a', label: 'Room A' }]}
            ticks={[480, 600, 720]}
            value={[{ id: 'math', track: 'a', start: 540, end: 630, label: 'Math' }]}
            selected={step === 'landing' ? 'math' : null}
            onSelectionChange={NOOP}
            readOnly
        />
        </div>
    ),

    Toolbar: () => (
        <Toolbar label="Whiteboard tools">
            <ToolbarButton><IconButton icon="pen" label="Pen" appearance="subtle" /></ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton><IconButton icon="eraser" label="Eraser" appearance="subtle" /></ToolbarButton>
        </Toolbar>
    ),

    Tree: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Tree
                label="Lessons by skill"
                items={[
                    { value: 'relationships', label: 'Build Relationships', children: [
                        { value: 'norms', label: 'Establishing Norms' },
                        { value: 'trust', label: 'Generating Trust' },
                    ] },
                    { value: 'content', label: 'Understand Content' },
                ]}
                expanded={step === 'landing' ? ['relationships'] : []}
            />
        </div>
    ),

    TriggerMenu: () => (
        <div style={{ width: '100%' }}>
            <TriggerMenu lists={[{ char: '@', label: 'Students', items: [{ value: 'omar', label: 'Omar Haddad' }] }]}>
                <TextArea label="Session note" placeholder="Type @ for a student" rows={3} />
            </TriggerMenu>
        </div>
    ),

    Waterfall: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Waterfall
                label="Answer a question"
                items={[{
                    value: 'answer',
                    label: 'Answer a question',
                    start: 0,
                    duration: 5900,
                    children: [
                        { value: 'plan', label: 'Plan', start: 0, duration: 600 },
                        { value: 'write', label: 'Write the answer', start: 600, duration: 5300 },
                    ],
                }]}
                expanded={step === 'landing' ? ['answer'] : []}
                onExpandedChange={NOOP}
            />
        </div>
    ),

    TreeTable: ({ step }) => (
        // docs-literal: lifts the page minimum width inside a card; no token is a zero width
        <div style={{ width: '100%', '--content-min-width': '0px' }}>
            <TreeTable
                label="School roster"
                head={{ cells: [{ key: 'name', content: 'Name' }, { key: 'type', content: 'Type' }] }}
                items={[{
                    id: 'lincoln',
                    cells: [{ content: 'Lincoln Middle' }, { content: 'School' }],
                    children: [
                        { id: 'g7', cells: [{ content: 'Grade 7 · Math' }, { content: 'Class' }] },
                        { id: 'g6', cells: [{ content: 'Grade 6 · Reading' }, { content: 'Class' }] },
                    ],
                }]}
                expanded={step === 'landing' ? ['lincoln'] : []}
                onExpandedChange={NOOP}
            />
        </div>
    ),

    SegmentedControl: ({ step }) => (
        <div style={{ width: '100%' }}>
            <SegmentedControl
                label="Roster view"
                options={[{ value: 'table', label: 'Table' }, { value: 'cards', label: 'Cards' }]}
                value={step === 'landing' ? 'cards' : 'table'}
                onValueChange={NOOP}
            />
        </div>
    ),

    Tabs: ({ step }) => (
        <div style={{ width: '100%' }}>
            <Tabs aria-label="Session" value={step === 'landing' ? 'notes' : 'goals'} onValueChange={NOOP}>
                <Tabs.Tab value="goals">Goals</Tabs.Tab>
                <Tabs.Tab value="notes">Notes</Tabs.Tab>
                <Tabs.Panel value="goals">Compare fractions on a number line.</Tabs.Panel>
                <Tabs.Panel value="notes">Completed 4 of 5 warm-up items.</Tabs.Panel>
            </Tabs>
        </div>
    ),

    TagInput: ({ step }) => (
        <div style={{ width: '100%' }}>
            <TagInput
                label="Focus tags"
                spacing="compact"
                options={['Fractions', 'Decimals', 'Ratios']}
                value={step === 'landing' ? ['Fractions', 'Decimals'] : ['Fractions']}
                onValueChange={NOOP}
            />
        </div>
    ),

    TextArea: ({ step }) => (
        <div style={{ width: '100%' }}>
            <TextArea
                label="Session summary"
                spacing="compact"
                rows={2}
                value={step === 'landing' ? 'Mastered equivalent fractions.' : 'Working on number lines.'}
                onChange={NOOP}
            />
        </div>
    ),

    TextField: ({ step }) => (
        <div style={{ width: '100%' }}>
            <TextField
                label="Session title"
                spacing="compact"
                value={step === 'landing' ? 'Fractions & Ratios' : 'Fractions'}
                onChange={NOOP}
            />
        </div>
    ),

    TimePicker: ({ step }) => (
        <div style={{ width: '100%' }}>
            <TimePicker
                spacing="compact"
                value={step === 'landing' ? '04:00 PM' : '03:30 PM'}
                onValueChange={NOOP}
            />
        </div>
    ),

    Switch: ({ step }) => (
        <Switch
            label="Record session"
            checked={step === 'landing'}
            onCheckedChange={NOOP}
        />
    ),

    Toggle: ({ step }) => (
        <Toggle text="Pin" iconBefore="thumbtack" pressed={step === 'landing'} />
    ),

    ToggleGroup: ({ step }) => (
        <ToggleGroup label="Text format" value={[step === 'landing' ? 'italic' : 'bold']}>
            <Toggle value="bold" text="Bold" />
            <Toggle value="italic" text="Italic" />
        </ToggleGroup>
    ),

    Tooltip: ({ step, isExit }) => (
        // Room above the trigger for the tip, which is drawn in the card's own layer.
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', width: '100%', minHeight: 'var(--field-width-xs)' }}>
            <Tooltip text="Copy session link" placement="top" open={shownAt(step, isExit)}>
                <IconButton
                    icon="link"
                    label="Copy session link"
                    spacing="compact"
                    isTooltipDisabled
                    onClick={NOOP}
                />
            </Tooltip>
        </div>
    ),

    TreeSelect: ({ step }) => (
        <div style={{ width: '100%' }}>
            <TreeSelect
                label="Standard"
                spacing="compact"
                options={TREE_OPTIONS}
                value={step === 'landing' ? 'linear-eq' : undefined}
                onValueChange={NOOP}
            />
        </div>
    ),
    WheelPicker: () => (
        <WheelPicker label="Session length" options={[{ value: '30', label: '30 minutes' }, { value: '45', label: '45 minutes' }]} value="30" onValueChange={NOOP} />
    ),
    XYPad: () => (
        <XYPad label="Feedback tone" x={{ label: 'Warmth' }} y={{ label: 'Detail' }} value={{ x: 60, y: 40 }} onValueChange={NOOP} />
    ),
});

const POPUP_LIKE_COMPONENTS = new Set([
    'Popup',
    'DropdownMenu',
    'Select',
    'PopupSelect',
    'FilterMenu',
    'SplitButton',
    'Calendar',
    'DatePicker',
    'DateTimePicker',
    'TimePicker',
    'Cascader',
    'TreeSelect',
]);

/**
 * Resolves a registry token name into a `motion/react` spring or linear config,
 * scaled by `fastForward` for headless test runs.
 */
export const motionSpecForToken = (token, mode = 'productive', fastForward = 1) => {
    const speed = Math.max(0.25, fastForward || 1);
    if (!token || token === 'linear') {
        return { ease: 'linear', duration: BEAT / speed };
    }
    const resolved = token === 'loop' ? 'appearance.default' : token;
    const base = springFor(resolved, mode);
    if (speed === 1) return base;
    return {
        ...base,
        stiffness: base.stiffness * speed * speed,
        damping: base.damping * speed,
    };
};

const SETTLED_STYLE = Object.freeze({
    opacity: 1,
    scale: 1,
    scaleY: 1,
    x: 0,
    y: 0,
});

/** Rows whose real component animates its own open and close, so the card adds nothing. */
const MOVES_ITSELF = new Set(['CommandMenu', 'InlineMessage', 'Popup', 'Tooltip']);
/** Rows that take their own part away on an exit. */
const LEAVES_ITSELF = new Set(['Banner', 'Carousel', 'Flag', 'SectionMessage', 'Suggestion']);

/**
 * Computes the starting and landing styles for a component card's event
 * transition, driven by that event's registry tokens. Every transition settles
 * at full contrast (`opacity: 1`) so the component is legible at rest.
 */
const stylesForEvent = (rowName, event, step, isReduced, isScene) => {
    // A scene moves its own parts; the whole picture stays still.
    if (isScene) return SETTLED_STYLE;
    // So does a component that opens or leaves with its own motion.
    if (MOVES_ITSELF.has(rowName) || (LEAVES_ITSELF.has(rowName) && /^(exit|dismiss)$/.test(event?.event ?? ''))) return SETTLED_STYLE;
    if (isReduced || step === 'landing') {
        if (!isReduced && event?.transition === 'Call attention' && /shake/i.test(event?.note ?? '')) {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 1,
                x: [0, -7, 7, -4, 4, 0],
                y: 0,
            };
        }
        return SETTLED_STYLE;
    }

    const transitionName = event?.transition ?? 'Update a value or state';
    const eventName = event?.event ?? 'change';
    const isExit = eventName === 'exit' || eventName === 'dismiss' || eventName === 'floating-exit';

    switch (transitionName) {
        case 'Open and close an overlay': {
            if (rowName === 'Flag') {
                return {
                    opacity: 0.25,
                    scale: 1,
                    scaleY: 1,
                    x: eventName === 'dismiss' ? 0 : 20,
                    y: 0,
                };
            }
            if (POPUP_LIKE_COMPONENTS.has(rowName)) {
                return {
                    opacity: 0.25,
                    scale: 1,
                    scaleY: 0.92,
                    x: 0,
                    y: isExit ? -6 : 6,
                };
            }
            // Floating layers (Modal, Tooltip): scale from 96% + fade on enter; 98% + fade on exit
            return {
                opacity: 0.2,
                scale: isExit ? 0.98 : 0.96,
                scaleY: 1,
                x: 0,
                y: 0,
            };
        }

        case 'Add or remove an item': {
            return {
                opacity: 0.2,
                scale: 1,
                scaleY: 0.85,
                x: 0,
                y: isExit ? -6 : 6,
            };
        }

        case 'Expand and collapse': {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 0.88,
                x: 0,
                y: 0,
            };
        }

        case 'Call attention': {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 1,
                x: 0,
                y: 0,
            };
        }

        case 'Load content': {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 1,
                x: 0,
                y: 0,
            };
        }

        case 'Swap content in place': {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 1,
                x: 0,
                y: 0,
            };
        }

        case 'Switch views':
        case 'Step to the next or previous':
        case 'Drill into and climb back out':
        case 'Dock and undock a panel': {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 1,
                x: isExit ? -18 : 18,
                y: 0,
            };
        }

        case 'Scroll to a spot on the page': {
            return {
                opacity: 1,
                scale: 1,
                scaleY: 1,
                x: 0,
                y: 10,
            };
        }

        case 'Update a value or state':
        default: {
            return {
                opacity: 1,
                scale: 0.99,
                scaleY: 1,
                x: 0,
                y: 0,
            };
        }
    }
};

/**
 * Live component stage for a component-tier row in the Motion · Library gallery.
 * Renders the real PLUS component only once the card enters the viewport, and
 * animates each event on its registry tokens through `motion/react` with
 * `springFor(token, mode)`.
 */
export const MotionComponentStage = ({
    row,
    event,
    renderSubject,
    isScene = false,
    mode = 'productive',
    reduced,
    replayKey = 0,
    fastForward = 1,
    playOnInView = true,
}) => {
    const osReduced = useReducedMotion();
    const isReduced = reduced ?? Boolean(osReduced);
    const stageRef = useRef(null);
    const [overlayRoot, setOverlayRoot] = useState(null);
    const [inView, setInView] = useState(() => !playOnInView);
    const [phase, setPhase] = useState(() => (isReduced && replayKey === 0 ? 'still' : 'idle'));
    const [passes, setPasses] = useState(0);
    const [step, setStep] = useState(() => (isReduced && replayKey === 0 ? 'landing' : 'start'));
    const [progress, setProgress] = useState(() => (isReduced && replayKey === 0 ? 1 : 0));

    const sceneId = `${row.tier}-${row.name}-${event?.event ?? 'default'}`;

    // The stage keeps the tallest height it has needed, so a repeat never moves the page.
    const [floor, setFloor] = useState({ key: '', height: 0 });
    useEffect(() => {
        const el = stageRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(() => {
            const key = `${sceneId}:${el.offsetWidth}`;
            const height = el.offsetHeight;
            setFloor((prior) => (prior.key === key && prior.height >= height ? prior : { key, height }));
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [sceneId]);

    useEffect(() => {
        if (!playOnInView) {
            setInView(true);
            return undefined;
        }
        const el = stageRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setInView(true);
            return undefined;
        }
        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    setInView(true);
                    io.disconnect();
                }
            },
            { threshold: 0.15 },
        );
        io.observe(el);
        return () => io.disconnect();
    }, [playOnInView]);

    useEffect(() => {
        if (isReduced && replayKey === 0) {
            setPhase('still');
            setStep('landing');
            setProgress(1);
            return undefined;
        }
        if (!inView) return undefined;

        let cancelled = false;
        let controls = null;
        let preControls = null;

        setPhase('playing');
        setStep('start');
        setProgress(0);

        const tokens = event?.tokens ?? [];
        const primaryToken =
            tokens.find((t) => t.startsWith('spatial.')) ??
            tokens.find((t) => t.startsWith('appearance.')) ??
            tokens[0] ??
            'appearance.fast';
        const spec = motionSpecForToken(primaryToken, mode, fastForward);
        const speed = Math.max(0.25, fastForward || 1);

        // Hold the start state long enough to read it, then drive the transition on the
        // event's token. A load holds longer: the wait is the state being shown.
        const lead = event?.transition === 'Load content' ? BEAT * 2 : BEAT * 0.5;
        preControls = animate(0, 1, {
            ease: 'linear',
            duration: lead / speed,
            onComplete: () => {
                if (cancelled) return;
                setStep('landing');
                controls = animate(0, 1, {
                    ...spec,
                    onComplete: () => {
                        if (cancelled) return;
                        setProgress(1);
                        setStep('landing');
                        setPasses((p) => p + 1);
                        setPhase('settled');
                    },
                });
            },
        });

        return () => {
            cancelled = true;
            preControls?.stop();
            controls?.stop();
        };
    }, [inView, isReduced, replayKey, event?.event, mode, fastForward]);

    const tokens = event?.tokens ?? [];
    const primaryToken =
        tokens.find((t) => t.startsWith('spatial.')) ??
        tokens.find((t) => t.startsWith('appearance.')) ??
        tokens[0] ??
        'appearance.fast';
    const motionTransition = motionSpecForToken(primaryToken, mode, fastForward);
    const isExit =
        event?.event === 'exit' || event?.event === 'dismiss' || event?.event === 'floating-exit';
    const showSkeletonLead =
        !isScene &&
        event?.transition === 'Load content' &&
        row.name !== 'Skeleton' &&
        row.name !== 'Spinner' &&
        row.name !== 'ProgressBar' &&
        row.name !== 'ProgressRing' &&
        row.name !== 'FileItem' &&
        row.name !== 'FileUpload' &&
        row.name !== 'GenerativeBorder' &&
        step === 'start' &&
        !isReduced;

    const frameStyle = stylesForEvent(row.name, event, step, isReduced, isScene || opensOnPress(row));
    const roundedProgress = Math.round(progress * 100) / 100;

    return (
        <div
            ref={stageRef}
            data-motion-demo={sceneId}
            data-phase={phase}
            data-passes={String(passes)}
            data-reduced={String(isReduced)}
            data-mode={mode}
            data-in-view={String(inView)}
            data-subject="component"
            data-landing={JSON.stringify({ [sceneId]: { progress: 1 } })}
            style={{
                position: 'relative',
                minHeight: Math.max(
                    168,
                    floor.key.startsWith(`${sceneId}:`) ? floor.height : 0,
                    opensOnPress(row) ? 360 : 0,
                ),
                boxSizing: 'border-box',
                padding: 'calc(var(--card-pad) * 2)',
                borderRadius: 'var(--card-radius)',
                background: 'var(--ds-surface-sunken)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                // Room, and no clipping, for the menu or picker a press opens.
                overflow: opensOnPress(row) ? 'visible' : 'hidden',
            }}
        >
            <div
                ref={setOverlayRoot}
                data-scene={sceneId}
                data-state={JSON.stringify({ progress: roundedProgress })}
                data-step={step}
                style={{
                    position: 'relative',
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                {inView ? (
                    <HeadingContextProvider value={4}>
                        <OverlayContainer container={overlayRoot} boundary={overlayRoot}>
                            <motion.div
                                inert={isScene}
                                data-motion-component-subject={row.name}
                                animate={frameStyle}
                                transition={motionTransition}
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transformOrigin: 'top center',
                                }}
                            >
                                {showSkeletonLead ? (
                                    <div style={{ width: '100%' }} data-motion-skeleton-lead>
                                        <Skeleton preset="paragraph" lines={2} />
                                    </div>
                                ) : (
                                    <LiveSubject resetKey={`${event?.event}:${step}:${replayKey}`}>
                                        {renderSubject({
                                            row,
                                            event,
                                            step,
                                            progress,
                                            isExit,
                                            reduced: isReduced,
                                            mode,
                                            container: overlayRoot,
                                            spec: isReduced ? { duration: 0 } : motionTransition,
                                        })}
                                    </LiveSubject>
                                )}
                            </motion.div>
                        </OverlayContainer>
                    </HeadingContextProvider>
                ) : null}
            </div>
        </div>
    );
};

MotionComponentStage.propTypes = {
    row: PropTypes.object.isRequired,
    event: PropTypes.object,
    renderSubject: PropTypes.func.isRequired,
    isScene: PropTypes.bool,
    mode: PropTypes.oneOf(['productive', 'expressive']),
    reduced: PropTypes.bool,
    replayKey: PropTypes.number,
    fastForward: PropTypes.number,
    playOnInView: PropTypes.bool,
};

/**
 * Default subject resolver for `MotionLibraryCard`: a `MotionComponentStage`
 * holding the row's scene (containers, patterns and the components that need the
 * app around them) or its component, and `null` for a row with neither.
 */
export const renderComponentSubject = (
    row,
    event,
    { replayKey = 0, reduced, mode = 'productive', fastForward = 1, playOnInView = true } = {},
) => {
    if (!row) return null;
    const scene = MOTION_SCENES[`${row.tier}:${row.name}`];
    const component = row.tier === 'component' ? COMPONENT_SUBJECTS[row.name] : undefined;
    const renderFn = scene ?? component;
    if (!renderFn) return null;
    return (
        <MotionComponentStage
            row={row}
            event={event}
            renderSubject={renderFn}
            isScene={Boolean(scene)}
            mode={mode}
            reduced={reduced}
            replayKey={replayKey}
            fastForward={fastForward}
            playOnInView={playOnInView}
        />
    );
};

export { MOTION_SCENES };
