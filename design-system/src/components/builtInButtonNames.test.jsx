/**
 * The buttons a shared part names itself. Screens and tests find them by these
 * words, so a rename has to be meant. Renaming CloseButton's default passed the
 * whole unit suite before this file.
 *
 * A part that gains a button of its own adds a row here.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import AiChat from './ai/AiChat';
import AiFeedback from './ai/AiMessage/AiFeedback';
import PromptInput from './ai/PromptInput';
import CloseButton from './buttons/CloseButton';
import Dialog from './messaging/Dialog';
import { Flag } from './messaging/Flag';
import SectionMessage from './messaging/SectionMessage';
import Spotlight, { SpotlightProvider } from './messaging/Spotlight';
import SearchField from './forms-and-inputs/SearchField';
import TextField from './forms-and-inputs/TextField';
import Pagination from './navigation/Pagination';
import Canvas from './text-and-data-display/Canvas';

const PARTS = [
    ['CloseButton', <CloseButton />, ['Close']],
    ['Dialog', <Dialog title="Delete note" onClose={() => {}}>Body</Dialog>, ['Close']],
    ['SectionMessage', <SectionMessage>Saved.</SectionMessage>, ['Dismiss message']],
    ['Flag', <Flag title="Saved" open onOpenChange={() => {}}>Done.</Flag>, ['Dismiss flag']],
    ['Spotlight', <SpotlightProvider><Spotlight headline="New" open onOpenChange={() => {}}>Body</Spotlight></SpotlightProvider>, ['Dismiss']],
    ['AiChat', <AiChat launcher={false} defaultOpen storageKey={null}><p>Page</p></AiChat>, ['More actions', 'Clear chat', 'Close chat']],
    ['AiFeedback', <AiFeedback onFeedback={() => {}} />, ['Good answer', 'Bad answer']],
    ['PromptInput', <PromptInput label="Message" />, ['Send']],
    ['SearchField', <SearchField placeholder="Search students" defaultValue="Ana" />, ['Clear search']],
    ['TextField password', <TextField label="Password" type="password" />, ['Show password']],
    ['Pagination', <Pagination total={5} page={2} navigator="icon" />, ['Previous', 'Next']],
    ['Canvas', <Canvas label="Journey" />, ['Zoom out', 'Zoom in', 'Fit to view']],
];

describe('the buttons a shared part names itself', () => {
    it.each(PARTS)('%s', async (_part, element, names) => {
        render(element);
        for (const name of names) {
            expect(await screen.findByRole('button', { name })).toBeInTheDocument();
        }
    });
});
