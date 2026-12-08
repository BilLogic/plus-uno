import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

export const PART_LINKS = {
    'Today card': 'flows-home-parts-today-card--part-page-story',
    'Today card, lead tutor': 'flows-home-parts-today-card-lead-tutor--part-page-story',
    'Notice': 'flows-home-parts-notice--part-page-story',
    'To do': 'flows-home-parts-to-do--part-page-story',
    'Supervisor To do': 'flows-home-parts-supervisor-to-do--part-page-story',
    'Students card': 'flows-home-parts-students-card--part-page-story',
    'Inbox': 'flows-home-parts-inbox--part-page-story',
    'Profile menu': 'flows-home-parts-profile-menu--part-page-story',
};

/**
 * Key flows on Home, one user story each: steps with the Parts they use, and
 * the "Done when" line, copied from the Home key flows board with each screen
 * named by its story.
 */
export const KEY_FLOWS = [
    {
        id: 'tutor-next-session',
        title: 'As a tutor, I want to see when my next session starts, review my student group, and join on time so that I arrive prepared.',
        category: 'Tutor',
        tagColor: 'blue',
        steps: [
            {
                number: 1,
                text: 'Open Home and check the next session countdown, school and teacher, day timeline, and Next 5 days.',
                parts: ['Today card'],
            },
            {
                number: 2,
                text: 'Review the likely student group, notes, minutes, and skills against the goal, or select All students. While Home loads or if sessions fail to load, wait for loading, select Try again, or get the Zoom link in Slack.',
                parts: ['Students card'],
            },
            {
                number: 3,
                text: 'Select Open session before the join window opens; 15 minutes before the session, select Join Zoom when it appears, or Back to the session while live.',
                parts: ['Today card'],
            },
        ],
        doneWhen: 'Done when the tutor opens the session, joins Zoom, or returns to the live session from the Today card on the Tutor story.',
        storyId: 'flows-home-tutor--tutor',
        linkText: 'Open in Tutor →',
    },
    {
        id: 'tutor-notice-and-todo',
        title: 'As a tutor, I want to act on my current notice and work through open reflections and lessons in To do so that nothing owed falls behind.',
        category: 'Tutor',
        tagColor: 'blue',
        steps: [
            {
                number: 1,
                text: 'Read the single notice under the greeting (fill-in open, fill-in taken, fill-ins picked up this week, feedback ready, new clip, or canceled session) and follow its action link or dismiss it where available.',
                parts: ['Notice'],
            },
            {
                number: 2,
                text: 'Check open items at the top of To do above items done this week, and use the All, To do and Done tabs to filter.',
                parts: ['To do'],
            },
            {
                number: 3,
                text: 'Select Write reflection or Start lesson on an open row, or Start lesson on the Certified Tutor row.',
                parts: ['To do'],
            },
            {
                number: 4,
                text: 'When the Certified Tutor certificate is earned, copy the link, download a copy, or add it to LinkedIn from the modal.',
                parts: ['To do'],
            },
        ],
        doneWhen: 'Done when the notice is acted on or dismissed, an owed reflection or lesson is started from To do, or the earned certificate is shared on Certificate earned.',
        storyId: 'flows-home-tutor--certificate-earned',
        linkText: 'Open in Certificate earned →',
    },
    {
        id: 'new-tutor-onboarding',
        title: 'As a new tutor, I want to finish my onboarding steps and sign up for weekly sessions so that I can start tutoring.',
        category: 'Tutor',
        tagColor: 'blue',
        steps: [
            {
                number: 1,
                text: 'Check how many items are left before session sign-up (while Toolkit stays locked), then select Continue on onboarding modules, Start lesson on assigned lessons, Edit on optional profile, or Open on the Tutor Slack invite.',
                parts: ['To do'],
            },
            {
                number: 2,
                text: 'Once onboarding is done, select Sign up for sessions (or Take fill-in to start with a fill-in, or Start lesson toward Certified Tutor).',
                parts: ['To do'],
            },
            {
                number: 3,
                text: 'Confirm the first session date, time, school, and teacher, or select See it in Sessions or Take fill-in before then.',
                parts: ['Today card'],
            },
        ],
        doneWhen: "Done when onboarding items are finished and the tutor's first weekly session or fill-in appears on Waiting once signed up.",
        storyId: 'flows-home-tutor--new-tutor',
        linkText: 'Open in New tutor →',
    },
    {
        id: 'lead-session',
        title: 'As a lead tutor, I want to track the countdown for the session I lead, check the tutor roster and students, and join on time so that the session starts smoothly.',
        category: 'Lead tutor',
        tagColor: 'teal',
        steps: [
            {
                number: 1,
                text: 'Open Home to check the countdown, school, teacher, You lead tag, day timeline, and Next 5 days.',
                parts: ['Today card, lead tutor'],
            },
            {
                number: 2,
                text: 'If sessions fail to load, select Try again or get the Zoom link in Slack.',
                parts: ['Today card, lead tutor'],
            },
            {
                number: 3,
                text: 'Review the Tutor roster seat count, likely students, and open To do items on Home.',
                parts: ['To do', 'Students card'],
            },
            {
                number: 4,
                text: 'Select Open session before the join window opens; 15 minutes before start, select Join Zoom, or Back to the session while live.',
                parts: ['Today card, lead tutor'],
            },
        ],
        doneWhen: 'Done when the lead tutor opens the session, joins Zoom, or returns to the live session from Today card, lead tutor on Lead.',
        storyId: 'flows-home-tutor--lead',
        linkText: 'Open in Lead →',
    },
    {
        id: 'supervisor-today',
        title: "As a supervisor, I want to check today's sessions, open fill-ins, and tutor keeping-up rates so that I can spot what needs attention today.",
        category: 'Supervisor',
        tagColor: 'purple',
        steps: [
            {
                number: 1,
                text: 'Open Home to check the session hero (Open schedule or Needs a fix) and Fill-ins needed today.',
                parts: ['Supervisor To do'],
            },
            {
                number: 2,
                text: 'Check "Are tutors keeping up?" for Sessions attended and Reflections on time against their goals, or select Coaching.',
                parts: ['Supervisor To do'],
            },
            {
                number: 3,
                text: 'While Home loads or if call-offs fail to load, wait for loading or select Try again while tutor requests stay pending.',
                parts: ['Supervisor To do'],
            },
        ],
        doneWhen: "Done when today's sessions, fill-in counts, and keeping-up metrics are reviewed on Supervisor.",
        storyId: 'flows-home-supervisor--supervisor',
        linkText: 'Open in Supervisor →',
    },
    {
        id: 'supervisor-todo',
        title: 'As a supervisor, I want to filter my To do list and settle call-offs, weekly changes, debrief prep, and reminders so that nothing blocks today\'s sessions.',
        category: 'Supervisor',
        tagColor: 'purple',
        steps: [
            {
                number: 1,
                text: 'Review decisions and jobs in To do with their due dates and Unexcused this term counts.',
                parts: ['Supervisor To do'],
            },
            {
                number: 2,
                text: 'Open the Kind filter to filter by All, Coaching, Training, Session management, or Tutors.',
                parts: ['Supervisor To do'],
            },
            {
                number: 3,
                text: 'Settle each row using its trailing action: Excuse or Unexcused on call-offs, Approve or Decline on weekly changes, Prep debrief, Remind on Slack, See who, or Review flags.',
                parts: ['Supervisor To do'],
            },
        ],
        doneWhen: 'Done when each filtered row in Supervisor To do is settled or opened via its trailing action.',
        storyId: 'flows-home-supervisor--supervisor-filter',
        linkText: 'Open in Supervisor filter →',
    },
    {
        id: 'inbox',
        title: 'As a logged-in user, I want to open my Inbox, review or open updates by day, and mark items read without reflowing Home so that I stay informed.',
        category: 'Every role',
        tagColor: 'gray',
        steps: [
            {
                number: 1,
                text: 'Select the bell beside the account name in the Sidebar to slide the panel open over Home without reflowing the page.',
                parts: ['Inbox'],
            },
            {
                number: 2,
                text: 'Switch between Unread and All, select an update row to jump to where it lives, select Mark all as read, or open Notification settings.',
                parts: ['Inbox'],
            },
            {
                number: 3,
                text: 'Close the panel using the close button, Escape, or a click outside.',
                parts: ['Inbox'],
            },
        ],
        doneWhen: 'Done when updates are opened or marked read in Inbox and the panel is closed.',
        storyId: 'flows-home-tutor--tutor-inbox',
        linkText: 'Open in Tutor inbox →',
    },
    {
        id: 'profile-menu',
        title: 'As a logged-in user, I want to open the Profile menu from the Sidebar footer so that I can view my profile or log out.',
        category: 'Every role',
        tagColor: 'gray',
        steps: [
            {
                number: 1,
                text: 'Select the account row at the foot of the Sidebar to open the account menu.',
                parts: ['Profile menu'],
            },
            {
                number: 2,
                text: 'Confirm your name and role in the header, then select Profile to open your profile or Log out to end the session.',
                parts: ['Profile menu'],
            },
        ],
        doneWhen: 'Done when Profile opens or the session ends from Profile menu.',
        storyId: 'flows-home-tutor--tutor-menu',
        linkText: 'Open in Tutor menu →',
    },
];

/**
 * Key flows documentation page: shows key walks on Home for each role.
 */
export const HomeKeyFlows = () => {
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
                    Flow · Home
                </span>
                <Heading as="h1" size="xl">
                    Key flows
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Key user flows on the Home page for Tutor, Lead tutor, Supervisor, and Every role. Each user story runs from the entry screen to its Done when outcome, naming the Part used at every step.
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
                                        <Heading as="h3" size="sm">{flow.title}</Heading>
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

export default HomeKeyFlows;
