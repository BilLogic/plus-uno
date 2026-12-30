import React from 'react';

import { Heading } from '@/components';
import { FoundationSection } from '@/storybook-docs/foundation-page.jsx';
import { useDocsIndex, pagesUnder, groupBy, storiesOf } from './docsIndex.js';
import { PickerGrid, PickerStatus, PickerTile } from './PickerGrid.jsx';
import StoryPicture from './StoryPicture.jsx';
import { screenPictures } from './pictures.js';

/** A Screen's stories are in `<Name>Screen.stories.jsx`; every other page is a Part. */
export const isScreen = (page) => /Screen\.stories\.jsx$/.test(page.importPath);

/** The story a page's tile shows: the page's own choice, else its Default state, else its first state. */
const pictureStory = (entries, page) => {
    const picked = screenPictures[page.id];
    if (picked?.story) return picked.story;
    // State stories share the page's title. A Part's `part-page-story` is its docs page, not the Part.
    const all = storiesOf(entries, page);
    const states = all.filter((story) => !story.id.endsWith('part-page-story'));
    const stories = states.length ? states : all;
    return (stories.find((story) => /--default$/.test(story.id)) ?? stories[0])?.id;
};

const Tiles = ({ entries, pages, fit, stageWidth }) => (
    <PickerGrid>
        {pages.map((page) => {
            const storyId = pictureStory(entries, page);
            return (
                <PickerTile
                    key={page.id}
                    id={page.id}
                    name={page.path[page.path.length - 1]}
                    picture={storyId ? <StoryPicture storyId={storyId} fit={fit} stageWidth={screenPictures[page.id]?.stageWidth ?? stageWidth} /> : null}
                />
            );
        })}
    </PickerGrid>
);

/** Every Screen and Part, by area and tab, in sidebar order. */
export const ScreensPicker = () => {
    const { entries, failed } = useDocsIndex();
    if (!entries) return <PickerStatus failed={failed} />;
    const pages = pagesUnder(entries, 'Screens').filter((page) => page.path.length > 1);

    return groupBy(pages, (page) => page.path[0]).map(([area, inArea]) => (
        <FoundationSection key={area} title={area}>
            {groupBy(inArea, (page) => (page.path.length > 2 ? page.path[1] : '')).map(([tab, inTab]) => {
                const screens = inTab.filter(isScreen);
                const parts = inTab.filter((page) => !isScreen(page));
                return (
                    <div key={tab}>
                        {tab ? <Heading as="h3" size="sm">{tab}</Heading> : null}
                        <Tiles entries={entries} pages={screens} fit="page" stageWidth={1280} />
                        {parts.length ? (
                            <>
                                <Heading as="h4" size="xs">{tab ? `${tab} parts` : `${area} parts`}</Heading>
                                <Tiles entries={entries} pages={parts} fit="content" stageWidth={800} />
                            </>
                        ) : null}
                    </div>
                );
            })}
        </FoundationSection>
    ));
};

export default ScreensPicker;
