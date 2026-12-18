import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import OnboardingModuleView from './OnboardingModuleView.jsx';
import { HELPING_STUDENTS, PROFILE_LIVE, PROFILE_REGULAR } from './moduleFixtures.js';
import { blockFits, stepsOf, visibleBlocks } from './moduleSteps.js';

afterEach(() => {
    cleanup();
});

describe('Training › module steps', () => {
    it('lists Before you start, each reading section, then Quiz and Reflect as upcoming', () => {
        expect(stepsOf(HELPING_STUDENTS).map((step) => [step.title, step.kind])).toEqual([
            ['Before you start', 'cover'],
            ['Before students join', 'reading'],
            ['Getting started', 'reading'],
            ['Tutoring', 'reading'],
            ['Tools for supporting students', 'reading'],
            ['Quiz', 'upcoming'],
            ['Reflect', 'upcoming'],
        ]);
    });

    it('keeps a block with no profile condition for everyone and a conditioned one only for a match', () => {
        expect(blockFits({ type: 'text' }, PROFILE_LIVE)).toBe(true);
        expect(blockFits({ type: 'glossary', profile: { dashboard: 'live' } }, PROFILE_LIVE)).toBe(true);
        expect(blockFits({ type: 'glossary', profile: { dashboard: 'live' } }, PROFILE_REGULAR)).toBe(false);
        expect(blockFits({ type: 'glossary', profile: { dashboard: 'live' } }, undefined)).toBe(false);
    });

    it('shows one glossary of the Tutoring section for each profile', () => {
        const tutoring = HELPING_STUDENTS.sections.find((section) => section.id === 'tutoring');
        const glossaries = (profile) => visibleBlocks(tutoring, profile).filter((block) => block.type === 'glossary');
        expect(glossaries(PROFILE_LIVE)).toHaveLength(1);
        expect(glossaries(PROFILE_REGULAR)).toHaveLength(1);
        expect(glossaries(PROFILE_LIVE)[0]).not.toBe(glossaries(PROFILE_REGULAR)[0]);
    });
});

describe('Training › OnboardingModuleView', () => {
    it('draws no cover when the module has none', () => {
        render(<OnboardingModuleView module={{ ...HELPING_STUDENTS, cover: undefined }} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Before you start' })).toBeInTheDocument();
        expect(document.querySelector('[data-testid="module-cover"]')).toBeNull();
    });
});
