import React from 'react';
import PropTypes from 'prop-types';

import { Button, DrillStack, FooterActions, Modal } from '@/components';
import { OverFrame } from '../../shared/FrameOverlay.jsx';

import { TutorsPageBody } from './TutorsPage.jsx';
import { TutorRecordPageBody } from './TutorRecordPage.jsx';

/**
 * Shared Tutors area views (list view and record view), connected to DrillStack
 * and fed by useTutorsSession.
 */
export const TutorsViews = ({
    session,
    account,
    inboxCount,
    onExport,
    onImportTutorsSuccess,
    onInbox,
    onBackToList,
    missedDecisions,
    onDecideMissed,
    defaultExportModal = false,
    defaultAddTutorsModal = false,
    recordWrapper = (children) => (
        <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
            {children}
        </div>
    ),
}) => (
    <>
        <DrillStack
            controller={session.drillController}
        renderView={(entry, controller) => {
            if (entry.key === 'record') {
                const tutorId = entry.tutorId;
                const record = session.getRecord(tutorId);
                const loadStatus = (!record || session.recordLoadStatus === 'failed') ? 'failed' : session.recordLoadStatus;

                const body = (
                    <TutorRecordPageBody
                        tutor={record}
                        missedDecisions={missedDecisions}
                        onDecideMissed={onDecideMissed}
                        account={account}
                        inboxCount={inboxCount}
                        tab={session.recordTab}
                        onTabChange={session.setRecordTab}
                        profileStatus={session.profileStatus}
                        onEditProfile={session.handleEditProfile}
                        onSaveProfile={(formValues) => session.handleSaveProfile(formValues, tutorId)}
                        onCancelEdit={session.handleCancelEdit}
                        removeStatus={session.removeStatus}
                        onRemove={session.handleRemove}
                        onConfirmRemove={() => session.handleConfirmRemove(tutorId)}
                        onKeepTutor={session.handleKeepTutor}
                        loadStatus={loadStatus}
                        onRetry={session.handleRetryRecord}
                        onBack={() => {
                            controller.climb();
                            onBackToList?.();
                        }}
                        onClose={() => {
                            controller.climb();
                            onBackToList?.();
                        }}
                        onInbox={onInbox}
                        takenEmails={session.tutorsList?.map((t) => t.plusEmail || t.email).filter(Boolean)}
                        onDirtyChange={session.setIsRecordDirty}
                        onBeforeLeave={session.confirmLeave}
                    />
                );

                return recordWrapper ? recordWrapper(body) : body;
            }

            return (
                <TutorsPageBody
                    tutors={session.tutorsList}
                    status={session.listStatus}
                    account={account}
                    inboxCount={inboxCount}
                    view={session.view}
                    onViewChange={session.handleViewChange}
                    filters={session.filters}
                    onFilterChange={session.handleFilterChange}
                    search={session.search}
                    onSearchChange={session.handleSearchChange}
                    sortKey={session.sort.key}
                    sortOrder={session.sort.order}
                    onSort={session.handleSort}
                    selectedRowKeys={session.selectedRowKeys}
                    onSelectionChange={session.setSelectedRowKeys}
                    page={session.page}
                    onPageChange={session.setPage}
                    defaultExportModal={defaultExportModal}
                    defaultAddTutorsModal={defaultAddTutorsModal}
                    remindResult={session.remindResult}
                    onOpenTutor={(tutorId) => session.handleOpenTutor(tutorId)}
                    onRemind={session.handleRemind}
                    onRemindSelected={session.handleRemindSelected}
                    onDismissRemindResult={session.handleDismissRemindResult}
                    removeResult={session.removeResult}
                    onDismissRemoveResult={session.handleDismissRemoveResult}
                    onExport={onExport}
                    onRetry={session.handleRetryList}
                    onAddTutorsSuccess={session.handleAddTutorSuccess}
                    onImportTutorsSuccess={session.handleImportTutorsSuccess || onImportTutorsSuccess}
                    onInbox={onInbox}
                />
            );
        }}
    />
    {session.pendingDiscardAction && (
        <OverFrame>
            <Modal
                type="confirm"
                open
                inline
                width="6-col"
                title="Discard edits?"
                onOpenChange={(open) => !open && session.handleCancelDiscard()}
                footer={(
                    <FooterActions>
                        <Button
                            appearance="default"
                            text="Back"
                            onClick={session.handleCancelDiscard}
                        />
                        <Button
                            appearance="danger"
                            text="Discard"
                            onClick={session.handleConfirmDiscard}
                        />
                    </FooterActions>
                )}
            >
                <p className="body-default" style={{ margin: 0 }}>
                    {`Your edits to ${session.activeRecordName}’s record are not saved.`}
                </p>
            </Modal>
        </OverFrame>
    )}
</>
);

TutorsViews.propTypes = {
    /** Session object returned by useTutorsSession. */
    session: PropTypes.object.isRequired,
    /** The logged in user account. */
    account: PropTypes.object,
    /** Inbox notification count. */
    inboxCount: PropTypes.number,
    /** Handler for export. */
    onExport: PropTypes.func,
    /** Handler for import tutors success. */
    onImportTutorsSuccess: PropTypes.func,
    /** Handler for inbox navigation. */
    onInbox: PropTypes.func,
    /** Handler called when navigating back to list. */
    onBackToList: PropTypes.func,
    /** Missed sessions decided this visit, by record id. */
    missedDecisions: PropTypes.object,
    /** `(record, outcome)`: a missed session was decided on a record. */
    onDecideMissed: PropTypes.func,
    /** Default open state of export modal. */
    defaultExportModal: PropTypes.bool,
    /** Default open state of add tutors modal. */
    defaultAddTutorsModal: PropTypes.bool,
    /** Optional wrapper for the drilled record view. */
    recordWrapper: PropTypes.func,
};

export default TutorsViews;
