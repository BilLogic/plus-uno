import React from 'react';
import PropTypes from 'prop-types';

import { Icon, LinkButton, Skeleton } from '@/components';
import { Card, Section } from '@/templates';
import { DEFAULT_CLIPS } from './fixtures.js';

/**
 * Clips: section showing recent clips with title, length, and centered play mark.
 */
const Clips = ({
    clips = DEFAULT_CLIPS,
    onSeeAll,
    onSelectClip,
    status = 'ready',
}) => {
    if (status === 'loading') {
        return (
            <div data-testid="home-clips-section">
                <Section title="Clips">
                    <div
                        aria-busy="true"
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))',
                            gap: 'var(--grid-gutter)',
                        }}
                    >
                        {[0, 1, 2].map((i) => (
                            <Card key={i} surface="sunken">
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <Skeleton shape="rect" width="100%" height="var(--height-500)" radius="element-radius-sm" />
                                    <Skeleton shape="text" width="70%" height="var(--height-100)" />
                                    <Skeleton shape="text" width="30%" height="var(--height-100)" />
                                </div>
                            </Card>
                        ))}
                    </div>
                </Section>
            </div>
        );
    }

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
                        gap: 'var(--grid-gutter)',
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
                                image={(
                                    <div
                                        aria-hidden="true"
                                        style={{
                                            backgroundColor: 'var(--ds-background-neutral-bold)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <span
                                            style={{
                                                inlineSize: 'var(--control-md)',
                                                blockSize: 'var(--control-md)',
                                                borderRadius: 'var(--radius-full)',
                                                backgroundColor: 'var(--ds-surface)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'var(--ds-icon)',
                                            }}
                                        >
                                            <Icon name="play" size={12} />
                                        </span>
                                    </div>
                                )}
                                {...cardProps}
                            >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <span
                                        style={{
                                            font: 'var(--body-default)',
                                            letterSpacing: 'var(--body-default-tracking)',
                                            fontWeight: 'var(--type-weight-medium)',
                                            color: 'var(--ds-text)',
                                        }}
                                    >
                                        {clip.title}
                                    </span>
                                    <span
                                        style={{
                                            font: 'var(--body-sm)',
                                            letterSpacing: 'var(--body-sm-tracking)',
                                            color: 'var(--ds-text-subtle)',
                                        }}
                                    >
                                        {clip.duration || clip.length}
                                    </span>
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
    /** Status of the clips section: 'ready' or 'loading'. */
    status: PropTypes.oneOf(['ready', 'loading']),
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
