import React, { useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import { Link, Select } from '@/components';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const PRIORITY_GROUPS = ['Default', 'Empty', 'Loading', 'Errors'];

/**
 * The group a prefix belongs in. Error and Errors are one group.
 *
 * @param {string} prefix
 * @returns {string}
 */
function namedGroup(prefix) {
    const lower = prefix.toLowerCase();
    if (lower === 'error' || lower === 'errors') return 'Errors';
    return PRIORITY_GROUPS.find((group) => group.toLowerCase() === lower) || prefix;
}

/**
 * Extracts the group and label for a state story name.
 * Uses story name's prefix before colon (e.g. "Call off: the form" -> group "Call off", label "the form").
 * If no colon, checks Default, Empty, Loading, Errors, otherwise "Other".
 */
export function groupAndLabel(name) {
    if (!name) return { group: 'Default', label: 'Default' };
    if (name.includes(':')) {
        const idx = name.indexOf(':');
        const prefix = name.slice(0, idx).trim();
        const rest = name.slice(idx + 1).trim();
        return { group: namedGroup(prefix), label: rest || prefix };
    }
    const lower = name.trim().toLowerCase();
    if (lower === 'error' || lower === 'errors') return { group: 'Errors', label: name.trim() };
    for (const pg of PRIORITY_GROUPS) {
        if (lower === pg.toLowerCase()) {
            return { group: pg, label: name.trim() };
        }
    }
    return { group: 'Other', label: name.trim() };
}

/**
 * Extracts a one-line description from a story's docs description or property.
 */
export function storyDescription(story) {
    if (!story) return '';
    const raw = story.parameters?.docs?.description?.story || story.description || '';
    if (!raw) return '';
    // The comment wraps its sentences, so its first paragraph is joined before the first one is taken. It may open with
    // the board it was drawn on ("Board 1.", "Board:", "1.5 —"); a reader of the docs needs the sentence after it.
    const paragraph = raw.trim().split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, ' ').trim()
        .replace(/^(?:Board(?:\s+[\d.]+[,.:]?|:)|[\d.]+\s+—)\s*/, '');
    return paragraph.split(/(?<=\.)\s+/)[0].trim();
}

/**
 * Groups and sorts state options for Select so consecutive options share the same group heading.
 * When other groups exist, names with no colon fall under one "Other" group.
 * When every option is ungrouped, no option carries a group heading.
 */
export function buildGroupedOptions(stateKeys, stories = {}) {
    const items = stateKeys.map((key) => {
        const story = stories[key];
        const fullName = story?.name || key;
        const { group, label } = groupAndLabel(fullName);
        return {
            value: key,
            label: label.charAt(0).toUpperCase() + label.slice(1),
            group,
        };
    });

    const allUngrouped = items.every((it) => it.group === 'Other');
    if (allUngrouped) {
        return items.map((it) => ({
            value: it.value,
            label: it.label,
        }));
    }

    const groupsOrder = [];
    for (const pg of PRIORITY_GROUPS) {
        const match = items.find((it) => it.group.toLowerCase() === pg.toLowerCase());
        if (match) {
            groupsOrder.push(match.group);
        }
    }
    for (const it of items) {
        if (it.group !== 'Other' && !groupsOrder.includes(it.group)) {
            groupsOrder.push(it.group);
        }
    }
    if (items.some((it) => it.group === 'Other')) {
        groupsOrder.push('Other');
    }

    const grouped = [];
    for (const grp of groupsOrder) {
        const inGrp = items.filter((it) => it.group === grp);
        for (const it of inGrp) {
            grouped.push({
                value: it.value,
                label: it.label,
                group: it.group,
            });
        }
    }
    return grouped;
}

/** The URL parameter that opens a docs page on one state: `&state=<story export>`. */
const STATE_PARAM = 'state';

/** The address a reader sees: the manager's when the docs sit in it, else the preview's own. */
const addressWindow = () => {
    if (new URLSearchParams(window.location.search).get('viewMode') !== 'docs') return null;
    try {
        return window.parent.location.href ? window.parent : window;
    } catch {
        return window;
    }
};

const linkedState = () => {
    const host = addressWindow();
    return host ? new URLSearchParams(host.location.search).get(STATE_PARAM) : null;
};

const linkState = (key) => {
    const host = addressWindow();
    if (!host) return;
    const url = new URL(host.location.href);
    url.searchParams.set(STATE_PARAM, key);
    // Kept readable: the manager writes its own `path` with plain slashes.
    host.history.replaceState(host.history.state, '', url.href.replace(/%2F/g, '/'));
};

/**
 * The one-canvas state picker component used by ScreenPage and PartPage.
 */
export const StatePicker = ({
    stories = {},
    stateKeys = [],
    defaultStateKey,
    renderFrame,
    getStoryId,
}) => {
    const selectId = useId();
    const keys = stateKeys.length > 0 ? stateKeys : Object.keys(stories);

    const initialKey = defaultStateKey && keys.includes(defaultStateKey) ? defaultStateKey : keys[0] || '';
    const [selectedKey, setSelectedKey] = useState(() => {
        const linked = linkedState();
        return keys.includes(linked) ? linked : initialKey;
    });

    const activeKey = keys.includes(selectedKey) ? selectedKey : keys[0] || '';
    const activeStory = stories[activeKey];
    const activeName = activeStory?.name || activeKey;
    const described = storyDescription(activeStory);
    const sameAsName = described.replace(/\.$/, '').toLowerCase() === activeName.toLowerCase();
    const activeDesc = sameAsName ? '' : described;
    const storyId = getStoryId?.(activeKey, activeStory);

    const options = useMemo(
        () => buildGroupedOptions(keys, stories),
        [keys, stories],
    );

    if (keys.length === 0) {
        return null;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            {/* Picker */}
            <div style={{ maxWidth: 'var(--card-min-width-md)' }}>
                <Select
                    id={selectId}
                    label="State"
                    options={options}
                    value={activeKey}
                    onValueChange={(next) => { setSelectedKey(next); linkState(next); }}
                    isSearchable={false}
                    clearable={false}
                />
            </div>

            {/* State details & canvas */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)', flexWrap: 'wrap' }}>
                    <div style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>
                        {activeName}
                    </div>
                    {storyId ? (
                        <Link href={`iframe.html?viewMode=story&id=${storyId}`} target="_blank" rel="noreferrer">
                            Open full size
                        </Link>
                    ) : null}
                </div>
                {activeDesc ? (
                    <p style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                        {activeDesc}
                    </p>
                ) : null}
            </div>

            {/* Live canvas */}
            <div
                data-state-canvas
                className="docs-story not-prose sb-unstyled"
            >
                {renderFrame ? renderFrame(activeStory, activeKey) : null}
            </div>
        </div>
    );
};

StatePicker.propTypes = {
    stories: PropTypes.object.isRequired,
    stateKeys: PropTypes.arrayOf(PropTypes.string),
    defaultStateKey: PropTypes.string,
    renderFrame: PropTypes.func,
    getStoryId: PropTypes.func,
};

export default StatePicker;
