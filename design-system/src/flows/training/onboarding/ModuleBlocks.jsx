import React from 'react';
import PropTypes from 'prop-types';

import { Heading, SectionMessage } from '@/components';

import { visibleBlocks } from './moduleSteps.js';

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap });

/** Body text. */
const TextBlock = ({ block }) => (
    <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>{block.text}</p>
);

/** Numbered steps, in the order to do them. */
const StepsBlock = ({ block }) => (
    <ol
        aria-label="Steps"
        className="body-md"
        style={{ ...stack('var(--stack-sm)'), margin: 0, paddingInlineStart: 'var(--inline-xl)', color: 'var(--ds-text)' }}
    >
        {block.items.map((item) => <li key={item}>{item}</li>)}
    </ol>
);

/** A note the tutor should not miss. */
const NoteBlock = ({ block }) => (
    <SectionMessage appearance="info" dismissible={false}>{block.text}</SectionMessage>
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

const BLOCKS = { text: TextBlock, steps: StepsBlock, note: NoteBlock, glossary: GlossaryBlock };

const BLOCK_PROP = PropTypes.shape({ type: PropTypes.oneOf(Object.keys(BLOCKS)).isRequired }).isRequired;
[TextBlock, StepsBlock, NoteBlock, GlossaryBlock].forEach((Block) => { Block.propTypes = { block: BLOCK_PROP }; });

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
    /** The section: `blocks`, each with a `type` (text, steps, note or glossary) and optionally a `profile` condition. */
    section: PropTypes.shape({ blocks: PropTypes.arrayOf(PropTypes.object).isRequired }).isRequired,
    /** The tutor's profile: a block whose `profile` condition does not match is not drawn. */
    profile: PropTypes.object,
};

export default ModuleBlocks;
