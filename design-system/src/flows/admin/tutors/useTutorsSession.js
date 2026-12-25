import { useEffect, useMemo, useRef, useState } from 'react';
import { useDrillStack, useOpenTabs } from '@/components';

import {
    ALL_FILTERS,
    ATTENDANCE_STRIP_ALL_ATTENDED,
    ATTENDANCE_STRIP_BEN_CARTER,
    ATTENDANCE_STRIP_EXCUSED,
    ATTENDANCE_STRIP_MISSED,
    ATTENDANCE_STRIP_NO_SESSIONS,
    createImportedTutors,
    DRAWN_TUTOR_RECORDS,
    getAssignedSupervisor,
    MY_TUTORS,
    ONBOARDING_STEPS_TOTAL,
    SUPERVISOR_ACCOUNT,
    toIdSlug,
} from './fixtures.js';

/** The same strip with `count` of its missed weeks unexcused, the latest ones, and the rest excused. */
const withUnexcused = (strip, count) => {
    const isMissed = (week) => week === 'excused' || week === 'unexcused';
    let excused = strip.weeks.filter(isMissed).length - count;
    return { ...strip, weeks: strip.weeks.map((week) => (isMissed(week) ? (excused-- > 0 ? 'excused' : 'unexcused') : week)) };
};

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

    const unexcusedCount = tutorItem.unexcused ?? 0;
    let attendance = ATTENDANCE_STRIP_ALL_ATTENDED;
    if (tutorItem.attendance && typeof tutorItem.attendance === 'object') {
        attendance = tutorItem.attendance;
    } else if (tutorItem.attendance === null || tutorItem.attendance === undefined) {
        attendance = ATTENDANCE_STRIP_NO_SESSIONS;
    } else if (tutorItem.attendance <= 70) {
        attendance = withUnexcused(ATTENDANCE_STRIP_BEN_CARTER, unexcusedCount);
    } else if (tutorItem.attendance < 100) {
        attendance = withUnexcused(unexcusedCount ? ATTENDANCE_STRIP_MISSED : ATTENDANCE_STRIP_EXCUSED, unexcusedCount);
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
                signedUp: 5,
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

/** `id`, or `id-2`, `id-3`… until one is free. */
const freeId = (id, taken) => {
    if (!taken.has(id)) return id;
    let count = 2;
    while (taken.has(`${id}-${count}`)) count += 1;
    return `${id}-${count}`;
};

export function useTutorsSession({
    tutors = MY_TUTORS,
    records = {},
    account = SUPERVISOR_ACCOUNT,
    initialScreen = 'list',
    initialActiveTutorId = 'ben-carter',
    initialView = 'my-tutors',
    initialRecordTab = 'profile',
    initialProfileStatus = 'view',
    initialRemoveStatus = 'idle',
    initialListStatus = 'ready',
    initialRecordLoadStatus = 'ready',
    saveProfileOutcome = 'success',
    removeOutcome = 'success',
    remindOutcome = 'sent',
    defaultExportModal = false,
    defaultAddTutorsModal = false,
    defaultSelectedRowKeys = [],
    defaultFilters = {},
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
} = {}) {
    const saveAttemptsRef = useRef(0);
    const removeAttemptsRef = useRef(0);
    const singleRemindAttemptsRef = useRef(0);
    const bulkRemindAttemptsRef = useRef(0);
    const recordsCacheRef = useRef({});
    // Removed ids stay taken, so a tutor added again never opens the old record.
    const removedIdsRef = useRef(new Set());

    const initialStack = useMemo(() => {
        if (initialScreen === 'record') {
            return [{ key: 'list' }, { key: 'record', tutorId: initialActiveTutorId, originId: initialActiveTutorId }];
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
        key: 'name',
        order: 'ascending',
    });
    const [page, setPage] = useState(1);
    const [selectedRowKeys, setSelectedRowKeys] = useState(defaultSelectedRowKeys);
    const [listStatus, setListStatus] = useState(initialListStatus);
    const [remindResult, setRemindResult] = useState(null);
    // The tutor just removed, for the list's Flag.
    const [removeResult, setRemoveResult] = useState(null);

    const [recordTab, setRecordTab] = useState(initialRecordTab);
    const [profileStatus, setProfileStatus] = useState(initialProfileStatus);
    const [removeStatus, setRemoveStatus] = useState(initialRemoveStatus);
    const [recordLoadStatus, setRecordLoadStatus] = useState(initialRecordLoadStatus);

    const openTabs = useOpenTabs();
    const tutorTabs = openTabs.byParent['tutors'] || [];
    const openedTutorIds = useMemo(
        () => tutorTabs.map((t) => t.recordId),
        [tutorTabs]
    );

    useEffect(() => {
        if (initialScreen === 'record' && initialActiveTutorId) {
            const alreadyOpen = (openTabs.byParent['tutors'] || []).some((t) => t.recordId === initialActiveTutorId);
            if (!alreadyOpen) {
                const record = getRecord(initialActiveTutorId);
                const name = record?.name || initialActiveTutorId;
                const role = record?.role || 'Tutor';
                openTabs.open('tutors', { id: initialActiveTutorId, title: name, tooltip: `${name}, ${role}` });
            }
        }
    }, [initialScreen, initialActiveTutorId]);

    // A tab outlives a reload, but a tutor added before it does not: close what has no record.
    useEffect(() => {
        if (initialListStatus !== 'ready' || !tutors.length) return;
        (openTabs.byParent['tutors'] || [])
            .filter((tab) => !tutors.some((t) => t.id === tab.recordId) && !records[tab.recordId] && tab.recordId !== initialActiveTutorId)
            .forEach((tab) => openTabs.close(tab.id));
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const handleOpenTutor = (tutorOrId) => {
        let tutorId = typeof tutorOrId === 'string' ? tutorOrId : tutorOrId?.id;
        if (!tutorId && tutorOrId && typeof tutorOrId === 'object') {
            const match = tutorsList.find(
                (t) => t === tutorOrId || (t.firstName === tutorOrId.firstName && t.lastName === tutorOrId.lastName && (!tutorOrId.university || t.university === tutorOrId.university))
            );
            tutorId = match?.id || toIdSlug(`${tutorOrId.firstName} ${tutorOrId.lastName}`);
        }
        setRemindResult(null);
        setRemoveResult(null);
        setRecordTab('profile');
        setProfileStatus('view');
        setRemoveStatus('idle');
        setRecordLoadStatus('ready');
        saveAttemptsRef.current = 0;
        removeAttemptsRef.current = 0;

        if (tutorId) {
            const record = getRecord(tutorId);
            const name = record?.name || (tutorOrId?.name || (tutorOrId?.firstName ? `${tutorOrId.firstName} ${tutorOrId.lastName}` : tutorId));
            const role = record?.role || tutorOrId?.role || 'Tutor';
            openTabs.open('tutors', { id: tutorId, title: name, tooltip: `${name}, ${role}` });
        }

        const fromElement = drillController.stageRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(tutorId))}"]`);
        drillController.drill({ key: 'record', tutorId }, { fromElement, originId: tutorId });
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
                    plusEmail: formValues.plusEmail || t.plusEmail,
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

    const handleConfirmRemove = (tutorId) => {
        if (removeOutcome === 'failure' || removeOutcome === 'failed' || (removeOutcome === 'fail-first' && removeAttemptsRef.current === 0)) {
            removeAttemptsRef.current += 1;
            setRemoveStatus('failed');
            return;
        }

        const removed = getRecord(tutorId);
        setRemoveStatus('idle');
        if (removed) setRemoveResult({ name: removed.name, seats: removed.schedule?.length ?? 0 });
        const tab = openTabs.tabs.find((t) => t.id === tutorId || (t.parentId === 'tutors' && t.recordId === tutorId));
        if (tab) {
            openTabs.close(tab.id);
        }
        removedIdsRef.current.add(tutorId);
        // The record is gone, so there are no edits left to keep.
        setIsRecordDirty(false);
        setProfileStatus('view');
        setTutorsList((prev) => prev.filter((t) => t.id !== tutorId));
        drillController.climb();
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
        return onRemind?.(tutorId);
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
        return onRemindSelected?.(keys);
    };

    const handleDismissRemindResult = () => {
        setRemindResult(null);
    };

    const handleDismissRemoveResult = () => {
        setRemoveResult(null);
    };

    const handleViewChange = (v) => {
        setView(v);
        setPage(1);
        setSelectedRowKeys([]);
        setSort({ key: 'name', order: 'ascending' });
    };

    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        setPage(1);
    };

    const handleSearchChange = (term) => {
        setSearch(term);
        setPage(1);
    };

    // The list reports the column and its order in one object.
    const handleSort = ({ key, sortOrder }) => {
        setSort({ key, order: sortOrder });
    };

    const handleRetryList = () => {
        setListStatus('ready');
    };

    const handleRetryRecord = () => {
        setRecordLoadStatus('ready');
    };

    const takenIds = () => new Set([...tutorsList.map((t) => t.id), ...removedIdsRef.current]);

    const handleAddTutorSuccess = (data) => {
        const id = freeId(data.id || toIdSlug(`${data.firstName} ${data.lastName}`), takenIds());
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

    const handleImportTutorsSuccess = (data) => {
        const count = data?.addedCount ?? 21;
        const imported = data?.tutors || createImportedTutors(count);
        const taken = takenIds();
        const added = imported.map((tutor) => {
            const id = freeId(tutor.id, taken);
            taken.add(id);
            // An address made from the id follows the id, so no two people share one.
            return id === tutor.id ? tutor : { ...tutor, id, plusEmail: tutor.plusEmail === `${tutor.id}@example.edu` ? `${id}@example.edu` : tutor.plusEmail };
        });
        setTutorsList((prev) => [...added, ...prev]);
        onImportTutorsSuccess?.(data);
    };

    const handleSelectionChange = (keys) => {
        setSelectedRowKeys(keys);
    };

    const handlePageChange = (p) => {
        setPage(p);
    };

    const handleResetFilters = () => {
        setFilters({ ...ALL_FILTERS, ...defaultFilters });
        setSearch('');
        setPage(1);
    };

    const [isRecordDirty, setIsRecordDirty] = useState(false);
    const [pendingDiscardAction, setPendingDiscardAction] = useState(null);

    const confirmLeave = (action) => {
        if (isRecordDirty) {
            setPendingDiscardAction(() => action);
        } else {
            action();
        }
    };

    const handleConfirmDiscard = () => {
        const action = pendingDiscardAction;
        setPendingDiscardAction(null);
        setIsRecordDirty(false);
        setProfileStatus('view');
        action?.();
    };

    const handleCancelDiscard = () => {
        setPendingDiscardAction(null);
    };

    const activeRecord = drillController.depth > 0 && drillController.current?.tutorId
        ? getRecord(drillController.current.tutorId)
        : null;
    const activeRecordName = activeRecord?.name || 'this tutor';

    const handleBackToList = () => {
        confirmLeave(() => {
            // Coming back to the list later, from another area too, never says it again.
            setRemoveResult(null);
            if (drillController.depth > 0) {
                drillController.climbTo(0);
                onBackToList?.();
            }
        });
    };

    const handleCloseTab = (tabOrId) => {
        const rawId = typeof tabOrId === 'string' ? tabOrId : (tabOrId?.recordId || tabOrId?.id || drillController.current?.tutorId);
        const id = rawId && rawId.startsWith('tutors:') ? rawId.slice('tutors:'.length) : rawId;
        const closingCurrent = drillController.current?.key === 'record' && (!id || drillController.current?.tutorId === id);
        const closeAction = () => {
            if (id) {
                const tab = openTabs.tabs.find((t) => t.id === rawId || (t.parentId === 'tutors' && t.recordId === id));
                if (tab) {
                    openTabs.close(tab.id);
                }
            }
            if (closingCurrent) {
                setRemoveResult(null);
                if (drillController.depth > 0) {
                    drillController.climbTo(0);
                    onBackToList?.();
                }
            } else if (!id && drillController.depth > 0) {
                setRemoveResult(null);
                drillController.climbTo(0);
                onBackToList?.();
            }
        };
        if (closingCurrent) {
            confirmLeave(closeAction);
        } else {
            closeAction();
        }
    };

    const handleSelectTab = (tabOrId) => {
        const rawId = typeof tabOrId === 'string' ? tabOrId : (tabOrId?.recordId || tabOrId?.id);
        const id = rawId && rawId.startsWith('tutors:') ? rawId.slice('tutors:'.length) : rawId;
        if (!id) return;
        const tab = openTabs.tabs.find((t) => t.id === rawId || (t.parentId === 'tutors' && t.recordId === id));
        if (drillController.current?.key === 'record' && drillController.current?.tutorId === id) {
            if (tab) {
                openTabs.select(tab.id);
            }
            return;
        }
        confirmLeave(() => {
            if (tab) {
                openTabs.select(tab.id);
            }
            setRemindResult(null);
            setRemoveResult(null);
            setRecordTab('profile');
            setProfileStatus('view');
            setRemoveStatus('idle');
            setRecordLoadStatus('ready');
            saveAttemptsRef.current = 0;
            removeAttemptsRef.current = 0;
            if (drillController.depth > 0) {
                drillController.climbTo(0);
                drillController.drill({ key: 'record', tutorId: id, originId: id });
            } else {
                drillController.drill({ key: 'record', tutorId: id, originId: id });
            }
        });
    };

    const resetSession = () => {
        setTutorsList(tutors);
        setRecordsMap({ ...records });
        recordsCacheRef.current = {};
        removedIdsRef.current = new Set();
        singleRemindAttemptsRef.current = 0;
        bulkRemindAttemptsRef.current = 0;
        saveAttemptsRef.current = 0;
        removeAttemptsRef.current = 0;
        openTabs.closeAll('tutors');
        setSearch(defaultSearch);
        setView(initialView);
        setFilters({ ...ALL_FILTERS, ...defaultFilters });
        setSort({ key: 'name', order: 'ascending' });
        setSelectedRowKeys(defaultSelectedRowKeys);
        setPage(1);
        setListStatus(initialListStatus);
        setRemindResult(null);
        setRemoveResult(null);
        setRecordTab(initialRecordTab);
        setProfileStatus(initialProfileStatus);
        setRemoveStatus(initialRemoveStatus);
        setRecordLoadStatus(initialRecordLoadStatus);
        if (drillController.depth > 0) {
            drillController.climbTo(0);
        }
    };

    const sidebarTabs = useMemo(() => {
        const tutorTabs = openTabs.byParent['tutors'] || [];
        if (!tutorTabs.length) return undefined;
        return {
            tutors: tutorTabs.map((tab) => {
                // A saved name shows on the tab at once; until then it keeps the name it opened with.
                const saved = recordsMap[tab.recordId];
                return {
                    id: tab.recordId || tab.id,
                    label: saved?.name || tab.title,
                    tooltip: saved?.name ? `${saved.name}, ${saved.role || 'Tutor'}` : tab.tooltip,
                };
            }),
        };
    }, [openTabs.byParent, recordsMap]);

    const sidebarActiveId = drillController.depth > 0 && drillController.current?.tutorId
        ? drillController.current.tutorId
        : 'tutors';

    return {
        drillController,
        tutorsList,
        setTutorsList,
        recordsMap,
        getRecord,
        view,
        setView,
        handleViewChange,
        filters,
        setFilters,
        handleFilterChange,
        handleResetFilters,
        search,
        setSearch,
        handleSearchChange,
        sort,
        setSort,
        handleSort,
        page,
        setPage,
        handlePageChange,
        selectedRowKeys,
        setSelectedRowKeys,
        handleSelectionChange,
        listStatus,
        setListStatus,
        handleRetryList,
        remindResult,
        setRemindResult,
        handleRemind,
        handleRemindSelected,
        handleDismissRemindResult,
        removeResult,
        handleDismissRemoveResult,
        recordTab,
        setRecordTab,
        profileStatus,
        setProfileStatus,
        handleEditProfile,
        handleSaveProfile,
        handleCancelEdit,
        removeStatus,
        setRemoveStatus,
        handleRemove,
        handleConfirmRemove,
        handleKeepTutor,
        recordLoadStatus,
        setRecordLoadStatus,
        handleRetryRecord,
        handleAddTutorSuccess,
        handleImportTutorsSuccess,
        handleOpenTutor,
        openedTutorIds,
        sidebarTabs,
        sidebarActiveId,
        handleCloseTab,
        handleSelectTab,
        handleBackToList,
        resetSession,
        isRecordDirty,
        setIsRecordDirty,
        confirmLeave,
        pendingDiscardAction,
        handleConfirmDiscard,
        handleCancelDiscard,
        activeRecordName,
    };
}

export default useTutorsSession;
