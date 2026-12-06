import React from 'react';
import PropTypes from 'prop-types';

import { Icon, LinkButton } from '@/components';
import { Card, Section } from '@/templates';
import { DEFAULT_CLIPS } from './fixtures.js';

/**
 * Clips: section showing recent clips with title, length, and centered play mark.
 */
const Clips = ({
    clips = DEFAULT_CLIPS,
    onSeeAll,
    onSelectClip,
}) => {
    return (
        <div data-testid="home-clips-section">
            <Section
                title="Clips"
                actions={(
                    <LinkButton
                        appearance="link"
                        text="See all"
                        onClick={onSeeAll}
                    />
                )}
            >
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))',
                        gap: 'var(--inline-md)',
                    }}
                >
                    {clips.map((clip) => {
                        const isInteractive = typeof onSelectClip === 'function';
                        const cardProps = isInteractive
                            ? {
                                role: 'button',
                                tabIndex: 0,
                                onClick: () => onSelectClip(clip),
                                onKeyDown: (e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        onSelectClip(clip);
                                    }
                                },
                            }
                            : {};

                        return (
                            <Card
                                key={clip.id}
                                surface="sunken"
                                data-testid={`clip-card-${clip.id}`}
                                {...cardProps}
                            >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    {/* Thumbnail block with centered round play mark */}
                                    <div
                                        aria-hidden="true"
                                        style={{
                                            inlineSize: '100%',
                                            aspectRatio: '16 / 9',
                                            borderRadius: 'var(--radius-md)',
                                            backgroundColor: 'var(--ds-surface)',
                                            border: 'var(--border-width-default) solid var(--ds-border)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <span
                                            style={{
                                                inlineSize: 32,
                                                blockSize: 32,
                                                borderRadius: 'var(--radius-full)',
                                                backgroundColor: 'var(--ds-surface-sunken)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'var(--ds-icon)',
                                            }}
                                        >
                                            <Icon name="play" size={12} />
                                        </span>
                                    </div>

                                    {/* Title and length under it */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <span
                                            style={{
                                                font: 'var(--body-default)',
                                                fontWeight: 'var(--type-weight-medium)',
                                                color: 'var(--ds-text)',
                                            }}
                                        >
                                            {clip.title}
                                        </span>
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                            {clip.duration || clip.length}
                                        </span>
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            </Section>
        </div>
    );
};

Clips.propTypes = {
    /** Array of clip objects. */
    clips: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        length: PropTypes.string.isRequired,
    })),
    /** Called when See all is clicked. */
    onSeeAll: PropTypes.func,
    /** Called when a clip card is clicked. */
    onSelectClip: PropTypes.func,
};

export default Clips;
