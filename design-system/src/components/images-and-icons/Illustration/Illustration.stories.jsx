import React from 'react';
import { expect, waitFor, within } from 'storybook/test';

import Illustration, { ILLUSTRATION_SCENES, ILLUSTRATION_SIZES } from './Illustration';

/**
 * `Illustration` — the PLUS illustration scenes.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and assert what a person could observe: the rendered
 * box, the picture that loaded, the role and the name. Never a class.
 *
 * Scenes are found by `data-testid`, because a decorative scene is hidden from
 * the accessibility tree on purpose and so has no role.
 */

export default {
    title: 'Components/Images and icons/Illustration',
    component: Illustration,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'One drawn scene of online tutoring, for a full view a person meets once or one card or notice. '
                    + 'Decorative by default.',
            },
        },
    },
};

/** Waits for a scene's picture to load: traced scenes are drawn inline, raster scenes are a loaded image. */
const expectDrawn = (frame, scene) => waitFor(() => {
    const picture = frame.querySelector('img.plus-illustration__scene');
    const drawn = frame.querySelector('.plus-illustration__scene svg') || (picture && picture.complete && picture.naturalWidth > 0 && !picture.src.endsWith('.svg'));
    expect(drawn, `${scene} drawn`).toBeTruthy();
}, { timeout: 5000 });

/** Asserts one scene rendered at the width it was given, its height from its own proportions. */
const expectRendered = async (frame, scene, size) => {
    await expectDrawn(frame, scene);
    const box = frame.getBoundingClientRect();
    await expect(Math.round(box.width), `${scene} width`).toBe(size);
    await expect(box.height, `${scene} has height`).toBeGreaterThan(size / 3);
};

/* ----------------------------------------------------------------- scenes */

const gallery = {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 240px)' /* demo frame */,
    columnGap: '48px',
    rowGap: '48px',
    padding: '48px 64px 96px',
    justifyContent: 'center',
};

export const Scenes = () => (
    <div style={gallery}>
        {ILLUSTRATION_SCENES.map((scene) => (
            <Illustration key={scene} scene={scene} size={240} data-testid={scene} />
        ))}
    </div>
);

/**
 * Every scene loads and lays out at the width it was given, and stays
 * decorative: nothing is announced.
 */
Scenes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const scene of ILLUSTRATION_SCENES) {
        const frame = canvas.getByTestId(scene);
        await expectRendered(frame, scene, 240);
        await expect(frame.getAttribute('aria-hidden'), `${scene} decorative`).toBe('true');
    }
    // The blob takes the page's sunken surface, so it follows the color mode.
    const blob = canvas.getByTestId('couldnt-load').querySelector('.plus-illustration__blob');
    const probe = document.createElement('span');
    probe.style.color = 'var(--ds-surface-sunken)';
    canvasElement.append(probe);
    await expect(getComputedStyle(blob).fill).toBe(getComputedStyle(probe).color);
    probe.remove();
    await expect(canvas.queryAllByRole('img')).toHaveLength(0);
};

/* ------------------------------------------------------------------ sizes */

const row = { display: 'flex', flexWrap: 'wrap', gap: '48px', padding: '32px 64px 64px', alignItems: 'flex-end' };

export const Sizes = () => (
    <div style={row}>
        {ILLUSTRATION_SIZES.map((size) => (
            <Illustration key={size} scene="no-matches" size={size} data-testid={`size-${size}`} />
        ))}
    </div>
);

/** Each named size is the scene's width; its height follows its own proportions. */
Sizes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const size of ILLUSTRATION_SIZES) {
        await expectRendered(canvas.getByTestId(`size-${size}`), 'no-matches', size);
    }
};

/** One named size alone. */
const atSize = (size) => ({
    name: String(size),
    render: () => (
        <div style={{ padding: '32px' }}>
            <Illustration scene="no-matches" size={size} data-testid={`at-${size}`} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expectRendered(within(canvasElement).getByTestId(`at-${size}`), 'no-matches', size);
    },
});

export const Size160 = atSize(160);
export const Size240 = atSize(240);

/** Without a size, a scene is 240 wide. */
export const DefaultSize = () => <Illustration scene="no-matches" data-testid="default" />;

DefaultSize.play = async ({ canvasElement }) => {
    await expectRendered(within(canvasElement).getByTestId('default'), 'no-matches', 240);
};

/* ------------------------------------------------------------------ state */

/** A scene is a picture, not a control: its one state is at rest. */
export const Rest = {
    render: () => (
        <div style={{ padding: '32px' }}>
            <Illustration scene="no-matches" title="No matches" size={160} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByRole('img', { name: 'No matches' });
        await expect(el).not.toHaveAttribute('tabindex');
        await expect(getComputedStyle(el).cursor).not.toBe('pointer');
    },
};

/* --------------------------------------------------------- accessibility */

export const Decorative = () => <Illustration scene="no-matches" size={160} data-testid="scene" />;

/** Without a title, a scene is hidden from assistive technology. */
Decorative.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('scene')).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.queryAllByRole('img')).toHaveLength(0);
};

export const Titled = () => <Illustration scene="couldnt-load" size={160} title="A student holding two unplugged cable ends" />;

/** With a title, the scene is one image with that name. */
Titled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const img = canvas.getByRole('img', { name: 'A student holding two unplugged cable ends' });
    await expect(img).not.toHaveAttribute('aria-hidden');
    await expect(canvas.getAllByRole('img')).toHaveLength(1);
};

/* -------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <div style={{ padding: '32px' }}>
        <Illustration {...args} />
    </div>
);
Interactive.args = {
    scene: 'no-matches',
    size: 240,
};
Interactive.argTypes = {
    scene: { control: 'select', options: ILLUSTRATION_SCENES },
    size: { control: { type: 'number', min: 160, step: 80 } },
    title: { control: 'text' },
};
