import React from 'react';
import { expect } from 'storybook/test';
import { Illustration } from '@/components';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/**
 * Specimens for Foundations/Illustrations: the scenes and the math characters,
 * drawn by the real `Illustration` component.
 */
export default {
    title: 'Foundations/Brand/Illustrations',
    tags: ['!dev', '!autodocs'],
};

// One neutral panel, as the Shadow ramp figures sit, with an even grid of
// sunken tiles: each character gets room for its arms and fuzzy edge, so no
// two characters or captions touch.
const panel = {
    boxSizing: 'border-box',
    width: '100%',
    padding: 'var(--card-pad)',
    borderRadius: 'var(--card-radius)',
    background: 'var(--ds-background-neutral)',
};
const grid = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(calc(var(--image-xl) * 3.5), 1fr))',
    gap: 'var(--grid-gutter)',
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
const label = (character) => {
    const words = character.replace(/-/g, ' ');
    return words[0].toUpperCase() + words.slice(1);
};

const Gallery = ({ characters }) => (
    <div data-docs-stage="" style={panel}>
        <div style={grid}>
            {characters.map((character) => (
                <figure key={character} style={tile}>
                    <span style={art}>
                        <Illustration character={character} size={96} title={label(character)} />
                    </span>
                    <figcaption style={name}>{label(character)}</figcaption>
                </figure>
            ))}
        </div>
    </div>
);

/** Seven math characters for general moments. */
export const MathCharacters = {
    render: () => <Gallery characters={['dot', 'approximately-equal', 'root', 'all', 'pi', 'equal', 'divider']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(7);
    },
};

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

/** Spots: square drawings on a transparent ground for one moment each, and approved art given a second job. */
export const SpotScenes = {
    render: () => <SceneGallery scenes={['first-sign-in', 'module-complete', 'certified', 'no-access', 'no-matches', 'what-a-goal-is', 'goal-met', 'connected', 'add-students']} />,
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole('img')).toHaveLength(9);
    },
};
