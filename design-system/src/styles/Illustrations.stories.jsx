import React from 'react';
import { expect } from 'storybook/test';
import { Illustration } from '@/components';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { LESSONS_27, SKILL_GROUPS } from '@/flows/training/lessons/fixtures.js';
import { COMPETENCIES } from '@/flows/training/clips/fixtures.js';
import { Do, Dont, DoDont } from '@/storybook-docs/foundation-blocks.jsx';
import { lessonBanner } from '@/flows/training/lessons/lessonBanners.js';
import turnedDownMicroaggression from './illustration-examples/microaggression-turned-down.webp';
import turnedDownInequity from './illustration-examples/inequity-turned-down.webp';
import turnedDownFeedback from './illustration-examples/feedback-turned-down.webp';
import turnedDownAsking from './illustration-examples/asking-turned-down.webp';
import turnedDownBadges from './illustration-examples/badges-turned-down.webp';
import cutModuleComplete from './illustration-examples/module-complete-cut.webp';
import BadgeArt from '@/flows/training/certificates/BadgeArt.jsx';
import { CERTIFICATE_FRAMES } from '@/flows/training/certificates/art.js';
import { AREAS as BADGE_AREAS, tutoringMilestones } from '@/flows/training/certificates/milestones.js';

/**
 * Specimens for Foundations/Illustrations: the scenes drawn by the real
 * `Illustration` component, the lesson banners, onboarding covers, certificate
 * frames and badges.
 */
export default {
    title: 'Foundations/Brand/Illustrations',
    tags: ['!dev', '!autodocs'],
};

// One neutral panel, as the Shadow ramp figures sit, with an even grid of
// sunken tiles, so no two drawings or captions touch.
const panel = {
    boxSizing: 'border-box',
    width: '100%',
    padding: 'var(--card-pad)',
    borderRadius: 'var(--card-radius)',
    background: 'var(--ds-background-neutral)',
};
const tile = {
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--stack-md)',
    padding: 'var(--card-pad)',
    borderRadius: 'var(--card-radius)',
    background: 'var(--ds-surface-sunken)',
};
const art = { flex: 1, display: 'grid', placeItems: 'center', minHeight: 'calc(var(--image-xl) * 3)' };
const name = { ...typeStyle('body-sm'), color: 'var(--ds-text)', textAlign: 'center' };

const SCENE_NAMES = {
    'all-caught-up': 'All caught up',
    'couldnt-load': 'Couldn\u2019t load',
    'no-students-yet': 'No students yet',
    'no-students-yet-object': 'No students yet, object',
    'first-sign-in': 'First sign-in',
    'module-complete': 'Module complete',
    'no-access': 'No access',
    'no-matches': 'No matches',
    'what-a-goal-is': 'What a goal is',
    'demo-supervisor': 'Supervisor demo',
    'demo-tutor': 'Tutor demo',
    'add-students': 'Add students',
};
const sceneGrid = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(calc(var(--image-xl) * 5), 1fr))',
    gap: 'var(--grid-gutter)',
};

const SceneGallery = ({ scenes }) => (
    <div data-docs-stage="" style={panel}>
        <div style={sceneGrid}>
            {scenes.map((scene) => (
                <figure key={scene} style={tile}>
                    <span style={art}>
                        <Illustration scene={scene} size={240} style={{ maxInlineSize: '100%' }} title={SCENE_NAMES[scene]} />
                    </span>
                    <figcaption style={name}>{SCENE_NAMES[scene]}</figcaption>
                </figure>
            ))}
        </div>
    </div>
);

/** Empty and error scenes, and the object spots drawn from the same moments. */
export const StateScenes = {
    render: () => <SceneGallery scenes={['all-caught-up', 'couldnt-load', 'no-students-yet', 'no-students-yet-object']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(4);
    },
};

/** Spots: drawings on a transparent ground for one moment each, and approved art given a second job. */
export const SpotScenes = {
    render: () => <SceneGallery scenes={['first-sign-in', 'module-complete', 'no-access', 'no-matches', 'what-a-goal-is', 'demo-supervisor', 'demo-tutor', 'add-students']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(8);
    },
};

/* --------------------------------------------------- banners and covers */

const AREAS = [
    { subject: 'social-emotional', title: 'Social-emotional', tint: 'peach' },
    { subject: 'relationship', title: 'Relationship', tint: 'pink' },
    { subject: 'mastering-content', title: 'Mastering content', tint: 'teal' },
    { subject: 'advocacy', title: 'Advocacy', tint: 'mint' },
    { subject: 'technology-tools', title: 'Technology tools', tint: 'tan' },
];

/** Each banner once: a "-2" lesson shows its original's banner. Grouped by competency area, then skill group, as the fixtures map them. */
const bannersByArea = AREAS.map((area) => ({
    ...area,
    groups: COMPETENCIES.filter((c) => c.subject === area.subject).map((competency) => ({
        title: SKILL_GROUPS.find((g) => g.id === competency.id)?.title ?? competency.title,
        lessons: LESSONS_27.filter((l) => l.groupId === competency.id && !l.id.endsWith('-2') && l.banner),
    })).filter((group) => group.lessons.length > 0),
}));

const bannerGrid = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(calc(var(--image-xl) * 3.5), 1fr))',
    gap: 'var(--grid-gutter)',
};
const bannerImage = { display: 'block', inlineSize: '100%', blockSize: 'auto', aspectRatio: '16 / 9', borderRadius: 'var(--radius-md)' };
const heading = { ...typeStyle('heading-xs'), color: 'var(--ds-text)', margin: 0 };
const subheading = { ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 };

/** Lesson banners: one per lesson, background tinted to its competency area, grouped by area and then skill group. */
export const LessonBanners = {
    render: () => (
        <div data-docs-stage="" style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            {bannersByArea.map((area) => (
                <section key={area.subject} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <h4 style={heading}>{`${area.title} (${area.tint})`}</h4>
                    {area.groups.map((group) => (
                        <div key={group.title} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <p style={subheading}>{group.title}</p>
                            <div style={bannerGrid}>
                                {group.lessons.map((lesson) => (
                                    <figure key={lesson.id} style={{ ...tile, justifyContent: 'flex-start' }}>
                                        <img src={lesson.banner} alt="" style={bannerImage} />
                                        <figcaption style={name}>{`${lesson.id}.webp`}</figcaption>
                                    </figure>
                                ))}
                            </div>
                        </div>
                    ))}
                </section>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const images = [...canvasElement.querySelectorAll('img')];
        await expect(images.length).toBeGreaterThan(20);
        await expect(canvasElement.querySelectorAll('h4')).toHaveLength(AREAS.length);
    },
};

const COVER_FILES = import.meta.glob('../assets/images/onboarding/banners/*.webp', { eager: true, import: 'default' });

/** Onboarding module covers: one per module, named by the module id. */
export const OnboardingCovers = {
    render: () => (
        <div data-docs-stage="" style={panel}>
            <div style={bannerGrid}>
                {Object.entries(COVER_FILES).map(([path, url]) => (
                    <figure key={path} style={{ ...tile, justifyContent: 'flex-start' }}>
                        <img src={url} alt="" style={bannerImage} />
                        <figcaption style={name}>{path.split('/').pop()}</figcaption>
                    </figure>
                ))}
            </div>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelectorAll('img').length).toBe(Object.keys(COVER_FILES).length);
    },
};

const FRAMES = [
    { id: 'frame-onboarding', title: 'Onboarding, teal' },
    { id: 'frame-certified', title: 'Certified Tutor, marigold' },
    { id: 'frame-lead', title: 'Lead tutor, periwinkle (not used yet)' },
];

/** Certificate frames: the drawn border with an empty middle for the app's words. */
export const CertificateFrames = {
    render: () => (
        <div data-docs-stage="" style={panel}>
            <div style={bannerGrid}>
                {FRAMES.map((frame) => (
                    <figure key={frame.id} style={{ ...tile, justifyContent: 'flex-start' }}>
                        <img src={CERTIFICATE_FRAMES[frame.id]} alt="" style={{ ...bannerImage, aspectRatio: '3 / 2' }} />
                        <figcaption style={name}>{frame.title}</figcaption>
                    </figure>
                ))}
            </div>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelectorAll('img')).toHaveLength(FRAMES.length);
    },
};

// A history with a led session, so the badge that hides until earned is listed.
const MOMENT_BADGES = tutoringMilestones({ firstLed: 'Led a session' }).map((m) => ({ id: m.id, title: `${m.name}: ${m.meaning}` }));
const AREA_BADGES = BADGE_AREAS.map((a) => ({ id: a.id, title: a.name }));

const BadgeGroup = ({ title, badges }) => (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
        <h4 style={heading}>{title}</h4>
        <div style={sceneGrid}>
            {badges.map((badge) => (
                <figure key={badge.id} style={tile}>
                    <span style={art}><BadgeArt id={badge.id} size={144} /></span>
                    <figcaption style={name}>{badge.title}</figcaption>
                </figure>
            ))}
        </div>
    </section>
);

/** Every badge on its shield, earned: the six moments and the five skill areas. */
export const Badges = {
    render: () => (
        <div data-docs-stage="" style={{ ...panel, display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            <BadgeGroup title="Moments" badges={MOMENT_BADGES} />
            <BadgeGroup title="Skill areas" badges={AREA_BADGES} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelectorAll('img')).toHaveLength(MOMENT_BADGES.length + AREA_BADGES.length);
    },
};

/* --------------------------------------------------- judged pairs */

const example = { display: 'block', inlineSize: '100%', blockSize: 'auto', borderRadius: 'var(--radius-md)' };

/** A lesson banner as a Do, beside the draft that lost to it. */
const bannerPair = (id, turnedDown) => ({
    good: <img src={lessonBanner(id)} alt="" style={example} />,
    bad: <img src={turnedDown} alt="" style={example} />,
});

const PAIRS = [
    {
        title: 'The idea',
        ...bannerPair('addressing-microaggressions', turnedDownMicroaggression),
        yes: 'Holding the remark up to a lamp says: look at it closely.',
        no: 'A lunge at a shape is louder and says less.',
    },
    {
        title: 'One object carries it',
        ...bannerPair('asking-questions-to-guide-thinking', turnedDownAsking),
        yes: 'The question is the magnifying glass, in a tight, bold crop that works as a glass would.',
        no: 'A question mark passed between hands is a symbol for asking, and the object does nothing.',
    },
    {
        title: 'Better, not just different',
        ...bannerPair('helping-students-manage-inequity', turnedDownInequity),
        yes: 'A calm table that the tutor levels. The setup already read well, so it stayed.',
        no: 'A redraw with a harder color and an added cheer, on a setup that reads worse.',
    },
    {
        title: 'Every prop has a reason',
        ...bannerPair('providing-feedback-to-build-trust', turnedDownFeedback),
        yes: 'A plain sheet passes from tutor to student.',
        no: 'Crumpled paper from nowhere, and colors that drifted off the set.',
    },
    {
        title: 'Our people, our hand',
        good: (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--stack-sm)' }}>
                {MOMENT_BADGES.map((badge) => <BadgeArt key={badge.id} id={badge.id} size={88} />)}
            </div>
        ),
        bad: <img src={turnedDownBadges} alt="" style={example} />,
        yes: 'The same cast and ink as the rest, with an alter ego for each moment.',
        no: 'A glossy new cast borrowed from another app, however polished.',
    },
    {
        title: 'Whole inside the frame',
        good: <Illustration scene="module-complete" size={240} style={{ maxInlineSize: '100%' }} />,
        bad: <img src={cutModuleComplete} alt="" style={{ ...example, inlineSize: 240, maxInlineSize: '100%' }} />,
        yes: 'Every step ends in its own outline, and the face is calm.',
        no: 'Steps cut off on two sides, a wide grin and sparkles.',
    },
];

/** Real drafts beside what shipped, one pair per check. */
export const JudgedPairs = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            {PAIRS.map((pair) => (
                <section key={pair.title} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <h4 style={heading}>{pair.title}</h4>
                    <DoDont>
                        <Do caption={pair.yes}>{pair.good}</Do>
                        <Dont caption={pair.no}>{pair.bad}</Dont>
                    </DoDont>
                </section>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelectorAll('h4')).toHaveLength(PAIRS.length);
    },
};
