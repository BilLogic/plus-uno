import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import DocsAiAgent from './DocsAiAgent';
import { FullPageStory, isFullPageStory } from './fullPageStory';

const fab = () => screen.queryByRole('button', { name: 'Prototype links' });
const Preview = ({ fullPage, viewMode }) => (
    <FullPageStory active={isFullPageStory({ viewMode, parameters: { fullPage } })}><p>story</p></FullPageStory>
);

describe('the docs floating button steps aside for a full-page story', () => {
    afterEach(() => localStorage.clear());

    it('is absent on a full-page story and back on a docs page or a component story', async () => {
        render(<DocsAiAgent loadEntries={async () => []} />);
        expect(fab()).toBeInTheDocument();

        const story = render(<Preview fullPage viewMode="story" />);
        expect(fab()).toBeNull();

        story.unmount();
        expect(fab()).toBeInTheDocument();

        const block = render(<Preview fullPage={false} viewMode="story" />);
        expect(fab()).toBeInTheDocument();
        block.unmount();

        render(<Preview fullPage viewMode="docs" />);
        expect(fab()).toBeInTheDocument();
    });

    it('adds no main landmark beside the page', () => {
        const { container } = render(<DocsAiAgent loadEntries={async () => []} />);
        expect(container.querySelector('main')).toBeNull();
    });

    it('stays away when it loads after the story', async () => {
        render(<Preview fullPage viewMode="story" />);
        render(<DocsAiAgent loadEntries={async () => []} />);
        await act(async () => {});
        expect(fab()).toBeNull();
    });
});
