import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    Button,
    FileUpload,
    FooterActions,
    Heading,
    Icon,
    Link,
    ProgressBar,
    SectionMessage,
    Select,
    StaticTable,
    Tabs,
    TextField,
    VisuallyHidden,
    Modal,
    RowAction,
    useBlockedSubmit,
} from '@/components';

import { usePageNarrow, useWindowNarrow } from '@/lib/pageWidth';
import { LINK_OUTDENT } from '@/flows/shared/linkOutdent.js';

import {
    CSV_INITIAL_ATTENTION_ROWS,
    CSV_INITIAL_SUMMARY,
    CSV_PARSED_FILENAME,
    CSV_SAMPLE_FILENAME,
    CSV_TEMPLATE_COLUMNS,
    DUPLICATE_EMAIL,
    SAMPLE_DUPLICATE_TUTOR,
    UNIVERSITY_SELECT_OPTIONS,
    getAssignedSupervisor,
    toIdSlug,
} from './fixtures.js';

const isValidEmail = (val) => {
    if (!val) return false;
    const trimmed = val.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
};

/**
 * AddTutorsModal: The modal that adds tutors to PLUS, one at a time or many from a CSV file.
 *
 * Anatomy:
 * - 8 columns wide Modal
 * - Tabs: "Individual tutor" or "Multiple tutors"
 * - Individual: First name, Last name, University, PLUS account email, Assigned supervisor (read-only)
 * - Multiple: Template download + preview, upload drop zone, parsing progress, and review with attention rows
 */
export default function AddTutorsModal({
    show = false,
    onClose,
    inline = false,
    defaultActiveTab,
    initialTab = 'individual',
    defaultStep,
    step: initialStep = 'upload',
    defaultFailed,
    failed = false,
    defaultTried,
    tried: initialTried = false,
    defaultAttentionRows,
    initialValues,
    onSuccess,
    onImport,
    onOpenTutor,
    onDownloadTemplate,
    onFlag,
    flagSlot,
    takenEmails = [],
    existingTutors = [],
    onDraftChange,
}) {
    const id = useId();
    const windowNarrow = useWindowNarrow();
    const pageNarrow = usePageNarrow();
    const isNarrow = windowNarrow || pageNarrow;

    // Tab state (uncontrolled with initial default, driven via Modal tabs)
    const [activeTab, setActiveTab] = useState(defaultActiveTab ?? initialTab);

    // Multiple tutors step state: 'upload' | 'parsing' | 'rows'
    const [step, setStep] = useState(defaultStep ?? initialStep);
    const [isSimulatedParsing, setIsSimulatedParsing] = useState(false);

    // Individual form fields
    const [firstName, setFirstName] = useState(initialValues?.firstName ?? '');
    const [lastName, setLastName] = useState(initialValues?.lastName ?? '');
    const [university, setUniversity] = useState(initialValues?.university ?? 'Carnegie Mellon');
    const [email, setEmail] = useState(initialValues?.email ?? '');
    const [tried, setTried] = useState(defaultTried ?? initialTried);
    const [isFailed, setIsFailed] = useState(defaultFailed ?? failed);
    const individualForm = useRef(null);
    const { showFirstField } = useBlockedSubmit(individualForm);

    const prevInitialValuesRef = useRef(initialValues);
    useEffect(() => {
        if (prevInitialValuesRef.current !== initialValues) {
            prevInitialValuesRef.current = initialValues;
            setFirstName(initialValues?.firstName ?? '');
            setLastName(initialValues?.lastName ?? '');
            setUniversity(initialValues?.university ?? 'Carnegie Mellon');
            setEmail(initialValues?.email ?? '');
        }
    }, [initialValues]);

    // Focus First name when the modal opens on the Individual tab, not on a tab switch.
    useEffect(() => {
        if (show && activeTab === 'individual') {
            const timer = setTimeout(() => {
                const input = individualForm.current?.querySelector('input');
                input?.focus();
            }, 0);
            return () => clearTimeout(timer);
        }
    }, [show]); // eslint-disable-line react-hooks/exhaustive-deps

    // Multiple tutors review state (driven from fixtures)
    const totalRows = CSV_INITIAL_SUMMARY.totalRows;
    const [attentionRows, setAttentionRows] = useState(() => defaultAttentionRows ?? CSV_INITIAL_ATTENTION_ROWS);
    const [readyCount, setReadyCount] = useState(CSV_INITIAL_SUMMARY.readyCount);
    const [breakdown, setBreakdown] = useState(CSV_INITIAL_SUMMARY.breakdown);
    const [emailFixes, setEmailFixes] = useState(() => {
        const initial = {};
        for (const row of defaultAttentionRows ?? CSV_INITIAL_ATTENTION_ROWS) {
            if (row.fixType === 'email') {
                initial[row.id] = row.initialValue ?? '';
            }
        }
        return initial;
    });
    const [openRow, setOpenRow] = useState(null);

    const listRef = useRef(null);
    const headingRef = useRef(null);
    const pendingFocusRef = useRef(null);

    // Move focus to next/prev row header or heading when a row is removed on a phone.
    useLayoutEffect(() => {
        if (!pendingFocusRef.current) return;
        const pending = pendingFocusRef.current;
        pendingFocusRef.current = null;

        if (pending.empty) {
            headingRef.current?.focus({ preventScroll: true });
        } else if (pending.targetId && listRef.current) {
            const targetRow = listRef.current.querySelector(`[data-row-id="${pending.targetId}"]`);
            const trigger = targetRow?.querySelector('.plus-accordion-trigger') || targetRow?.querySelector('button');
            trigger?.focus({ preventScroll: true });
        }
    });

    // Simulated parsing timer: only active when transitioned during interaction
    useEffect(() => {
        if (isSimulatedParsing) {
            const timer = setTimeout(() => {
                setStep('rows');
                setIsSimulatedParsing(false);
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [isSimulatedParsing]);

    // Computed supervisor
    const supervisor = useMemo(() => {
        return getAssignedSupervisor(university, lastName);
    }, [university, lastName]);

    // Validation checks
    const trimmedEmail = email.trim();
    const isEmailBad = tried && Boolean(trimmedEmail) && !isValidEmail(trimmedEmail);
    const matchedTutor = useMemo(() => {
        if (!trimmedEmail) return null;
        if (trimmedEmail.toLowerCase() === DUPLICATE_EMAIL.toLowerCase()) return SAMPLE_DUPLICATE_TUTOR;
        return existingTutors.find((t) => (t.plusEmail || t.email)?.trim().toLowerCase() === trimmedEmail.toLowerCase()) || null;
    }, [trimmedEmail, existingTutors]);
    const isDuplicateEmail = Boolean(trimmedEmail) && (
        Boolean(matchedTutor) || takenEmails.some((e) => e && e.trim().toLowerCase() === trimmedEmail.toLowerCase())
    );
    const isFirstNameEmpty = tried && !firstName.trim();
    const isLastNameEmpty = tried && !lastName.trim();
    const isEmailEmpty = tried && !trimmedEmail;

    // Handlers for multiple tutors flow
    const handleFileChosen = () => {
        setStep('parsing');
        setIsSimulatedParsing(true);
    };

    const handleResetFile = () => {
        setStep('upload');
        setIsSimulatedParsing(false);
        setOpenRow(null);
    };

    const handleDownloadTemplateClick = () => {
        onDownloadTemplate?.();
        onFlag?.({
            id: `template-${Date.now()}`,
            title: 'Downloaded CSV template',
            description: 'plus-tutors-template.csv',
        });
    };

    const handleDownloadAttentionRows = () => {
        onFlag?.({
            id: `errors-${Date.now()}`,
            title: `Downloaded ${attentionRows.length} ${attentionRows.length === 1 ? 'row that needs' : 'rows that need'} attention`,
            description: 'fall-2026-tutors-errors.csv',
        });
    };

    const removeAttentionRow = (rowId) => {
        setOpenRow(null);
        if (isNarrow) {
            const active = document.activeElement;
            const rowElement = listRef.current?.querySelector(`[data-row-id="${rowId}"]`);
            // A blur has already left the row, so focus goes where the person sends it.
            const shouldRecover = rowElement?.contains(active);
            if (shouldRecover) {
                const idx = attentionRows.findIndex((r) => r.id === rowId);
                const remaining = attentionRows.filter((r) => r.id !== rowId);
                if (remaining.length === 0) {
                    pendingFocusRef.current = { empty: true };
                } else {
                    const targetIdx = Math.min(idx, remaining.length - 1);
                    pendingFocusRef.current = { targetId: remaining[targetIdx].id };
                }
            }
        }
        setAttentionRows((prev) => prev.filter((r) => r.id !== rowId));
    };

    const handleEmailFixChange = (rowId, val) => {
        setEmailFixes((prev) => ({ ...prev, [rowId]: val }));
    };

    const handleEmailFixSubmit = (row) => {
        const currentVal = emailFixes[row.id] ?? '';
        if (currentVal.trim().includes('@') && currentVal.trim().includes('.')) {
            removeAttentionRow(row.id);
            setReadyCount((prev) => prev + 1);
            if (row.university) {
                setBreakdown((prev) => ({
                    ...prev,
                    [row.university]: (prev[row.university] ?? 0) + 1,
                }));
            }
        }
    };

    const handleFixUniversity = (rowId, suggestedUniversity, targetUniv) => {
        removeAttentionRow(rowId);
        setReadyCount((prev) => prev + 1);
        const univKey = suggestedUniversity ?? targetUniv;
        if (univKey) {
            setBreakdown((prev) => ({
                ...prev,
                [univKey]: (prev[univKey] ?? 0) + 1,
            }));
        }
    };

    // Primary button submission
    const handleClose = (event) => {
        onDraftChange?.({ firstName, lastName, university, email });
        onClose?.(event, { firstName, lastName, university, email });
    };

    const handlePrimaryClick = () => {
        if (activeTab === 'individual') {
            if (isFailed) {
                setIsFailed(false);
            }
            setTried(true);
            if (!firstName.trim() || !lastName.trim() || !trimmedEmail || !isValidEmail(trimmedEmail) || isDuplicateEmail) {
                showFirstField();
                return;
            }
            onSuccess?.({
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                university,
                email: trimmedEmail,
                supervisor,
            });
            onClose?.();
        } else if (activeTab === 'multiple') {
            if (step !== 'rows') return;
            const total = CSV_INITIAL_SUMMARY.totalRows ?? 24;
            const skipped = Math.max(0, total - readyCount);
            onImport?.({
                type: 'multiple',
                addedCount: readyCount,
                skippedCount: skipped,
            });
            onClose?.();
        }
    };

    // Footer button configuration
    const isPrimaryDisabled = activeTab === 'multiple' && (step === 'upload' || step === 'parsing');
    const primaryButtonText = activeTab === 'individual'
        ? (isFailed ? 'Try again' : 'Add tutor')
        : (step === 'rows' ? `Import ${readyCount} tutors` : 'Import tutors');

    // Individual Tab Content
    const renderIndividualTab = () => (
        <div ref={individualForm} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', position: 'relative' }}>
            {isFailed && (
                <SectionMessage appearance="danger" title="Tutor wasn’t added" dismissible={false}>
                    Your entries are kept. Check your connection, then Try again.
                </SectionMessage>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 'var(--grid-gutter)',
                    }}
                >
                    <TextField
                        id={`${id}-first-name`}
                        label="First name"
                        data-autofocus
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        invalid={isFirstNameEmpty}
                        errorMessage={isFirstNameEmpty ? 'Enter a first name' : undefined}
                    />

                    <TextField
                        id={`${id}-last-name`}
                        label="Last name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        invalid={isLastNameEmpty}
                        errorMessage={isLastNameEmpty ? 'Enter a last name' : undefined}
                    />

                    <Select
                        id={`${id}-university`}
                        label="University"
                        options={UNIVERSITY_SELECT_OPTIONS}
                        value={university}
                        onValueChange={(val) => setUniversity(val)}
                        isSearchable={false}
                        clearable={false}
                    />

                    <div style={{ gridColumn: 'span 2' }}>
                        <TextField
                            id={`${id}-email`}
                            label="PLUS account email"
                            type="email"
                            placeholder="name@example.edu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            invalid={isEmailEmpty || isEmailBad || isDuplicateEmail}
                            errorMessage={
                                isDuplicateEmail ? (
                                    matchedTutor ? (
                                        <span>
                                            Use a different email, or{' '}
                                            <Link
                                                href={`#tutor-${matchedTutor.id || toIdSlug(matchedTutor.name || `${matchedTutor.firstName} ${matchedTutor.lastName}`)}`}
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    onOpenTutor?.(matchedTutor);
                                                }}
                                            >
                                                open {matchedTutor.name || `${matchedTutor.firstName} ${matchedTutor.lastName}`}’s profile
                                            </Link>
                                            .
                                        </span>
                                    ) : (
                                        'Use a different email'
                                    )
                                ) : isEmailBad ? (
                                    'Add the domain, like @example.edu'
                                ) : isEmailEmpty ? (
                                    'Enter an email'
                                ) : undefined
                            }
                            caption={
                                !isDuplicateEmail && !isEmailEmpty && !isEmailBad
                                    ? "They'll get an email invite to log in with Google."
                                    : undefined
                            }
                        />
                    </div>

                    <TextField
                        id={`${id}-supervisor`}
                        label="Assigned supervisor"
                        value={supervisor}
                        readOnly
                        placeholder="—"
                        caption="Set by the supervisor rule for the tutor’s university and last name."
                    />
                </div>
            </div>
        </div>
    );

    const getRowSummary = (row) => {
        if (row.fixType === 'replace-university') {
            const match = row.issue?.match(/[“"]([^”"]+)[”"]/);
            if (match) return `We don’t know “${match[1]}”`;
        }
        return row.issue;
    };

    // In the table each row asks one word. On a phone the fix sits in its own fold, so it says the whole of it.
    const rowWord = (word, row, onClick) => (
        <RowAction word={word} label={`${word === 'Skip' ? 'Skip duplicate' : `Fix: ${row.fixLabel?.replace(/^Use/, 'use') ?? `use ${row.suggestedValue}`}`} for ${row.name}`} width="fill" onClick={onClick} />
    );

    const renderFixControl = (row, isPhone = false) => {
        if (row.fixType === 'skip') {
            if (!isPhone) return rowWord('Skip', row, () => removeAttentionRow(row.id));
            return (
                <Button
                    appearance="default"
                    spacing="compact"
                    text={row.fixLabel ?? 'Skip duplicate'}
                    onClick={() => removeAttentionRow(row.id)}
                />
            );
        }
        if (row.fixType === 'email') {
            const currentVal = emailFixes[row.id] ?? '';
            const isEmailValid = currentVal.includes('@') && currentVal.includes('.');
            return (
                <TextField
                    label={isPhone ? 'Email' : undefined}
                    spacing="compact"
                    invalid={Boolean(currentVal && !isEmailValid)}
                    value={currentVal}
                    onChange={(e) => handleEmailFixChange(row.id, e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleEmailFixSubmit(row);
                        }
                    }}
                    onBlur={() => handleEmailFixSubmit(row)}
                    aria-label={`Email for ${row.name}`}
                    placeholder="name@example.edu"
                />
            );
        }
        if (row.fixType === 'replace-university' || row.fixType === 'button') {
            if (!isPhone) return rowWord('Fix', row, () => handleFixUniversity(row.id, row.suggestedValue, row.university));
            return (
                <Button
                    appearance="default"
                    spacing="compact"
                    text={row.fixLabel ?? `Use ${row.suggestedValue}`}
                    onClick={() => handleFixUniversity(row.id, row.suggestedValue, row.university)}
                />
            );
        }
        return null;
    };

    const narrowHeadingText = attentionRows.length > 0
        ? `${attentionRows.length} of ${totalRows} tutors ${attentionRows.length === 1 ? 'needs' : 'need'} a fix`
        : `${readyCount} ${readyCount === 1 ? 'tutor is' : 'tutors are'} ready`;

    const renderNarrowRows = () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', position: 'relative' }}>
            <div ref={headingRef} tabIndex={-1} style={{ outline: 'none' }}>
                <Heading id={`${id}-narrow-heading`} as="h2" size="sm">
                    {narrowHeadingText}
                </Heading>
            </div>
            <div ref={listRef}>
                {attentionRows.length > 0 && (
                    <Accordion
                        appearance="grouped"
                        value={openRow ? [openRow] : []}
                        onValueChange={(key) => setOpenRow(key)}
                        aria-labelledby={`${id}-narrow-heading`}
                    >
                        {attentionRows.map((row) => (
                            <Accordion.Item
                                key={row.id}
                                value={row.id}
                                data-row-id={row.id}
                                header={row.name}
                                summary={getRowSummary(row)}
                            >
                                {renderFixControl(row, true)}
                            </Accordion.Item>
                        ))}
                    </Accordion>
                )}
            </div>
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 'var(--inline-md)',
                    marginInlineStart: LINK_OUTDENT,
                }}
            >
                {attentionRows.length > 0 && (
                    <Button
                        appearance="link"
                        spacing="compact"
                        text={`Download ${attentionRows.length} ${attentionRows.length === 1 ? 'row' : 'rows'}`}
                        onClick={handleDownloadAttentionRows}
                    />
                )}
                <Button
                    appearance="link"
                    spacing="compact"
                    text="Use a different file"
                    onClick={handleResetFile}
                />
            </div>
        </div>
    );

    // Multiple Tab Content
    const renderMultipleTab = () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', position: 'relative' }}>
            {step === 'upload' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Heading as="h2" size="sm">Get the template</Heading>
                            <Button
                                appearance="default"
                                spacing="compact"
                                iconBefore="download"
                                text="Download template"
                                onClick={handleDownloadTemplateClick}
                            />
                        </div>

                        <StaticTable
                            bordered
                            aria-label="CSV template columns"
                            headers={CSV_TEMPLATE_COLUMNS.map((col) => col.name)}
                            rows={[[...CSV_TEMPLATE_COLUMNS.map((col) => col.sample)]]}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <Heading as="h2" size="sm">Upload your CSV</Heading>
                        <FileUpload
                            buttonText="Choose file"
                            description="CSV file, up to 200 rows"
                            accept=".csv"
                            onValueChange={handleFileChosen}
                        />
                    </div>
                </div>
            )}

            {step === 'parsing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Heading as="h2" size="sm">Get the template</Heading>
                            <Button
                                appearance="default"
                                spacing="compact"
                                iconBefore="download"
                                text="Download template"
                                onClick={handleDownloadTemplateClick}
                            />
                        </div>

                        <StaticTable
                            bordered
                            aria-label="CSV template columns"
                            headers={CSV_TEMPLATE_COLUMNS.map((col) => col.name)}
                            rows={[[...CSV_TEMPLATE_COLUMNS.map((col) => col.sample)]]}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <Heading as="h2" size="sm">Upload your CSV</Heading>
                        <div
                            style={{
                                border: 'var(--border-width-default) dashed var(--ds-border)',
                                borderRadius: 'var(--radius-lg)',
                                padding: 'var(--card-pad)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 'var(--stack-sm)',
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 'var(--stack-sm)',
                                    width: '100%',
                                    maxWidth: 'var(--width-3000)',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                        <Icon name="file-csv" style={{ color: 'var(--ds-icon-brand)' }} />
                                        <span style={{ fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                            {CSV_SAMPLE_FILENAME}
                                        </span>
                                    </div>
                                    <span style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                                        68%
                                    </span>
                                </div>
                                <div style={{ width: '100%' }}>
                                    <ProgressBar value={68} ariaLabel="Checking 24 rows" />
                                </div>
                                <span style={{ color: 'var(--ds-text-subtlest)' }}>
                                    Checking 24 rows against universities and current tutors…
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {step === 'rows' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                <Icon name="file-csv" style={{ color: 'var(--ds-icon-brand)' }} />
                                <span style={{ fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                    {CSV_PARSED_FILENAME}
                                </span>
                                <span style={{ color: 'var(--ds-text-subtle)' }}> · 24 rows</span>
                            </div>
                            <Button
                                appearance="link"
                                spacing="compact"
                                text="Use a different file"
                                onClick={handleResetFile}
                            />
                        </div>

                        {attentionRows.length > 0 && (
                            <SectionMessage
                                appearance="warning"
                                title={`${attentionRows.length} ${attentionRows.length === 1 ? 'row needs' : 'rows need'} attention`}
                                actions={[
                                    {
                                        text: `Download ${attentionRows.length} ${attentionRows.length === 1 ? 'row' : 'rows'}`,
                                        onClick: handleDownloadAttentionRows,
                                    },
                                ]}
                                dismissible={false}
                            />
                        )}

                        {attentionRows.length > 0 && (
                            <StaticTable
                                headers={[
                                    { text: 'Tutor', width: 'calc(var(--width-500) * 1.5)' },
                                    'Issue',
                                    { text: <VisuallyHidden>Fix</VisuallyHidden>, width: 'calc(var(--width-500) * 2.5)' },
                                ]}
                                rows={attentionRows.map((row) => {
                                    const fixControl = renderFixControl(row);

                                    return [
                                        {
                                            content: row.name,
                                            emphasis: 'title',
                                        },
                                        {
                                            content: row.issue,
                                            overflow: 'wrap',
                                            state: row.issueTone === 'danger' ? 'error' : 'rest',
                                            style: row.issueTone === 'subtle' ? { color: 'var(--ds-text-subtle)' } : undefined,
                                        },
                                        {
                                            content: fixControl,
                                            overflow: 'wrap',
                                        },
                                    ];
                                })}
                            />
                        )}

                        <SectionMessage appearance="success" dismissible={false}>
                            <strong>{`${readyCount} tutors ready to import`}</strong>
                            {` · ${breakdown['Carnegie Mellon']} Carnegie Mellon, ${breakdown.Pitt} Pitt, ${breakdown.Duquesne} Duquesne`}
                        </SectionMessage>

                        {readyCount === 21 && (
                            <p style={{ margin: 0, marginTop: 'var(--stack-sm)', color: 'var(--ds-text-subtle)' }}>
                                New tutors go to the supervisor for their university and last name: 7 of these 21 are yours (CMU, A to K).
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <Modal
            open={show}
            inline={inline}
            width="8-col"
            title="Add a new tutor"
            onOpenChange={(open, details) => !open && handleClose(details.event)}
            footer={(
                <FooterActions>
                    <Button
                        text="Not now"
                        appearance="default"
                        onClick={handleClose}
                        className="plus-dialog-button plus-dialog-button-secondary"
                    />
                    <Button
                        text={primaryButtonText}
                        appearance="primary"
                        onClick={handlePrimaryClick}
                        disabled={isPrimaryDisabled}
                        data-agent-confirm={activeTab === 'individual' ? 'Adds the tutor\nSends them an invite' : `Adds ${readyCount} ${readyCount === 1 ? 'tutor' : 'tutors'}\nGives each one a supervisor`}
                        className="plus-dialog-button plus-dialog-button-primary"
                    />
                </FooterActions>
            )}
        >
            {isNarrow && activeTab === 'multiple' && step === 'rows' ? (
                renderNarrowRows()
            ) : (
                <Tabs
                    appearance="pill"
                    aria-label="Add method"
                    value={activeTab}
                    onValueChange={(key) => setActiveTab(key)}
                    style={{ width: '100%' }}
                >
                    <Tabs.Tab value="individual">Individual tutor</Tabs.Tab>
                    <Tabs.Tab value="multiple">Multiple tutors</Tabs.Tab>
                    <Tabs.Panel value="individual" style={{ width: '100%' }}>
                        {renderIndividualTab()}
                    </Tabs.Panel>
                    <Tabs.Panel value="multiple" style={{ width: '100%' }}>
                        {renderMultipleTab()}
                    </Tabs.Panel>
                </Tabs>
            )}
            {/* The page's Flags move here while the pop-up is open, so Tab reaches them and focus comes back here. */}
            <div ref={flagSlot} />
        </Modal>
    );
}

AddTutorsModal.propTypes = {
    show: PropTypes.bool,
    onClose: PropTypes.func,
    inline: PropTypes.bool,
    defaultActiveTab: PropTypes.oneOf(['individual', 'multiple']),
    initialTab: PropTypes.oneOf(['individual', 'multiple']),
    defaultStep: PropTypes.oneOf(['upload', 'parsing', 'rows']),
    step: PropTypes.oneOf(['upload', 'parsing', 'rows']),
    defaultFailed: PropTypes.bool,
    failed: PropTypes.bool,
    defaultTried: PropTypes.bool,
    tried: PropTypes.bool,
    /** Attention rows to start with in the multiple tutors review step. */
    defaultAttentionRows: PropTypes.arrayOf(PropTypes.object),
    initialValues: PropTypes.shape({
        firstName: PropTypes.string,
        lastName: PropTypes.string,
        university: PropTypes.string,
        email: PropTypes.string,
    }),
    onSuccess: PropTypes.func,
    onImport: PropTypes.func,
    onOpenTutor: PropTypes.func,
    onDownloadTemplate: PropTypes.func,
    /** Called with a Flag to show, `{ id, title, description }`, when a download starts. */
    onFlag: PropTypes.func,
    /** The ref of the element the page's Flags move into while the pop-up is open. */
    flagSlot: PropTypes.func,
};
