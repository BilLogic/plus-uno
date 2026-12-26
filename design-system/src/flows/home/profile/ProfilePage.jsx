import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    Facts,
    Fieldset,
    FileUpload,
    Frame,
    Page,
    PageHeader,
    Section,
    SectionMessage,
    Select,
    Sidebar,
    TextField,
} from '@/components';
import { useBlockedSubmit } from '@/lib/blockedSubmit.js';

import { STAGE_SIDEBAR_GROUPS, TUTOR } from '../fixtures.js';
import {
    FULL_PROFILE,
    GRADUATION_TERMS,
    LANGUAGES,
    POSITIONS,
    PROFILE_RECORD,
    UNIVERSITIES,
} from './fixtures.js';
import useProfile, { isStudying } from './useProfile.js';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Loading'];

const FIELDS = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };
const PAGE = {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--page-stack-lg)',
    maxInlineSize: 'var(--content-max-width-reading)',
};
const PHOTO = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--inline-lg)' };
const PHOTO_FIELD = { flex: '1 1 0', minInlineSize: 'min(100%, var(--width-1000))' };

/** `list` as options, with a value saved before the list changed kept on it. */
const optionsWith = (list, picked) => [...new Set([...list, ...[picked].flat().filter(Boolean)])]
    .map((label) => ({ value: label, label }));

/** A picture of the chosen photo, let go once another takes its place. */
const usePreview = (photo) => {
    const [src, setSrc] = useState(null);
    useEffect(() => {
        if (!(photo instanceof Blob)) {
            setSrc(photo || null);
            return undefined;
        }
        const url = URL.createObjectURL(photo);
        setSrc(url);
        return () => URL.revokeObjectURL(url);
    }, [photo]);
    return src;
};

/** One group of answers, saved on its own. A failed save keeps the answers and says so above Save. */
const ProfileSection = ({ id, title, profile, children }) => {
    const form = useRef(null);
    const { showFirstField } = useBlockedSubmit(form);
    const status = profile.statusOf(id);
    const problems = profile.problemsOf(id);
    const need = (field) => (problems[field] ? { invalid: true, errorMessage: problems[field] } : {});

    const save = () => {
        if (!profile.save(id)) showFirstField();
    };

    return (
        <Section
            title={title}
            footer={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-stack-md)', inlineSize: '100%' }}>
                    {status === 'failed' ? (
                        <SectionMessage appearance="danger" title={`${title} didn’t save`} dismissible={false}>
                            Your changes are kept. Check your connection, then Try again.
                        </SectionMessage>
                    ) : null}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                        <Button
                            appearance="primary"
                            text={status === 'failed' ? 'Try again' : 'Save'}
                            aria-label={status === 'failed' ? `Try again: save ${title}` : `Save ${title}`}
                            isLoading={status === 'saving'}
                            onClick={save}
                            data-agent-confirm={`Saves ${title} on your profile\nYour supervisor sees the change`}
                        />
                        <span role="status" className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                            {status === 'saved' ? 'Saved' : ''}
                        </span>
                    </div>
                </div>
            )}
        >
            <Fieldset>
                <div ref={form} style={FIELDS}>
                    {children(need)}
                </div>
            </Fieldset>
        </Section>
    );
};

ProfileSection.propTypes = {
    id: PropTypes.oneOf(['about', 'background']).isRequired,
    title: PropTypes.string.isRequired,
    profile: PropTypes.object.isRequired,
    children: PropTypes.func.isRequired,
};

/** The body of Profile (everything inside the Frame), on a profile held above it. */
export const ProfilePageBody = ({ account = TUTOR, profile, record = PROFILE_RECORD }) => {
    const { values, missingCount } = profile;
    const photo = usePreview(values.photo);
    const field = (section, name) => ({
        name,
        value: values[name] ?? '',
        onChange: (event) => profile.change(section, name, event.target.value),
    });
    const pick = (section, name) => ({
        name,
        value: values[name] ?? null,
        onValueChange: (next) => profile.change(section, name, next),
    });

    return (
        <Page header={<PageHeader title="Profile" />}>
            <div style={PAGE}>
                {missingCount ? (
                    <SectionMessage appearance="info" title={`${missingCount} ${missingCount === 1 ? 'answer' : 'answers'} left`} dismissible={false}>
                        PLUS uses these to reach you and to match you with students. You can sign up for sessions without them.
                    </SectionMessage>
                ) : null}

                <ProfileSection id="about" title="About you" profile={profile}>
                    {(need) => (
                        <>
                            <Facts items={[{ label: 'Name', value: account.name }, { label: 'PLUS email', value: record.plusEmail }]} />
                            <div style={PHOTO}>
                                <Avatar size={96} name={account.name} src={photo ?? undefined} />
                                <div style={PHOTO_FIELD}>
                                    <FileUpload
                                        label="Photo"
                                        labelMarker="optional"
                                        accept={['.jpg', '.jpeg', '.png']}
                                        buttonText="Choose a photo"
                                        onValueChange={(files) => profile.change('about', 'photo', files.at(-1) ?? null)}
                                    />
                                </div>
                            </div>
                            <TextField label="Preferred name" labelMarker="optional" caption="What students and other tutors call you" {...field('about', 'preferredName')} />
                            <TextField label="Pronouns" labelMarker="optional" {...field('about', 'pronouns')} />
                            <TextField label="Slack email" type="email" caption="The email you use in the PLUS Slack" {...field('about', 'slackEmail')} {...need('slackEmail')} />
                            <TextField label="Another email" labelMarker="optional" type="email" caption="PLUS emails go here too" {...field('about', 'otherEmail')} {...need('otherEmail')} />
                        </>
                    )}
                </ProfileSection>

                <ProfileSection id="background" title="Background" profile={profile}>
                    {(need) => (
                        <>
                            <Select label="University" options={optionsWith(UNIVERSITIES, values.university)} isSearchable={false} clearable={false} {...pick('background', 'university')} {...need('university')} />
                            <Select label="What are you doing now?" placeholder="Pick one" options={optionsWith(POSITIONS, values.position)} isSearchable={false} clearable={false} {...pick('background', 'position')} {...need('position')} />
                            {isStudying(values) ? (
                                <Select label="When do you graduate?" placeholder="Pick a term" options={optionsWith(GRADUATION_TERMS, values.graduates)} isSearchable={false} clearable={false} {...pick('background', 'graduates')} {...need('graduates')} />
                            ) : null}
                            <Select
                                label="Languages you can tutor in"
                                multiple
                                placeholder="Pick one or more"
                                options={optionsWith(LANGUAGES, values.languages)}
                                name="languages"
                                value={values.languages ?? []}
                                onValueChange={(next) => profile.change('background', 'languages', next)}
                                {...need('languages')}
                            />
                        </>
                    )}
                </ProfileSection>

                <Section title="Status" description="Your supervisor keeps this up to date. If something looks wrong, tell them by email or Slack.">
                    <Facts
                        items={[
                            { label: 'Clearances', value: record.clearances },
                            { label: 'Onboarding', value: record.onboarding },
                            { label: 'Role', value: account.role },
                            { label: 'Supervisor', value: record.supervisor },
                        ]}
                    />
                </Section>
            </div>
        </Page>
    );
};

const ACCOUNT = PropTypes.shape({ name: PropTypes.string, role: PropTypes.string });
const RECORD = PropTypes.shape({
    plusEmail: PropTypes.string,
    clearances: PropTypes.string,
    onboarding: PropTypes.string,
    supervisor: PropTypes.string,
});

ProfilePageBody.propTypes = {
    /** Who is logged in. */
    account: ACCOUNT,
    /** What `useProfile` returns. */
    profile: PropTypes.object.isRequired,
    /** What the tutor reads but does not change here. */
    record: RECORD,
};

/**
 * Home › Profile: what a tutor keeps current about themselves, opened from
 * Profile in the account menu or from a new tutor's Home. Each section saves on
 * its own.
 */
const ProfilePage = ({ account = TUTOR, initialValues = FULL_PROFILE, record, onSave, onInbox = () => {} }) => {
    const profile = useProfile({ initialValues, onSave });
    return (
        <Frame
            sidebarDocked
            sidebar={(
                <Sidebar
                    user="tutor"
                    storageKey={null}
                    activeId={null}
                    account={account}
                    groups={STAGE_SIDEBAR_GROUPS}
                    tabs={{}}
                    onInbox={onInbox}
                />
            )}
        >
            <ProfilePageBody account={account} profile={profile} record={record} />
        </Frame>
    );
};

ProfilePage.propTypes = {
    /** Who is logged in. */
    account: ACCOUNT,
    /** The profile as saved. */
    initialValues: PropTypes.object,
    /** What the tutor reads but does not change here. */
    record: RECORD,
    /** Called with the section and its answers; may return a promise. */
    onSave: PropTypes.func,
    /** Called when the Inbox bell is pressed. */
    onInbox: PropTypes.func,
};

export default ProfilePage;
