import React, { useState } from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import TagInput from './TagInput';

const TOPICS = [
  { value: 'design-judgment', label: 'Design judgment', color: 'gray' },
  { value: 'decision-recall', label: 'Decision recall', color: 'purple' },
  { value: 'design-taxonomy', label: 'Design system taxonomy', color: 'blue' },
];

describe('TagInput - agent layer', () => {
  it('exposes tag-input state and supports tag and option actions', async () => {
    const agent = createAgent();
    const onValueChange = vi.fn();
    const onCreate = vi.fn();

    function Controlled() {
      const [options, setOptions] = useState(TOPICS);
      const [tags, setTags] = useState([TOPICS[0]]);
      return (
        <TagInput
          label="Topics"
          options={options}
          value={tags}
          maxTags={3}
          onValueChange={(next, details) => {
            onValueChange(next, details);
            setTags(next);
          }}
          onCreate={({ value, color }) => {
            onCreate({ value, color });
            setOptions((list) => [...list, { value, label: value, color }]);
          }}
          onRename={(value, name) =>
            setOptions((list) => list.map((o) => (o.value === value ? { ...o, label: name } : o)))
          }
          onDelete={(value) => setOptions((list) => list.filter((o) => o.value !== value))}
          onColorChange={(value, color) =>
            setOptions((list) => list.map((o) => (o.value === value ? { ...o, color } : o)))
          }
          onReorder={(from, to) =>
            setOptions((list) => {
              const next = [...list];
              next.splice(to, 0, ...next.splice(from, 1));
              return next;
            })
          }
        />
      );
    }

    render(<Controlled />);

    const getEntry = () => agent.snapshot().find((e) => e.component === 'tag-input');
    const entry = getEntry();
    expect(entry).toBeDefined();
    expect(entry.label).toBe('Topics');
    expect(entry.value).toEqual([
      { value: 'design-judgment', text: 'Design judgment', color: 'gray' },
    ]);
    expect(entry.options).toEqual([
      { value: 'design-judgment', text: 'Design judgment', color: 'gray' },
      { value: 'decision-recall', text: 'Decision recall', color: 'purple' },
      { value: 'design-taxonomy', text: 'Design system taxonomy', color: 'blue' },
    ]);
    expect(entry.open).toBe(false);
    expect(entry.disabled).toBe(false);
    expect(entry.readOnly).toBe(false);
    expect(entry.invalid).toBe(false);
    expect(entry.required).toBe(false);
    expect(entry.maxTags).toBe(3);

    await agent.act({
      steps: [{ ref: entry.ref, action: 'addTag', args: ['Decision recall'] }],
    });
    expect(getEntry().value).toHaveLength(2);
    expect(onValueChange).toHaveBeenCalled();

    await agent.act({
      steps: [{ ref: entry.ref, action: 'addTag', args: ['Music'] }],
    });
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ value: 'Music' }));
    expect(getEntry().value).toHaveLength(3);

    // At maxTags, addTag refuses to add more.
    const overLimit = await agent.act({
      steps: [{ ref: entry.ref, action: 'addTag', args: ['Design system taxonomy'] }],
    });
    expect(overLimit.ok).toBe(false);

    await agent.act({
      steps: [{ ref: entry.ref, action: 'removeTag', args: ['Music'] }],
    });
    expect(getEntry().value.map((t) => t.text)).toEqual([
      'Design judgment',
      'Decision recall',
    ]);

    await agent.act({
      steps: [{ ref: entry.ref, action: 'renameOption', args: ['decision-recall', 'Recall'] }],
    });
    expect(getEntry().options[1].text).toBe('Recall');
    expect(getEntry().value[1].text).toBe('Recall');

    await agent.act({
      steps: [{ ref: entry.ref, action: 'changeOptionColor', args: ['decision-recall', 'teal'] }],
    });
    expect(getEntry().options[1].color).toBe('teal');

    await agent.act({
      steps: [{ ref: entry.ref, action: 'moveOption', args: ['design-taxonomy', 1] }],
    });
    expect(getEntry().options.map((o) => o.value)).toEqual([
      'design-taxonomy',
      'design-judgment',
      'decision-recall',
      'Music',
    ]);

    const deleted = await agent.act({
      steps: [{ ref: entry.ref, action: 'deleteOption', args: ['decision-recall'] }],
    });
    expect(deleted.ok).toBe(false);
    expect(getEntry().options.some((o) => o.value === 'decision-recall')).toBe(true);
    expect(getEntry().value.some((t) => t.value === 'decision-recall')).toBe(true);
  });

  it('returns false when handlers are missing or the field cannot change', async () => {
    const agent = createAgent();
    const { rerender } = render(<TagInput label="Topics" options={TOPICS} />);

    const entry = () => agent.snapshot().find((e) => e.component === 'tag-input');

    for (const [action, args] of [
      ['renameOption', ['design-judgment', 'Renamed']],
      ['deleteOption', ['design-judgment']],
      ['changeOptionColor', ['design-judgment', 'blue']],
      ['moveOption', ['design-judgment', 2]],
    ]) {
      const res = await act(() => agent.act({ steps: [{ ref: entry().ref, action, args }] }));
      expect(res.ok).toBe(false);
    }

    rerender(<TagInput label="Topics" options={TOPICS} defaultValue={['Design judgment']} disabled />);
    const disabledAdd = await act(() =>
      agent.act({ steps: [{ ref: entry().ref, action: 'addTag', args: ['Decision recall'] }] }),
    );
    expect(disabledAdd.ok).toBe(false);

    const disabledRemove = await act(() =>
      agent.act({ steps: [{ ref: entry().ref, action: 'removeTag', args: ['Design judgment'] }] }),
    );
    expect(disabledRemove.ok).toBe(false);
  });

  it('lets an agent take a tag off through the list inside it', async () => {
    const agent = createAgent();
    const onRemove = vi.fn();
    render(<TagInput label="Topics" options={TOPICS} defaultValue={[TOPICS[0], TOPICS[1]]} onRemove={onRemove} />);
    const list = agent.snapshot().find((e) => e.component === 'combobox');

    await agent.act({ steps: [{ ref: list.ref, action: 'setValue', args: [['Decision recall']] }] });
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(agent.snapshot().find((e) => e.component === 'tag-input').value.map((tag) => tag.text)).toEqual([
      'Decision recall',
    ]);
  });

  it('tells an agent which tags did not save, and lets it try one again', async () => {
    const agent = createAgent();
    const onCreate = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('topic-42');
    render(<TagInput label="Topics" options={TOPICS} onCreate={onCreate} />);
    const entry = () => agent.snapshot().find((e) => e.component === 'tag-input');
    expect(entry().unsaved).toEqual([]);

    const add = () => act(() => agent.act({ steps: [{ ref: entry().ref, action: 'addTag', args: ['Ratios'] }] }));
    await add();
    expect(entry().unsaved).toEqual(['Ratios']);
    expect(entry().value).toEqual([]);
    expect(agent.snapshot().some((e) => e.label === 'Retry adding Ratios')).toBe(true);

    await add();
    expect(entry().unsaved).toEqual([]);
    expect(entry().value).toEqual([expect.objectContaining({ value: 'topic-42', text: 'Ratios' })]);
  });
});
