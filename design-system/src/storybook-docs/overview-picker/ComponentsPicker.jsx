import React from 'react';
import PropTypes from 'prop-types';

import taxonomy from '../../../../storybook.taxonomy.json';
import { containers as CONTAINERS } from '../../../agent-views/_containers.json';
import { FoundationSection, DocsLink } from '@/storybook-docs/foundation-page.jsx';
import { useDocsIndex, pagesUnder, groupBy, storiesOf } from './docsIndex.js';
import { PickerGrid, PickerStatus, PickerTile } from './PickerGrid.jsx';
import StoryPicture from './StoryPicture.jsx';
import { componentPictures } from './pictures.js';

/** The story a component's tile shows: the chosen one, else its page's first. */
const pictureStory = (entries, page) => {
    const picked = componentPictures[page.id];
    const stories = storiesOf(entries, page);
    if (picked?.story) return `${page.id.replace(/--docs$/, '')}--${picked.story}`;
    return (stories.find((story) => /--(in-use|overview|default)$/.test(story.id)) ?? stories[0])?.id;
};

const isPart = (page) => page.path[page.path.length - 1] !== 'Overview';

const Tiles = ({ entries, pages, note }) => (
    <PickerGrid>
        {pages.map((page) => {
            const name = page.path[page.path.length - 1];
            const storyId = pictureStory(entries, page);
            return (
                <PickerTile
                    key={page.id}
                    id={page.id}
                    name={name}
                    note={note?.(name)}
                    picture={storyId ? <StoryPicture storyId={storyId} stageWidth={componentPictures[page.id]?.stageWidth ?? 480} /> : null}
                />
            );
        })}
    </PickerGrid>
);

Tiles.propTypes = { entries: PropTypes.array.isRequired, pages: PropTypes.array.isRequired, note: PropTypes.func };

/** The seven containers, broadest first, each with its one line from the agent list. */
export const ContainersPicker = () => {
    const { entries, failed } = useDocsIndex();
    if (!entries) return <PickerStatus failed={failed} />;
    const pages = pagesUnder(entries, 'Components').filter((page) => page.path[0] === 'Containers' && isPart(page));
    return <Tiles entries={entries} pages={pages} note={(name) => CONTAINERS.find((row) => row.name === name)?.use} />;
};

/** Every component page, by category, in sidebar order. */
export const ComponentsPicker = () => {
    const { entries, failed } = useDocsIndex();
    if (!entries) return <PickerStatus failed={failed} />;
    const pages = pagesUnder(entries, 'Components').filter((page) => page.path.length > 1 && isPart(page));

    return groupBy(pages, (page) => page.path[0]).map(([category, inCategory]) => (
        <FoundationSection key={category} title={category}>
            <p>
                The part exists to {taxonomy.categoryJobs[category]}.
                {category === 'Containers' ? <> <DocsLink id="components-containers-overview">Which container for which job</DocsLink>.</> : null}
            </p>
            <Tiles entries={entries} pages={inCategory} />
        </FoundationSection>
    ));
};
