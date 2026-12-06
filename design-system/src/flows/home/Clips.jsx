import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Icon, LinkButton } from '@/components';
import { Card } from '@/templates';
import { DEFAULT_CLIPS } from './fixtures.js';

/**
 * Clips: section showing three recent clips with a "See all" link.
 */
const Clips = ({
    clips = DEFAULT_CLIPS,
    onSeeAll,
    onSelectClip,
}) => {
    return (
        <div data-testid="home-clips-section" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            {/* Header */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                }}
            >
                <Heading as="h2" size="xs">
                    Clips
                </Heading>
                <LinkButton
                    appearance="link"
                    href="#"
                    text="See all"
                    onClick={(e) => {
                        e.preventDefault();
                        onSeeAll?.();
                    }}
                />
            </div>

            {/* Clip cards grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))',
                    gap: 'var(--inline-md)',
                }}
            >
                {clips.map((clip) => (
                    <Card
                        key={clip.id}
                        surface="raised"
                        data-testid={`clip-card-${clip.id}`}
                        onClick={() => onSelectClip?.(clip)}
                    >
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 'var(--stack-sm)',
                                cursor: 'pointer',
                            }}
                        >
                            {/* Thumbnail */}
                            <div
                                style={{
                                    inlineSize: '100%',
                                    blockSize: 'var(--control-xl)',
                                    borderRadius: 'var(--radius-md)',
                                    backgroundColor: 'var(--ds-surface-sunken)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Icon name="play" size={16} color="subtle" />
                            </div>

                            {/* Info */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <span
                                    style={{
                                        font: 'var(--body-default)',
                                        fontWeight: 'var(--type-weight-medium)',
                                        color: 'var(--ds-text)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {clip.title}
                                </span>
                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                    {clip.duration}
                                </span>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
};

Clips.propTypes = {
    /** List of clip objects. */
    clips: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        duration: PropTypes.string.isRequired,
    })),
    /** Called when See all link is clicked. */
    onSeeAll: PropTypes.func,
    /** Called when a clip card is clicked. */
    onSelectClip: PropTypes.func,
};

export default Clips;
