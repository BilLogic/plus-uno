import React from 'react';
import { expect } from 'storybook/test';
import { Illustration } from '@/components';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { LESSONS_27, SKILL_GROUPS } from '@/flows/training/lessons/fixtures.js';
import { COMPETENCIES } from '@/flows/training/clips/fixtures.js';

/**
 * Specimens for Foundations/Illustrations: the scenes drawn by the real
 * `Illustration` component, and the lesson banners and onboarding covers.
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
    'generating-trust': 'Generating Trust',
    'determining-what-students-know': 'Determining What Students Know',
    'prompting-students-to-explain': 'Prompting Students to Explain',
    'continue-banner': 'Continue',
    'all-caught-up': 'All caught up',
    'couldnt-load': 'Couldn\u2019t load',
    'no-students-yet': 'No students yet',
    'couldnt-load-object': 'Couldn\u2019t load, object',
    'no-students-yet-object': 'No students yet, object',
    'first-sign-in': 'First sign-in',
    'module-complete': 'Module complete',
    certified: 'Certified',
    'no-access': 'No access',
    'no-matches': 'No matches',
    'what-a-goal-is': 'What a goal is',
    'demo-supervisor': 'Supervisor demo',
    'demo-tutor': 'Tutor demo',
    'goal-met': 'Goal met',
    connected: 'Connected',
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

/** Lesson covers and the Continue card: full-bleed scenes in their own colors. */
export const CoverScenes = {
    render: () => <SceneGallery scenes={['generating-trust', 'determining-what-students-know', 'prompting-students-to-explain', 'continue-banner']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(4);
    },
};

/** Empty and error scenes, and the object spots drawn from the same moments. */
export const StateScenes = {
    render: () => <SceneGallery scenes={['all-caught-up', 'couldnt-load', 'no-students-yet', 'couldnt-load-object', 'no-students-yet-object']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(5);
    },
};

/** Spots: drawings on a transparent ground for one moment each, and approved art given a second job. */
export const SpotScenes = {
    render: () => <SceneGallery scenes={['first-sign-in', 'module-complete', 'certified', 'no-access', 'no-matches', 'what-a-goal-is', 'demo-supervisor', 'demo-tutor', 'goal-met', 'connected', 'add-students']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(11);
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
