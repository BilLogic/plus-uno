import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import {
    ACCEPT_THE_TUTOR_AGREEMENTS,
    ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION,
    LOG_BACK_IN_AFTER_A_TIMEOUT,
    LOG_IN,
    TRY_A_DEMO,
    TRY_AGAIN_AFTER_A_FAILED_LOG_IN,
    TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE,
} from '@/flows/onboarding/onboardingFlows.js';
import { LOG_IN_PURPOSE } from '@/screens/login/log-in/logInScreen.js';
import { BEFORE_YOU_START_PURPOSE } from '@/screens/login/before-you-start/beforeYouStartScreen.js';
import { TRY_A_DEMO_PURPOSE } from '@/screens/login/try-a-demo/tryADemoScreen.js';

const LOGIN_FLOWS = [
    LOG_IN,
    ACCEPT_THE_TUTOR_AGREEMENTS,
    TRY_AGAIN_AFTER_A_FAILED_LOG_IN,
    ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION,
    TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE,
    LOG_BACK_IN_AFTER_A_TIMEOUT,
    TRY_A_DEMO,
];

const LOGIN_SCREENS = [
    { name: 'Log in', docsId: 'screens-login-log-in--docs', purpose: LOG_IN_PURPOSE },
    { name: 'Before you start', docsId: 'screens-login-before-you-start--docs', purpose: BEFORE_YOU_START_PURPOSE },
    { name: 'Try a demo', docsId: 'screens-login-try-a-demo--docs', purpose: TRY_A_DEMO_PURPOSE },
];

const ROLES = ['Tutor', 'Supervisor', 'School admin', 'Visitor'];
const BLUEPRINT_SCENARIOS = ['Employment & Access'];

/**
 * Login Overview: introduces the Login area, its roles, blueprint scenarios,
 * Flows, and Screens.
 */
export const LoginOverview = () => {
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
            <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                    Area · Login
                </span>
                <Heading as="h1" size="xl">
                    Overview
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    The Login journey wiring Log in, Before you start, and Try a demo with in-memory state. Walks each key flow from initial login or demo selection to landing on Home or Home as a supervisor.
                </p>
            </header>

            <section aria-labelledby="heading-roles">
                <Heading id="heading-roles" as="h2" size="md">Roles</Heading>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-sm)', marginTop: 'var(--stack-sm)' }}>
                    {ROLES.map((role) => (
                        <Tag key={role} text={role} color="blue" />
                    ))}
                </div>
            </section>

            <section aria-labelledby="heading-scenarios">
                <Heading id="heading-scenarios" as="h2" size="md">Blueprint scenarios</Heading>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-sm)', marginTop: 'var(--stack-sm)' }}>
                    {BLUEPRINT_SCENARIOS.map((scenario) => (
                        <Tag key={scenario} text={scenario} color="teal" />
                    ))}
                </div>
            </section>

            <section aria-labelledby="heading-flows">
                <Heading id="heading-flows" as="h2" size="md">Flows</Heading>
                <div style={{ marginTop: 'var(--stack-md)' }}>
                    <DocsTable>
                        <thead>
                            <tr>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Flow</th>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Kind</th>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Role</th>
                            </tr>
                        </thead>
                        <tbody>
                            {LOGIN_FLOWS.map((flow) => (
                                <tr key={flow.id}>
                                    <td style={{ ...typeStyle('body-sm'), fontWeight: 'var(--type-weight-medium)' }}>
                                        <Link href={`./?path=/docs/${flow.docsId}`}>
                                            {flow.name}
                                        </Link>
                                    </td>
                                    <td style={{ ...typeStyle('body-sm') }}>
                                        <Tag text={flow.kind} color={flow.kind === 'Happy path' ? 'green' : 'orange'} />
                                    </td>
                                    <td style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {flow.role}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </DocsTable>
                </div>
            </section>

            <section aria-labelledby="heading-screens">
                <Heading id="heading-screens" as="h2" size="md">Screens</Heading>
                <div style={{ marginTop: 'var(--stack-md)' }}>
                    <DocsTable>
                        <thead>
                            <tr>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Screen</th>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Purpose</th>
                            </tr>
                        </thead>
                        <tbody>
                            {LOGIN_SCREENS.map((scr) => (
                                <tr key={scr.name}>
                                    <td style={{ ...typeStyle('body-sm'), fontWeight: 'var(--type-weight-medium)' }}>
                                        <Link href={`./?path=/docs/${scr.docsId}`}>
                                            {scr.name}
                                        </Link>
                                    </td>
                                    <td style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {scr.purpose}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </DocsTable>
                </div>
            </section>
        </article>
    );
};

export default LoginOverview;
