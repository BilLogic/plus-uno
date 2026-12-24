import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { heard } from '@/lib/heard';
import ClipCard from './ClipCard.jsx';
import ClipLibrarySection from './ClipLibrarySection.jsx';
import ClipsPage from './ClipsPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** The clip cards on the page, by their accessible names. */
const clipNames = () => screen.queryAllByRole('button', { name: /, video$/ }).map((el) => el.getAttribute('aria-label'));

/** A competency group: its h3 heading's Section. */
const group = (title) => screen.getByRole('heading', { level: 3, name: new RegExp(`^${title}`) }).closest('section');

describe('Training › ClipsPage', () => {
    it('renders one h1 for Clips, the Clip library section, and Suggest a clip in the page header', async () => {
        const onSuggest = vi.fn();
        render(<ClipsPage onSuggest={onSuggest} />);
        const headings = screen.getAllByRole('heading', { level: 1 });
        expect(headings).toHaveLength(1);
        expect(headings[0]).toHaveTextContent('Clips');
        const library = screen.getByRole('heading', { level: 2, name: 'Clip library' });
        const suggest = screen.getByRole('button', { name: 'Suggest a clip' });
        expect(headings[0].closest('header')).toContainElement(suggest);
        expect(library.closest('section')).not.toContainElement(suggest);
        await userEvent.click(suggest);
        expect(onSuggest).toHaveBeenCalledTimes(1);
    });

    it('selects Clips in the tutor Sidebar', () => {
        render(<ClipsPage />);
        const nav = screen.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Clips' })).toHaveAttribute('aria-current', 'page');
    });

    describe('Library by competency', () => {
        it('groups clips by competency in order, with a count per group', () => {
            render(<ClipsPage />);
            const groupHeadings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
            expect(groupHeadings).toEqual([
                'Motivation to Learn5 clips',
                'Build Relationships2 clips',
                'Understand Content4 clips',
                'Manage and Understand Feelings1 clip',
            ]);
        });

        it('shows four clips in a group and See all when it holds more than four', () => {
            render(<ClipsPage />);
            const motivation = group('Motivation to Learn');
            expect(within(motivation).getAllByRole('button', { name: /, video$/ }).map((el) => el.getAttribute('aria-label'))).toEqual([
                '1:10, Letting the student pick the example, Maya R., Middle school, video',
                '2:03, An error as a clue, not a fail, A PLUS tutor, Middle school, video',
                '0:38, Praising the strategy, not the answer, Leah P., Middle school, video',
                '0:36, Naming the effort, A PLUS tutor, Middle school, video',
            ]);
            expect(within(motivation).getByRole('button', { name: 'See all 5' })).toBeInTheDocument();
            expect(within(group('Build Relationships')).queryByRole('button', { name: /See all/ })).toBeNull();
        });

        it('draws each card with who and the level as the whole byline', () => {
            render(<ClipsPage />);
            // The whole line, so a likes count added to it would fail here.
            const card = screen.getByRole('button', { name: '1:10, Letting the student pick the example, Maya R., Middle school, video' });
            const lines = [...card.querySelectorAll('span')].map((el) => el.textContent.replace(/\u200B/g, ''));
            expect(lines).toContain('Maya R. · Middle school');
            expect(lines.filter((text) => text.startsWith('Maya R.'))).toEqual(['Maya R. · Middle school']);
        });

        it.each([false, true])('puts no stray text between the title, byline and tag (tag: %s)', (hasTag) => {
            const clip = { id: 'c1', title: 'Asking before showing', length: '2:26', by: 'A PLUS tutor', level: 'Middle school' };
            const competency = { title: 'Motivation to Learn', subject: 'motivation', color: 'blue' };
            render(<ClipCard clip={clip} competency={competency} hasCompetencyTag={hasTag} />);
            const card = screen.getByRole('button', {
                name: hasTag
                    ? '2:26, Asking before showing, A PLUS tutor, Middle school, Motivation to Learn, video'
                    : '2:26, Asking before showing, A PLUS tutor, Middle school, video',
            });
            const column = [...card.querySelectorAll('div')].find((el) => el.style.flexDirection === 'column');
            expect([...column.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE)).toEqual([]);
            expect(column.children[0]).toHaveTextContent('Asking before showing');
            expect(column.children[1]).toHaveTextContent('A PLUS tutor · Middle school');
            expect(column.children.length > 2).toBe(hasTag);
        });

        it('opens a clip with Enter and with Space, from a native button', async () => {
            const onOpenClip = vi.fn();
            render(<ClipsPage onOpenClip={onOpenClip} />);
            const card = screen.getByRole('button', { name: '2:26, Asking before showing, A PLUS tutor, Middle school, video' });
            expect(card.tagName).toBe('BUTTON');
            card.focus();
            await userEvent.keyboard('{Enter}');
            expect(onOpenClip).toHaveBeenCalledTimes(1);
            await userEvent.keyboard(' ');
            expect(onOpenClip).toHaveBeenCalledTimes(2);
        });

        it('lays the cards in a row at the card minimum width with the grid gutter between', () => {
            render(<ClipsPage />);
            const grid = group('Motivation to Learn').querySelector('[data-clip]').parentElement;
            expect(grid.style.gridTemplateColumns).toBe('repeat(auto-fill, minmax(var(--card-min-width-sm), 1fr))');
            expect(grid.style.gap).toBe('var(--grid-gutter)');
        });

        it('reports a competency’s lessons through a link-style button', async () => {
            const onOpenLessons = vi.fn();
            render(<ClipsPage onOpenLessons={onOpenLessons} />);
            const relationships = group('Build Relationships');
            expect(within(relationships).queryByRole('link', { name: /^Lessons in this competency/ })).toBeNull();
            await userEvent.click(within(relationships).getByRole('button', { name: 'Lessons in this competency: Build Relationships' }));
            expect(onOpenLessons).toHaveBeenCalledWith('build-relationships');
        });

        it('names each Lessons in this competency button for its competency so none share a name', () => {
            render(<ClipsPage />);
            const buttons = screen.getAllByRole('button', { name: /^Lessons in this competency/ });
            expect(buttons.length).toBeGreaterThan(1);
            const names = buttons.map((btn) => btn.getAttribute('aria-label') || btn.textContent);
            const unique = new Set(names);
            expect(unique.size).toBe(buttons.length);
            expect(screen.getByRole('button', { name: 'Lessons in this competency: Build Relationships' })).toBeInTheDocument();
        });

        it('opens a clip from its card', async () => {
            const onOpenClip = vi.fn();
            render(<ClipsPage onOpenClip={onOpenClip} />);
            await userEvent.click(screen.getByRole('button', { name: '2:26, Asking before showing, A PLUS tutor, Middle school, video' }));
            expect(onOpenClip).toHaveBeenCalledWith('asking-before-showing');
        });
    });

    describe('See all and the competency filter', () => {
        it('See all opens the competency alone as one grid, with its count and Reset filters', async () => {
            render(<ClipsPage />);
            await userEvent.click(screen.getByRole('button', { name: 'See all 5' }));
            expect(screen.getByRole('button', { name: 'Competency: Motivation to Learn' })).toBeInTheDocument();
            expect(screen.getByText('5 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
            expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
            expect(clipNames()).toHaveLength(5);
            // Each card says where it belongs once the groups are gone.
            expect(screen.getAllByText('Motivation to Learn').length).toBeGreaterThanOrEqual(5);

            await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
            expect(screen.getByRole('button', { name: 'Competency: All' })).toBeInTheDocument();
            expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4);
        });

        it('See all moves focus to the Competency filter and announces the count', async () => {
            render(<ClipsPage />);
            await userEvent.click(screen.getByRole('button', { name: 'See all 5' }));
            const trigger = screen.getByRole('button', { name: 'Competency: Motivation to Learn' });
            await waitFor(() => expect(trigger).toHaveFocus());
            await waitFor(() => expect(heard()).toBe('5 of 12 clips'));
        });

        it('counts against the clips in the current view', async () => {
            render(<ClipsPage state="saved" />);
            await userEvent.click(screen.getByRole('button', { name: 'Competency: All' }));
            await userEvent.click(screen.getByRole('option', { name: 'Manage and Understand Feelings' }));
            expect(screen.getByText('1 of 1 clip', { selector: '.plus-section-row__count' })).toBeInTheDocument();
        });

        it('filters by a competency picked from the menu', async () => {
            render(<ClipsPage />);
            await userEvent.click(screen.getByRole('button', { name: 'Competency: All' }));
            await userEvent.click(screen.getByRole('option', { name: 'Understand Content' }));
            expect(screen.getByRole('button', { name: 'Competency: Understand Content' })).toBeInTheDocument();
            expect(screen.getByText('4 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
            expect(clipNames()).toEqual([
                '2:26, Asking before showing, A PLUS tutor, Middle school, Understand Content, video',
                '0:49, Asking the student to explain it back, Diego A., Middle school, Understand Content, video',
                '0:45, One question, then quiet, Leah P., Middle school, Understand Content, video',
                '0:39, Checking in on how it feels, A PLUS tutor, Middle school, Understand Content, video',
            ]);
        });

        it('opens on one competency in the See all state', () => {
            render(<ClipsPage state="seeAll" />);
            expect(screen.getByRole('button', { name: 'Competency: Motivation to Learn' })).toBeInTheDocument();
            expect(screen.getByText('5 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
        });
    });

    describe('Search', () => {
        it('narrows to one grid of matching clips', async () => {
            render(<ClipsPage />);
            await userEvent.type(screen.getByRole('searchbox', { name: 'Search clips' }), 'silence');
            expect(clipNames()).toEqual(['0:58, Waiting out the silence, A PLUS tutor, Middle school, Build Relationships, video']);
        });

        it('does not match who is on a clip', async () => {
            render(<ClipsPage />);
            await userEvent.type(screen.getByRole('searchbox', { name: 'Search clips' }), 'Maya');
            expect(clipNames()).toEqual([]);
            expect(screen.getByRole('heading', { name: 'No clips match' })).toBeInTheDocument();
        });

        it('builds no sentence for a search alone, only the heading and Reset filters', async () => {
            render(<ClipsPage />);
            await userEvent.type(screen.getByRole('searchbox', { name: 'Search clips' }), 'zebra');
            expect(screen.getByRole('heading', { name: 'No clips match' })).toBeInTheDocument();
            expect(screen.queryByText(/^Nothing /)).toBeNull();
            expect(screen.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
        });

        it('builds no sentence for a competency with no clips', async () => {
            render(<ClipsPage />);
            await userEvent.click(screen.getByRole('button', { name: 'Competency: All' }));
            await userEvent.click(screen.getByRole('option', { name: 'Understand Bias' }));
            expect(screen.getByRole('heading', { name: 'No clips match' })).toBeInTheDocument();
            expect(screen.queryByText(/^Nothing /)).toBeNull();
            expect(screen.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
        });

        it('says why nothing matches, and Reset filters clears the search and the competency', async () => {
            render(<ClipsPage state="filtered" />);
            expect(screen.getByRole('heading', { name: 'No clips match' })).toBeInTheDocument();
            expect(screen.getByText('Nothing for “fractions” in Understand Content. Try another word or reset the filters.')).toBeInTheDocument();
            expect(screen.getByText('0 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
            // One Reset filters: the empty state's, not the header's too.
            const resets = screen.getAllByRole('button', { name: 'Reset filters' });
            expect(resets).toHaveLength(1);
            await userEvent.click(resets[0]);
            expect(screen.getByRole('searchbox', { name: 'Search clips' })).toHaveValue('');
            expect(screen.getByRole('button', { name: 'Competency: All' })).toBeInTheDocument();
            expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4);
        });

        it('announces the search result count on mount when filtered', async () => {
            render(<ClipsPage state="filtered" />);
            await waitFor(() => expect(heard()).toBe('0 of 12 clips'));
        });

        it('announces the search result count when searching, and nothing on an unfiltered mount', async () => {
            render(<ClipsPage />);
            expect(heard()).toBe('');
            await userEvent.type(screen.getByRole('searchbox', { name: 'Search clips' }), 'silence');
            // The first count is announced; the bar's own status says each change after it.
            await waitFor(() => expect(heard()).toMatch(/ of 12 clips$/));
            expect(screen.getByText('1 of 12 clips').closest('[role="status"]')).not.toBeNull();
        });
    });

    describe('Saved', () => {
        it('lists saved clips in one grid, each with its competency tag', () => {
            render(<ClipsPage state="saved" />);
            expect(screen.getByRole('tab', { name: 'Saved' })).toHaveAttribute('aria-selected', 'true');
            expect(clipNames()).toEqual(['0:52, Turning “I can’t” into “I can’t yet”, A PLUS tutor, Middle school, Manage and Understand Feelings, video']);
            expect(screen.getByText('Manage and Understand Feelings')).toBeInTheDocument();
            expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
        });

        it('switches between All and Saved with the view tabs', async () => {
            render(<ClipsPage />);
            await userEvent.click(screen.getByRole('tab', { name: 'Saved' }));
            expect(clipNames()).toHaveLength(1);
            await userEvent.click(screen.getByRole('tab', { name: 'All' }));
            expect(clipNames()).toHaveLength(11);
        });

        it('says nothing is saved yet, and Browse all clips goes back to All', async () => {
            render(<ClipsPage state="savedEmpty" />);
            expect(screen.getByRole('heading', { name: 'Nothing saved yet' })).toBeInTheDocument();
            expect(screen.getByText('Open a clip and choose Save. Saved clips wait here.')).toBeInTheDocument();
            await userEvent.click(screen.getByRole('button', { name: 'Browse all clips' }));
            expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4);
        });
    });

    describe('First visit', () => {
        it('welcomes the tutor once, and the message can be dismissed', async () => {
            render(<ClipsPage state="firstVisit" />);
            expect(screen.getByRole('heading', { name: 'Welcome to Clips' })).toBeInTheDocument();
            expect(screen.getByText('Short video moments from real PLUS sessions, grouped by competency. Student names are muted and faces are blurred.')).toBeInTheDocument();
            await userEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
            await waitFor(() => expect(screen.queryByRole('heading', { name: 'Welcome to Clips' })).toBeNull());
            expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4);
        });

        it('moves focus to the Clip library heading when the welcome is dismissed', async () => {
            render(<ClipsPage state="firstVisit" />);
            await userEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
            const heading = screen.getByRole('heading', { level: 2, name: 'Clip library' });
            await waitFor(() => expect(heading).toHaveFocus());
            expect(heading).toHaveAttribute('tabindex', '-1');
        });

        it('does not welcome a returning tutor', () => {
            render(<ClipsPage />);
            expect(screen.queryByRole('heading', { name: 'Welcome to Clips' })).toBeNull();
        });
    });

    describe('Loading and error', () => {
        it('keeps the views, search and filter live while the clips load as skeletons', () => {
            const { container } = render(<ClipsPage state="loading" />);
            expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument();
            expect(screen.getByRole('searchbox', { name: 'Search clips' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Competency: All' })).toBeInTheDocument();
            expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
            expect(clipNames()).toHaveLength(0);
        });

        it('announces the load in a hidden status beside the busy region, then the loaded wording', async () => {
            const { rerender } = render(<ClipLibrarySection status="loading" />);
            const status = await screen.findByText('Loading clips…');
            expect(status).toHaveAttribute('role', 'status');
            expect(status.closest('[aria-busy="true"]')).toBeNull();
            rerender(<ClipLibrarySection status="ready" />);
            await waitFor(() => expect(status).toHaveTextContent('Clips loaded'));
        });

        it('draws a lessons placeholder in each skeleton group header and See all in the first', () => {
            const { container } = render(<ClipLibrarySection status="loading" />);
            const headers = [...container.querySelectorAll('[data-skeleton-group-header]')];
            expect(headers.map((h) => h.querySelectorAll('.plus-skeleton').length)).toEqual([4, 3, 3]);
        });

        it('says the clips could not load as an alert, and Try again retries', async () => {
            const onRetry = vi.fn();
            render(<ClipsPage state="error" onRetry={onRetry} />);
            expect(within(screen.getByRole('alert')).getByRole('heading', { name: 'Could not load clips' })).toBeInTheDocument();
            expect(screen.getByText('Something went wrong loading the clip library. Try again.')).toBeInTheDocument();
            await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
            expect(onRetry).toHaveBeenCalledTimes(1);
        });
    });
});
