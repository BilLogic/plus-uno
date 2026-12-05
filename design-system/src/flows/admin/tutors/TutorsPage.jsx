import React, { useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    DynamicTable,
    EmptyState,
    FilterButton,
    IconButton,
    PopupSelect,
    ProgressBar,
    SearchField,
    Sidebar,
    Skeleton,
    StatusTag,
    Tag,
    Tooltip,
    VisuallyHidden,
} from '@/components';
import { Frame, Page, Section, Table } from '@/templates';

import {
    ALL_FILTERS,
    INBOX_COUNT,
    MISSING_OPTIONS,
    NEXT_SESSION_OPTIONS,
    ONBOARDING_STEPS_TOTAL,
    ROLE_OPTIONS,
    STATUS_OPTIONS,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_SIDEBAR_GROUPS,
    UNIVERSITY_OPTIONS,
    VIEW_OPTIONS,
} from './fixtures';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators'];

const statusTagAppearance = (status) => {
    switch (status) {
        case 'Inactive':
            return 'warning';
        case 'Active':
        case 'Onboarding':
        case 'Pending':
        default:
            return 'neutral';
    }
};

const renderAttendance = (attendance) => {
    if (attendance === null || attendance === undefined) {
        return <span style={{ color: 'var(--ds-text-subtle)' }}>None yet</span>;
    }
    if (attendance >= 90) {
        return <span>{`${attendance}%`}</span>;
    }
    if (attendance >= 70) {
        return <StatusTag appearance="warning">{`${attendance}%`}</StatusTag>;
    }
    return <StatusTag appearance="danger">{`${attendance}%`}</StatusTag>;
};

const normalizeViewKey = (view) => {
    if (view === 'all-tutors' || view === 'All tutors') return 'all-tutors';
    if (view === 'onboarding' || view === 'Onboarding') return 'onboarding';
    return 'my-tutors';
};

/**
 * Admin › Tutors: a supervisor's roster of tutors. It shows who is active,
 * onboarding or inactive, who has work missing and whom to remind, for the
 * supervisor's own tutors, the ones onboarding, or every tutor in the program.
 */
const TutorsPage = ({
    tutors = [],
    status = 'ready',
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    view: viewProp,
    defaultView = 'my-tutors',
    onViewChange,
    defaultFilters,
    defaultSearch = '',
    onSort,
    onPageChange,
    onSelectionChange,
    onOpenTutor,
    onRemind,
    onRetry,
    onResetFilters,
    onMore,
    onAddTutors,
    onInbox = () => {},
}) => {
    const listboxId = useId();

    // View state
    const isViewControlled = viewProp !== undefined;
    const [ownView, setOwnView] = useState(defaultView);
    const rawView = isViewControlled ? viewProp : ownView;
    const currentView = normalizeViewKey(rawView);
    const viewLabel = VIEW_OPTIONS.find((opt) => opt.value === currentView)?.label ?? 'My tutors';

    // Filters state
    const [filters, setFilters] = useState({
        ...ALL_FILTERS,
        ...defaultFilters,
    });

    // Search state
    const [search, setSearch] = useState(defaultSearch);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);

    const handleViewChange = (nextView) => {
        const normalized = normalizeViewKey(nextView);
        if (!isViewControlled) setOwnView(normalized);
        setCurrentPage(1);
        onViewChange?.(normalized);
        onPageChange?.(1);
    };

    const handleFilterChange = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setCurrentPage(1);
        onPageChange?.(1);
    };

    const handleSearchChange = (nextSearch) => {
        setSearch(nextSearch);
        setCurrentPage(1);
        onPageChange?.(1);
    };

    const handleResetFilters = () => {
        setFilters(ALL_FILTERS);
        setSearch('');
        setCurrentPage(1);
        onResetFilters?.();
        onPageChange?.(1);
    };

    const handlePageChange = (nextPage) => {
        setCurrentPage(nextPage);
        onPageChange?.(nextPage);
    };

    // Base scope of tutors according to the active view
    const baseTutors = useMemo(() => {
        if (currentView === 'onboarding') {
            return tutors.filter((t) => Boolean(t.isMine) && (t.status === 'Onboarding' || t.onboardingSteps < ONBOARDING_STEPS_TOTAL));
        }
        if (currentView === 'all-tutors') {
            return tutors;
        }
        return tutors.filter((t) => Boolean(t.isMine));
    }, [tutors, currentView]);

    const baseScopeCount = baseTutors.length;

    // Filter tutors according to search and active filters
    const filteredTutors = useMemo(() => {
        const trimmedSearch = search.trim().toLowerCase();
        const { status: stFilter, role: rFilter, missing: mFilter, university: uFilter, nextSession: nFilter } = filters;

        return baseTutors.filter((tutor) => {
            if (trimmedSearch && !tutor.name.toLowerCase().includes(trimmedSearch)) {
                return false;
            }
            if (stFilter && stFilter !== 'All' && tutor.status !== stFilter) {
                return false;
            }
            if (rFilter && rFilter !== 'All' && tutor.role !== rFilter) {
                return false;
            }
            if (mFilter && mFilter !== 'All') {
                if (mFilter === 'Any') {
                    if (!tutor.missing || tutor.missing === '—') return false;
                } else if (!tutor.missing || !tutor.missing.toLowerCase().includes(mFilter.toLowerCase())) {
                    return false;
                }
            }
            if (currentView === 'all-tutors' && uFilter && uFilter !== 'All' && tutor.university !== uFilter) {
                return false;
            }
            if (nFilter && nFilter !== 'All') {
                if (nFilter === 'None booked') {
                    if (tutor.nextSession !== 'None booked') {
                        return false;
                    }
                } else if (tutor.nextSession !== nFilter) {
                    return false;
                }
            }
            return true;
        });
    }, [baseTutors, search, filters, currentView]);

    const isFiltered = Boolean(
        search.trim() ||
        (filters.status && filters.status !== 'All') ||
        (filters.role && filters.role !== 'All') ||
        (filters.missing && filters.missing !== 'All') ||
        (currentView === 'all-tutors' && filters.university && filters.university !== 'All') ||
        (filters.nextSession && filters.nextSession !== 'All')
    );

    const isOnboardingView = currentView === 'onboarding';

    // Table head columns
    const head = useMemo(() => ({
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true },
            { key: 'status', content: 'Status', isSortable: true },
            { key: 'role', content: 'Role', isSortable: true },
            { key: 'missing', content: 'Missing', isSortable: true },
            { key: 'unexcused', content: 'Unexcused this term', isSortable: true },
            {
                key: isOnboardingView ? 'onboardingSteps' : 'attendance',
                content: isOnboardingView ? 'Onboarding steps' : '% attendance',
                isSortable: true,
            },
            { key: 'nextSession', content: 'Next session', isSortable: true },
            { key: 'actions', content: 'Action', isLabelHidden: true, isSortable: false },
        ],
    }), [isOnboardingView]);

    // Table rows
    const rows = useMemo(() => {
        if (status === 'loading') {
            return Array.from({ length: 10 }, (_, index) => ({
                key: `skeleton-${index}`,
                cells: [
                    {
                        key: 'name',
                        content: (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                <Skeleton shape="circle" width="var(--control-sm)" height="var(--control-sm)" />
                                <Skeleton shape="text" width="var(--width-1400)" />
                            </div>
                        ),
                    },
                    { key: 'status', content: <Skeleton shape="text" width="var(--width-1000)" /> },
                    { key: 'role', content: <Skeleton shape="text" width="var(--width-500)" /> },
                    { key: 'missing', content: <Skeleton shape="text" width="var(--width-1000)" /> },
                    { key: 'unexcused', content: <Skeleton shape="text" width="var(--width-500)" /> },
                    {
                        key: 'progress',
                        content: <Skeleton shape="text" width="var(--width-1000)" />,
                    },
                    { key: 'nextSession', content: <Skeleton shape="text" width="var(--width-1500)" /> },
                    { key: 'actions', content: null },
                ],
            }));
        }

        return filteredTutors.map((tutor) => {
            const hasMissingItems = tutor.missing && tutor.missing !== '—';

            return {
                key: tutor.id,
                cells: [
                    {
                        key: `${tutor.surname}, ${tutor.name}`,
                        content: (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                <Avatar initials={tutor.initials} size={24} />
                                <Button appearance="link" text={tutor.name} onClick={() => onOpenTutor?.(tutor.id)} />
                            </div>
                        ),
                    },
                    {
                        key: tutor.status,
                        overflow: 'wrap',
                        content: <StatusTag appearance={statusTagAppearance(tutor.status)}>{tutor.status}</StatusTag>,
                    },
                    {
                        key: tutor.role,
                        content: tutor.role === 'Lead' ? <Tag text="Lead" /> : 'Tutor',
                    },
                    {
                        key: tutor.missing === '—' ? '' : tutor.missing,
                        content: tutor.missing,
                    },
                    {
                        key: tutor.unexcused,
                        content: tutor.unexcused,
                    },
                    {
                        key: isOnboardingView ? tutor.onboardingSteps : (tutor.attendance ?? -1),
                        content: isOnboardingView ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                <Tooltip text={`${ONBOARDING_STEPS_TOTAL - tutor.onboardingSteps} steps left before sign-up`}>
                                    <div style={{ inlineSize: 'var(--width-1000)' }}>
                                        <ProgressBar
                                            value={Math.round((tutor.onboardingSteps / ONBOARDING_STEPS_TOTAL) * 100)}
                                            ariaLabel={`Onboarding steps, ${tutor.name}: ${tutor.onboardingSteps} of ${ONBOARDING_STEPS_TOTAL}`}
                                        />
                                    </div>
                                </Tooltip>
                                <span className="body-sm">{`${tutor.onboardingSteps} of ${ONBOARDING_STEPS_TOTAL}`}</span>
                            </div>
                        ) : (
                            renderAttendance(tutor.attendance)
                        ),
                    },
                    {
                        key: tutor.nextSession,
                        content: <span style={{ color: 'var(--ds-text-subtle)' }}>{tutor.nextSession}</span>,
                    },
                    {
                        key: hasMissingItems ? 'remind' : '',
                        overflow: 'wrap',
                        content: hasMissingItems ? (
                            <Button appearance="subtle" spacing="compact" onClick={() => onRemind?.(tutor.id)}>
                                Remind{' '}
                                <VisuallyHidden>{tutor.name}</VisuallyHidden>
                            </Button>
                        ) : null,
                    },
                ],
            };
        });
    }, [filteredTutors, status, isOnboardingView, onOpenTutor, onRemind]);

    // Filter controls in Row 3
    const sectionFilters = [
        {
            key: 'view',
            label: 'View',
            text: viewLabel,
            menu: (trigger) => (
                <PopupSelect
                    id={`${listboxId}-view`}
                    trigger={trigger}
                    value={currentView}
                    options={VIEW_OPTIONS}
                    onChange={handleViewChange}
                    isSearchable={false}
                />
            ),
        },
        {
            key: 'status',
            label: 'Status',
            text: filters.status,
            menu: (trigger) => (
                <PopupSelect
                    id={`${listboxId}-status`}
                    trigger={trigger}
                    value={filters.status}
                    options={STATUS_OPTIONS}
                    onChange={(val) => handleFilterChange('status', val)}
                    isSearchable={false}
                />
            ),
        },
        {
            key: 'role',
            label: 'Role',
            text: filters.role,
            menu: (trigger) => (
                <PopupSelect
                    id={`${listboxId}-role`}
                    trigger={trigger}
                    value={filters.role}
                    options={ROLE_OPTIONS}
                    onChange={(val) => handleFilterChange('role', val)}
                    isSearchable={false}
                />
            ),
        },
        {
            key: 'missing',
            label: 'Missing',
            text: filters.missing,
            menu: (trigger) => (
                <PopupSelect
                    id={`${listboxId}-missing`}
                    trigger={trigger}
                    value={filters.missing}
                    options={MISSING_OPTIONS}
                    onChange={(val) => handleFilterChange('missing', val)}
                    isSearchable={false}
                />
            ),
        },
    ];

    if (currentView === 'all-tutors') {
        sectionFilters.push({
            key: 'university',
            label: 'University',
            text: filters.university,
            menu: (trigger) => (
                <PopupSelect
                    id={`${listboxId}-university`}
                    trigger={trigger}
                    value={filters.university}
                    options={UNIVERSITY_OPTIONS}
                    onChange={(val) => handleFilterChange('university', val)}
                    isSearchable={false}
                />
            ),
        });
    }

    sectionFilters.push({
        key: 'nextSession',
        label: 'Next session',
        text: filters.nextSession,
        menu: (trigger) => (
            <PopupSelect
                id={`${listboxId}-next-session`}
                trigger={trigger}
                value={filters.nextSession}
                options={NEXT_SESSION_OPTIONS}
                onChange={(val) => handleFilterChange('nextSession', val)}
                isSearchable={false}
            />
        ),
    });

    const emptyView = isOnboardingView ? (
        <EmptyState
            spacing="compact"
            header="Nobody is onboarding"
            description="New tutors appear here once you add them."
        />
    ) : (
        <EmptyState
            spacing="compact"
            header={currentView === 'all-tutors' ? 'No match in All tutors' : 'No match in My tutors'}
        />
    );

    const searchMissDescription = search.trim()
        ? (currentView === 'all-tutors'
            ? `“${search.trim()}” is not one of the ${baseScopeCount} tutors.`
            : `“${search.trim()}” is not one of your ${baseScopeCount} tutors.`)
        : undefined;

    const noResultsView = (
        <EmptyState
            spacing="compact"
            header={currentView === 'all-tutors' ? 'No match in All tutors' : 'No match in My tutors'}
            description={searchMissDescription}
            primaryAction={<Button appearance="default" text="Reset filters" onClick={handleResetFilters} />}
        />
    );

    const errorView = (
        <EmptyState
            spacing="compact"
            header="Tutors didn’t load"
            description="The list timed out. Your filters are kept."
            primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
        />
    );

    // Composed in the search slot because Section folds more than three filters into a single menu button, whereas the board displays all filter buttons side by side.
    const toolbarRow = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flexWrap: 'wrap', width: '100%' }}>
            <SearchField
                placeholder="Search tutor name"
                spacing="compact"
                value={search}
                onValueChange={handleSearchChange}
            />
            {sectionFilters.map(({ key, menu, ...filter }) => {
                const trigger = <FilterButton key={key ?? filter.label} {...filter} />;
                return menu ? <React.Fragment key={key ?? filter.label}>{menu(trigger)}</React.Fragment> : trigger;
            })}
            {isFiltered && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginInlineStart: 'auto' }}>
                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }} role="status">
                        {`${filteredTutors.length} of ${baseScopeCount} tutors`}
                    </span>
                    {filteredTutors.length > 0 && (
                        <Button text="Reset filters" appearance="subtle" onClick={handleResetFilters} />
                    )}
                </div>
            )}
        </div>
    );

    return (
        /* Sidebar's user="supervisor" config does not provide the board's items (Training needs Clips; Toolkit needs Reflections and Feedback; Admin has Coaching instead of Compliance), so we keep explicit groups. */
        <Frame sidebar={<Sidebar storageKey={null} groups={SUPERVISOR_SIDEBAR_GROUPS} activeId="tutors" account={account} inboxCount={inboxCount} onInbox={onInbox} />}>
            <Page title="Tutors">
                <Section
                    title="Tutor list"
                    isLoading={status === 'loading'}
                    actions={(
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <IconButton icon="ellipsis" label="More actions" appearance="default" onClick={onMore} />
                            <Button appearance="primary" iconBefore="user-plus" text="Add tutors" onClick={onAddTutors} />
                        </div>
                    )}
                    search={toolbarRow}
                    hasNoMatches={filteredTutors.length === 0}
                >
                    <Table>
                        <DynamicTable
                            key={currentView}
                            head={head}
                            rows={rows}
                            label="Tutor list"
                            isSelectable={status === 'ready'}
                            onSelectionChange={onSelectionChange}
                            rowsPerPage={status === 'loading' ? undefined : 25}
                            page={currentPage}
                            onSetPage={handlePageChange}
                            defaultSortKey={currentView === 'all-tutors' ? 'name' : undefined}
                            defaultSortOrder={currentView === 'all-tutors' ? 'ascending' : undefined}
                            onSort={onSort}
                            state={
                                status === 'error'
                                    ? 'error'
                                    : (isFiltered && filteredTutors.length === 0 ? 'no results' : undefined)
                            }
                            emptyView={isFiltered ? noResultsView : emptyView}
                            noResultsView={noResultsView}
                            errorView={errorView}
                        />
                    </Table>
                    {isOnboardingView && status === 'ready' && filteredTutors.length > 0 && (
                        <p className="body-sm" style={{ margin: 0, marginTop: 'var(--stack-sm)', color: 'var(--ds-text-subtle)' }}>
                            {`Sign-up opens at ${ONBOARDING_STEPS_TOTAL} of ${ONBOARDING_STEPS_TOTAL}: 10 modules and 5 lessons.`}
                        </p>
                    )}
                </Section>
            </Page>
        </Frame>
    );
};

TutorsPage.propTypes = {
    /** The tutors array. Stories pass fixtures; never defaults to fixtures. */
    tutors: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        surname: PropTypes.string,
        initials: PropTypes.string,
        university: PropTypes.string,
        role: PropTypes.string,
        status: PropTypes.string,
        missing: PropTypes.string,
        unexcused: PropTypes.number,
        attendance: PropTypes.number,
        onboardingSteps: PropTypes.number,
        nextSession: PropTypes.string,
        isMine: PropTypes.bool,
    })),
    /** Flow state: ready, loading, or error. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Signed-in supervisor account. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Unread inbox count for the bell control. */
    inboxCount: PropTypes.number,
    /** The active view switch: my-tutors, all-tutors, or onboarding. */
    view: PropTypes.string,
    /** Uncontrolled default view. */
    defaultView: PropTypes.string,
    /** Called when the view switch changes. */
    onViewChange: PropTypes.func,
    /** Uncontrolled default filters. */
    defaultFilters: PropTypes.object,
    /** Uncontrolled default search query. */
    defaultSearch: PropTypes.string,
    /** Called when a sort header is clicked. */
    onSort: PropTypes.func,
    /** Called when page changes. */
    onPageChange: PropTypes.func,
    /** Called when row selection changes. */
    onSelectionChange: PropTypes.func,
    /** Called with tutor id when a tutor name link is clicked. */
    onOpenTutor: PropTypes.func,
    /** Called with tutor id when row Remind is clicked. */
    onRemind: PropTypes.func,
    /** Called when Try again is clicked in the error state. */
    onRetry: PropTypes.func,
    /** Called when Reset filters is clicked. */
    onResetFilters: PropTypes.func,
    /** Called when header "..." is clicked. */
    onMore: PropTypes.func,
    /** Called when header Add tutors is clicked. */
    onAddTutors: PropTypes.func,
    /** Called when sidebar Inbox bell is clicked. */
    onInbox: PropTypes.func,
};

export default TutorsPage;
