/**
 * The pictures on the choice tile examples of Radio, Checkbox and their groups.
 * Each is existing PLUS art shown for what it was drawn to mean: the Try a demo
 * scenes for one view to pick, lesson banners for several skills.
 */
import React from 'react';
import { Illustration } from '@/components';
import trust from '@/assets/images/lessons/banners/generating-trust.webp';
import mindset from '@/assets/images/lessons/banners/supporting-a-growth-mindset.webp';
import concepts from '@/assets/images/lessons/banners/ensuring-conceptual-understanding.webp';

const banner = (src) => (
    <img
        src={src}
        alt=""
        style={{ display: 'block', inlineSize: '100%', aspectRatio: '16 / 9', borderRadius: 'var(--radius-md)' }}
    />
);

export const VIEW_QUESTION = 'Which view do you want to explore?';

/** One pick: the two views of the Try a demo screen. */
export const VIEW_TILES = [
    { value: 'supervisor', label: 'Supervisor', description: 'Supervise tutors and sessions.', illustration: <Illustration scene="demo-supervisor" size={160} /> },
    { value: 'tutor', label: 'Tutor', description: 'Run sessions with students.', illustration: <Illustration scene="demo-tutor" size={160} /> },
];

export const SKILL_QUESTION = 'Which skills do you want to practice?';

/** Several picks: three lessons, each with its own banner. */
export const SKILL_TILES = [
    { value: 'trust', label: 'Building trust', description: 'Get to know a student.', illustration: banner(trust) },
    { value: 'mindset', label: 'Growth mindset', description: 'Help a student keep trying.', illustration: banner(mindset) },
    { value: 'concepts', label: 'Big ideas', description: 'Check they understand why.', illustration: banner(concepts) },
];
