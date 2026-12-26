import React from 'react';
import PropTypes from 'prop-types';
import { toId, storyNameFromExport } from 'storybook/internal/csf';

import { Heading, Tag } from '@/components';
import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { DocsTable, ResourcesBlock } from '@/storybook-docs/ds-docs-layout.jsx';
import { LiveAnatomy } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { flowsFigmaUrl } from './flowsFigmaLink.js';
import StatePicker from './StatePicker.jsx';

/**
 * A gap row for an empty block ("No states declared").
 * Static placeholder: must not carry role="status".
 */
export const GapRow = ({ message }) => (
    <div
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
 * Whether a default value is a complex function or object that should be hidden from property tables.
 */
function isHiddenDefault(val, typeName) {
    if (val === undefined || val === null) return false;
    if (typeof val === 'function' || typeof val === 'object') return true;
    if (typeof val === 'string') {
        const trimmed = val.trim();
        return (
            typeName === 'func' ||
            typeName === 'function' ||
            typeName === 'shape' ||
            typeName === 'object' ||
            trimmed.startsWith('function') ||
            trimmed.startsWith('() =>') ||
            trimmed.startsWith('{')
        );
    }
    return false;
}

/**
 * Extracts declared props from component __docgenInfo, propTypes, or story meta.
 */
function extractProps(Component, stories, defaultProps = {}) {
    if (!Component) return [];
    const docgenProps = Component.__docgenInfo?.props || {};
    const propTypesKeys = Component.propTypes ? Object.keys(Component.propTypes) : [];
    const storyArgTypes = stories?.default?.argTypes || {};

    const allPropNames = Array.from(new Set([
        ...Object.keys(docgenProps),
        ...propTypesKeys,
        ...Object.keys(storyArgTypes),
    ]));

    if (allPropNames.length === 0) return [];

    return allPropNames.map((name) => {
        const docgen = docgenProps[name] || {};
        const storyArgType = storyArgTypes[name] || {};

        let typeStr = '';
        if (storyArgType.table?.type?.summary) {
            typeStr = storyArgType.table.type.summary;
        } else if (docgen.type) {
            if (docgen.type.name === 'enum' && Array.isArray(docgen.type.value)) {
                typeStr = docgen.type.value.map((v) => (typeof v === 'object' ? v.value : String(v))).join(' | ');
            } else if (docgen.type.name === 'func') {
                typeStr = 'function';
            } else {
                typeStr = docgen.type.name || '';
            }
        } else if (typeof storyArgType.type === 'string') {
            typeStr = storyArgType.type;
        } else if (storyArgType.type?.name) {
            typeStr = storyArgType.type.name;
        }

        const rawDefault = defaultProps[name] ?? Component?.defaultProps?.[name];

        const isFunction =
            typeof rawDefault === 'function' ||
            typeStr === 'function' ||
            docgen.type?.name === 'func';

        const isObjectOrShape =
            typeStr === 'object' ||
            typeStr === 'shape' ||
            docgen.type?.name === 'object' ||
            docgen.type?.name === 'shape' ||
            storyArgType.type === 'object' ||
            storyArgType.type?.name === 'object' ||
            (typeof rawDefault === 'object' && rawDefault !== null);

        let defaultStr = '';
        if (isFunction || isObjectOrShape || isHiddenDefault(rawDefault, typeStr)) {
            defaultStr = '';
        } else if (docgen.defaultValue?.value !== undefined) {
            defaultStr = isHiddenDefault(docgen.defaultValue.value, docgen.type?.name)
                ? ''
                : String(docgen.defaultValue.value);
        } else if (storyArgType.table?.defaultValue?.summary !== undefined) {
            defaultStr = isHiddenDefault(storyArgType.table.defaultValue.summary)
                ? ''
                : String(storyArgType.table.defaultValue.summary);
        } else if (Component.defaultProps?.[name] !== undefined) {
            const val = Component.defaultProps[name];
            defaultStr = isHiddenDefault(val)
                ? ''
                : typeof val === 'string'
                ? `'${val}'`
                : String(val);
        } else if (defaultProps[name] !== undefined) {
            const val = defaultProps[name];
            defaultStr = isHiddenDefault(val)
                ? ''
                : typeof val === 'string'
                ? `'${val}'`
                : String(val);
        }

        const description = docgen.description || storyArgType.description || '';

        return {
            name,
            type: typeStr || '—',
            defaultValue: defaultStr || '—',
            description: description || '—',
        };
    });
}

/**
 * Props table for a Part, displaying name, type, default, and description.
 * Shows GapRow when no properties are declared.
 */
export const PartProperties = ({ component: Component, stories, defaultProps, props: computedProps }) => {
    let propsList = [];
    if (Array.isArray(computedProps)) {
        propsList = computedProps.map((p) => {
            let typeStr = p.type || '—';
            if (p.required && !typeStr.includes('required')) {
                typeStr = `${typeStr} (required)`;
            }
            return {
                name: p.name,
                type: typeStr,
                defaultValue: (p.default != null && p.default !== '') ? String(p.default) : '—',
                description: p.description || '—',
            };
        });
    } else {
        propsList = extractProps(Component, stories, defaultProps);
    }
    if (propsList.length === 0) {
        return <GapRow message="No properties declared" />;
    }

    return (
        <DocsTable className="sbdocs">
            <thead>
                <tr>
                    <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Name</th>
                    <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Type</th>
                    <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Default</th>
                    <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Description</th>
                </tr>
            </thead>
            <tbody>
                {propsList.map((p) => (
                    <tr key={p.name}>
                        <td style={{ ...typeStyle('code-sm'), fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                            {p.name}
                        </td>
                        <td style={{ ...typeStyle('code-sm'), color: 'var(--ds-text-subtle)' }}>
                            {p.type}
                        </td>
                        <td style={{ ...typeStyle('code-sm'), color: 'var(--ds-text-subtle)' }}>
                            {p.defaultValue}
                        </td>
                        <td style={{ ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
                            {p.description}
                        </td>
                    </tr>
                ))}
            </tbody>
        </DocsTable>
    );
};

PartProperties.propTypes = {
    component: PropTypes.any,
    stories: PropTypes.object,
    defaultProps: PropTypes.object,
    props: PropTypes.arrayOf(PropTypes.object),
};

/** The width a full-width Part is designed at when its story names none: the Page's content area at a wide desktop viewport, in docs geometry rather than a design value. */
const FILL_DESIGN_WIDTH = 1120;

/**
 * Shared Part page template for flow-local Parts.
 * Renders The part, Anatomy, Built from, States and Rules. Where used appears only
 * on a Shared part. States come from this Part's own stories. A Part with fewer
 * than two states shows them with no picker.
 */
export const PartPage = ({
    part: partKey,
    flow: flowKey,
    component: Component,
    stories,
    defaultProps = {},
    partWidth,
    anatomy = [],
    anatomyWidth,
    rules = [],
    stateRenders,
    statePicker = false,
    shared = false,
    customData,
    figmaNode,
}) => {
    // Flow comes from data; do not default flowKey to 'Login'
    const flowEntry = flowKey
        ? FLOW_PARTS_DATA[flowKey]
        : Object.values(FLOW_PARTS_DATA).find((f) => f[partKey]);
    const computed = customData ?? flowEntry?.[partKey] ?? {};
    const flow = flowKey ?? computed.flow;

    const {
        name = partKey,
        builtFrom = { components: [], containers: [], patterns: [] },
        whereUsed = [],
        states = [],
    } = computed;
    const isCore = Boolean(computed.isCore);

    const isFill = partWidth === 'fill';
    const defaultElement = Component ? <Component {...defaultProps} /> : null;
    const anatomyParts = Array.isArray(anatomy) ? anatomy : (anatomy?.parts ?? []);
    const resolvedAnatomyWidth = anatomyWidth ?? anatomy?.width ?? (isFill ? FILL_DESIGN_WIDTH : undefined);
    const hasAnatomy = anatomyParts.length > 0;
    const hasRules = Array.isArray(rules) && rules.length > 0;
    const hasBuiltFrom =
        (builtFrom.components?.length > 0) ||
        (builtFrom.containers?.length > 0) ||
        (builtFrom.patterns?.length > 0);
    const hasWhereUsed = Array.isArray(whereUsed) && whereUsed.length > 0;
    const hasStates = Array.isArray(states) && states.length > 0;
    const showPicker = Boolean(statePicker) && Array.isArray(states) && states.length >= 2;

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
                    Flow Part{flow ? ` · ${flow}` : ''}
                </span>
                <Heading as="h1" size="xl">
                    {name}
                </Heading>
            </header>

            <ResourcesBlock figmaLink={flowsFigmaUrl(figmaNode)} />

            {/* Block 1: The part */}
            <section aria-labelledby="heading-the-part">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--stack-md)', marginBottom: 'var(--stack-md)' }}>
                    <Heading id="heading-the-part" as="h2" size="md">The part</Heading>
                    <Tag text={isCore ? 'Core component' : 'Flow-local'} color="blue" />
                </div>
                <div
                    data-part-live
                    className="docs-story not-prose sb-unstyled sb-ds-part-figure"
                    style={{
                        padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                        backgroundColor: 'var(--ds-surface-sunken)',
                        border: 'var(--border-width-default) solid var(--ds-border)',
                        borderRadius: 'var(--card-radius, var(--radius-md))',
                        display: isFill ? 'block' : 'flex',
                        justifyContent: isFill ? undefined : 'safe center',
                        overflow: 'hidden',
                    }}
                >
                    {isFill ? <div style={{ width: '100%' }}>{defaultElement}</div> : defaultElement}
                </div>
            </section>

            {/* Block 2: Anatomy */}
            <section aria-labelledby="heading-anatomy">
                <Heading id="heading-anatomy" as="h2" size="md">Anatomy</Heading>
                {hasAnatomy ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                        <div
                            className="docs-story not-prose sb-unstyled sb-ds-part-figure"
                            style={{
                                padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                                backgroundColor: 'var(--ds-surface-sunken)',
                                border: 'var(--border-width-default) solid var(--ds-border)',
                                borderRadius: 'var(--card-radius, var(--radius-md))',
                                display: isFill ? 'block' : 'flex',
                                justifyContent: isFill ? undefined : 'safe center',
                                overflow: 'visible',
                            }}
                        >
                            <LiveAnatomy
                                live
                                width={resolvedAnatomyWidth}
                                title={`A ${name} with its parts numbered`}
                                parts={anatomyParts}
                            >
                                <div style={{ display: isFill ? 'block' : 'flex', justifyContent: isFill ? undefined : 'safe center', width: (isFill || resolvedAnatomyWidth) ? '100%' : undefined }}>
                                    {isFill ? <div style={{ width: '100%' }}>{defaultElement}</div> : defaultElement}
                                </div>
                            </LiveAnatomy>
                        </div>
                        <ol
                            className="plus-anatomy-legend not-prose"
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
                            {anatomyParts.map((item, idx) => {
                                const num = idx + 1;
                                return (
                                    <li
                                        key={idx}
                                        id={`anatomy-legend-${num}`}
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
                                                ...typeStyle('code-sm'),
                                                marginTop: 'var(--border-width-default)',
                                            }}
                                        >
                                            {num}
                                        </span>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <div style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>
                                                {item.label}
                                                {item.component && (
                                                    <span style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>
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
                ) : (
                    <GapRow message="No anatomy declared" />
                )}
            </section>

            {/* Block 3: Built from */}
            <section aria-labelledby="heading-built-from">
                <Heading id="heading-built-from" as="h2" size="md">Built from</Heading>
                {hasBuiltFrom ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                {builtFrom.containers?.length > 0 && (
                            <div>
                                <div style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-sm)' }}>
                                    Containers
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                                    {builtFrom.containers.map((t) => (
                                        <Tag key={t} text={t} color="purple" />
                                    ))}
                                </div>
                            </div>
                        )}
                        {builtFrom.components?.length > 0 && (
                            <div>
                                <div style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-sm)' }}>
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
                                <div style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-sm)' }}>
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

            {shared ? (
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
            ) : null}

            {/* Block 5: States */}
            <section aria-labelledby="heading-states">
                <Heading id="heading-states" as="h2" size="md">States</Heading>
                {showPicker ? (
                    <div style={{ marginBottom: 'var(--stack-xl)', marginTop: 'var(--stack-md)' }}>
                        <StatePicker
                            key={states.map((s) => (typeof s === 'string' ? s : s.exportName || s.name)).join(',')}
                            stories={(() => {
                                const map = {};
                                states.forEach((stateItem) => {
                                    const stateKey = typeof stateItem === 'string' ? stateItem : stateItem.exportName || stateItem.name;
                                    const story = stories?.[stateKey] || (stateRenders && stateRenders[stateKey]);
                                    const stateName = (typeof stateItem === 'object' && stateItem.name) || story?.name || stateKey;
                                    map[stateKey] = {
                                        name: stateName,
                                        description: story?.description,
                                        parameters: story?.parameters,
                                        render: (args) => {
                                            const storyObj = stories?.[stateKey] || (stateRenders && stateRenders[stateKey]);
                                            if (typeof storyObj?.render === 'function') {
                                                return storyObj.render({ ...defaultProps, ...(storyObj?.args || {}), ...args });
                                            }
                                            if (React.isValidElement(storyObj)) return storyObj;
                                            if (Component) return <Component {...defaultProps} {...(storyObj?.args || {})} {...args} />;
                                            return null;
                                        },
                                    };
                                });
                                return map;
                            })()}
                            stateKeys={states.map((stateItem) => (typeof stateItem === 'string' ? stateItem : stateItem.exportName || stateItem.name))}
                            getStoryId={(key, story) => {
                                const title = stories?.default?.title;
                                if (!title) return '';
                                // Storybook makes a story's id from its export, whatever name it shows.
                                return toId(title, storyNameFromExport(key));
                            }}
                            renderFrame={(story, activeKey) => {
                                const renderEl = story?.render ? story.render({}) : null;
                                return (
                                    <div
                                        key={activeKey}
                                        className="docs-story not-prose sb-unstyled sb-ds-part-figure"
                                        style={{
                                            padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                                            backgroundColor: 'var(--ds-surface-sunken)',
                                            border: 'var(--border-width-default) solid var(--ds-border)',
                                            borderRadius: 'var(--card-radius, var(--radius-md))',
                                            display: isFill ? 'block' : 'flex',
                                            justifyContent: isFill ? undefined : 'safe center',
                                        }}
                                    >
                                        {isFill ? <div style={{ width: '100%' }}>{renderEl}</div> : renderEl}
                                    </div>
                                );
                            }}
                        />
                    </div>
                ) : hasStates ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', marginBottom: 'var(--stack-xl)' }}>
                        {states.map((stateItem) => {
                            const stateKey = typeof stateItem === 'string' ? stateItem : stateItem.exportName || stateItem.name;
                            const story = stories?.[stateKey] || (stateRenders && stateRenders[stateKey]);
                            const stateName = (typeof stateItem === 'object' && stateItem.name) || story?.name || stateKey;
                            const renderEl =
                                typeof story?.render === 'function'
                                    ? story.render({ ...defaultProps, ...(story?.args || {}) })
                                    : React.isValidElement(story)
                                    ? story
                                    : Component
                                    ? <Component {...defaultProps} {...(story?.args || {})} />
                                    : null;
                            return (
                                <div
                                    key={stateKey}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 'var(--stack-sm)',
                                    }}
                                >
                                    <div style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>
                                        {stateName}
                                    </div>
                                    <div
                                        className="docs-story not-prose sb-unstyled sb-ds-part-figure"
                                        style={{
                                            padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                                            backgroundColor: 'var(--ds-surface-sunken)',
                                            border: 'var(--border-width-default) solid var(--ds-border)',
                                            borderRadius: 'var(--card-radius, var(--radius-md))',
                                            display: isFill ? 'block' : 'flex',
                                            justifyContent: isFill ? undefined : 'safe center',
                                        }}
                                    >
                                        {isFill ? <div style={{ width: '100%' }}>{renderEl}</div> : renderEl}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <GapRow message="No states declared" />
                )}

                {/* Props table */}
                <div data-testid="part-properties" style={{ marginTop: 'var(--stack-lg)' }}>
                    <div style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)', marginBottom: 'var(--stack-sm)' }}>
                        Properties
                    </div>
                    <PartProperties component={Component} stories={stories} defaultProps={defaultProps} props={computed.props} />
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
    /** The Part's node in the Flows and screens Figma file; the Resources card opens it. */
    figmaNode: PropTypes.string,
    /** Shows two or more states in one canvas with a picker. One state, or none, has no picker. */
    statePicker: PropTypes.bool,
    /** Shared parts are the only pages that list where the Part is used. */
    shared: PropTypes.bool,
    part: PropTypes.string.isRequired,
    flow: PropTypes.string,
    component: PropTypes.elementType,
    stories: PropTypes.object,
    defaultProps: PropTypes.object,
    /**
     * Width behavior of the live Part in the frame.
     * When 'fill', the Part fills the frame's width rather than shrink-to-fit centering.
     */
    partWidth: PropTypes.oneOf(['fill']),
    anatomy: PropTypes.oneOfType([
        PropTypes.arrayOf(PropTypes.shape({
            label: PropTypes.string.isRequired,
            selector: PropTypes.string,
            component: PropTypes.string,
            description: PropTypes.string,
            side: PropTypes.oneOf(['start', 'top', 'end']),
            at: PropTypes.oneOf(['start', 'middle', 'end']),
            holds: PropTypes.bool,
        })),
        PropTypes.shape({
            parts: PropTypes.array,
            width: PropTypes.number,
        }),
    ]),
    anatomyWidth: PropTypes.number,
    rules: PropTypes.arrayOf(PropTypes.string),
    stateRenders: PropTypes.objectOf(PropTypes.node),
    customData: PropTypes.object,
};

export default PartPage;
