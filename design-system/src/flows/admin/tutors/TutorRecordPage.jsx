import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Breadcrumb,
    Button,
    ButtonItem,
    DropdownMenu,
    EmptyState,
    Facts,
    Fieldset,
    FlagGroup,
    FooterActions,
    Heading,
    Icon,
    IconButton,
    Illustration,
    Link,
    PageHeader,
    SectionMessage,
    Sidebar,
    Skeleton,
    StatusTag,
    Tabs,
    TextField,
    Card,
    Frame,
    Modal,
    Page,
    Section,
    SlideViews,
    useBlockedSubmit,
    Select,
    PanelOverlay,
} from '@/components';
import ReportPanel from '../../shared/ReportPanel.jsx';
import MissedPanel from '../../shared/MissedPanel.jsx';
import { useMissedDecisions } from '../../shared/useMissedDecisions.jsx';
import { BESIDE_PANEL } from '../sessions/ApprovalsTable.jsx';
import { MissedTag } from '../../shared/MissedFacts.jsx';
import { useWindowNarrow } from '@/lib/pageWidth';

import { FrameOverlayHost, OverFrame } from '../../shared/FrameOverlay.jsx';
import AttendanceStrip from './AttendanceStrip.jsx';
import {
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_SIDEBAR_GROUPS,
    UNIVERSITY_SELECT_OPTIONS,
} from './fixtures.js';

const isValidEmail = (email) => {
    if (!email) return false;
    const trimmed = email.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
};

const getValidationErrors = (values, tutor, takenEmails = []) => {
    const errors = {};
    if (!values.firstName?.trim()) {
        errors.firstName = 'Enter a first name';
    }
    if (!values.lastName?.trim()) {
        errors.lastName = 'Enter a last name';
    }

    const plusTrimmed = values.plusEmail?.trim() ?? '';
    if (!plusTrimmed) {
        errors.plusEmail = 'Enter an email';
    } else if (!isValidEmail(plusTrimmed)) {
        errors.plusEmail = 'Add the domain, like @example.edu';
    } else {
        const isOwn = Boolean(
            tutor?.plusEmail && plusTrimmed.toLowerCase() === tutor.plusEmail.trim().toLowerCase()
        );
        const isTaken = !isOwn && takenEmails.some(
            (e) => e && e.trim().toLowerCase() === plusTrimmed.toLowerCase()
        );
        if (isTaken) {
            errors.plusEmail = 'Use a different email';
        }
    }

    const slackTrimmed = values.slackEmail?.trim() ?? '';
    if (slackTrimmed && !isValidEmail(slackTrimmed)) {
        errors.slackEmail = 'Add the domain, like @example.edu';
    }

    return errors;
};

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Notifications', 'Common actions', 'Navigation', 'Loading', 'Errors'];

export const RECORD_TABS = ['profile', 'status', 'schedule'];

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

const getInitialFormValues = (tutor) => {
    if (!tutor) return {};
    return {
        firstName: tutor.firstName ?? '',
        lastName: tutor.lastName ?? '',
        preferredName: tutor.preferredName ?? '',
        pronouns: tutor.pronouns ?? '',
        plusEmail: tutor.plusEmail ?? '',
        slackEmail: tutor.slackEmail ?? '',
        university: tutor.university ?? '',
        graduates: tutor.graduates ?? '',
        languages: tutor.languages ?? '',
        year: tutor.year ?? '',
    };
};

const FIELD_NAMES = {
    preferredName: 'Preferred name',
    firstName: 'First name',
    lastName: 'Last name',
    pronouns: 'Pronouns',
    plusEmail: 'PLUS email',
    slackEmail: 'Slack email',
    university: 'University',
    graduates: 'Graduates',
    languages: 'Languages',
    year: 'Year',
};

/** The fields `values` changes in `saved`, in the order the message names them. */
const changedFields = (saved, values) => Object.keys(FIELD_NAMES).filter((field) => values[field] !== saved[field]);

/** What "Profile saved" says: the first field that changed, and how many more did. */
const savedMessage = (fields, values) => {
    if (!fields.length) return 'Nothing changed.';
    const [field] = fields;
    const value = values[field];
    const more = fields.length > 1 ? `, and ${fields.length - 1} more` : '';
    if (!value) return `${FIELD_NAMES[field]} is now empty${more}${more ? '.' : ''}`;
    if (field !== 'preferredName') return `${FIELD_NAMES[field]} is now ${value}${more}${more ? '.' : ''}`;
    if (more) return `${FIELD_NAMES[field]} is now “${value}”${more}.`;
    return `${FIELD_NAMES[field]} is now “${value}${value.endsWith('.') ? '”' : '.”'}`;
};

/** The universities to pick from, with the record's own if the list does not have it, so opening it loses nothing. */
const universityOptions = (current) => (
    !current || UNIVERSITY_SELECT_OPTIONS.some((option) => option.value === current)
        ? UNIVERSITY_SELECT_OPTIONS
        : [...UNIVERSITY_SELECT_OPTIONS, { label: current, value: current }]
);

/**
 * TutorRecordPageBody: Controlled page displaying a tutor's detailed record.
 * Includes header, summary cards, and tabs for Profile, Status, and Schedule.
 */
export const TutorRecordPageBody = ({
    tutor,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = 4,
    onInbox = () => {},
    // Tab control: 'profile' | 'status' | 'schedule'
    tab: controlledTab,
    defaultTab = 'profile',
    onTabChange,
    // Profile edit state: 'view' | 'editing' | 'saving' | 'saved' | 'failed'
    profileStatus: controlledProfileStatus,
    onEditProfile,
    onSaveProfile,
    onCancelEdit,
    // Remove state: 'idle' | 'confirming' | 'removing' | 'failed'
    removeStatus: controlledRemoveStatus,
    onRemove,
    onConfirmRemove,
    onKeepTutor,
    // Page load state: 'ready' | 'loading' | 'failed'
    loadStatus = 'ready',
    onRetry = () => {},
    // Navigation callbacks
    onClose = () => {},
    onBack = () => {},
    takenEmails = [],
    onDirtyChange,
    onBeforeLeave,
    missedDecisions,
    onDecideMissed,
}) => {
    // Under 768 the summary's four stats sit two to a row and the facts stack.
    const isNarrow = useWindowNarrow();
    // Uncontrolled fallback for tab
    const [ownTab, setOwnTab] = useState(defaultTab);
    const activeTab = controlledTab ?? ownTab;
    // The session report open in its Panel.
    const [openReport, setOpenReport] = useState(null);
    const [reportLayer, setReportLayer] = useState(null);
    const reportTrigger = useRef(null);
    // The missed session open in its Panel, and the decisions, kept here unless a host keeps them.
    const [openMissed, setOpenMissed] = useState(null);
    const { decisions: decisionsMade, take: decideMissed, flags: missedFlags } = useMissedDecisions({ held: missedDecisions, onDecide: onDecideMissed });
    const missedSessions = tutor?.missedSessions ?? [];
    const decisionOf = (record) => record.decision ?? decisionsMade[record.id];
    // The term's counts, with what was decided since the record was read.
    const decidedSince = (outcome) => missedSessions.filter((record) => !record.decision && decisionsMade[record.id] === outcome).length;
    const unexcusedSince = decidedSince('unexcused');
    const excusedSince = decidedSince('excused');

    // Uncontrolled fallback for profile edit
    const [ownProfileStatus, setOwnProfileStatus] = useState('view');
    const isProfileControlled = controlledProfileStatus !== undefined;

    // Form edit and submission tracking
    const [edits, setEdits] = useState({});
    const [submitted, setSubmitted] = useState(null);
    const [tried, setTried] = useState(false);
    const [typedSinceSave, setTypedSinceSave] = useState(false);
    const submittedRef = useRef(null);

    // Reset edits, submitted, tried, and ownProfileStatus when tutor id changes
    const [prevTutorId, setPrevTutorId] = useState(tutor?.id);
    const isNewTutor = tutor?.id !== prevTutorId;
    if (isNewTutor) {
        setPrevTutorId(tutor?.id);
        setEdits({});
        setSubmitted(null);
        submittedRef.current = null;
        setTried(false);
        setTypedSinceSave(false);
        setOwnProfileStatus('view');
    }

    // The record as it was last saved, and the fields that save changed.
    const [lastSaved, setLastSaved] = useState(null);
    const [lastChange, setLastChange] = useState(null);

    // Once the form is closed, a record changed elsewhere replaces what was saved.
    const [prevTutor, setPrevTutor] = useState(tutor);
    if (tutor !== prevTutor) {
        setPrevTutor(tutor);
        const status = controlledProfileStatus ?? ownProfileStatus;
        const typedSince = typedSinceSave || Boolean(submitted && Object.keys(edits).some((k) => edits[k] !== submitted[k]));
        if (status === 'view' || (status === 'saved' && !typedSince)) {
            setLastSaved(null);
            setEdits({});
            setSubmitted(null);
            submittedRef.current = null;
            setTypedSinceSave(false);
        }
    }

    const currentEdits = isNewTutor ? {} : edits;
    const currentSubmitted = isNewTutor ? null : submitted;
    const currentTried = isNewTutor ? false : tried;
    const currentTypedSinceSave = isNewTutor ? false : typedSinceSave;

    const formValues = { ...getInitialFormValues(tutor), ...currentEdits };

    const rawProfileState = controlledProfileStatus ?? ownProfileStatus;
    const hasTypedSinceSave = currentTypedSinceSave || Boolean(
        currentSubmitted && Object.keys(currentEdits).some((k) => currentEdits[k] !== currentSubmitted[k])
    );
    const profileState = rawProfileState === 'saved' && hasTypedSinceSave ? 'editing' : rawProfileState;

    // Validation state
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const errors = getValidationErrors(formValues, tutor, takenEmails);

    useEffect(() => {
        if (profileState === 'saved' && submittedRef.current) {
            setLastSaved({ tutor: tutor.id, values: submittedRef.current });
        }
    }, [profileState, tutor?.id]);

    // Uncontrolled fallback for remove
    const [ownRemoveStatus, setOwnRemoveStatus] = useState('idle');
    const removeState = controlledRemoveStatus ?? ownRemoveStatus;
    const isRemoveControlled = controlledRemoveStatus !== undefined;

    // Saved flag banner state
    const [isFlagDismissed, setIsFlagDismissed] = useState(false);
    useEffect(() => {
        if (profileState === 'saved') {
            setIsFlagDismissed(false);
        }
    }, [profileState]);

    // Where focus goes when the Modal closes
    const openerRef = useRef(null);
    const moreButtonRef = useRef(null);

    const isModalOpen = removeState === 'confirming' || removeState === 'removing' || removeState === 'failed';
    const isRemoving = removeState === 'removing';
    const isRemoveFailed = removeState === 'failed';

    // Form handlers
    const handleFieldChange = (name, value) => {
        setEdits((prev) => ({ ...prev, [name]: value }));
        if (submittedRef.current !== null || currentSubmitted !== null || rawProfileState === 'saving') {
            setTypedSinceSave(true);
        }
    };

    const handleStartEdit = () => {
        setEdits({});
        setSubmitted(null);
        submittedRef.current = null;
        setTried(false);
        setTypedSinceSave(false);
        if (!isProfileControlled) setOwnProfileStatus('editing');
        onEditProfile?.();
    };

    const handleSaveProfile = () => {
        setTried(true);
        if (Object.values(errors).some(Boolean)) {
            showFirstField();
            return;
        }

        // Against what was last saved, so an earlier save's fields are not named again.
        setLastChange(changedFields(lastSaved?.tutor === tutor.id ? lastSaved.values : getInitialFormValues(tutor), formValues));
        setSubmitted(formValues);
        submittedRef.current = formValues;
        setTypedSinceSave(false);
        onSaveProfile?.(formValues);
        if (!isProfileControlled) {
            setOwnProfileStatus('saved');
        }
    };

    const handleCancelEdit = () => {
        setEdits({});
        setSubmitted(null);
        submittedRef.current = null;
        setTried(false);
        setTypedSinceSave(false);
        if (!isProfileControlled) setOwnProfileStatus('view');
        onCancelEdit?.();
    };

    const hasUnsavedEdits = (profileState === 'editing' || profileState === 'failed') && Object.keys(edits).length > 0 && Object.keys(edits).some((k) => edits[k] !== (tutor?.[k] ?? ''));

    useEffect(() => {
        onDirtyChange?.(hasUnsavedEdits);
    }, [hasUnsavedEdits, onDirtyChange]);

    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const pendingDiscardActionRef = useRef(null);

    const confirmDiscard = (action) => {
        if (onBeforeLeave) {
            onBeforeLeave(action);
            return;
        }
        if (hasUnsavedEdits) {
            pendingDiscardActionRef.current = action;
            setIsDiscardModalOpen(true);
        } else {
            action();
        }
    };

    const handleKeepEditing = () => {
        setIsDiscardModalOpen(false);
        pendingDiscardActionRef.current = null;
    };

    const handleConfirmDiscard = () => {
        setIsDiscardModalOpen(false);
        const action = pendingDiscardActionRef.current;
        pendingDiscardActionRef.current = null;
        setEdits({});
        setSubmitted(null);
        setTried(false);
        if (!isProfileControlled) setOwnProfileStatus('view');
        onCancelEdit?.();
        action?.();
    };

    // Remove handlers
    const handleOpenRemoveModal = (event) => {
        openerRef.current = event?.currentTarget || moreButtonRef.current;
        if (!isRemoveControlled) setOwnRemoveStatus('confirming');
        onRemove?.();
    };

    const handleKeepTutor = () => {
        if (!isRemoveControlled) setOwnRemoveStatus('idle');
        onKeepTutor?.();
        // Once the page behind the Modal is reachable again.
        requestAnimationFrame(() => moreButtonRef.current?.focus());
    };

    const handleConfirmRemove = () => {
        onConfirmRemove?.(tutor?.id);
    };

    // Tab change
    const handleTabChange = (key) => {
        if (!controlledTab) setOwnTab(key);
        onTabChange?.(key);
    };

    const handleDismissFlag = () => {
        setIsFlagDismissed(true);
    };

    const handleCloseTab = (tabId) => {
        confirmDiscard(() => onClose?.(tabId));
    };

    // Breadcrumb navigation items
    const breadcrumbItems = useMemo(() => [
        {
            text: 'Tutors',
            href: '#tutors',
            onClick: (e) => {
                e.preventDefault();
                confirmDiscard(() => onBack?.());
            },
        },
    ], [onBack, confirmDiscard]);

    // Drawn on the page header's band in every load state, so it does not move when the record arrives.
    const breadcrumb = (
        <div style={{ display: 'flex', alignItems: 'center', inlineSize: '100%', minBlockSize: 'var(--frame-head-band)' }}>
            <Breadcrumb items={breadcrumbItems} style={{ inlineSize: '100%' }} />
        </div>
    );

    // Sidebar configuration
    const sidebarTabs = useMemo(() => (tutor ? {
        tutors: [
            {
                id: tutor.id,
                label: tutor.name,
                icon: 'user',
                parentId: 'tutors',
            },
        ],
    } : {}), [tutor?.id, tutor?.name]);

    // Handle page loading state
    if (loadStatus === 'loading') {
        return (
            <div style={{ position: 'relative', blockSize: '100%' }}>
                <Page>
                    <div role="region" aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                        <div role="status" className="visually-hidden">Loading tutor…</div>
                        {breadcrumb}
                        {/* Header skeleton */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                            <Skeleton shape="circle" width={40} height={40} />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', ...(isNarrow && { flex: '1 1 0', minInlineSize: 0 }) }}>
                                <Skeleton width={180} height={28} />
                                <Skeleton width={isNarrow ? '100%' : 320} height={16} />
                            </div>
                        </div>
                        {/* Tabs skeleton */}
                        <div style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                            <Skeleton width={80} height={32} />
                            <Skeleton width={80} height={32} />
                            <Skeleton width={80} height={32} />
                        </div>
                        {/* Split layout skeleton */}
                        <Section
                            layout="split"
                            side={(
                                <Card title="AI coach review">
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <Skeleton width={120} height={20} />
                                        <Skeleton width={200} height={16} />
                                    </div>
                                </Card>
                            )}
                        >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-lg)' }}>
                                {/* Summary card skeleton: 4 stat columns of three bars */}
                                <Card surface="default">
                                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${isNarrow ? 2 : 4}, minmax(0, 1fr))`, gap: 'var(--card-inline-lg)' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minWidth: 0 }}>
                                            <Skeleton width={100} height={14} />
                                            <Skeleton width={80} height={24} />
                                            <Skeleton width={120} height={16} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minWidth: 0 }}>
                                            <Skeleton width={100} height={14} />
                                            <Skeleton width={40} height={24} />
                                            <Skeleton width={140} height={16} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minWidth: 0 }}>
                                            <Skeleton width={110} height={14} />
                                            <Skeleton width={40} height={24} />
                                            <Skeleton width={120} height={16} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minWidth: 0 }}>
                                            <Skeleton width={80} height={14} />
                                            <Skeleton width={70} height={24} />
                                            <Skeleton width={130} height={16} />
                                        </div>
                                    </div>
                                </Card>
                                {/* Tab body skeleton: no Card, title bar + 2 columns of field bars */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                    <Skeleton width={60} height={20} />
                                    <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : 'repeat(2, 1fr)', gap: 'var(--grid-gutter)' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                            <Skeleton width={140} height={16} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Section>
                    </div>
                </Page>
            </div>
        );
    }

    // Handle page failure state
    if (loadStatus === 'failed') {
        return (
            <div style={{ position: 'relative', blockSize: '100%' }}>
                <Page>
                    {breadcrumb}
                    <div style={{ marginBlockStart: 'var(--stack-xl)' }}>
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="couldnt-load" size={160} />}
                            header="Tutor record didn’t load"
                            description="The record timed out. Nothing was changed."
                            primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
                        />
                    </div>
                </Page>
            </div>
        );
    }

    const initials = tutor.initials || tutor.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
    const isEditing = profileState === 'editing' || profileState === 'saving' || profileState === 'failed';
    const isSaving = profileState === 'saving';
    const hasSaveFailed = profileState === 'failed';

    const savedValues = getInitialFormValues(tutor);
    const changedCount = Object.keys(savedValues).filter((field) => formValues[field] !== savedValues[field]).length;
    const seatCount = tutor.schedule?.length ?? 0;

    // A saved state shown with no save made here (a controlled page) names the preferred name.
    const flagMessage = savedMessage(lastChange ?? ['preferredName'], formValues);

    const metaLine = `${tutor.university} · ${tutor.role} · ${tutor.pronouns} · with PLUS since ${tutor.tutoringSince}`;

    // Read-only Facts data
    const profileLeftFacts = [
        { label: 'First name', value: tutor.firstName },
        { label: 'Preferred name', value: formValues.preferredName || tutor.preferredName },
        { label: 'PLUS email', value: tutor.plusEmail },
        { label: 'University', value: tutor.university },
        { label: 'Languages', value: tutor.languages },
    ];

    const profileRightFacts = [
        { label: 'Last name', value: tutor.lastName },
        { label: 'Pronouns', value: tutor.pronouns },
        { label: 'Slack email', value: tutor.slackEmail },
        { label: 'Graduates', value: tutor.graduates },
        { label: 'Year', value: tutor.year },
    ];

    const statusLeftFacts = [
        { label: 'Clearances', value: tutor.clearances },
        { label: 'Role', value: tutor.role },
        { label: 'Tutoring with PLUS since', value: tutor.tutoringSince },
    ];

    const statusRightFacts = [
        { label: 'Onboarding', value: tutor.onboarding },
        { label: 'Supervisor', value: tutor.supervisor },
    ];

    // One stack: a saved profile and a decision's Undo never sit on each other.
    const flags = [
        ...missedFlags,
        ...(profileState === 'saved' && !isFlagDismissed ? [{
            id: 'flag-profile-saved',
            appearance: 'normal',
            icon: <Icon name="circle-check" color="success" />,
            title: 'Profile saved',
            children: flagMessage,
            onDismiss: handleDismissFlag,
        }] : []),
    ];

    // PageHeader component for the Page container's header slot
    const pageHeader = (
        <PageHeader
            disableTitleStyles
            breadcrumbs={breadcrumb}
            title={(
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                    <Avatar size={40} initials={initials} name={tutor.name} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <Heading size="xxl">{tutor.name}</Heading>
                            <StatusTag appearance={statusTagAppearance(tutor.status)}>
                                {tutor.status}
                            </StatusTag>
                        </div>
                        <div className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>
                            {metaLine}
                        </div>
                    </div>
                </div>
            )}
            actions={(
                <DropdownMenu
                    trigger={(
                        <IconButton
                            ref={moreButtonRef}
                            icon="ellipsis"
                            label="More actions"
                            appearance="default"
                        />
                    )}
                >
                    <ButtonItem disabled>
                        Make lead tutor
                    </ButtonItem>
                    <ButtonItem disabled>
                        Move to another supervisor
                    </ButtonItem>
                    <ButtonItem onClick={handleOpenRemoveModal}>
                        Remove from PLUS
                    </ButtonItem>
                </DropdownMenu>
            )}
        />
    );

    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            {/* Success notification flag */}
            {flags.length > 0 && (
                <OverFrame>
                    <FlagGroup
                        position="top-end"
                        containerPosition="absolute"
                        style={(openMissed || openReport) && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
                        flags={flags}
                    />
                </OverFrame>
            )}

            <Page header={pageHeader}>
                <Tabs value={activeTab} onValueChange={handleTabChange} aria-label="Tutor record views">
                    <Tabs.Tab value="profile">Profile</Tabs.Tab>
                    <Tabs.Tab value="status">Status</Tabs.Tab>
                    <Tabs.Tab value="schedule">Schedule</Tabs.Tab>

                    {/* Split section: main column (span 8) beside AI coach review card (span 4) */}
                    {/* Tabs aligns its children to the start, so the content asks for the full width, a page stack under the tabs. */}
                    <div style={{ inlineSize: '100%', paddingBlockStart: 'var(--page-stack-md)' }}>
                        <Section
                            layout="split"
                            side={(
                                <Card
                                    title="AI coach review"
                                    actions={(
                                        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                            {tutor.aiCoachReview?.cadence || 'every two weeks'}
                                        </span>
                                    )}
                                >
                                    <span className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>
                                        {tutor.aiCoachReview?.summary || tutor.coachReview?.text}
                                    </span>
                                </Card>
                            )}
                        >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-lg)' }}>
                                {/* Summary Card: 4 stats in one row spanning main column */}
                                <Card surface="default">
                                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${isNarrow ? 2 : 4}, 1fr)`, gap: 'var(--card-inline-lg)' }}>
                                        {/* Column 1: Attended this term */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                Attended this term
                                            </span>
                                            <Heading size="md" as="div">
                                                {`${tutor.attendance.attendedCount} of ${tutor.attendance.totalCount}`}
                                            </Heading>
                                            <AttendanceStrip
                                                weeks={tutor.attendance.weeks}
                                            />
                                        </div>

                                        {/* Column 2: Reflections owed */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                Reflections owed
                                            </span>
                                            <Heading size="md" as="div">
                                                {tutor.reflectionsOwed.count}
                                            </Heading>
                                            <div>
                                                <Link href={tutor.reflectionsOwed.href} appearance="default">
                                                    {tutor.reflectionsOwed.text}
                                                </Link>
                                            </div>
                                        </div>

                                        {/* Column 3: Unexcused this term */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                Unexcused this term
                                            </span>
                                            <Heading size="md" as="div">
                                                {tutor.unexcusedThisTerm.count + unexcusedSince}
                                            </Heading>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                {unexcusedSince || excusedSince
                                                    ? `${tutor.unexcusedThisTerm.count + unexcusedSince} unexcused, ${(tutor.unexcusedThisTerm.excused ?? 0) + excusedSince} excused`
                                                    : tutor.unexcusedThisTerm.text}
                                            </span>
                                        </div>

                                        {/* Column 4: Next session */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                Next session
                                            </span>
                                            <Heading size="md" as="div">
                                                {tutor.nextSession.time}
                                            </Heading>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                {tutor.nextSession.text}
                                            </span>
                                        </div>
                                    </div>
                                </Card>

                                {/* Tab Panel Content: Profile, Status, or Schedule */}
                                <SlideViews activeKey={activeTab} keys={RECORD_TABS} size="page">
                                    {activeTab === 'profile' && (
                                        <Tabs.Panel value="profile">
                                            {isEditing ? (
                                                <Section
                                                    title="Profile"
                                                    footer={(
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-md)', width: '100%' }}>
                                                            {hasSaveFailed && (
                                                                <SectionMessage
                                                                    appearance="danger"
                                                                    title="Profile didn’t save"
                                                                    dismissible={false}
                                                                >
                                                                    Your changes are kept. Check your connection, then Try again.
                                                                </SectionMessage>
                                                            )}
                                                            <FooterActions>
                                                                <Button
                                                                    appearance="primary"
                                                                    text={hasSaveFailed ? 'Try again' : 'Save and update'}
                                                                    onClick={handleSaveProfile}
                                                                    isLoading={isSaving}
                                                                    data-agent-confirm={`Changes ${tutor.name}’s profile\n${changedCount ? `Updates ${changedCount} ${changedCount === 1 ? 'field' : 'fields'}` : 'No field is edited yet'}`}
                                                                />
                                                                <Button
                                                                    appearance="default"
                                                                    text="Cancel"
                                                                    onClick={() => confirmDiscard(() => handleCancelEdit())}
                                                                />
                                                            </FooterActions>
                                                        </div>
                                                    )}
                                                >
                                                    <Fieldset>
                                                        <div ref={formRef} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                            <TextField
                                                                name="firstName"
                                                                label="First name"
                                                                value={formValues.firstName}
                                                                onChange={(e) => handleFieldChange('firstName', e.target.value)}
                                                                invalid={currentTried && Boolean(errors.firstName)}
                                                                errorMessage={currentTried ? errors.firstName : undefined}
                                                            />
                                                            <TextField
                                                                name="lastName"
                                                                label="Last name"
                                                                value={formValues.lastName}
                                                                onChange={(e) => handleFieldChange('lastName', e.target.value)}
                                                                invalid={currentTried && Boolean(errors.lastName)}
                                                                errorMessage={currentTried ? errors.lastName : undefined}
                                                            />
                                                            <TextField
                                                                name="preferredName"
                                                                label="Preferred name"
                                                                value={formValues.preferredName}
                                                                onChange={(e) => handleFieldChange('preferredName', e.target.value)}
                                                            />
                                                            <TextField
                                                                name="pronouns"
                                                                label="Pronouns"
                                                                value={formValues.pronouns}
                                                                onChange={(e) => handleFieldChange('pronouns', e.target.value)}
                                                            />
                                                            <TextField
                                                                name="plusEmail"
                                                                label="PLUS email"
                                                                type="email"
                                                                value={formValues.plusEmail}
                                                                onChange={(e) => handleFieldChange('plusEmail', e.target.value)}
                                                                invalid={currentTried && Boolean(errors.plusEmail)}
                                                                errorMessage={currentTried ? errors.plusEmail : undefined}
                                                            />
                                                            <TextField
                                                                name="slackEmail"
                                                                label="Slack email"
                                                                type="email"
                                                                value={formValues.slackEmail}
                                                                onChange={(e) => handleFieldChange('slackEmail', e.target.value)}
                                                                invalid={currentTried && Boolean(errors.slackEmail)}
                                                                errorMessage={currentTried ? errors.slackEmail : undefined}
                                                            />
                                                            <Select
                                                                name="university"
                                                                label="University"
                                                                options={universityOptions(formValues.university)}
                                                                value={formValues.university}
                                                                onValueChange={(value) => handleFieldChange('university', value)}
                                                                isSearchable={false}
                                                                clearable={false}
                                                            />
                                                            <TextField
                                                                name="graduates"
                                                                label="Graduates"
                                                                value={formValues.graduates}
                                                                onChange={(e) => handleFieldChange('graduates', e.target.value)}
                                                            />
                                                            <TextField
                                                                name="languages"
                                                                label="Languages"
                                                                value={formValues.languages}
                                                                onChange={(e) => handleFieldChange('languages', e.target.value)}
                                                            />
                                                            <TextField
                                                                name="year"
                                                                label="Year"
                                                                value={formValues.year}
                                                                onChange={(e) => handleFieldChange('year', e.target.value)}
                                                            />
                                                        </div>
                                                    </Fieldset>
                                                </Section>
                                            ) : (
                                                <Section
                                                    title="Profile"
                                                    actions={(
                                                        <Button
                                                            appearance="subtle"
                                                            spacing="compact"
                                                            text="Edit"
                                                            onClick={handleStartEdit}
                                                        />
                                                    )}
                                                >
                                                    <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : 'repeat(2, 1fr)', gap: 'var(--grid-gutter)' }}>
                                                        <Facts items={profileLeftFacts} />
                                                        <Facts items={profileRightFacts} />
                                                    </div>
                                                </Section>
                                            )}
                                        </Tabs.Panel>
                                    )}

                                    {activeTab === 'status' && (
                                        <Tabs.Panel value="status">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                                            <Section title="Status">
                                                <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : 'repeat(2, 1fr)', gap: 'var(--grid-gutter)' }}>
                                                    <Facts items={statusLeftFacts} />
                                                    <Facts items={statusRightFacts} />
                                                </div>
                                            </Section>
                                            {missedSessions.length ? (
                                                <Section title="Missed sessions">
                                                    <ul style={{ display: 'flex', flexDirection: 'column', margin: 0, padding: 0, listStyle: 'none' }}>
                                                        {missedSessions.map((record) => (
                                                            <li key={record.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--inline-lg)', paddingBlock: 'var(--stack-md)', borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)' }}>
                                                                <span style={{ display: 'flex', flexDirection: 'column' }}>
                                                                    <span className="body-default">{`${record.date} · ${record.school}`}</span>
                                                                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{record.explanation.reason}</span>
                                                                </span>
                                                                <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                                                                    <MissedTag decision={decisionOf(record) ?? 'pending'} />
                                                                    <Button
                                                                        appearance="link"
                                                                        spacing="compact"
                                                                        text="Read"
                                                                        aria-label={`Read the missed session for ${record.date}`}
                                                                        onClick={(event) => {
                                                                            reportTrigger.current = event.currentTarget;
                                                                            setOpenMissed(record);
                                                                        }}
                                                                    />
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </Section>
                                            ) : null}
                                            {tutor.sessionReports?.length ? (
                                                <Section title="Sessions that didn’t happen">
                                                    <ul style={{ display: 'flex', flexDirection: 'column', margin: 0, padding: 0, listStyle: 'none' }}>
                                                        {tutor.sessionReports.map((record) => (
                                                            <li key={record.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--inline-lg)', paddingBlock: 'var(--stack-md)', borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)' }}>
                                                                <span style={{ display: 'flex', flexDirection: 'column' }}>
                                                                    <span className="body-default">{`${record.date} · ${record.school}`}</span>
                                                                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{record.report.reasons.join(', ')}</span>
                                                                </span>
                                                                <Button
                                                                    appearance="link"
                                                                    spacing="compact"
                                                                    text="Read"
                                                                    aria-label={`Read the report for ${record.date}`}
                                                                    onClick={(event) => {
                                                                        reportTrigger.current = event.currentTarget;
                                                                        setOpenReport(record);
                                                                    }}
                                                                />
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </Section>
                                            ) : null}
                                            </div>
                                        </Tabs.Panel>
                                    )}

                                    {activeTab === 'schedule' && (
                                        <Tabs.Panel value="schedule">
                                            <Section title="Schedule">
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    {tutor.schedule.map((slot, index) => (
                                                        <div
                                                            key={slot.id || index}
                                                            style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                paddingBlock: 'var(--stack-md)',
                                                                ...(index < tutor.schedule.length - 1 ? { borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)' } : {}),
                                                            }}
                                                        >
                                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                                <span className="heading-xs" style={{ color: 'var(--ds-text)' }}>
                                                                    {slot.time}
                                                                </span>
                                                                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                                    {slot.location}
                                                                </span>
                                                            </div>
                                                            <span
                                                                className="body-sm"
                                                                style={{ color: 'var(--ds-text)' }}
                                                            >
                                                                {`${slot.signedUp} of ${slot.needed} tutors`}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </Section>
                                        </Tabs.Panel>
                                    )}
                                </SlideViews>
                            </div>
                        </Section>
                    </div>
                </Tabs>
            </Page>

            <OverFrame>
                <div ref={setReportLayer} style={{ display: 'contents' }}>
                    {reportLayer && (
                        <PanelOverlay
                            open={Boolean(openReport || openMissed)}
                            onOpenChange={(isOpen) => { if (!isOpen) { setOpenReport(null); setOpenMissed(null); } }}
                            placement="end"
                            label={openMissed ? 'Missed session' : 'Session report'}
                            container={reportLayer}
                            triggerRef={reportTrigger}
                        >
                            {openMissed && <MissedPanel record={openMissed} decision={decisionOf(openMissed)} onClose={() => setOpenMissed(null)} onDecide={decideMissed} />}
                            {openReport && <ReportPanel record={openReport} onClose={() => setOpenReport(null)} />}
                        </PanelOverlay>
                    )}
                </div>
            </OverFrame>

            {/* Remove Tutor Confirmation Modal */}
            {isModalOpen && (
                <OverFrame>
                    <Modal
                        type="confirm"
                        open
                        inline
                        width="6-col"
                        title={`Remove ${tutor.name} from PLUS?`}
                        onOpenChange={(open) => !open && handleKeepTutor()}
                        showCloseButton
                        footer={(
                            <FooterActions>
                                <Button
                                    appearance="default"
                                    text="Keep tutor"
                                    onClick={handleKeepTutor}
                                />
                                <Button
                                    appearance="danger"
                                    text={isRemoveFailed ? 'Try again' : 'Remove tutor'}
                                    onClick={handleConfirmRemove}
                                    isLoading={isRemoving}
                                    data-agent-confirm={`Removes ${tutor.name} from PLUS\n${seatCount ? `Gives ${seatCount} weekly ${seatCount === 1 ? 'seat' : 'seats'} to fill-ins` : 'Leaves no weekly seats to fill'}`}
                                />
                            </FooterActions>
                        )}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                            {isRemoveFailed && (
                                <SectionMessage
                                    appearance="danger"
                                    title={`${tutor.name} wasn’t removed`}
                                    dismissible={false}
                                >
                                    Nothing changed. Check your connection, then Try again.
                                </SectionMessage>
                            )}
                            <p className="body-default" style={{ margin: 0 }}>
                                {tutor.removeImpact}
                            </p>
                        </div>
                    </Modal>
                </OverFrame>
            )}
            {isDiscardModalOpen && (
                <OverFrame>
                    <Modal
                        type="confirm"
                        open
                        inline
                        width="6-col"
                        title="Discard edits?"
                        onOpenChange={(open) => !open && handleKeepEditing()}
                        footer={(
                            <FooterActions>
                                <Button
                                    appearance="default"
                                    text="Back"
                                    onClick={handleKeepEditing}
                                />
                                <Button
                                    appearance="danger"
                                    text="Discard"
                                    onClick={handleConfirmDiscard}
                                />
                            </FooterActions>
                        )}
                    >
                        <p className="body-default" style={{ margin: 0 }}>
                            {`Your edits to ${tutor?.name || 'this tutor'}’s record are not saved.`}
                        </p>
                    </Modal>
                </OverFrame>
            )}
        </div>
    );
};

TutorRecordPageBody.propTypes = {
    /** Missed sessions decided this visit, by record id, from a host that keeps them. */
    missedDecisions: PropTypes.object,
    /** `(record, outcome)`: a missed session's decision is final, once its Flag's Undo is gone. */
    onDecideMissed: PropTypes.func,
    /** The tutor record to display. Optional when loading or failed. */
    tutor: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        firstName: PropTypes.string.isRequired,
        lastName: PropTypes.string.isRequired,
        preferredName: PropTypes.string.isRequired,
        pronouns: PropTypes.string.isRequired,
        plusEmail: PropTypes.string.isRequired,
        slackEmail: PropTypes.string.isRequired,
        university: PropTypes.string.isRequired,
        graduates: PropTypes.string.isRequired,
        languages: PropTypes.string.isRequired,
        year: PropTypes.string.isRequired,
        status: PropTypes.string.isRequired,
        role: PropTypes.string.isRequired,
        supervisor: PropTypes.string.isRequired,
        tutoringSince: PropTypes.string.isRequired,
        clearances: PropTypes.string.isRequired,
        onboarding: PropTypes.string.isRequired,
        initials: PropTypes.string,
        attendance: PropTypes.shape({
            attendedCount: PropTypes.number.isRequired,
            totalCount: PropTypes.number.isRequired,
            weeks: PropTypes.arrayOf(PropTypes.string).isRequired,
        }).isRequired,
        reflectionsOwed: PropTypes.shape({
            count: PropTypes.number.isRequired,
            text: PropTypes.string.isRequired,
            href: PropTypes.string.isRequired,
        }).isRequired,
        unexcusedThisTerm: PropTypes.shape({
            count: PropTypes.number.isRequired,
            text: PropTypes.string.isRequired,
        }).isRequired,
        nextSession: PropTypes.shape({
            time: PropTypes.string.isRequired,
            text: PropTypes.string.isRequired,
        }).isRequired,
        aiCoachReview: PropTypes.shape({
            cadence: PropTypes.string,
            summary: PropTypes.string.isRequired,
        }),
        coachReview: PropTypes.shape({
            text: PropTypes.string,
        }),
        schedule: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string,
            time: PropTypes.string.isRequired,
            location: PropTypes.string.isRequired,
            signedUp: PropTypes.number.isRequired,
            needed: PropTypes.number.isRequired,
        })).isRequired,
        removeImpact: PropTypes.string.isRequired,
        /** Sessions this tutor reported as not happening. */
        sessionReports: PropTypes.array,
        missedSessions: PropTypes.array,
    }),
    /** Supervisor account */
    account: PropTypes.object,
    /** Inbox notification count */
    inboxCount: PropTypes.number,
    /** Inbox icon click */
    onInbox: PropTypes.func,
    /** Active tab key ('profile' | 'status' | 'schedule') */
    tab: PropTypes.oneOf(['profile', 'status', 'schedule']),
    /** Default tab key for uncontrolled mode */
    defaultTab: PropTypes.oneOf(['profile', 'status', 'schedule']),
    /** Tab change callback */
    onTabChange: PropTypes.func,
    /** Profile edit state */
    profileStatus: PropTypes.oneOf(['view', 'editing', 'saving', 'saved', 'failed']),
    /** Callback to enter profile edit mode */
    onEditProfile: PropTypes.func,
    /** Callback when profile form is submitted with updated values */
    onSaveProfile: PropTypes.func,
    /** Callback when profile edit is cancelled */
    onCancelEdit: PropTypes.func,
    /** Remove modal state */
    removeStatus: PropTypes.oneOf(['idle', 'confirming', 'removing', 'failed']),
    /** Callback to open remove modal */
    onRemove: PropTypes.func,
    /** Callback when remove confirmation is clicked */
    onConfirmRemove: PropTypes.func,
    /** Callback when remove is cancelled */
    onKeepTutor: PropTypes.func,
    /** Page load state */
    loadStatus: PropTypes.oneOf(['ready', 'loading', 'failed']),
    /** Callback to retry loading on failure */
    onRetry: PropTypes.func,
    /** Callback when closing sidebar tab */
    onClose: PropTypes.func,
    /** Callback for breadcrumb link click */
    onBack: PropTypes.func,
    /** List of email addresses already taken by other tutors */
    takenEmails: PropTypes.arrayOf(PropTypes.string),
    /** Callback when form dirty state changes */
    onDirtyChange: PropTypes.func,
    /** Interceptor to confirm discard before leaving */
    onBeforeLeave: PropTypes.func,
};

const TutorRecordPage = ({ onClose = () => {}, onInbox = () => {}, ...props }) => {
    const tutor = props.tutor;
    const sidebarTabs = useMemo(() => (tutor?.id ? {
        tutors: [
            {
                id: tutor.id,
                label: tutor.name,
                icon: 'user',
                parentId: 'tutors',
            },
        ],
    } : {}), [tutor?.id, tutor?.name]);

    return (
        <FrameOverlayHost>
            <Frame
                sidebar={(
                    <Sidebar
                        storageKey={null}
                        groups={SUPERVISOR_SIDEBAR_GROUPS}
                        tabs={sidebarTabs}
                        activeId={tutor?.id}
                        account={props.account ?? SUPERVISOR_ACCOUNT}
                        inboxCount={props.inboxCount ?? 4}
                        onInbox={onInbox}
                        onCloseTab={onClose}
                    />
                )}
            >
                <TutorRecordPageBody onClose={onClose} onInbox={onInbox} {...props} />
            </Frame>
        </FrameOverlayHost>
    );
};

TutorRecordPage.propTypes = TutorRecordPageBody.propTypes;

export default TutorRecordPage;
