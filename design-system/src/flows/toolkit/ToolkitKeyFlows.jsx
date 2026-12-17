import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

export const PART_LINKS = {
    'Due banner': 'screens-toolkit-reflections-reflection-due-card--part-page-story',
    'Charts': 'screens-toolkit-reflections-reflection-charts-card--part-page-story',
    'Reflections table': 'screens-toolkit-reflections-reflections-table--part-page-story',
    'Session information': 'screens-toolkit-reflection-session-info-card--part-page-story',
    'Recording upload': 'screens-toolkit-reflection-recording-upload-section--part-page-story',
    'Student questions': 'screens-toolkit-reflection-student-questions-section--part-page-story',
    'AI note cleanup': 'screens-toolkit-reflection-ai-note-cleanup--part-page-story',
    'AI follow-up question': 'screens-toolkit-reflection-ai-question-block--part-page-story',
    'Whole session questions': 'screens-toolkit-reflection-whole-session-section--part-page-story',
    'Form feedback': 'screens-toolkit-reflection-form-feedback-section--part-page-story',
    'Roster changes you sent': 'screens-toolkit-reflection-roster-recap-section--part-page-story',
    'Submitted modal': 'screens-toolkit-reflection-submitted-modal--part-page-story',
    'Report what happened': 'screens-toolkit-report-what-happened-report-card--part-page-story',
    'No-show': 'screens-toolkit-no-show-no-show-modal--part-page-story',
    'Sessions list': 'screens-toolkit-sessions-sessions-table--part-page-story',
    'Take a fill-in': 'screens-toolkit-sessions-fill-in-flag--part-page-story',
    'Sign up': 'screens-toolkit-sessions-sign-up-modal--part-page-story',
    'Call off': 'screens-toolkit-sessions-call-off-modal--part-page-story',
    'Calendar sync': 'screens-toolkit-sessions-calendar-sync-modal--part-page-story',
    'Reflection due card': 'screens-toolkit-reflections-reflection-due-card--part-page-story',
    'Reflection charts card': 'screens-toolkit-reflections-reflection-charts-card--part-page-story',
    'Session info card': 'screens-toolkit-reflection-session-info-card--part-page-story',
    'Recording upload section': 'screens-toolkit-reflection-recording-upload-section--part-page-story',
    'Student questions section': 'screens-toolkit-reflection-student-questions-section--part-page-story',
    'AI question block': 'screens-toolkit-reflection-ai-question-block--part-page-story',
    'Whole session section': 'screens-toolkit-reflection-whole-session-section--part-page-story',
    'Form feedback section': 'screens-toolkit-reflection-form-feedback-section--part-page-story',
    'Roster recap section': 'screens-toolkit-reflection-roster-recap-section--part-page-story',
    'Report card': 'screens-toolkit-report-what-happened-report-card--part-page-story',
    'No-show modal': 'screens-toolkit-no-show-no-show-modal--part-page-story',
    'Sessions table': 'screens-toolkit-sessions-sessions-table--part-page-story',
    'Fill-in flag': 'screens-toolkit-sessions-fill-in-flag--part-page-story',
    'Sign-up modal': 'screens-toolkit-sessions-sign-up-modal--part-page-story',
    'Call-off modal': 'screens-toolkit-sessions-call-off-modal--part-page-story',
    'Calendar sync modal': 'screens-toolkit-sessions-calendar-sync-modal--part-page-story',
};

/**
 * Key flows across Toolkit: Reflections, Reflection, Report what happened, No-show and the session view.
 * Walk titles, steps, Part links, and "Done when" lines copied from TKR-Flows.txt; the session view's walk among them (its first step so far).
 */
export const KEY_FLOWS = [
    {
        id: 'reflections-list',
        title: 'As a tutor, I want to see which reflections I owe, my 24-hour on-time progress, and my past-week student ratings so that I can catch up and spot students who need support.',
        category: 'Happy path',
        tagColor: 'green',
        steps: [
            {
                number: 1,
                text: 'Open Toolkit › Reflections and read the top card for the owed count, oldest owed date, 24-hour on-time meter, and primary Write reflection button.',
                parts: ['Due banner'],
            },
            {
                number: 2,
                text: 'Review the Past week charts (Session ratings, Goal progress, Students who need support) built from submitted reflections.',
                parts: ['Charts'],
            },
            {
                number: 3,
                text: 'Scan All reflections (owed rows first, then submitted newest first), filter with the All, To write, and Submitted pills, and click Write on an owed row (Explain absence or Report what happened where the session was missed or has no attendance) or View on a submitted row, which opens the reflection read-only with Edit reflection.',
                parts: ['Reflections table'],
            },
            {
                number: 4,
                text: 'Once all owed reflections are submitted, the top card reads "You\'re caught up" with no primary button, and the charts and table show only submitted sessions.',
                parts: ['Due banner', 'Charts', 'Reflections table'],
            },
        ],
        doneWhen: 'Done when the tutor knows which reflection is due next (or sees "You\'re caught up") and has reviewed past-week ratings and students needing support.',
        storyId: 'screens-toolkit-reflections-states--default',
        linkText: 'Open in Reflections →',
    },
    {
        id: 'reflection-happy-path',
        title: 'As a tutor, I want to verify attendance and engagement, upload the Zoom recording, answer student and whole-session questions, and submit within 24 hours so that my reflection counts as on time and any concerns reach my supervisor.',
        category: 'Happy path',
        tagColor: 'green',
        steps: [
            {
                number: 1,
                text: 'Open a reflection and verify attendance (Present, Late, Absent) and engagement (Fully, Partially, Not engaged) carried over from the session, counting present, late, and absent.',
                parts: ['Session information'],
            },
            {
                number: 2,
                text: 'Upload the Zoom recording folder (or choose video, audio, transcript, and chat files) or check "I did not record this session".',
                parts: ['Recording upload'],
            },
            {
                number: 3,
                text: 'Answer three questions for each present or late student (Goal progress this week, Effort, and supervisor concerns), using AI note cleanup on session notes if helpful and answering optional AI follow-up questions.',
                parts: ['Student questions', 'AI note cleanup', 'AI follow-up question'],
            },
            {
                number: 4,
                text: 'Answer whole-session questions (How did it go? 1–5 rating, follow-up checklist, optional AI question, supervisor concerns), review roster changes sent during the session, and answer periodic Form feedback.',
                parts: ['Whole session questions', 'AI follow-up question', 'Form feedback', 'Roster changes you sent'],
            },
            {
                number: 5,
                text: 'Submit the reflection within 24 hours of session end. 6.1 Reflection submitted confirms submission and any supervisor escalations, with Edit reflection to return.',
                parts: ['Submitted modal'],
            },
        ],
        doneWhen: 'Done when the reflection passes validation, 6.1 Reflection submitted (E-Reflect__reflect-submitted.dc.html) confirms submission (and any escalation to Sam R.), and the session shows as Submitted on 1.2 Reflections: submitted (S-Reflections__submitted.dc.html).',
        storyId: 'screens-toolkit-reflection-states--session-information-happy-path',
        linkText: 'Open in Reflection →',
    },
    {
        id: 'report-what-happened',
        title: 'As a tutor, I want to report why a session did not happen when no attendance was recorded so that I am not blocked by an empty reflection form.',
        category: 'Exception',
        tagColor: 'orange',
        steps: [
            {
                number: 1,
                text: 'From Session information with no attendance recorded, choose "Report what happened" to open the report form.',
                parts: ['Session information'],
            },
            {
                number: 2,
                text: 'Select one or more reasons why the session did not happen (e.g., student absent, tutor emergency, technical issue).',
                parts: ['Report what happened'],
            },
            {
                number: 3,
                text: 'Explain what happened in required text and optionally upload a recording if one exists.',
                parts: ['Report what happened', 'Recording upload'],
            },
            {
                number: 4,
                text: 'Submit the report. Confirmation confirms the reason and notes were recorded, accounting for the session without student reflections.',
                parts: ['Report what happened'],
            },
        ],
        doneWhen: 'Done when the tutor submits the reason (and recording if one exists) so the unrecorded session is accounted for without student reflections.',
        storyId: 'screens-toolkit-report-what-happened-states--report-what-happened',
        linkText: 'Open in Report what happened →',
    },
    {
        id: 'no-show',
        title: "As a tutor, I want to send my supervisor a short explanation when I wasn't marked present so that Sam R. can decide whether the missed session is excused.",
        category: 'Exception',
        tagColor: 'orange',
        steps: [
            {
                number: 1,
                text: 'Open the missed session from Reflections via "Explain absence".',
                parts: ['No-show'],
            },
            {
                number: 2,
                text: 'Select a reason from the dropdown (Session did not happen, Session link failed, Tech or equipment issue, Emergency or sickness, Schedule conflict, Arrived late could not join, or Other). If Other, explain what happened in required text. Add optional notes.',
                parts: ['No-show'],
            },
            {
                number: 3,
                text: 'Submit. Confirmation confirms the reason and notes were sent to Sam R.',
                parts: ['No-show'],
            },
        ],
        doneWhen: 'Done when 8.5 No-show: sent (E-Missed__sent.dc.html) confirms the reason and notes were sent to Sam R., who decides if the absence is excused.',
        storyId: 'screens-toolkit-no-show-states--default',
        linkText: 'Open in No-show →',
    },
    {
        id: 'session-view',
        title: 'As a tutor, I want to prepare in Zoom, mark attendance and engagement, write notes, and run goal check-ins so that my session data carries into Reflect.',
        category: 'Happy path',
        tagColor: 'green',
        steps: [
            {
                number: 1,
                text: 'Enter Get ready, review the tip from last time, check off the Join and record steps (room range auto-checks once the lead finishes assignments), and click Next: Work with students; use the ⋯ menu for Request lead tutor if needed.',
            },
        ],
        doneWhen: 'Done when every present or late student has attendance, engagement, a completed check-in (Goals set, Goals checked, or Goals updated), and their session note carried into Reflect.',
        storyId: 'screens-toolkit-session-view-states--whole-flow',
        linkText: 'Open in Session view →',
    },
];

/**
 * Key flows documentation page: shows key walks across Toolkit flows.
 */
export const ToolkitKeyFlows = () => {
    return (
        <article
            className="sb-ds-component-docs not-prose"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-2xl)',
                padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                color: 'var(--ds-text)',
            }}
        >
            {/* Header */}
            <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                    Flow · Toolkit
                </span>
                <Heading as="h1" size="xl">
                    Key flows
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Key tutor flows across Toolkit › Reflections and the three-step Reflect form (Session information, Students, Wrap-up), plus the exception flows when a session did not happen or the tutor was not marked present. Final, 24 Nov.
                </p>
            </header>

            {/* Walks */}
            <section aria-labelledby="heading-walks">
                <Heading id="heading-walks" as="h2" size="md">Walks</Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 'var(--stack-sm) 0 var(--stack-md)' }}>
                    Sessions has moved:{' '}
                    <Link href="./?path=/docs/flows-pre-session-pick-up-a-fill-in--docs">
                        Pick up a fill-in
                    </Link>
                    {', '}
                    <Link href="./?path=/docs/flows-pre-session-sign-up-for-a-weekly-slot--docs">
                        Sign up for a weekly slot
                    </Link>
                    {', '}
                    <Link href="./?path=/docs/flows-pre-session-call-off-a-session--docs">
                        Call off a session
                    </Link>
                    {', '}
                    <Link href="./?path=/docs/flows-pre-session-ask-for-a-swap--docs">
                        Ask for a swap
                    </Link>
                    {', '}
                    <Link href="./?path=/docs/flows-pre-session-sync-sessions-to-my-calendar--docs">
                        Sync sessions to my calendar
                    </Link>
                    .
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)' }}>
                    {KEY_FLOWS.map((flow) => (
                        <Card key={flow.id} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', minBlockSize: '100%', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--inline-sm)', flexWrap: 'wrap' }}>
                                        <Heading as="h3" size="sm" style={{ flex: '1 1 auto' }}>{flow.title}</Heading>
                                        <Tag text={flow.category} color={flow.tagColor} />
                                    </div>

                                    {/* Numbered Steps */}
                                    <ol style={{ margin: 0, paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        {flow.steps.map((st) => (
                                            <li key={st.number} style={{ ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
                                                <span>{st.text}</span>
                                                {st.parts?.length ? (
                                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap', marginLeft: 'var(--inline-sm)' }}>
                                                        <span style={{ color: 'var(--ds-text-subtle)' }}>(Parts:</span>
                                                        {st.parts.map((p, pIdx) => (
                                                            <React.Fragment key={p}>
                                                                <Link href={`./?path=/story/${PART_LINKS[p] || ''}`} style={{ fontSize: 'inherit' }}>
                                                                    {p}
                                                                </Link>
                                                                {pIdx < st.parts.length - 1 ? <span style={{ color: 'var(--ds-text-subtle)' }}>·</span> : null}
                                                            </React.Fragment>
                                                        ))}
                                                        <span style={{ color: 'var(--ds-text-subtle)' }}>)</span>
                                                    </div>
                                                ) : null}
                                            </li>
                                        ))}
                                    </ol>

                                    {/* Done when */}
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)', fontStyle: 'italic' }}>
                                        {flow.doneWhen}
                                    </p>
                                </div>
                                <div style={{ marginTop: 'var(--stack-sm)' }}>
                                    <Link
                                        href={`./?path=/story/${flow.storyId}`}
                                        aria-label={`Open walk in ${flow.linkText.replace(/Open in | →/g, '')}`}
                                    >
                                        {flow.linkText}
                                    </Link>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </section>
        </article>
    );
};

export default ToolkitKeyFlows;
