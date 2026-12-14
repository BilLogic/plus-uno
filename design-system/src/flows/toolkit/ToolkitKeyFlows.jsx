import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

export const PART_LINKS = {
    'Due banner': 'flows-toolkit-parts-due-banner--part-page-story',
    'Charts': 'flows-toolkit-parts-charts--part-page-story',
    'Reflections table': 'flows-toolkit-parts-reflections-table--part-page-story',
    'Session information': 'flows-toolkit-parts-session-information--part-page-story',
    'Recording upload': 'flows-toolkit-parts-recording-upload--part-page-story',
    'Student questions': 'flows-toolkit-parts-student-questions--part-page-story',
    'AI note cleanup': 'flows-toolkit-parts-ai-note-cleanup--part-page-story',
    'AI follow-up question': 'flows-toolkit-parts-ai-follow-up-question--part-page-story',
    'Whole session questions': 'flows-toolkit-parts-whole-session-questions--part-page-story',
    'Form feedback': 'flows-toolkit-parts-form-feedback--part-page-story',
    'Roster changes you sent': 'flows-toolkit-parts-roster-changes-you-sent--part-page-story',
    'Submitted modal': 'flows-toolkit-parts-submitted-modal--part-page-story',
    'Report what happened': 'flows-toolkit-parts-report-what-happened--part-page-story',
    'No-show': 'flows-toolkit-parts-no-show--part-page-story',
    'Sessions list': 'flows-toolkit-parts-sessions-list--part-page-story',
    'Take a fill-in': 'flows-toolkit-parts-take-a-fill-in--part-page-story',
    'Sign up': 'flows-toolkit-parts-sign-up--part-page-story',
    'Call off': 'flows-toolkit-parts-call-off--part-page-story',
};

/**
 * Key flows across Toolkit: Reflections, Reflection, Report what happened, No-show, Sessions and the session view.
 * Walk titles, steps, Part links, and "Done when" lines copied from TKR-Flows.txt; the Sessions
 * walks from the Toolkit Sessions flow board; the session view's walk from its spec's user stories.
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
        storyId: 'flows-toolkit-reflections--owed',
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
        storyId: 'flows-toolkit-reflection--happy-path',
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
        storyId: 'flows-toolkit-report-what-happened--untouched',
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
        storyId: 'flows-toolkit-no-show--untouched',
        linkText: 'Open in No-show →',
    },
    {
        id: 'sessions-take-or-sign-up',
        title: 'As a tutor, I want to pick up an open fill-in or sign up for a weekly slot so that I can add sessions that fit my week.',
        category: 'Happy path',
        tagColor: 'green',
        steps: [
            {
                number: 1,
                text: 'Scan Open to you (or Schedule set to All sessions) for an open fill-in or weekly slot; if nothing fits, the empty block notes that new fill-ins also post to #sessions-in-need.',
                parts: ['Sessions list'],
            },
            {
                number: 2,
                text: 'For a one-session fill-in, click Take session; it goes straight through and confirms with a Flag offering Undo, or shows a warning Flag if another tutor took it first.',
                parts: ['Take a fill-in'],
            },
            {
                number: 3,
                text: 'For a weekly slot, click Sign up. One Modal shows when, the dates, who is on it and whether it fits the week; click Sign up for Tuesdays. If the last spot filled meanwhile, the same Modal says so and See other slots returns to Open to you. After sign-up a Flag confirms, the slot leaves Open to you and its Tuesdays show in the Schedule tagged New.',
                parts: ['Sign up'],
            },
        ],
        doneWhen: 'Done when the confirmation Flag appears ("You\'re on Lincoln Middle, Fri Nov 20" or "You are signed up") and the session is added to the schedule.',
        storyId: 'flows-toolkit-sessions--open-to-you-schedule',
        linkText: 'Open in Sessions →',
    },
    {
        id: 'sessions-swap-or-call-off',
        title: 'As a tutor, I want to ask for a swap or call off a session I cannot attend so that Sam R. is notified and another tutor can cover.',
        category: 'Happy path',
        tagColor: 'green',
        steps: [
            {
                number: 1,
                text: 'Open the row menu (⋯) on a scheduled session and choose Ask for a swap or Call off this session.',
                parts: ['Sessions list', 'Call off'],
            },
            {
                number: 2,
                text: 'In the Can\'t make it? modal, select Ask for a swap or Call off, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Call off session or Ask for a swap.',
                parts: ['Call off'],
            },
            {
                number: 3,
                text: 'Read the confirmation Flag and updated row status (Called off · Auto 12+ hours out, or Pending · Sam R. until Sam R. records Excused or Unexcused); only Withdraw call-off remains in the row menu.',
                parts: ['Call off'],
            },
        ],
        doneWhen: 'Done when the call-off or swap Flag appears and the session row displays its call-off status.',
        storyId: 'flows-toolkit-sessions--call-off-menu',
        linkText: 'Open in Sessions →',
    },
    {
        id: 'session-view',
        title: 'As a tutor, I want "Open session" on Sessions and on Home to open the session, so that I can run it.',
        category: 'Happy path',
        tagColor: 'green',
        steps: [
            {
                number: 1,
                text: 'Open today\'s session from Sessions (Open session or the school\'s name), from Home\'s Today card, or from its tab under Sessions in the Sidebar. It opens on Get ready.',
            },
            {
                number: 2,
                text: 'Move between Get ready, Work with students and Reflect with Back and Next, each named after the stage it leads to, or press any stage in the Sidebar; each stage moved past shows a check. The session switcher moves between the sessions signed up for today.',
            },
            {
                number: 3,
                text: 'To get help, choose Request lead tutor from the More menu beside the title. Need help? says to ask in the room first and where the request posts; once sent, a "Lead tutor requested" tag shows the time.',
            },
            {
                number: 4,
                text: 'Reflect opens the reflection at Session information. Save and exit, or Back in the Sidebar, returns to Sessions, and the session is kept as it was.',
            },
        ],
        doneWhen: 'Done when the tutor has moved through the session\'s stages to Reflect, and leaving and coming back finds the session as they left it.',
        storyId: 'flows-toolkit-session-view--whole-flow',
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
