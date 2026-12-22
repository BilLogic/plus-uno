import React from 'react';
import { ComboboxChip } from '@ui-sdk/react/combobox';
import Tag from '@/components/tags/Tag';
import TagGroup from '@/components/tags/TagGroup';

/**
 * A multi Select's picked values inside the field: Tags in a TagGroup
 * (`displayMode="tags"`), which collapse into "+n" when `collapsed`. The
 * `text` display mode draws nothing here; Select renders it inline instead.
 *
 * `live` false makes every tag read-only. `navigable` makes each tag a ui-sdk
 * chip of the Combobox around it: Left and Right move between the tags and the
 * input, and Delete or Backspace removes the focused one.
 */
export default function SelectTags({
    displayMode,
    values,
    textFor,
    onRemove,
    live,
    navigable = false,
    disabled,
    label,
    collapsed,
    onOverflowClick,
}) {
    if (!values.length) return null;

    if (displayMode === 'tags') {
        return (
            <TagGroup
                className="plus-select-tags"
                label={label}
                overflow={collapsed ? 'collapse' : 'wrap'}
                disabled={disabled}
                onOverflowClick={live ? onOverflowClick : undefined}
            >
                {values.map((v) => {
                    const tag = (chipProps) => (
                        <Tag
                            {...chipProps}
                            color="gray"
                            isRemovable={live}
                            onAfterRemoveAction={live ? () => onRemove(v) : undefined}
                        >
                            {textFor(v)}
                        </Tag>
                    );
                    return navigable
                        ? <ComboboxChip key={v} value={v} render={tag} />
                        : React.cloneElement(tag(), { key: v });
                })}
            </TagGroup>
        );
    }

    return null;
}
