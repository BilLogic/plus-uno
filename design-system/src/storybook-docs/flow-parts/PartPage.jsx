import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Heading, Tag } from '@/components';
import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * A gap row for an empty block ("No states declared").
 */
export const GapRow = ({ message }) => (
    <div
        role="status"
        className="plus-docs-gap-row"
        style={{
            padding: 'var(--pad-y-md) var(--pad-x-lg)',
            backgroundColor: 'var(--ds-surface-sunken)',
            border: 'var(--border-width-default) dashed var(--ds-border)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--ds-text-subtle)',
            ...typeStyle('body-sm'),
            marginBlock: 'var(--stack-md)',
        }}
    >
        {message}
    </div>
);

GapRow.propTypes = {
    message: PropTypes.string.isRequired,
};

/**
 * Live anatomy figure with reachable, accessible markers and a numbered legend.
 */
export const PartAnatomy = ({ items = [], children }) => {
    const rootRef = useRef(null);
    const [positions, setPositions] = useState([]);

    useIsomorphicLayoutEffect(() => {
        const root = rootRef.current;
        if (!root || !items.length) return;

        const measure = () => {
            const rootRect = root.getBoundingClientRect();
            const computed = items.map((item) => {
                const el = item.selector ? root.querySelector(item.selector) : null;
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return {
                    top: Math.max(0, r.top - rootRect.top + (item.offsetY ?? 0)),
                    left: Math.max(0, r.left - rootRect.left + (item.offsetX ?? 0)),
                };
            });
            setPositions(computed);
        };

        measure();
        let observer;
        if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(measure);
            observer.observe(root);
        }
        window.addEventListener('resize', measure);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [items]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            <div
                ref={rootRef}
                style={{
                    position: 'relative',
                    padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                    backgroundColor: 'var(--ds-surface-sunken)',
                    border: 'var(--border-width-default) solid var(--ds-border)',
                    borderRadius: 'var(--card-radius, var(--radius-md))',
                    overflow: 'visible',
                }}
            >
                {children}
                {items.map((item, idx) => {
                    const pos = positions[idx];
                    const num = idx + 1;
                    return (
                        <span
                            key={idx}
                            tabIndex={0}
                            role="img"
                            aria-label={`Marker ${num}: ${item.label}`}
                            aria-describedby={`anatomy-legend-${num}`}
                            data-anatomy-marker={num}
                            style={{
                                position: 'absolute',
                                top: pos ? `${pos.top}px` : 'var(--stack-sm)',
                                left: pos ? `${pos.left}px` : `calc(var(--inline-sm) + ${idx} * var(--control-sm))`,
                                width: 'var(--control-sm)',
                                height: 'var(--control-sm)',
                                minInlineSize: 'var(--control-sm)',
                                minBlockSize: 'var(--control-sm)',
                                borderRadius: 'var(--radius-full)',
                                backgroundColor: 'var(--ds-background-brand-bold)',
                                color: 'var(--ds-text-inverse)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                ...typeStyle('body-sm'),
                                fontWeight: 'var(--type-weight-medium)',
                                boxShadow: '0 0 0 var(--border-width-default) var(--ds-surface)',
                                zIndex: 10,
                                cursor: 'default',
                            }}
                        >
                            {num}
                        </span>
                    );
                })}
            </div>
            <ol
                className="plus-anatomy-legend"
                aria-label="Anatomy legend"
                style={{
                    margin: 0,
                    padding: 0,
                    listStyle: 'none',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))',
                    gap: 'var(--stack-md)',
                }}
            >
                {items.map((item, idx) => {
                    const num = idx + 1;
                    return (
                        <li
                            key={idx}
                            id={`anatomy-legend-${num}`}
                            tabIndex={0}
                            style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 'var(--stack-sm)',
                                padding: 'var(--pad-y-sm) var(--pad-x-md)',
                                backgroundColor: 'var(--ds-surface)',
                                border: 'var(--border-width-default) solid var(--ds-border)',
                                borderRadius: 'var(--radius-sm)',
                            }}
                        >
                            <span
                                aria-hidden="true"
                                style={{
                                    width: 'var(--control-sm)',
                                    height: 'var(--control-sm)',
                                    minInlineSize: 'var(--control-sm)',
                                    borderRadius: 'var(--radius-full)',
                                    backgroundColor: 'var(--ds-background-brand-bold)',
                                    color: 'var(--ds-text-inverse)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    ...typeStyle('code-xs'),
                                    marginTop: 'var(--border-width-default)',
                                }}
                            >
                                {num}
                            </span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <div style={{ ...typeStyle('body-default'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                    {item.label}
                                    {item.component && (
                                        <span style={{ fontWeight: 'normal', color: 'var(--ds-text-subtle)' }}>
                                            : {item.component}
                                        </span>
                                    )}
                                </div>
                                {item.description && (
                                    <div style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {item.description}
                                    </div>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
};

PartAnatomy.propTypes = {
    items: PropTypes.arrayOf(PropTypes.shape({
        label: PropTypes.string.isRequired,
        selector: PropTypes.string,
        component: PropTypes.string,
        description: PropTypes.string,
        offsetX: PropTypes.number,
        offsetY: PropTypes.number,
    })),
    children: PropTypes.node,
};

/**
 * Shared Part page template for flow-local Parts.
 * Renders the six blocks: The part, Anatomy, Built from, Where used, States, Rules.
 */
export const PartPage = ({
    part: partKey,
    flow: flowKey = 'Login',
    component: Component,
    defaultProps = {},
    anatomy = [],
    rules = [],
    stateRenders = {},
    customData,
}) => {
    const computed = customData ?? FLOW_PARTS_DATA[flowKey]?.[partKey] ?? {};
    const {
        name = partKey,
        builtFrom = { components: [], templates: [], patterns: [] },
        whereUsed = [],
        states = [],
        props: propList = [],
    } = computed;

    const defaultElement = Component ? <Component {...defaultProps} /> : null;
    const hasAnatomy = Array.isArray(anatomy) && anatomy.length > 0;
    const hasRules = Array.isArray(rules) && rules.length > 0;
    const hasBuiltFrom = (builtFrom.components?.length > 0)
        || (builtFrom.templates?.length > 0)
        || (builtFrom.patterns?.length > 0);
    const hasWhereUsed = Array.isArray(whereUsed) && whereUsed.length > 0;
    const hasStates = (Array.isArray(states) && states.length > 0)
        || (stateRenders && Object.keys(stateRenders).length > 0);

    return (
        <article
            className="sb-ds-component-docs not-prose"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-2xl)',
                padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                color: 'var(--ds-text)',
            }}
        >
            {/* Header */}
            <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                    Flow Part · {flowKey}
                </span>
                <Heading as="h1" size="xl">
                    {name}
                </Heading>
            </header>

            {/* Block 1: The part */}
            <section aria-labelledby="heading-the-part">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--stack-md)', marginBottom: 'var(--stack-md)' }}>
                    <Heading id="heading-the-part" as="h2" size="md">The part</Heading>
                    <Tag text="Flow-local" color="blue" />
                </div>
                <div
                    style={{
                        padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                        backgroundColor: 'var(--ds-surface-sunken)',
                        border: 'var(--border-width-default) solid var(--ds-border)',
                        borderRadius: 'var(--card-radius, var(--radius-md))',
                        display: 'flex',
                        justifyContent: 'center',
                    }}
                >
                    {defaultElement}
                </div>
            </section>

            {/* Block 2: Anatomy */}
            <section aria-labelledby="heading-anatomy">
                <Heading id="heading-anatomy" as="h2" size="md">Anatomy</Heading>
                {hasAnatomy ? (
                    <PartAnatomy items={anatomy}>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                            {defaultElement}
                        </div>
                    </PartAnatomy>
                ) : (
                    <GapRow message="No anatomy declared" />
                )}
            </section>

            {/* Block 3: Built from */}
            <section aria-labelledby="heading-built-from">
                <Heading id="heading-built-from" as="h2" size="md">Built from</Heading>
                {hasBuiltFrom ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                        {builtFrom.templates?.length > 0 && (
                            <div>
                                <div style={{ ...typeStyle('body-sm'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-sm)' }}>
                                    Templates
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                                    {builtFrom.templates.map((t) => (
                                        <Tag key={t} text={t} color="purple" />
                                    ))}
                                </div>
                            </div>
                        )}
                        {builtFrom.components?.length > 0 && (
                            <div>
                                <div style={{ ...typeStyle('body-sm'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-sm)' }}>
                                    Core components
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                                    {builtFrom.components.map((c) => (
                                        <Tag key={c} text={c} color="blue" />
                                    ))}
                                </div>
                            </div>
                        )}
                        {builtFrom.patterns?.length > 0 && (
                            <div>
                                <div style={{ ...typeStyle('body-sm'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-sm)' }}>
                                    Patterns
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                                    {builtFrom.patterns.map((p) => (
                                        <Tag key={p} text={p} color="teal" />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <GapRow message="No components or patterns declared" />
                )}
            </section>

            {/* Block 4: Where used */}
            <section aria-labelledby="heading-where-used">
                <Heading id="heading-where-used" as="h2" size="md">Where used</Heading>
                {hasWhereUsed ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                        {whereUsed.map((screen) => (
                            <Tag key={screen} text={screen} color="gray" />
                        ))}
                    </div>
                ) : (
                    <GapRow message="No screens use this part" />
                )}
            </section>

            {/* Block 5: States */}
            <section aria-labelledby="heading-states">
                <Heading id="heading-states" as="h2" size="md">States</Heading>
                {hasStates ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', marginBottom: 'var(--stack-xl)' }}>
                        {Object.entries(stateRenders).map(([stateName, renderEl]) => (
                            <div
                                key={stateName}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 'var(--stack-sm)',
                                }}
                            >
                                <div style={{ ...typeStyle('body-default'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                    {stateName}
                                </div>
                                <div
                                    style={{
                                        padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                                        backgroundColor: 'var(--ds-surface-sunken)',
                                        border: 'var(--border-width-default) solid var(--ds-border)',
                                        borderRadius: 'var(--card-radius, var(--radius-md))',
                                        display: 'flex',
                                        justifyContent: 'center',
                                    }}
                                >
                                    {renderEl}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <GapRow message="No states declared" />
                )}

                {/* Props table */}
                <div style={{ marginTop: 'var(--stack-lg)' }}>
                    <div style={{ ...typeStyle('body-default'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)', marginBottom: 'var(--stack-sm)' }}>
                        Properties
                    </div>
                    {propList.length > 0 ? (
                        <div style={{ overflowX: 'auto', border: 'var(--border-width-default) solid var(--ds-border)', borderRadius: 'var(--radius-sm)' }}>
                            <table style={{ inlineSize: '100%', borderCollapse: 'collapse', textAlign: 'left', ...typeStyle('body-sm') }}>
                                <thead>
                                    <tr style={{ backgroundColor: 'var(--ds-surface-sunken)', borderBottom: 'var(--border-width-default) solid var(--ds-border)' }}>
                                        <th style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontWeight: 'var(--type-weight-medium)' }}>Name</th>
                                        <th style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontWeight: 'var(--type-weight-medium)' }}>Type</th>
                                        <th style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontWeight: 'var(--type-weight-medium)' }}>Default</th>
                                        <th style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontWeight: 'var(--type-weight-medium)' }}>Description</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {propList.map((p, idx) => (
                                        <tr key={idx} style={{ borderBottom: idx < propList.length - 1 ? 'var(--border-width-default) solid var(--ds-border)' : undefined }}>
                                            <td style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontFamily: 'monospace', fontWeight: 'var(--type-weight-medium)' }}>
                                                {p.name}
                                                {p.required && <span style={{ color: 'var(--ds-text-danger)' }}> *</span>}
                                            </td>
                                            <td style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontFamily: 'monospace', color: 'var(--ds-text-subtle)' }}>
                                                {p.type}
                                            </td>
                                            <td style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', fontFamily: 'monospace', color: 'var(--ds-text-subtle)' }}>
                                                {p.defaultValue ?? '—'}
                                            </td>
                                            <td style={{ padding: 'var(--pad-y-sm) var(--pad-x-md)', color: 'var(--ds-text)' }}>
                                                {p.description || '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>No props declared.</div>
                    )}
                </div>
            </section>

            {/* Block 6: Rules */}
            <section aria-labelledby="heading-rules">
                <Heading id="heading-rules" as="h2" size="md">Rules</Heading>
                {hasRules ? (
                    <ul style={{ margin: 0, paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        {rules.map((rule, idx) => (
                            <li key={idx} style={{ ...typeStyle('body-default'), color: 'var(--ds-text)' }}>
                                {rule}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <GapRow message="No rules declared" />
                )}
            </section>
        </article>
    );
};

PartPage.propTypes = {
    part: PropTypes.string.isRequired,
    flow: PropTypes.string,
    component: PropTypes.elementType,
    defaultProps: PropTypes.object,
    anatomy: PropTypes.arrayOf(PropTypes.shape({
        label: PropTypes.string.isRequired,
        selector: PropTypes.string,
        component: PropTypes.string,
        description: PropTypes.string,
    })),
    rules: PropTypes.arrayOf(PropTypes.string),
    stateRenders: PropTypes.objectOf(PropTypes.node),
    customData: PropTypes.object,
};

export default PartPage;
