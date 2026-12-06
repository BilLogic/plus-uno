import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { DrillStack, Frame, useDrillStack } from '@/templates';

import { TutorsPageBody } from './TutorsPage.jsx';
import { TutorRecordPageBody } from './TutorRecordPage.jsx';
import {
    ALL_FILTERS,
    ATTENDANCE_STRIP_ALL_ATTENDED,
    ATTENDANCE_STRIP_BEN_CARTER,
    ATTENDANCE_STRIP_EXCUSED,
    ATTENDANCE_STRIP_MISSED,
    ATTENDANCE_STRIP_NO_SESSIONS,
    DRAWN_TUTOR_RECORDS,
    getAssignedSupervisor,
    INBOX_COUNT,
    MY_TUTORS,
    ONBOARDING_STEPS_TOTAL,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_SIDEBAR_GROUPS,
    toIdSlug,
} from './fixtures.js';

export const FLOW_PATTERNS = ['Common actions', 'Navigation'];

export function createRecordForTutor(tutorItem, account = SUPERVISOR_ACCOUNT) {
    if (!tutorItem) return null;

    const name = tutorItem.name || '';
    const firstName = tutorItem.firstName || name.split(' ')[0] || 'Tutor';
    const lastName = tutorItem.lastName || tutorItem.surname || name.split(' ').slice(1).join(' ') || '';
    const preferredName = tutorItem.preferredName || firstName;
    const university = tutorItem.university || 'Carnegie Mellon';
    const supervisor = tutorItem.supervisor
        || getAssignedSupervisor(university, lastName)
        || (account?.name ? `${account.name} · last names A to K` : '');

    let attendance = ATTENDANCE_STRIP_ALL_ATTENDED;
    if (tutorItem.attendance && typeof tutorItem.attendance === 'object') {
        attendance = tutorItem.attendance;
    } else if (tutorItem.attendance === null || tutorItem.attendance === undefined) {
        attendance = ATTENDANCE_STRIP_NO_SESSIONS;
    } else if (tutorItem.attendance <= 70) {
        attendance = ATTENDANCE_STRIP_BEN_CARTER;
    } else if (tutorItem.attendance < 100) {
        attendance = tutorItem.unexcused ? ATTENDANCE_STRIP_MISSED : ATTENDANCE_STRIP_EXCUSED;
    }

    let schedule = tutorItem.schedule || [];
    if (!schedule.length && tutorItem.nextSession && tutorItem.nextSession !== 'None booked') {
        const parts = tutorItem.nextSession.split('·');
        const time = parts[0]?.trim() || '';
        const schoolPart = parts[1]?.trim() || '';
        const location = schoolPart ? (schoolPart.includes('Middle') ? schoolPart : `${schoolPart} Middle`) : 'Roosevelt Middle';
        schedule = [
            {
                id: `sched-${tutorItem.id || '1'}`,
                time,
                location,
                signedUp: 6,
                needed: 5,
            },
        ];
    }

    const recordsSentence = 'Reflections and attendance stay in the record.';
    let removeImpact = recordsSentence;
    if (schedule.length > 0 && tutorItem.nextSession !== 'None booked' && tutorItem.nextSession) {
        const sessionStrings = schedule.map((s) => {
            const schoolName = s.location.split('·')[0].trim().replace(/\s+(Middle|Elementary|High)$/, '');
            return `${s.time} ${schoolName}`.trim();
        });
        const sessionsText = sessionStrings.length === 1 ? sessionStrings[0] : sessionStrings.join(' and ');
        const seatsText = sessionStrings.length === 1 ? 'that seat goes to a fill-in' : 'both seats go to fill-ins';
        removeImpact = `${name} leaves ${sessionsText}; ${seatsText}. ${recordsSentence}`;
    }

    const unexcusedCount = tutorItem.unexcused ?? 0;
    const owesReflection = Boolean(tutorItem.missing && tutorItem.missing.includes('reflection'));

    return {
        id: tutorItem.id || toIdSlug(name),
        name,
        firstName,
        lastName,
        preferredName,
        pronouns: tutorItem.pronouns || 'they/them',
        plusEmail: tutorItem.plusEmail || `${toIdSlug(name)}@example.edu`,
        slackEmail: tutorItem.slackEmail || `${toIdSlug(name)}@example.edu`,
        university,
        graduates: tutorItem.graduates || 'Spring 2027',
        languages: tutorItem.languages || 'English',
        year: tutorItem.year || 'Junior',
        status: tutorItem.status || 'Active',
        role: tutorItem.role || 'Tutor',
        supervisor,
        tutoringSince: tutorItem.tutoringSince || 'Sep 14',
        clearances: tutorItem.clearances || 'All on file',
        onboarding: `${tutorItem.onboardingSteps ?? ONBOARDING_STEPS_TOTAL} of ${ONBOARDING_STEPS_TOTAL} (10 modules, 5 lessons)`,
        initials: tutorItem.initials || `${firstName[0] || 'T'}${lastName[0] || 'U'}`.toUpperCase(),
        attendance,
        reflectionsOwed: tutorItem.reflectionsOwed || {
            count: owesReflection ? 1 : 0,
            text: owesReflection ? 'From Tue · 12 of 13 submitted' : 'All submitted',
            href: '#reflections',
        },
        unexcusedThisTerm: tutorItem.unexcusedThisTerm || {
            count: unexcusedCount,
            text: unexcusedCount === 0 ? 'None' : `${unexcusedCount} unexcused`,
            tooltip: `Attendance, last 10 weeks: ${unexcusedCount} unexcused`,
        },
        nextSession: tutorItem.nextSession && tutorItem.nextSession !== 'None booked'
            ? {
                time: tutorItem.nextSession.split('·')[0]?.trim() || '',
                text: tutorItem.nextSession,
            }
            : {
                time: 'None booked',
                text: 'None booked',
            },
        aiCoachReview: tutorItem.aiCoachReview || {
            cadence: 'every two weeks',
            summary: 'November review arrived Nov 16 · next Nov 30.',
        },
        schedule,
        removeImpact: tutorItem.removeImpact || removeImpact,
    };
}

const TutorsFlow = ({
    tutors = MY_TUTORS,
    records = {},
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    initialScreen = 'list',
    initialActiveTutorId = 'ben-carter',
    initialView = 'my-tutors',
    initialRecordTab = 'profile',
    saveProfileOutcome = 'success',
    removeOutcome = 'success',
    remindOutcome = 'sent',
    initialProfileStatus = 'view',
    initialRemoveStatus = 'idle',
    initialListStatus = 'ready',
    initialRecordLoadStatus = 'ready',
    defaultAddTutorsModal,
    defaultExportModal,
    defaultSelectedRowKeys = [],
    defaultFilters,
    defaultSearch = '',
    onOpenTutor,
    onBackToList,
    onRemind,
    onRemindSelected,
    onExport,
    onSaveProfile,
    onRemoveTutor,
    onAddTutorsSuccess,
    onImportTutorsSuccess,
    onInbox = () => {},
}) => {
    const rootRef = useRef(null);
    const saveAttemptsRef = useRef(0);
    const removeAttemptsRef = useRef(0);
    const singleRemindAttemptsRef = useRef(0);
    const bulkRemindAttemptsRef = useRef(0);
    const recordsCacheRef = useRef({});

    const initialStack = useMemo(() => {
        if (initialScreen === 'record') {
            return [{ key: 'list' }, { key: 'record', tutorId: initialActiveTutorId }];
        }
        return { key: 'list' };
    }, [initialScreen, initialActiveTutorId]);

    const drillController = useDrillStack(initialStack);

    const [tutorsList, setTutorsList] = useState(tutors);
    const prevTutorsPropRef = useRef(tutors);
    useEffect(() => {
        const prev = prevTutorsPropRef.current;
        prevTutorsPropRef.current = tutors;
        const isSame = prev.length === tutors.length &&
            tutors.every((t, i) => t.id === prev[i]?.id && t.status === prev[i]?.status && t.name === prev[i]?.name);
        if (!isSame) {
            setTutorsList(tutors);
        }
    }, [tutors]);

    const [recordsMap, setRecordsMap] = useState(() => ({ ...records }));

    const getRecord = (id) => {
        if (!id) return null;
        if (recordsMap[id]) return recordsMap[id];
        if (recordsCacheRef.current[id]) return recordsCacheRef.current[id];
        const item = tutorsList.find((t) => t.id === id);
        if (!item) return null;
        const drawn = DRAWN_TUTOR_RECORDS[id];
        const built = drawn || createRecordForTutor(item, account);
        recordsCacheRef.current[id] = built;
        return built;
    };

    const [view, setView] = useState(initialView);
    const [filters, setFilters] = useState(() => ({
        ...ALL_FILTERS,
        ...defaultFilters,
    }));
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState({
        key: initialView === 'all-tutors' ? 'name' : undefined,
        order: initialView === 'all-tutors' ? 'ascending' : undefined,
    });
    const [page, setPage] = useState(1);
    const [selectedRowKeys, setSelectedRowKeys] = useState(defaultSelectedRowKeys);
    const [listStatus, setListStatus] = useState(initialListStatus);
    const [remindResult, setRemindResult] = useState(null);

    const [recordTab, setRecordTab] = useState(initialRecordTab);
    const [profileStatus, setProfileStatus] = useState(initialProfileStatus);
    const [removeStatus, setRemoveStatus] = useState(initialRemoveStatus);
    const [recordLoadStatus, setRecordLoadStatus] = useState(initialRecordLoadStatus);

    const prevDepthRef = useRef(drillController.depth);
    useEffect(() => {
        if (drillController.depth > 0 && prevDepthRef.current === 0) {
            const recordH1 = rootRef.current?.querySelector('[data-drill-content] h1') || rootRef.current?.querySelector('h1');
            if (recordH1) {
                recordH1.tabIndex = -1;
                recordH1.focus({ preventScroll: true });
            }
        } else if (drillController.depth === 0 && prevDepthRef.current > 0) {
            requestAnimationFrame(() => {
                if (!document.activeElement || document.activeElement === document.body) {
                    const listH1 = rootRef.current?.querySelector('h1');
                    if (listH1) {
                        listH1.tabIndex = -1;
                        listH1.focus({ preventScroll: true });
                    }
                }
            });
        }
        prevDepthRef.current = drillController.depth;
    }, [drillController.depth]);

    const handleOpenTutor = (tutorOrId, controller) => {
        let tutorId = typeof tutorOrId === 'string' ? tutorOrId : null;
        if (!tutorId && tutorOrId && typeof tutorOrId === 'object') {
            tutorId = tutorOrId.id || toIdSlug(`${tutorOrId.firstName} ${tutorOrId.lastName}`);
        }
        setRemindResult(null);
        setRecordTab('profile');
        setProfileStatus('view');
        setRemoveStatus('idle');
        setRecordLoadStatus('ready');
        saveAttemptsRef.current = 0;
        removeAttemptsRef.current = 0;

        const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(tutorId))}"]`);
        controller.drill(
            { key: 'record', tutorId },
            { fromElement, originId: tutorId },
        );
        onOpenTutor?.(tutorId);
    };

    const handleEditProfile = () => {
        setProfileStatus('editing');
    };

    const handleCancelEdit = () => {
        setProfileStatus('view');
    };

    const handleSaveProfile = (formValues, currentTutorId) => {
        if (saveProfileOutcome === 'failure' || saveProfileOutcome === 'failed' || (saveProfileOutcome === 'fail-first' && saveAttemptsRef.current === 0)) {
            saveAttemptsRef.current += 1;
            setProfileStatus('failed');
            return;
        }

        setProfileStatus('saved');
        const updatedName = `${formValues.firstName} ${formValues.lastName}`.trim();
        setRecordsMap((prev) => {
            const existing = prev[currentTutorId] || getRecord(currentTutorId);
            const updated = {
                ...existing,
                ...formValues,
                name: updatedName || existing?.name,
            };
            recordsCacheRef.current[currentTutorId] = updated;
            return {
                ...prev,
                [currentTutorId]: updated,
            };
        });

        setTutorsList((prev) => prev.map((t) => {
            if (t.id === currentTutorId) {
                return {
                    ...t,
                    name: updatedName || t.name,
                    surname: formValues.lastName || t.surname,
                    university: formValues.university || t.university,
                };
            }
            return t;
        }));

        onSaveProfile?.(formValues);
    };

    const handleRemove = () => {
        setRemoveStatus('confirming');
    };

    const handleKeepTutor = () => {
        setRemoveStatus('idle');
    };

    const handleConfirmRemove = (tutorId, controller) => {
        if (removeOutcome === 'failure' || removeOutcome === 'failed' || (removeOutcome === 'fail-first' && removeAttemptsRef.current === 0)) {
            removeAttemptsRef.current += 1;
            setRemoveStatus('failed');
            return;
        }

        setRemoveStatus('idle');
        setTutorsList((prev) => prev.filter((t) => t.id !== tutorId));
        controller.climb();
        onRemoveTutor?.(tutorId);
    };

    const handleRemind = (tutorId) => {
        let isFailed = remindOutcome === 'failed';
        if (remindOutcome === 'fail-first') {
            isFailed = singleRemindAttemptsRef.current === 0;
            singleRemindAttemptsRef.current += 1;
        }
        setRemindResult({
            status: isFailed ? 'failed' : 'sent',
            tutorIds: [tutorId],
        });
        onRemind?.(tutorId);
    };

    const handleRemindSelected = (keys) => {
        let isFailed = remindOutcome === 'failed';
        if (remindOutcome === 'fail-first') {
            isFailed = bulkRemindAttemptsRef.current === 0;
            bulkRemindAttemptsRef.current += 1;
        }
        setRemindResult({
            status: isFailed ? 'failed' : 'sent',
            tutorIds: keys,
        });
        onRemindSelected?.(keys);
    };

    const handleDismissRemindResult = () => {
        setRemindResult(null);
    };

    const handleAddTutorSuccess = (data) => {
        const id = toIdSlug(`${data.firstName} ${data.lastName}`);
        const newTutor = {
            id,
            name: `${data.firstName} ${data.lastName}`,
            surname: data.lastName,
            firstName: data.firstName,
            lastName: data.lastName,
            preferredName: data.firstName,
            pronouns: 'they/them',
            plusEmail: data.email || `${id}@example.edu`,
            slackEmail: `${data.firstName[0].toLowerCase()}${data.lastName.toLowerCase()}@example.edu`,
            graduates: 'Spring 2027',
            languages: 'English',
            year: 'Junior',
            initials: `${data.firstName[0] || 'T'}${data.lastName[0] || 'U'}`.toUpperCase(),
            university: data.university,
            role: 'Tutor',
            status: 'Pending',
            missing: '—',
            unexcused: 0,
            attendance: null,
            onboardingSteps: ONBOARDING_STEPS_TOTAL,
            nextSession: 'None booked',
            tutoringSince: 'Sep 14',
            clearances: 'All on file',
            isMine: !data.supervisor || data.supervisor.includes(account?.name || 'Sam Rivera'),
        };
        setTutorsList((prev) => [newTutor, ...prev]);
        onAddTutorsSuccess?.(data);
    };

    const handleRetryList = () => {
        setListStatus('ready');
    };

    const handleRetryRecord = () => {
        setRecordLoadStatus('ready');
    };

    const isDrilled = drillController.depth > 0;
    const currentTutorId = drillController.current?.tutorId;
    const currentRecord = getRecord(currentTutorId);

    const sidebarTabs = useMemo(() => (isDrilled && currentRecord?.id ? {
        tutors: [
            {
                id: currentRecord.id,
                label: currentRecord.name,
                tooltip: `${currentRecord.name}, ${currentRecord.role || 'Tutor'}`,
            },
        ],
    } : undefined), [isDrilled, currentRecord?.id, currentRecord?.name, currentRecord?.role]);

    const sidebarActiveId = isDrilled && currentRecord?.id ? currentRecord.id : 'tutors';

    return (
        <div ref={rootRef} style={{ inlineSize: '100%', minBlockSize: '100%' }}>
            <Frame
                sidebarDocked
                sidebar={(
                    <Sidebar
                        storageKey={null}
                        groups={SUPERVISOR_SIDEBAR_GROUPS}
                        tabs={sidebarTabs}
                        activeId={sidebarActiveId}
                        account={account}
                        inboxCount={inboxCount}
                        onInbox={onInbox}
                        onCloseTab={() => {
                            if (drillController.depth > 0) {
                                drillController.climb();
                                onBackToList?.();
                            }
                        }}
                    />
                )}
            >
                <DrillStack
                    controller={drillController}
                    renderView={(entry, controller) => {
                        if (entry.key === 'record') {
                            const tutorId = entry.tutorId;
                            const record = getRecord(tutorId);
                            const loadStatus = (!record || recordLoadStatus === 'failed') ? 'failed' : recordLoadStatus;

                            return (
                                <TutorRecordPageBody
                                    tutor={record}
                                    account={account}
                                    inboxCount={inboxCount}
                                    tab={recordTab}
                                    onTabChange={setRecordTab}
                                    profileStatus={profileStatus}
                                    onEditProfile={handleEditProfile}
                                    onSaveProfile={(formValues) => handleSaveProfile(formValues, tutorId)}
                                    onCancelEdit={handleCancelEdit}
                                    removeStatus={removeStatus}
                                    onRemove={handleRemove}
                                    onConfirmRemove={() => handleConfirmRemove(tutorId, controller)}
                                    onKeepTutor={handleKeepTutor}
                                    loadStatus={loadStatus}
                                    onRetry={handleRetryRecord}
                                    onBack={() => {
                                        controller.climb();
                                        onBackToList?.();
                                    }}
                                    onClose={() => {
                                        controller.climb();
                                        onBackToList?.();
                                    }}
                                    onInbox={onInbox}
                                />
                            );
                        }

                        return (
                            <TutorsPageBody
                                tutors={tutorsList}
                                status={listStatus}
                                account={account}
                                inboxCount={inboxCount}
                                view={view}
                                onViewChange={(v) => {
                                    setView(v);
                                    setPage(1);
                                }}
                                filters={filters}
                                onFilterChange={(f) => {
                                    setFilters(f);
                                    setPage(1);
                                }}
                                search={search}
                                onSearchChange={(s) => {
                                    setSearch(s);
                                    setPage(1);
                                }}
                                sortKey={sort.key}
                                sortOrder={sort.order}
                                onSort={(s) => {
                                    setSort({ key: s.key, order: s.sortOrder });
                                }}
                                selectedRowKeys={selectedRowKeys}
                                onSelectionChange={setSelectedRowKeys}
                                page={page}
                                onPageChange={setPage}
                                defaultExportModal={defaultExportModal}
                                defaultAddTutorsModal={defaultAddTutorsModal}
                                remindResult={remindResult}
                                onOpenTutor={(tutorId) => handleOpenTutor(tutorId, controller)}
                                onRemind={handleRemind}
                                onRemindSelected={handleRemindSelected}
                                onDismissRemindResult={handleDismissRemindResult}
                                onExport={onExport}
                                onRetry={handleRetryList}
                                onAddTutorsSuccess={handleAddTutorSuccess}
                                onImportTutorsSuccess={onImportTutorsSuccess}
                                onInbox={onInbox}
                            />
                        );
                    }}
                />
            </Frame>
        </div>
    );
};

TutorsFlow.propTypes = {
    /** The tutor roster. */
    tutors: PropTypes.arrayOf(PropTypes.object),
    /** Map of tutor identifier to detailed record. */
    records: PropTypes.objectOf(PropTypes.object),
    /** The logged in user account. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Unread count for notifications. */
    inboxCount: PropTypes.number,
    /** Screen to show initially ('list' or 'record'). */
    initialScreen: PropTypes.oneOf(['list', 'record']),
    /** Initial tutor id to show when on record screen. */
    initialActiveTutorId: PropTypes.string,
    /** Initial roster view. */
    initialView: PropTypes.oneOf(['my-tutors', 'all-tutors', 'onboarding']),
    /** Initial active tab on tutor record. */
    initialRecordTab: PropTypes.oneOf(['profile', 'status', 'schedule']),
    /** Outcome when saving profile. */
    saveProfileOutcome: PropTypes.oneOf(['success', 'failure', 'fail-first']),
    /** Outcome when removing tutor. */
    removeOutcome: PropTypes.oneOf(['success', 'failure', 'fail-first']),
    /** Outcome when reminding tutors. */
    remindOutcome: PropTypes.oneOf(['sent', 'failed', 'fail-first']),
    /** Initial profile edit status. */
    initialProfileStatus: PropTypes.oneOf(['view', 'editing', 'saving', 'saved', 'failed']),
    /** Initial remove confirmation status. */
    initialRemoveStatus: PropTypes.oneOf(['idle', 'confirming', 'removing', 'failed']),
    /** Initial load status for list. */
    initialListStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Initial load status for record. */
    initialRecordLoadStatus: PropTypes.oneOf(['ready', 'loading', 'failed']),
    /** Default configuration for Add Tutors modal. */
    defaultAddTutorsModal: PropTypes.object,
    /** Default configuration for Export modal. */
    defaultExportModal: PropTypes.object,
    /** Default selected row keys in list. */
    defaultSelectedRowKeys: PropTypes.arrayOf(PropTypes.string),
    /** Default filters. */
    defaultFilters: PropTypes.object,
    /** Default search query. */
    defaultSearch: PropTypes.string,
    /** Callback when a tutor record is opened. */
    onOpenTutor: PropTypes.func,
    /** Callback when returning from record to list. */
    onBackToList: PropTypes.func,
    /** Callback when a single tutor is reminded. */
    onRemind: PropTypes.func,
    /** Callback when selected tutors are reminded. */
    onRemindSelected: PropTypes.func,
    /** Callback when an export is triggered. */
    onExport: PropTypes.func,
    /** Callback when profile changes are saved. */
    onSaveProfile: PropTypes.func,
    /** Callback when a tutor is removed. */
    onRemoveTutor: PropTypes.func,
    /** Callback when a new tutor is added. */
    onAddTutorsSuccess: PropTypes.func,
    /** Callback when multiple tutors are imported. */
    onImportTutorsSuccess: PropTypes.func,
    /** Callback when inbox item is selected. */
    onInbox: PropTypes.func,
};

export default TutorsFlow;
