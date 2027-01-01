import React from 'react';
import { expect } from 'storybook/test';
import { StudentIcon, ReflectionIcon, OBJECT_SIZES, NoteIcon, GoalIcon, LessonIcon, SessionIcon } from '@/components';
import { groupArgTypes } from '@/lib/propGroups.js';
export default {
    title: 'Components/Images and icons/Object',
    tags: ['!dev', '!autodocs'],
    argTypes: groupArgTypes(SessionIcon, {
        size: { control: 'select', options: OBJECT_SIZES, table: { category: 'Design' } },
        label: { control: 'text', table: { category: 'Content' } },
    }),
};

export const Kinds = () => (
    <div style={{ display: 'flex', gap: 'var(--inline-xl)', alignItems: 'center' }}>
        <SessionIcon testId="object-session" />
        <StudentIcon testId="object-student" />
        <ReflectionIcon testId="object-reflection" />
        <LessonIcon testId="object-lesson" />
        <GoalIcon testId="object-lessonoject" />
        <NoteIcon testId="object-note" />
    </div>
);

Kinds.play = async ({ canvasElement }) => {
    const session = canvasElement.querySelector('[data-testid="object-session"]');
    await expect(session).toHaveAttribute('aria-label', 'Session');
};

export const Sizes = () => (
    <div style={{ display: 'flex', gap: 'var(--inline-xl)', alignItems: 'center' }}>
        {OBJECT_SIZES.map((size) => <SessionIcon key={size} size={size} testId={`object-size-${size}`} />)}
    </div>
);

export const Decorative = () => <SessionIcon label="" testId="object-decorative" />;

Decorative.play = async ({ canvasElement }) => {
    const node = canvasElement.querySelector('[data-testid="object-decorative"]');
    await expect(node).toHaveAttribute('aria-hidden', 'true');
    await expect(node.hasAttribute('aria-label')).toBe(false);
};

/** An object glyph is a picture, not a control: its one state is at rest. */
export const Rest = () => <SessionIcon testId="object-rest" />;

Rest.play = async ({ canvasElement }) => {
    const node = canvasElement.querySelector('[data-testid="object-rest"]');
    await expect(node).toHaveAttribute('role', 'img');
    await expect(node).not.toHaveAttribute('tabindex');
};

export const Interactive = {
    args: { size: 16, label: 'Session' },
    render: (args) => <SessionIcon {...args} />,
};
