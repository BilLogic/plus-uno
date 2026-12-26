import React from 'react';
import PropTypes from 'prop-types';

import { Heading, SectionMessage } from '@/components';

import { visibleBlocks } from './moduleSteps.js';

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap });

/** Body text. */
const TextBlock = ({ block }) => (
    <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>{block.text}</p>
);

/** A part of a long section. */
const HeadingBlock = ({ block }) => <Heading as="h3" size="md">{block.text}</Heading>;

const LIST_STYLE = { ...stack('var(--stack-sm)'), margin: 0, paddingInlineStart: 'var(--inline-xl)', color: 'var(--ds-text)' };

/** The items of a list; one with `items` of its own holds a list under its text. */
const listItems = (items) => items.map((item) => (
    <li key={item.text ?? item}>
        {item.text ?? item}
        {item.items ? <ul style={{ ...LIST_STYLE, marginBlockStart: 'var(--stack-sm)' }}>{listItems(item.items)}</ul> : null}
    </li>
));

/** Items in no order. */
const ListBlock = ({ block }) => <ul className="body-md" style={LIST_STYLE}>{listItems(block.items)}</ul>;

/** Numbered steps, in the order to do them; `start` goes on counting from the steps above. */
const StepsBlock = ({ block }) => (
    <ol
        aria-label={block.start ? 'More steps' : 'Steps'}
        start={block.start}
        className="body-md"
        style={LIST_STYLE}
    >
        {listItems(block.items)}
    </ol>
);

/** A note the tutor should not miss. */
const NoteBlock = ({ block }) => (
    <SectionMessage appearance="info" title={block.title} dismissible={false}>{block.text}</SectionMessage>
);

/** A status glossary: each term and what it means, under a heading and, for a profile block, the line saying why. */
const GlossaryBlock = ({ block }) => (
    <section style={stack('var(--stack-md)')}>
        <div style={stack('var(--stack-sm)')}>
            <Heading as="h3" size="md">{block.title}</Heading>
            {block.reason ? (
                <p className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{block.reason}</p>
            ) : null}
        </div>
        <dl style={{ margin: 0 }}>
            {block.items.map((item) => (
                <div
                    key={item.term}
                    style={{
                        ...stack('var(--stack-sm)'),
                        paddingBlock: 'var(--pad-y-md)',
                        borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                    }}
                >
                    <dt className="body-md" style={{ fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>{item.term}</dt>
                    <dd className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>{item.text}</dd>
                </div>
            ))}
        </dl>
    </section>
);

const BLOCKS = { heading: HeadingBlock, text: TextBlock, steps: StepsBlock, list: ListBlock, note: NoteBlock, glossary: GlossaryBlock };

const BLOCK_PROP = PropTypes.shape({ type: PropTypes.oneOf(Object.keys(BLOCKS)).isRequired }).isRequired;
[HeadingBlock, TextBlock, StepsBlock, ListBlock, NoteBlock, GlossaryBlock].forEach((Block) => { Block.propTypes = { block: BLOCK_PROP }; });

/**
 * A reading section's content: its blocks in order, keeping only those that fit
 * the tutor's profile.
 */
const ModuleBlocks = ({ section, profile }) => (
    <div style={stack('var(--stack-xl)')}>
        {visibleBlocks(section, profile).map((block, index) => {
            const Block = BLOCKS[block.type];
            return Block ? <Block key={`${block.type}-${index}`} block={block} /> : null;
        })}
    </div>
);

ModuleBlocks.propTypes = {
    /** The section: `blocks`, each with a `type` (heading, text, steps, list, note or glossary) and optionally a `profile` condition. */
    section: PropTypes.shape({ blocks: PropTypes.arrayOf(PropTypes.object).isRequired }).isRequired,
    /** The tutor's profile: a block whose `profile` condition does not match is not drawn. */
    profile: PropTypes.object,
};

export default ModuleBlocks;
