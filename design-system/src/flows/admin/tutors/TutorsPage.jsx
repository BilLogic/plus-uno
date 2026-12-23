import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    ButtonItem,
    DropdownMenu,
    DynamicTable,
    EmptyState,
    FilterButton,
    FlagGroup,
    FooterActions,
    Icon,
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
    Illustration,
    Frame,
    Modal,
    Page,
    Section,
    sortRows,
    Table,
} from '@/components';
import { FrameOverlayHost, OverFrame } from '../../shared/FrameOverlay.jsx';
import AddTutorsModal from './AddTutorsModal.jsx';
import { useFlagHome } from './useFlagHome.js';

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
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators', 'Notifications', 'Common actions'];

/** Rows on one page of the table. */
const ROWS_PER_PAGE = 25;

/** The sort a view starts with, until a column head is pressed. The others keep the roster's own order. */
const VIEW_SORT = { 'all-tutors': { key: 'name', order: 'ascending' } };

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

/** Attendance marking: plain at 90% and up, warning from 61% to 89%, danger at 60% and below. */
export const attendanceAppearance = (attendance) => {
    if (attendance >= 90) return null;
    if (attendance > 60) return 'warning';
    return 'danger';
};

const renderAttendance = (attendance) => {
    if (attendance === null || attendance === undefined) {
        return <span style={{ color: 'var(--ds-text-subtle)' }}>None yet</span>;
    }
    const appearance = attendanceAppearance(attendance);
    if (!appearance) {
        return <span>{`${attendance}%`}</span>;
    }
    return <StatusTag appearance={appearance}>{`${attendance}%`}</StatusTag>;
};

const normalizeViewKey = (view) => {
    if (view === 'all-tutors' || view === 'All tutors') return 'all-tutors';
    if (view === 'onboarding' || view === 'Onboarding') return 'onboarding';
    return 'my-tutors';
};

/**
 * Sentences for the Export modal. The two board strings (My tutors no filters,
 * and selected tutors) are drawn on the boards; the wording for states with
 * filters on, search active, or a single tutor are not drawn on any board.
 */
export const getExportModalContent = (mode, count, viewLabel, filters = {}, search = '') => {
    const tutorNoun = count === 1 ? 'tutor' : 'tutors';
    if (mode === 'selected') {
        return {
            firstSentence: `A CSV file of the ${count} ${tutorNoun} you selected.`,
            secondSentence: `With the columns of this view: ${viewLabel}.`,
        };
    }

    const active = [];
    if (search && search.trim()) {
        active.push(`“${search.trim()}”`);
    }
    if (filters.status && filters.status !== 'All') {
        active.push(`Status: ${filters.status}`);
    }
    if (filters.role && filters.role !== 'All') {
        active.push(`Role: ${filters.role}`);
    }
    if (filters.missing && filters.missing !== 'All') {
        active.push(`Missing: ${filters.missing}`);
    }
    if (viewLabel === 'All tutors' && filters.university && filters.university !== 'All') {
        active.push(`University: ${filters.university}`);
    }
    if (filters.nextSession && filters.nextSession !== 'All') {
        active.push(`Next session: ${filters.nextSession}`);
    }

    const filtersDescription = active.length === 0 ? 'no filters on' : active.join(', ');
    return {
        firstSentence: `A CSV file of the ${count} ${tutorNoun} in this list.`,
        secondSentence: `It follows this view and its filters: ${viewLabel}, ${filtersDescription}.`,
    };
};

/** Whether a tutor owes work: something stands under Missing. */
const owesWork = (tutor) => Boolean(tutor.missing) && tutor.missing !== '—';

/** What happens to a removed tutor's weekly seats, for the Flag; nothing to say when they had none. */
const seatsLine = (seats) => {
    if (!seats) return undefined;
    return seats === 1 ? '1 weekly seat goes to a fill-in.' : `${seats} weekly seats go to fill-ins.`;
};

/** The same results with the ones that just arrived ahead of the ones already there. */
const useNewestFirst = (results) => {
    const [seen, setSeen] = useState([]);
    const ordered = [...results.filter((result) => !seen.includes(result)), ...seen.filter((result) => results.includes(result))];
    if (ordered.length !== seen.length || ordered.some((result, index) => result !== seen[index])) setSeen(ordered);
    return ordered;
};

const getRemindFlagDescription = (result, tutorsList) => {
    const { status, tutorIds = [] } = result;
    const isSuccess = status === 'sent';
    const isSingle = tutorIds.length === 1;

    if (isSuccess) {
        if (isSingle) {
            const tutor = tutorsList.find((t) => t.id === tutorIds[0]);
            const tutorName = tutor?.name || tutorIds[0];
            return `To ${tutorName} in Slack`;
        }
        return `To ${tutorIds.length} tutors in Slack`;
    }

    if (isSingle) {
        const tutor = tutorsList.find((t) => t.id === tutorIds[0]);
        const tutorName = tutor?.name || tutorIds[0];
        return `Nothing was sent to ${tutorName}. Check your connection, then choose Remind again.`;
    }
    return `Nothing was sent to the ${tutorIds.length} tutors. Check your connection, then choose Remind again.`;
};

/**
 * Admin › Tutors: a supervisor's roster of tutors. It shows who is active,
 * onboarding or inactive, who has work missing and whom to remind, for the
 * supervisor's own tutors, the ones onboarding, or every tutor in the program.
 */
export const TutorsPageBody = ({
    tutors = [],
    status = 'ready',
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    view: viewProp,
    defaultView = 'my-tutors',
    onViewChange,
    filters: filtersProp,
    defaultFilters,
    onFilterChange,
    search: searchProp,
    defaultSearch = '',
    onSearchChange,
    sortKey: sortKeyProp,
    sortOrder: sortOrderProp,
    defaultSortKey,
    defaultSortOrder,
    onSort,
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    selectedRowKeys: selectedRowKeysProp,
    defaultSelectedRowKeys = [],
    onSelectionChange,
    onOpenTutor,
    onRemind,
    onRemindSelected,
    remindResult = null,
    onDismissRemindResult,
    removeResult = null,
    onDismissRemoveResult,
    defaultExportModal,
    onExport,
    onRetry,
    onResetFilters,
    onAddTutors,
    onInbox = () => {},
    defaultAddTutorsModal,
    addResult: addResultProp,
    onAddTutorsSuccess,
    onImportTutorsSuccess,
    onDismissAddResult,
    onDownloadSkippedRows,
    onDownloadTemplate,
}) => {
    const listboxId = useId();
    const openerRef = useRef(null);
    const moreButtonRef = useRef(null);
    const addTutorsButtonRef = useRef(null);
    const tableRef = useRef(null);

    // Add tutors modal state
    const [addTutorsModal, setAddTutorsModal] = useState({
        open: defaultAddTutorsModal?.open ?? false,
        defaultActiveTab: defaultAddTutorsModal?.defaultActiveTab ?? defaultAddTutorsModal?.initialTab ?? 'individual',
        defaultStep: defaultAddTutorsModal?.defaultStep ?? defaultAddTutorsModal?.step ?? 'upload',
        defaultFailed: defaultAddTutorsModal?.defaultFailed ?? defaultAddTutorsModal?.failed ?? false,
        defaultTried: defaultAddTutorsModal?.defaultTried ?? defaultAddTutorsModal?.tried ?? false,
        initialValues: defaultAddTutorsModal?.initialValues ?? null,
    });
    const isAddTutorsOpen = addTutorsModal.open;

    const [internalAddResult, setInternalAddResult] = useState(null);
    const addResult = addResultProp !== undefined ? addResultProp : internalAddResult;

    const results = useNewestFirst([
        addResult?.status && addResult,
        remindResult?.status && remindResult,
        removeResult,
    ].filter(Boolean));
    const flagFor = (result) => {
        if (result === removeResult) {
            return {
                id: 'tutors-remove-flag',
                icon: <Icon name="circle-check" color="success" />,
                title: `Removed ${removeResult.name}`,
                description: seatsLine(removeResult.seats),
                onDismiss: (_id, details) => onDismissRemoveResult?.(details),
            };
        }
        if (result === remindResult) {
            const isSent = remindResult.status === 'sent';
            return {
                id: 'tutors-remind-flag',
                icon: isSent ? <Icon name="circle-check" color="success" /> : <Icon name="triangle-exclamation" color="danger" />,
                title: isSent ? 'Reminder sent' : 'Reminder didn’t send',
                description: getRemindFlagDescription(remindResult, tutors),
                // A failure stays until it is dismissed; good news closes itself.
                autohide: isSent,
                onDismiss: (_id, details) => onDismissRemindResult?.(details),
            };
        }
        return {
            id: 'tutors-add-flag',
            icon: <Icon name="circle-check" color="success" />,
            title: addResult.title,
            description: addResult.body,
            autohide: false,
            actions: addResult.type === 'multiple' && (addResult.skippedCount ?? 0) > 0
                ? [{ text: 'Download skipped rows', onClick: () => { onDownloadSkippedRows?.(); } }]
                : undefined,
            onDismiss: () => {
                setInternalAddResult(null);
                onDismissAddResult?.();
            },
        };
    };
    // What Add tutors raises while it is open. Newer than the page's own, and gone when it closes.
    const [addTutorsFlags, setAddTutorsFlags] = useState([]);
    const handleAddTutorsFlag = (flag) => setAddTutorsFlags((prev) => [
        { ...flag, onDismiss: (id) => setAddTutorsFlags((now) => now.filter((other) => other.id !== id)) },
        ...prev,
    ]);
    const { home: flagHome, isInPopUp: areFlagsInPopUp, pageSlot, popUpSlot } = useFlagHome();

    const handleOpenAddTutors = () => {
        onAddTutors?.();
        setAddTutorsModal((prev) => ({ ...prev, open: true }));
    };

    const handleCloseAddTutors = () => {
        setAddTutorsFlags([]);
        setAddTutorsModal((prev) => ({ ...prev, open: false }));
    };

    const handleAddTutorSuccess = (data) => {
        setInternalAddResult({
            type: 'single',
            status: 'success',
            title: `Added ${data.firstName} ${data.lastName}`,
            body: 'Invite sent to set a password.',
        });
        onAddTutorsSuccess?.(data);
        handleCloseAddTutors();
    };

    const handleImportTutorsSuccess = (data) => {
        const skippedCount = data.skippedCount ?? 0;
        const addedCount = data.addedCount ?? 0;
        const skippedText = `${skippedCount} ${skippedCount === 1 ? 'row' : 'rows'} skipped`;
        setInternalAddResult({
            type: 'multiple',
            status: 'success',
            title: `${addedCount} tutors added, ${skippedText}`,
            body: `Download the ${skippedCount} skipped ${skippedCount === 1 ? 'row' : 'rows'} to fix and import ${skippedCount === 1 ? 'it' : 'them'} again.`,
            addedCount,
            skippedCount,
        });
        onImportTutorsSuccess?.(data);
        handleCloseAddTutors();
    };

    const wasAddTutorsModalOpen = useRef(isAddTutorsOpen);
    useEffect(() => {
        if (wasAddTutorsModalOpen.current && !isAddTutorsOpen) {
            requestAnimationFrame(() => addTutorsButtonRef.current?.focus());
        }
        wasAddTutorsModalOpen.current = isAddTutorsOpen;
    }, [isAddTutorsOpen]);

    // View state
    const isViewControlled = viewProp !== undefined;
    const [ownView, setOwnView] = useState(defaultView);
    const rawView = isViewControlled ? viewProp : ownView;
    const currentView = normalizeViewKey(rawView);
    const viewLabel = VIEW_OPTIONS.find((opt) => opt.value === currentView)?.label ?? 'My tutors';

    // Filters state
    const isFiltersControlled = filtersProp !== undefined;
    const [ownFilters, setOwnFilters] = useState(() => ({
        ...ALL_FILTERS,
        ...defaultFilters,
    }));
    const filters = isFiltersControlled ? filtersProp : ownFilters;

    // Search state
    const isSearchControlled = searchProp !== undefined;
    const [ownSearch, setOwnSearch] = useState(defaultSearch);
    const search = isSearchControlled ? searchProp : ownSearch;

    // Sort state
    const isSortKeyControlled = sortKeyProp !== undefined;
    const isSortOrderControlled = sortOrderProp !== undefined;
    const [ownSortKey, setOwnSortKey] = useState(defaultSortKey);
    const [ownSortOrder, setOwnSortOrder] = useState(defaultSortOrder);
    const currentSortKey = isSortKeyControlled ? sortKeyProp : ownSortKey;
    const currentSortOrder = isSortOrderControlled ? sortOrderProp : ownSortOrder;

    // Pagination state
    const isPageControlled = pageProp !== undefined;
    const [ownPage, setOwnPage] = useState(defaultPage);
    const currentPage = isPageControlled ? pageProp : ownPage;

    // Selection state
    const isSelectionControlled = selectedRowKeysProp !== undefined;
    const [ownSelectedRowKeys, setOwnSelectedRowKeys] = useState(defaultSelectedRowKeys ?? []);
    const heldRowKeys = isSelectionControlled ? selectedRowKeysProp : ownSelectedRowKeys;

    const handleSelectionChange = (nextKeys) => {
        if (!isSelectionControlled) {
            setOwnSelectedRowKeys(nextKeys);
        }
        onSelectionChange?.(nextKeys);
    };

    // Export modal state
    const initialModalOpen = defaultExportModal?.open ?? false;
    const initialModalMode = defaultExportModal?.mode ?? (defaultSelectedRowKeys?.length > 0 ? 'selected' : 'list');

    const [isExportModalOpen, setIsExportModalOpen] = useState(initialModalOpen);
    const [exportModalMode, setExportModalMode] = useState(initialModalMode);

    const getBulkExportButton = () => {
        const buttons = tableRef.current?.querySelectorAll('.plus-table-bulk-actions button');
        if (!buttons) return null;
        return Array.from(buttons).find((b) => b.textContent.trim() === 'Export') || null;
    };

    const handleOpenExportFromMenu = () => {
        openerRef.current = moreButtonRef.current;
        setIsExportModalOpen(true);
        setExportModalMode('list');
    };

    const handleBulkExport = (event) => {
        openerRef.current = event?.currentTarget || getBulkExportButton() || document.activeElement;
        setIsExportModalOpen(true);
        setExportModalMode('selected');
    };

    const handleCloseExportModal = () => {
        setIsExportModalOpen(false);
    };

    // Focus goes back to the opener once the page behind the Modal is reachable
    // again, so it moves a frame after the close has rendered, not in the handler.
    const wasExportModalOpen = useRef(isExportModalOpen);
    useEffect(() => {
        if (wasExportModalOpen.current && !isExportModalOpen) {
            const opener = openerRef.current?.isConnected ? openerRef.current : getBulkExportButton() ?? moreButtonRef.current;
            requestAnimationFrame(() => opener?.focus());
            openerRef.current = null;
        }
        wasExportModalOpen.current = isExportModalOpen;
    }, [isExportModalOpen]);

    useEffect(() => {
        if (isExportModalOpen) {
            if (!openerRef.current) {
                if (exportModalMode === 'list') {
                    openerRef.current = moreButtonRef.current;
                } else {
                    openerRef.current = getBulkExportButton();
                }
            }
        }
    }, [isExportModalOpen, exportModalMode]);

    const isSelectedMode = exportModalMode === 'selected';

    const handleViewChange = (nextView) => {
        const normalized = normalizeViewKey(nextView);
        if (!isViewControlled) setOwnView(normalized);
        if (!isPageControlled) setOwnPage(1);
        onViewChange?.(normalized);
        onPageChange?.(1);
    };

    const handleFilterChange = (key, value) => {
        const nextFilters = { ...filters, [key]: value };
        if (!isFiltersControlled) setOwnFilters(nextFilters);
        if (!isPageControlled) setOwnPage(1);
        onFilterChange?.(nextFilters);
        onPageChange?.(1);
    };

    const handleSearchChange = (nextSearch) => {
        if (!isSearchControlled) setOwnSearch(nextSearch);
        if (!isPageControlled) setOwnPage(1);
        onSearchChange?.(nextSearch);
        onPageChange?.(1);
    };

    const handleResetFilters = () => {
        if (!isFiltersControlled) setOwnFilters(ALL_FILTERS);
        if (!isSearchControlled) setOwnSearch('');
        if (!isPageControlled) setOwnPage(1);
        onResetFilters?.();
        onFilterChange?.(ALL_FILTERS);
        onSearchChange?.('');
        onPageChange?.(1);
    };

    const handlePageChange = (nextPage) => {
        if (!isPageControlled) setOwnPage(nextPage);
        onPageChange?.(nextPage);
    };

    const handleSort = (sortEvent) => {
        if (!isSortKeyControlled) setOwnSortKey(sortEvent.key);
        if (!isSortOrderControlled) setOwnSortOrder(sortEvent.sortOrder);
        onSort?.(sortEvent);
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
                    if (!owesWork(tutor)) return false;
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

    // Table head columns. Each holds the width its values need, and no header
    // wraps: a long name draws a short label (the full name stays in its
    // Tooltip), and Next session shows whole; the tutor takes the rest.
    const head = useMemo(() => ({
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true, minWidth: 'calc(var(--width-500) * 1.9)' },
            { key: 'status', content: 'Status', isSortable: true, width: 'calc(var(--width-500) * 1.2)' },
            { key: 'role', content: 'Role', isSortable: true, width: 'var(--width-500)' },
            { key: 'missing', content: 'Missing', isSortable: true, width: 'calc(var(--width-500) * 1.25)' },
            { key: 'unexcused', content: 'Unexcused this term', shortLabel: 'Unexcused', isSortable: true, width: 'calc(var(--width-500) * 1.45)' },
            {
                key: isOnboardingView ? 'onboardingSteps' : 'attendance',
                content: isOnboardingView ? 'Onboarding steps' : 'Attendance',
                isSortable: true,
                width: isOnboardingView ? 'calc(var(--width-500) * 2.1)' : 'calc(var(--width-500) * 1.55)',
            },
            { key: 'nextSession', content: 'Next session', isSortable: true, width: isOnboardingView ? 'calc(var(--width-500) * 1.8)' : 'calc(var(--width-500) * 2.4)' },
            { key: 'actions', content: 'Action', isLabelHidden: true, isSortable: false, width: 'calc(var(--width-500) * 1.1)' },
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
            const hasMissingItems = owesWork(tutor);

            return {
                key: tutor.id,
                cells: [
                    {
                        key: `${tutor.surname}, ${tutor.name}`,
                        content: (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                <Avatar initials={tutor.initials} size={24} />
                                <Button
                                    appearance="link"
                                    data-drill-row={tutor.id}
                                    text={tutor.name}
                                    onClick={() => onOpenTutor?.(tutor.id)}
                                />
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
                        // A reflection and a recording owed together take two lines, rather than cut the second.
                        overflow: 'wrap',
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
                                    <div
                                        role="group"
                                        aria-label={`${ONBOARDING_STEPS_TOTAL - tutor.onboardingSteps} steps left before sign-up`}
                                        style={{ inlineSize: 'var(--width-1000)' }}
                                    >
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
                            <Button
                                appearance="subtle"
                                spacing="compact"
                                onClick={() => onRemind?.(tutor.id)}
                                data-agent-confirm={`Sends ${tutor.name} a reminder\nAsks in Slack for what’s missing: ${tutor.missing}`}
                            >
                                Remind{' '}
                                <VisuallyHidden>{tutor.name}</VisuallyHidden>
                            </Button>
                        ) : null,
                    },
                ],
            };
        });
    }, [filteredTutors, status, isOnboardingView, onOpenTutor, onRemind]);

    // Only rows on show count as selected: a search, a filter, a sort or another page never reminds a tutor out of sight.
    // The order is the table's own: the sort held here, or the one its view starts with.
    const sorted = sortRows(head, rows, currentSortKey ?? VIEW_SORT[currentView]?.key, currentSortOrder ?? VIEW_SORT[currentView]?.order);
    const pageOnShow = Math.min(Math.max(1, currentPage ?? 1), Math.max(1, Math.ceil(sorted.length / ROWS_PER_PAGE)));
    const inViewKeys = sorted.slice((pageOnShow - 1) * ROWS_PER_PAGE, pageOnShow * ROWS_PER_PAGE).map((row) => row.key);
    const selectedRowKeys = heldRowKeys.filter((id) => inViewKeys.includes(id));

    // Whenever those rows change, the selection is cut to them, so a hidden or removed tutor never comes back selected.
    const inViewKey = inViewKeys.join(' ');
    useEffect(() => {
        if (status === 'ready' && selectedRowKeys.length < heldRowKeys.length) handleSelectionChange(selectedRowKeys);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only the rows on show changing cuts it
    }, [inViewKey, status]);

    // Remind counts and messages only the selected tutors who owe work, and leaves the bar when none does.
    const owingIds = new Set(tutors.filter(owesWork).map((tutor) => tutor.id));
    const remindIds = selectedRowKeys.filter((id) => owingIds.has(id));

    const bulkActions = [
        ...(remindIds.length > 0 ? [{
            label: `Remind, ${remindIds.length}`,
            onClick: () => onRemindSelected?.(remindIds),
            'data-agent-confirm': `Sends a reminder to ${remindIds.length} ${remindIds.length === 1 ? 'tutor' : 'tutors'}\nMessages each one in Slack`,
        }] : []),
        {
            label: 'Export',
            onClick: handleBulkExport,
        },
    ];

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
                    onValueChange={handleViewChange}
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
                    onValueChange={(val) => handleFilterChange('status', val)}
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
                    onValueChange={(val) => handleFilterChange('role', val)}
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
                    onValueChange={(val) => handleFilterChange('missing', val)}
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
                    onValueChange={(val) => handleFilterChange('university', val)}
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
                onValueChange={(val) => handleFilterChange('nextSession', val)}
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
            image={<Illustration scene="no-matches" size={160} />}
            header={currentView === 'all-tutors' ? 'No match in All tutors' : 'No match in My tutors'}
            description={searchMissDescription}
            primaryAction={<Button appearance="default" text="Reset filters" onClick={handleResetFilters} />}
        />
    );

    const errorView = (
        <EmptyState
            spacing="compact"
            image={<Illustration scene="couldnt-load" size={160} />}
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

    const exportCount = isSelectedMode ? selectedRowKeys.length : filteredTutors.length;
    const exportContent = useMemo(() => {
        return getExportModalContent(
            exportModalMode,
            exportCount,
            viewLabel,
            filters,
            search
        );
    }, [exportModalMode, exportCount, viewLabel, filters, search]);

    const handleConfirmExport = () => {
        const tutorIds = isSelectedMode
            ? selectedRowKeys
            : filteredTutors.map((t) => t.id);
        onExport?.({
            tutorIds,
            view: currentView,
            filters,
        });
        handleCloseExportModal();
    };

    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Page title="Tutors">
                        <Section
                            title="Tutor list"
                            isLoading={status === 'loading'}
                            actions={(
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                    <DropdownMenu
                                        trigger={(
                                            <IconButton
                                                ref={moreButtonRef}
                                                icon="ellipsis"
                                                label="More actions"
                                                appearance="default"
                                            />
                                        )}
                                        placement="bottom-end"
                                    >
                                        <ButtonItem onClick={handleOpenExportFromMenu}>Export this list</ButtonItem>
                                    </DropdownMenu>
                                    <Button
                                        ref={addTutorsButtonRef}
                                        appearance="primary"
                                        iconBefore="user-plus"
                                        text="Add tutors"
                                        onClick={handleOpenAddTutors}
                                    />
                                </div>
                            )}
                            search={toolbarRow}
                            hasNoMatches={filteredTutors.length === 0}
                        >
                            <div ref={tableRef}>
                                <Table>
                                    <DynamicTable
                                        key={currentView}
                                        head={head}
                                        rows={rows}
                                        label="Tutor list"
                                        isSelectable={status === 'ready'}
                                        selectedRowKeys={selectedRowKeys}
                                        onSelectionChange={handleSelectionChange}
                                        bulkActions={bulkActions}
                                        rowsPerPage={status === 'loading' ? undefined : ROWS_PER_PAGE}
                                        page={currentPage}
                                        onPageChange={handlePageChange}
                                        sortKey={currentSortKey}
                                        sortOrder={currentSortOrder}
                                        defaultSortKey={VIEW_SORT[currentView]?.key}
                                        defaultSortOrder={VIEW_SORT[currentView]?.order}
                                        onSort={handleSort}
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
                            </div>
                            {isOnboardingView && status === 'ready' && filteredTutors.length > 0 && (
                                <p className="body-sm" style={{ margin: 0, marginTop: 'var(--stack-sm)', color: 'var(--ds-text-subtle)' }}>
                                    {`Sign-up opens at ${ONBOARDING_STEPS_TOTAL} of ${ONBOARDING_STEPS_TOTAL}: 10 modules and 5 lessons.`}
                                </p>
                            )}
                        </Section>
                    </Page>
            </div>
            {/* One stack, in the page's corner, or in Add tutors while it is open: held to the screen there, so the pop-up doesn't cut it off. */}
            <OverFrame><div ref={pageSlot} /></OverFrame>
            {createPortal(
                <FlagGroup
                    position="top-end"
                    containerPosition={areFlagsInPopUp ? 'fixed' : 'absolute'}
                    flags={[...addTutorsFlags, ...results.map(flagFor)]}
                />,
                flagHome,
            )}
            {isExportModalOpen && (
                <OverFrame>
                    <Modal
                        open
                        inline
                        width="6-col"
                        title="Export tutors"
                        onOpenChange={(open) => !open && handleCloseExportModal()}
                        footer={(
                            <FooterActions>
                                <Button text="Not now" onClick={handleCloseExportModal} />
                                <Button data-autofocus text="Export" appearance="primary" onClick={handleConfirmExport} />
                            </FooterActions>
                        )}
                    >
                        <p style={{ margin: 0, marginBottom: 'var(--stack-sm)' }}>
                            {exportContent.firstSentence}
                        </p>
                        <p style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                            {exportContent.secondSentence}
                        </p>
                    </Modal>
                </OverFrame>
            )}
            {isAddTutorsOpen && (
                <OverFrame>
                    <AddTutorsModal
                        show
                        inline
                        onClose={handleCloseAddTutors}
                        defaultActiveTab={addTutorsModal.defaultActiveTab}
                        defaultStep={addTutorsModal.defaultStep}
                        defaultFailed={addTutorsModal.defaultFailed}
                        defaultTried={addTutorsModal.defaultTried}
                        initialValues={addTutorsModal.initialValues}
                        onSuccess={handleAddTutorSuccess}
                        onImport={handleImportTutorsSuccess}
                        onOpenTutor={onOpenTutor}
                        onDownloadTemplate={onDownloadTemplate}
                        onFlag={handleAddTutorsFlag}
                        flagSlot={popUpSlot}
                    />
                </OverFrame>
            )}
        </div>
    );
};

TutorsPageBody.propTypes = {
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
    /** Controlled active filters. */
    filters: PropTypes.object,
    /** Uncontrolled default filters. */
    defaultFilters: PropTypes.object,
    /** Called when filters change. */
    onFilterChange: PropTypes.func,
    /** Controlled search query. */
    search: PropTypes.string,
    /** Uncontrolled default search query. */
    defaultSearch: PropTypes.string,
    /** Called when search query changes. */
    onSearchChange: PropTypes.func,
    /** Controlled sort key. */
    sortKey: PropTypes.string,
    /** Controlled sort order. */
    sortOrder: PropTypes.oneOf(['ascending', 'descending', 'none']),
    /** Uncontrolled default sort key. */
    defaultSortKey: PropTypes.string,
    /** Uncontrolled default sort order. */
    defaultSortOrder: PropTypes.oneOf(['ascending', 'descending', 'none']),
    /** Called when a sort header is clicked. */
    onSort: PropTypes.func,
    /** Controlled current page. */
    page: PropTypes.number,
    /** Uncontrolled default page. */
    defaultPage: PropTypes.number,
    /** Called when page changes. */
    onPageChange: PropTypes.func,
    /** Controlled selected row keys. */
    selectedRowKeys: PropTypes.arrayOf(PropTypes.string),
    /** Called when row selection changes. */
    onSelectionChange: PropTypes.func,
    /** Default selected row keys when uncontrolled. */
    defaultSelectedRowKeys: PropTypes.arrayOf(PropTypes.string),
    /** Called with tutor id when a tutor name link is clicked. */
    onOpenTutor: PropTypes.func,
    /** Called with tutor id when row Remind is clicked. */
    onRemind: PropTypes.func,
    /** Called with the ids of the selected tutors who owe work when bulk Remind is clicked. */
    onRemindSelected: PropTypes.func,
    /** Result of remind operation: { status: 'sent' | 'failed', tutorIds: string[] }. */
    remindResult: PropTypes.shape({
        status: PropTypes.oneOf(['sent', 'failed']).isRequired,
        tutorIds: PropTypes.arrayOf(PropTypes.string).isRequired,
    }),
    /** Called when the remind result Flag is dismissed. */
    onDismissRemindResult: PropTypes.func,
    /** The tutor just removed, for its Flag: their name, and how many weekly seats go to fill-ins. */
    removeResult: PropTypes.shape({
        name: PropTypes.string.isRequired,
        seats: PropTypes.number,
    }),
    /** Called when the removed tutor's Flag is dismissed or its time ends. */
    onDismissRemoveResult: PropTypes.func,
    /** Default Export modal state: { open: bool, mode: 'list' | 'selected' }. */
    defaultExportModal: PropTypes.shape({
        open: PropTypes.bool,
        mode: PropTypes.oneOf(['list', 'selected']),
    }),
    /** Called when Export is confirmed in the modal with { tutorIds, view, filters }. */
    onExport: PropTypes.func,
    /** Called when Try again is clicked in the error state. */
    onRetry: PropTypes.func,
    /** Called when Reset filters is clicked. */
    onResetFilters: PropTypes.func,
    /** Called when header Add tutors is clicked. */
    onAddTutors: PropTypes.func,
    /** Called when sidebar Inbox bell is clicked. */
    onInbox: PropTypes.func,
    /** Default Add tutors modal state: { open: bool, initialTab, step, failed, tried, initialValues }. */
    defaultAddTutorsModal: PropTypes.shape({
        open: PropTypes.bool,
        initialTab: PropTypes.oneOf(['individual', 'multiple']),
        step: PropTypes.oneOf(['upload', 'parsing', 'rows']),
        failed: PropTypes.bool,
        tried: PropTypes.bool,
        initialValues: PropTypes.shape({
            firstName: PropTypes.string,
            lastName: PropTypes.string,
            university: PropTypes.string,
            email: PropTypes.string,
        }),
    }),
    /** Result of adding tutors: { status: string, type: 'single' | 'multiple', title: string, body: string, addedCount?: number, skippedCount?: number }. */
    addResult: PropTypes.shape({
        status: PropTypes.string,
        type: PropTypes.oneOf(['single', 'multiple']),
        title: PropTypes.string,
        body: PropTypes.string,
        addedCount: PropTypes.number,
        skippedCount: PropTypes.number,
    }),
    /** Called when an individual tutor is added successfully. */
    onAddTutorsSuccess: PropTypes.func,
    /** Called when tutors are imported from CSV. */
    onImportTutorsSuccess: PropTypes.func,
    /** Called when the add result Flag is dismissed. */
    onDismissAddResult: PropTypes.func,
    /** Called when "Download skipped rows" is clicked on the Done Flag. */
    onDownloadSkippedRows: PropTypes.func,
    /** Called when "Download template" is clicked in the Add tutors modal. */
    onDownloadTemplate: PropTypes.func,
};

const TutorsPage = ({ onInbox = () => {}, ...props }) => (
    <FrameOverlayHost>
        <Frame
            sidebar={(
                <Sidebar
                    storageKey={null}
                    groups={SUPERVISOR_SIDEBAR_GROUPS}
                    activeId="tutors"
                    account={props.account ?? SUPERVISOR_ACCOUNT}
                    inboxCount={props.inboxCount ?? INBOX_COUNT}
                    onInbox={onInbox}
                />
            )}
        >
            <TutorsPageBody onInbox={onInbox} {...props} />
        </Frame>
    </FrameOverlayHost>
);

TutorsPage.propTypes = TutorsPageBody.propTypes;

export default TutorsPage;
