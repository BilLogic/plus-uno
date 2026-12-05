import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Breadcrumb,
    Button,
    ButtonItem,
    DropdownMenu,
    EmptyState,
    Flag,
    FlagGroup,
    Heading,
    Icon,
    IconButton,
    Link,
    SectionMessage,
    Sidebar,
    Skeleton,
    StatusTag,
    Tabs,
    TextField,
    Tooltip,
    VisuallyHidden,
} from '@/components';
import { Card, Frame, Modal, Page, Section } from '@/templates';

import AttendanceStrip from './AttendanceStrip.jsx';
import {
    BEN_CARTER_RECORD,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_SIDEBAR_GROUPS,
} from './fixtures.js';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'ReadOnly', 'Notifications', 'Common actions', 'Navigation', 'Loading', 'Errors'];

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

/**
 * TutorRecordPage: Controlled page displaying a tutor's detailed record.
 * Includes header, summary cards, and tabs for Profile, Status, and Schedule.
 */
const TutorRecordPage = ({
    tutor = BEN_CARTER_RECORD,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = 4,
    onInbox = () => {},
    // Tab control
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
    // Load state: 'ready' | 'loading' | 'failed'
    status: statusProp,
    loadStatus: loadStatusProp,
    onRetry,
    // Navigation callbacks
    onClose,
    onBack,
}) => {
    const listboxId = useId();
    const moreButtonRef = useRef(null);
    const modalWrapperRef = useRef(null);
    const openerRef = useRef(null);

    // Normalize load status
    const loadState = loadStatusProp ?? statusProp ?? 'ready';

    // Controlled or uncontrolled Tab state
    const isTabControlled = controlledTab !== undefined;
    const [ownTab, setOwnTab] = useState(defaultTab);
    const activeTab = (isTabControlled ? controlledTab : ownTab).toLowerCase();

    const handleSelectTab = (key) => {
        if (!isTabControlled) setOwnTab(key);
        onTabChange?.(key);
    };

    // Profile state
    const isProfileControlled = controlledProfileStatus !== undefined;
    const [ownProfileStatus, setOwnProfileStatus] = useState('view');
    const profileState = isProfileControlled ? controlledProfileStatus : ownProfileStatus;

    // Form field values
    const [formValues, setFormValues] = useState({
        firstName: tutor?.firstName ?? 'Ben',
        lastName: tutor?.lastName ?? 'Carter',
        preferredName: tutor?.preferredName ?? 'Ben',
        pronouns: tutor?.pronouns ?? 'he/him',
        plusEmail: tutor?.plusEmail ?? 'ben.carter@example.edu',
        slackEmail: tutor?.slackEmail ?? 'bcarter@example.edu',
        university: tutor?.university ?? 'Carnegie Mellon',
        graduates: tutor?.graduates ?? 'Spring 2027',
        languages: tutor?.languages ?? 'English, Spanish',
        year: tutor?.year ?? 'Junior',
    });

    // Remove state
    const isRemoveControlled = controlledRemoveStatus !== undefined;
    const [ownRemoveStatus, setOwnRemoveStatus] = useState('idle');
    const removeState = isRemoveControlled ? controlledRemoveStatus : ownRemoveStatus;

    const isModalOpen = removeState === 'confirming' || removeState === 'removing' || removeState === 'failed';

    // Focus restoration when modal closes
    const wasModalOpen = useRef(isModalOpen);
    useEffect(() => {
        if (wasModalOpen.current && !isModalOpen) {
            const opener = openerRef.current?.isConnected ? openerRef.current : moreButtonRef.current;
            opener?.focus();
            openerRef.current = null;
        }
        wasModalOpen.current = isModalOpen;
    }, [isModalOpen]);

    // Focus primary button when modal opens
    useEffect(() => {
        if (isModalOpen) {
            const primaryBtn = modalWrapperRef.current?.querySelector('.plus-dialog-button-primary');
            primaryBtn?.focus();
        }
    }, [isModalOpen]);

    // Handle Escape key when inline modal is active
    useEffect(() => {
        if (!isModalOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                handleKeepTutor();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isModalOpen]);

    // Form handlers
    const handleFieldChange = (name, value) => {
        setFormValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleStartEdit = () => {
        if (!isProfileControlled) setOwnProfileStatus('editing');
        onEditProfile?.();
    };

    const handleSaveProfile = () => {
        onSaveProfile?.(formValues);
        if (!isProfileControlled) {
            setOwnProfileStatus('saved');
        }
    };

    const handleCancelEdit = () => {
        setFormValues({
            firstName: tutor?.firstName ?? 'Ben',
            lastName: tutor?.lastName ?? 'Carter',
            preferredName: tutor?.preferredName ?? 'Ben',
            pronouns: tutor?.pronouns ?? 'he/him',
            plusEmail: tutor?.plusEmail ?? 'ben.carter@example.edu',
            slackEmail: tutor?.slackEmail ?? 'bcarter@example.edu',
            university: tutor?.university ?? 'Carnegie Mellon',
            graduates: tutor?.graduates ?? 'Spring 2027',
            languages: tutor?.languages ?? 'English, Spanish',
            year: tutor?.year ?? 'Junior',
        });
        if (!isProfileControlled) setOwnProfileStatus('view');
        onCancelEdit?.();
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
    };

    const handleConfirmRemove = () => {
        onConfirmRemove?.(tutor?.id);
    };

    // Breadcrumb handler
    const handleBack = (e) => {
        e?.preventDefault();
        onBack?.();
    };

    // Sidebar tabs setup
    const sidebarTabs = useMemo(() => {
        if (!tutor?.id) return undefined;
        return {
            tutors: [
                {
                    id: tutor.id,
                    label: tutor.name,
                    tooltip: `${tutor.name} (${tutor.role || 'Tutor'})`,
                },
            ],
        };
    }, [tutor?.id, tutor?.name, tutor?.role]);

    const handleCloseTab = (closedTab) => {
        onClose?.(closedTab);
    };

    // Breadcrumb navigation item
    const breadcrumbItems = useMemo(() => [
        {
            text: 'Tutors',
            href: '#tutors',
            onClick: handleBack,
        },
    ], [handleBack]);

    // Render loading state
    if (loadState === 'loading') {
        return (
            <div style={{ position: 'relative', blockSize: '100%' }}>
                <Frame
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={SUPERVISOR_SIDEBAR_GROUPS}
                            tabs={sidebarTabs}
                            activeId={tutor.id}
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                            onCloseTab={handleCloseTab}
                        />
                    )}
                >
                    <Page>
                        <VisuallyHidden>Loading tutor…</VisuallyHidden>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                            <Breadcrumb items={breadcrumbItems} />
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                <Skeleton shape="circle" width={40} height={40} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <Skeleton width={180} height={28} />
                                    <Skeleton width={320} height={16} />
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                                <Skeleton width={80} height={32} />
                                <Skeleton width={80} height={32} />
                                <Skeleton width={80} height={32} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 'var(--inline-xl)' }}>
                                <div style={{ gridColumn: 'span 8' }}>
                                    <Card style={{ minHeight: 'calc(var(--control-lg) * 2)' }}>
                                        <Skeleton height={60} />
                                    </Card>
                                </div>
                                <div style={{ gridColumn: 'span 4' }}>
                                    <Card style={{ minHeight: 'calc(var(--control-lg) * 2)' }}>
                                        <Skeleton height={60} />
                                    </Card>
                                </div>
                            </div>
                            <div style={{ width: '66.6%' }}>
                                <Card style={{ minHeight: 'calc(var(--control-lg) * 5)' }}>
                                    <Skeleton height={180} />
                                </Card>
                            </div>
                        </div>
                    </Page>
                </Frame>
            </div>
        );
    }

    // Render error state
    if (loadState === 'failed' || loadState === 'error') {
        return (
            <div style={{ position: 'relative', blockSize: '100%' }}>
                <Frame
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={SUPERVISOR_SIDEBAR_GROUPS}
                            tabs={sidebarTabs}
                            activeId={tutor.id}
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                            onCloseTab={handleCloseTab}
                        />
                    )}
                >
                    <Page>
                        <Breadcrumb items={breadcrumbItems} />
                        <div style={{ marginBlockStart: 'var(--stack-xl)' }}>
                            <EmptyState
                                spacing="compact"
                                header="Tutor record didn’t load"
                                description="The record timed out. Nothing was changed."
                                primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
                            />
                        </div>
                    </Page>
                </Frame>
            </div>
        );
    }

    const initials = tutor?.initials || tutor?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'BC';
    const isEditing = profileState === 'editing' || profileState === 'saving' || profileState === 'failed';
    const isSaving = profileState === 'saving';
    const hasSaveFailed = profileState === 'failed';

    const preferredDisplayName = formValues.preferredName || tutor?.preferredName || 'Ben';
    const savedNoticeText = `Preferred name is now “${preferredDisplayName}.”`;

    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            <div
                inert={isModalOpen ? true : undefined}
                aria-hidden={isModalOpen ? true : undefined}
                style={{ blockSize: '100%' }}
            >
                <Frame
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={SUPERVISOR_SIDEBAR_GROUPS}
                            tabs={sidebarTabs}
                            activeId={tutor.id}
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                            onCloseTab={handleCloseTab}
                        />
                    )}
                >
                    <Page>
                        {profileState === 'saved' && (
                            <FlagGroup position="top-end" containerPosition="absolute">
                                <Flag
                                    id="profile-saved-flag"
                                    appearance="success"
                                    title="Profile saved"
                                    defaultExpanded
                                >
                                    {savedNoticeText}
                                </Flag>
                            </FlagGroup>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                            {/* Breadcrumb */}
                            <Breadcrumb items={breadcrumbItems} />

                            {/* Record Header */}
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--inline-md)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                    <Avatar size={40} initials={initials} name={tutor.name} />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                            <Heading as="h1" size="xxl" style={{ margin: 0 }}>
                                                {tutor.name}
                                            </Heading>
                                            <StatusTag appearance={statusTagAppearance(tutor.status)}>
                                                {tutor.status}
                                            </StatusTag>
                                        </div>
                                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                            {`${tutor.university} · ${tutor.role} · ${tutor.pronouns} · with PLUS since ${tutor.tutoringSince}`}
                                        </div>
                                    </div>
                                </div>

                                {/* More Menu */}
                                <DropdownMenu
                                    trigger={(
                                        <IconButton
                                            ref={moreButtonRef}
                                            icon="ellipsis"
                                            label="More actions"
                                            tooltip="More actions"
                                            appearance="default"
                                        />
                                    )}
                                >
                                    <ButtonItem isDisabled>
                                        Make lead tutor
                                    </ButtonItem>
                                    <ButtonItem isDisabled>
                                        Move to another supervisor
                                    </ButtonItem>
                                    <ButtonItem onClick={handleOpenRemoveModal}>
                                        Remove tutor
                                    </ButtonItem>
                                </DropdownMenu>
                            </div>

                            {/* Tabs Strip and Content */}
                            <Tabs activeKey={activeTab} onSelect={handleSelectTab}>
                                <Tabs.Tab eventKey="profile">Profile</Tabs.Tab>
                                <Tabs.Tab eventKey="status">Status</Tabs.Tab>
                                <Tabs.Tab eventKey="schedule">Schedule</Tabs.Tab>

                                {/* Summary KPI Cards Row (Spans Columns 8 and 4) */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 'var(--inline-xl)', marginBlockStart: 'var(--stack-lg)', marginBlockEnd: 'var(--stack-xl)', alignItems: 'stretch' }}>
                                    {/* This term card (8 of 12 columns) */}
                                    <div style={{ gridColumn: 'span 8' }}>
                                        <Card style={{ height: '100%', boxSizing: 'border-box' }}>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--inline-md)' }}>
                                                {/* Column 1: Attended this term */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                    <span className="heading-xxs" style={{ color: 'var(--ds-text-subtle)', textTransform: 'none' }}>
                                                        Attended this term
                                                    </span>
                                                    <span className="metric-lg">
                                                        {`${tutor.attendance?.attendedCount ?? 13} of ${tutor.attendance?.totalCount ?? 16}`}
                                                    </span>
                                                    <div style={{ marginBlockStart: 'var(--stack-sm)' }}>
                                                        <AttendanceStrip
                                                            weeks={tutor.attendance?.weeks}
                                                            tooltipText={tutor.attendance?.tooltipText}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Column 2: Reflections owed */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                    <span className="heading-xxs" style={{ color: 'var(--ds-text-subtle)', textTransform: 'none' }}>
                                                        Reflections owed
                                                    </span>
                                                    <span className="metric-lg">
                                                        {tutor.reflectionsOwed?.count ?? 1}
                                                    </span>
                                                    <div style={{ marginBlockStart: 'var(--stack-sm)' }}>
                                                        <Link href={tutor.reflectionsOwed?.href ?? '#reflections'} appearance="default">
                                                            {tutor.reflectionsOwed?.text ?? 'From Tue · 12 of 13 submitted'}
                                                        </Link>
                                                    </div>
                                                </div>

                                                {/* Column 3: Unexcused this term */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                    <span className="heading-xxs" style={{ color: 'var(--ds-text-subtle)', textTransform: 'none' }}>
                                                        Unexcused this term
                                                    </span>
                                                    <span className="metric-lg">
                                                        {tutor.unexcusedThisTerm?.count ?? 2}
                                                    </span>
                                                    <div className="body-sm" style={{ color: 'var(--ds-text-subtle)', marginBlockStart: 'var(--stack-sm)' }}>
                                                        <Tooltip text={tutor.unexcusedThisTerm?.tooltip ?? 'Attendance, last 10 weeks: 2 missed, 1 excused'}>
                                                            <span>{tutor.unexcusedThisTerm?.text ?? '2 unexcused, 1 excused'}</span>
                                                        </Tooltip>
                                                    </div>
                                                </div>

                                                {/* Column 4: Next session */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                    <span className="heading-xxs" style={{ color: 'var(--ds-text-subtle)', textTransform: 'none' }}>
                                                        Next session
                                                    </span>
                                                    <span className="metric-lg">
                                                        {tutor.nextSession?.time ?? 'Fri 9:10'}
                                                    </span>
                                                    <div className="body-sm" style={{ color: 'var(--ds-text-subtle)', marginBlockStart: 'var(--stack-sm)' }}>
                                                        {tutor.nextSession?.text ?? 'Roosevelt Middle · Ms. Park'}
                                                    </div>
                                                </div>
                                            </div>
                                        </Card>
                                    </div>

                                    {/* AI coach review card (4 of 12 columns) */}
                                    <div style={{ gridColumn: 'span 4' }}>
                                        <Card style={{ height: '100%', boxSizing: 'border-box' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                    <span className="heading-sm" style={{ margin: 0 }}>
                                                        AI coach review
                                                    </span>
                                                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                        {tutor.aiCoachReview?.cadence ?? 'every two weeks'}
                                                    </span>
                                                </div>
                                                <div className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>
                                                    {tutor.aiCoachReview?.summary ?? 'November review arrived Nov 16 · next Nov 30.'}
                                                </div>
                                            </div>
                                        </Card>
                                    </div>
                                </div>

                                {/* Tab Panels (8 of 12 columns layout) */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 'var(--inline-xl)' }}>
                                    <div style={{ gridColumn: 'span 8' }}>
                                        {/* PROFILE TAB */}
                                        <Tabs.Panel eventKey="profile">
                                            <Section>
                                                {/* Title Row */}
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBlockEnd: 'var(--stack-lg)' }}>
                                                    <Heading as="h2" size="xl" style={{ margin: 0 }}>
                                                        Profile
                                                    </Heading>
                                                    {!isEditing && (
                                                        <Button
                                                            text="Edit"
                                                            appearance="subtle"
                                                            spacing="compact"
                                                            onClick={handleStartEdit}
                                                        />
                                                    )}
                                                </div>

                                                {/* Read-Only Mode (2 columns) */}
                                                {!isEditing ? (
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--inline-2xl)' }}>
                                                        {/* Left Column */}
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>First name</div>
                                                                <div className="body-default">{formValues.firstName}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Preferred name</div>
                                                                <div className="body-default">{formValues.preferredName}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>PLUS email</div>
                                                                <div className="body-default">{formValues.plusEmail}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>University</div>
                                                                <div className="body-default">{formValues.university}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Languages</div>
                                                                <div className="body-default">{formValues.languages}</div>
                                                            </div>
                                                        </div>

                                                        {/* Right Column */}
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Last name</div>
                                                                <div className="body-default">{formValues.lastName}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Pronouns</div>
                                                                <div className="body-default">{formValues.pronouns}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Slack email</div>
                                                                <div className="body-default">{formValues.slackEmail}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Graduates</div>
                                                                <div className="body-default">{formValues.graduates}</div>
                                                            </div>
                                                            <div>
                                                                <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Year</div>
                                                                <div className="body-default">{formValues.year}</div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    /* Edit Mode (Single column of TextFields) */
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                        <TextField
                                                            name="firstName"
                                                            label="First name"
                                                            value={formValues.firstName}
                                                            onChange={(e) => handleFieldChange('firstName', e.target.value)}
                                                        />
                                                        <TextField
                                                            name="lastName"
                                                            label="Last name"
                                                            value={formValues.lastName}
                                                            onChange={(e) => handleFieldChange('lastName', e.target.value)}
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
                                                            value={formValues.plusEmail}
                                                            onChange={(e) => handleFieldChange('plusEmail', e.target.value)}
                                                        />
                                                        <TextField
                                                            name="slackEmail"
                                                            label="Slack email"
                                                            value={formValues.slackEmail}
                                                            onChange={(e) => handleFieldChange('slackEmail', e.target.value)}
                                                        />
                                                        <TextField
                                                            name="university"
                                                            label="University"
                                                            value={formValues.university}
                                                            onChange={(e) => handleFieldChange('university', e.target.value)}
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

                                                        {/* Save failure notice */}
                                                        {hasSaveFailed && (
                                                            <div style={{ marginBlockStart: 'var(--stack-sm)' }}>
                                                                <SectionMessage
                                                                    appearance="danger"
                                                                    title="Profile didn’t save"
                                                                >
                                                                    Your changes are kept. Check your connection, then Try again.
                                                                </SectionMessage>
                                                            </div>
                                                        )}

                                                        {/* Actions */}
                                                        <div style={{ display: 'flex', gap: 'var(--inline-md)', marginBlockStart: 'var(--stack-md)' }}>
                                                            {hasSaveFailed ? (
                                                                <Button
                                                                    appearance="primary"
                                                                    text="Try again"
                                                                    onClick={handleSaveProfile}
                                                                />
                                                            ) : (
                                                                <Button
                                                                    appearance="primary"
                                                                    text="Save and update"
                                                                    isLoading={isSaving}
                                                                    onClick={handleSaveProfile}
                                                                />
                                                            )}
                                                            <Button
                                                                appearance="default"
                                                                text="Cancel"
                                                                onClick={handleCancelEdit}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </Section>
                                        </Tabs.Panel>

                                        {/* STATUS TAB */}
                                        <Tabs.Panel eventKey="status">
                                            <Section>
                                                <div style={{ marginBlockEnd: 'var(--stack-lg)' }}>
                                                    <Heading as="h2" size="xl" style={{ margin: 0 }}>
                                                        Status
                                                    </Heading>
                                                </div>

                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                                                    <div>
                                                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Clearances</div>
                                                        <div className="body-default">{tutor.clearances ?? 'All on file'}</div>
                                                    </div>
                                                    <div>
                                                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Onboarding</div>
                                                        <div className="body-default">{tutor.onboarding ?? '15 of 15 (10 modules, 5 lessons)'}</div>
                                                    </div>
                                                    <div>
                                                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Role</div>
                                                        <div className="body-default">{tutor.role ?? 'Tutor'}</div>
                                                    </div>
                                                    <div>
                                                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Supervisor</div>
                                                        <div className="body-default">{tutor.supervisor ?? 'Sam Rivera (CMU, last names A to K)'}</div>
                                                    </div>
                                                    <div>
                                                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Tutoring with PLUS since</div>
                                                        <div className="body-default">{tutor.tutoringSince ?? 'Sep 14'}</div>
                                                    </div>
                                                </div>
                                            </Section>
                                        </Tabs.Panel>

                                        {/* SCHEDULE TAB */}
                                        <Tabs.Panel eventKey="schedule">
                                            <Section>
                                                <div style={{ marginBlockEnd: 'var(--stack-lg)' }}>
                                                    <Heading as="h2" size="xl" style={{ margin: 0 }}>
                                                        Schedule
                                                    </Heading>
                                                </div>

                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                                                    {(tutor.schedule ?? []).map((slot) => {
                                                        const tooltipText = `${slot.signedUp} tutors signed up of ${slot.needed} needed`;
                                                        return (
                                                            <div
                                                                key={slot.id || slot.time}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'space-between',
                                                                }}
                                                            >
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                                    <div className="heading-sm" style={{ margin: 0 }}>
                                                                        {slot.time}
                                                                    </div>
                                                                    <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                                                        {slot.location}
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <Tooltip text={tooltipText}>
                                                                        <span
                                                                            tabIndex={0}
                                                                            className="body-sm"
                                                                            style={{
                                                                                color: 'var(--ds-text)',
                                                                                outlineOffset: 'var(--radius-sm)',
                                                                            }}
                                                                        >
                                                                            {`${slot.signedUp} of ${slot.needed} tutors`}
                                                                        </span>
                                                                    </Tooltip>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </Section>
                                        </Tabs.Panel>
                                    </div>
                                </div>
                            </Tabs>
                        </div>
                    </Page>
                </Frame>
            </div>

            {/* Remove Tutor Modal */}
            {isModalOpen && (
                <div
                    ref={modalWrapperRef}
                    style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)' }}
                >
                    <Modal
                        show
                        inline
                        screenWidth="100%"
                        screenHeight="100%"
                        width="6-col"
                        title={`Remove ${tutor.name} from PLUS?`}
                        onClose={handleKeepTutor}
                        primaryButton={{
                            text: removeState === 'failed' ? 'Try again' : 'Remove tutor',
                            appearance: removeState === 'failed' ? 'primary' : 'danger',
                            isLoading: removeState === 'removing',
                            onClick: handleConfirmRemove,
                        }}
                        secondaryButton={{
                            text: 'Keep tutor',
                            onClick: handleKeepTutor,
                        }}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                            {removeState === 'failed' && (
                                <SectionMessage
                                    appearance="danger"
                                    title={`${tutor.name} wasn’t removed`}
                                >
                                    Nothing changed. Check your connection, then Try again.
                                </SectionMessage>
                            )}
                            <p style={{ margin: 0, color: 'var(--ds-text)' }}>
                                {tutor.removeImpact ?? `He leaves Tue 1:40 Lincoln and Fri 9:10 Roosevelt; both seats go to fill-ins. His reflections and attendance stay in the record.`}
                            </p>
                        </div>
                    </Modal>
                </div>
            )}
        </div>
    );
};

TutorRecordPage.propTypes = {
    /** The tutor record to display */
    tutor: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        firstName: PropTypes.string,
        lastName: PropTypes.string,
        preferredName: PropTypes.string,
        pronouns: PropTypes.string,
        plusEmail: PropTypes.string,
        slackEmail: PropTypes.string,
        university: PropTypes.string,
        graduates: PropTypes.string,
        languages: PropTypes.string,
        year: PropTypes.string,
        status: PropTypes.string,
        role: PropTypes.string,
        supervisor: PropTypes.string,
        tutoringSince: PropTypes.string,
        clearances: PropTypes.string,
        onboarding: PropTypes.string,
        attendance: PropTypes.object,
        reflectionsOwed: PropTypes.object,
        unexcusedThisTerm: PropTypes.object,
        nextSession: PropTypes.object,
        aiCoachReview: PropTypes.object,
        schedule: PropTypes.arrayOf(PropTypes.object),
        removeImpact: PropTypes.string,
    }),
    /** Supervisor account */
    account: PropTypes.object,
    /** Inbox notification count */
    inboxCount: PropTypes.number,
    /** Inbox callback */
    onInbox: PropTypes.func,
    /** Active tab key ('profile' | 'status' | 'schedule') */
    tab: PropTypes.oneOf(['profile', 'status', 'schedule', 'Profile', 'Status', 'Schedule']),
    /** Default tab key if uncontrolled */
    defaultTab: PropTypes.string,
    /** Tab change callback */
    onTabChange: PropTypes.func,
    /** Profile state */
    profileStatus: PropTypes.oneOf(['view', 'editing', 'saving', 'saved', 'failed']),
    /** Profile edit callback */
    onEditProfile: PropTypes.func,
    /** Profile save callback with form values */
    onSaveProfile: PropTypes.func,
    /** Profile cancel edit callback */
    onCancelEdit: PropTypes.func,
    /** Remove state */
    removeStatus: PropTypes.oneOf(['idle', 'confirming', 'removing', 'failed']),
    /** Remove callback */
    onRemove: PropTypes.func,
    /** Confirm remove callback */
    onConfirmRemove: PropTypes.func,
    /** Keep tutor / dismiss remove modal callback */
    onKeepTutor: PropTypes.func,
    /** Load status */
    status: PropTypes.oneOf(['ready', 'loading', 'failed', 'error']),
    /** Load status alias */
    loadStatus: PropTypes.oneOf(['ready', 'loading', 'failed', 'error']),
    /** Retry callback when load failed */
    onRetry: PropTypes.func,
    /** Close callback for Sidebar session item */
    onClose: PropTypes.func,
    /** Breadcrumb Back callback */
    onBack: PropTypes.func,
};

export default TutorRecordPage;
