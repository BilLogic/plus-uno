import React, { useEffect, useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import { Link, Select } from '@/components';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const PRIORITY_GROUPS = ['Default', 'Empty', 'Loading', 'Error'];

/**
 * Extracts the group and label for a state story name.
 * Uses story name's prefix before colon (e.g. "Call off: the form" -> group "Call off", label "the form").
 * If no colon, checks Default, Empty, Loading, Error, otherwise "Other".
 */
export function groupAndLabel(name) {
    if (!name) return { group: 'Default', label: 'Default' };
    if (name.includes(':')) {
        const idx = name.indexOf(':');
        const prefix = name.slice(0, idx).trim();
        const rest = name.slice(idx + 1).trim();
        return { group: prefix, label: rest || prefix };
    }
    const lower = name.trim().toLowerCase();
    for (const pg of PRIORITY_GROUPS) {
        if (lower === pg.toLowerCase()) {
            return { group: pg, label: name.trim() };
        }
    }
    return { group: name.trim(), label: name.trim() };
}

/**
 * Extracts a one-line description from a story's docs description or property.
 */
export function storyDescription(story) {
    if (!story) return '';
    const raw = story.parameters?.docs?.description?.story || story.description || '';
    if (!raw) return '';
    // A story's comment may open with the board it was drawn on; a reader of the docs needs the sentence after it.
    const firstLine = raw.split('\n')[0].trim().replace(/^Board [\d.]+[,.:]?\s*/, '');
    const firstSentence = firstLine.split(/(?<=\.)\s+/)[0].trim();
    return firstSentence || firstLine;
}

/**
 * Groups and sorts state options for Select so consecutive options share the same group heading.
 */
export function buildGroupedOptions(stateKeys, stories, formatName) {
    const items = stateKeys.map((key) => {
        const story = stories[key];
        const fullName = story?.name || formatName?.(key) || key;
        const { group, label } = groupAndLabel(fullName);
        return {
            value: key,
            label: label.charAt(0).toUpperCase() + label.slice(1),
            group,
            fullName,
            story,
        };
    });

    const groupsOrder = [];
    for (const pg of PRIORITY_GROUPS) {
        if (items.some((it) => it.group.toLowerCase() === pg.toLowerCase())) {
            groupsOrder.push(items.find((it) => it.group.toLowerCase() === pg.toLowerCase()).group);
        }
    }
    for (const it of items) {
        if (!groupsOrder.includes(it.group)) {
            groupsOrder.push(it.group);
        }
    }

    const grouped = [];
    for (const grp of groupsOrder) {
        const inGrp = items.filter((it) => it.group === grp);
        for (const it of inGrp) {
            grouped.push({
                value: it.value,
                label: it.label,
                text: it.text,
                group: it.group,
            });
        }
    }
    return grouped;
}

/**
 * The one-canvas state picker component used by ScreenPage and PartPage.
 */
export const StatePicker = ({
    stories = {},
    stateKeys = [],
    defaultStateKey,
    formatName,
    renderFrame,
    getStoryId,
    fullPage = false,
}) => {
    const selectId = useId();
    const keys = stateKeys.length > 0 ? stateKeys : Object.keys(stories);

    const initialKey = useMemo(() => {
        if (defaultStateKey && keys.includes(defaultStateKey)) return defaultStateKey;
        if (typeof window !== 'undefined' && window.location) {
            const params = new URLSearchParams(window.location.search);
            const fromQuery = params.get('state');
            if (fromQuery && keys.includes(fromQuery)) return fromQuery;
        }
        return keys[0] || '';
    }, [defaultStateKey, keys]);

    const firstKey = keys[0] || '';
    const targetDefault = defaultStateKey || firstKey;
    const [prevDefaultKey, setPrevDefaultKey] = useState(targetDefault);
    const [selectedKey, setSelectedKey] = useState(initialKey);

    let currentKey = selectedKey;
    if (targetDefault !== prevDefaultKey) {
        setPrevDefaultKey(targetDefault);
        if (targetDefault && keys.includes(targetDefault)) {
            currentKey = targetDefault;
            setSelectedKey(targetDefault);
        }
    }

    const activeKey = keys.includes(currentKey) ? currentKey : keys[0] || '';
    const activeStory = stories[activeKey];
    const activeName = activeStory?.name || formatName?.(activeKey) || activeKey;
    const described = storyDescription(activeStory);
    const sameAsName = described.replace(/\.$/, '').toLowerCase() === activeName.toLowerCase();
    const activeDesc = sameAsName ? '' : described;
    const storyId = getStoryId?.(activeKey, activeStory);

    const options = useMemo(
        () => buildGroupedOptions(keys, stories, formatName),
        [keys, stories, formatName],
    );

    if (keys.length === 0) {
        return null;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            {/* Picker */}
            <div style={{ maxWidth: '360px' }}>
                <Select
                    id={selectId}
                    label="State"
                    options={options}
                    value={activeKey}
                    onChange={(next) => setSelectedKey(next)}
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
                className="docs-story not-prose sb-unstyled skip-toc"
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
    formatName: PropTypes.func,
    renderFrame: PropTypes.func,
    getStoryId: PropTypes.func,
    fullPage: PropTypes.bool,
};

export default StatePicker;
