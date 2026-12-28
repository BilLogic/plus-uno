import React, { useState } from 'react';
import { createAgent } from '@ui-sdk/react/agent';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, it, expect, vi } from 'vitest';
import DatePicker from './DatePicker';
import { FieldLabel } from '@/lib/field';

/**
 * DatePicker, driven the way a page uses it: through its label, typed text,
 * the calendar, the keyboard and the form it sits in. The Storybook plays
 * cover the drawn result; these cover what the field, the typed-text check and
 * the calendar add up to.
 */

/** DatePicker's `label` names a filter trigger, not the plain field, so a page names the field with a label tied by `htmlFor` (or `aria-label`). */
const Dated = ({ text, id = `dated-${text.toLowerCase().replace(/\s+/g, '-')}`, ...props }) => (
    <>
        <FieldLabel htmlFor={id}>{text}</FieldLabel>
        <DatePicker id={id} {...props} />
    </>
);

const field = (name = 'Session date') => screen.getByRole('combobox', { name });
const day = (text) => screen.getByRole('gridcell', { name: new RegExp(text) });
const calendar = () => screen.queryByRole('dialog');
const submitted = (form) => [...new FormData(form).entries()];

describe('DatePicker, naming', () => {
    it('is named by a label tied to it, or by aria-label when there is no label', () => {
        const { unmount } = render(<Dated text="Session date" />);
        expect(field('Session date')).toBeInTheDocument();
        unmount();
        render(<DatePicker aria-label="Session date" />);
        expect(field('Session date')).toBeInTheDocument();
    });

    it('draws invalid as aria-invalid, and a message the page ties with aria-describedby stays tied', () => {
        // DatePicker has no message prop: the page owns the text and passes its id.
        render(
            <>
                <Dated text="Session date" invalid aria-describedby="date-error" />
                <p id="date-error">Pick a date in October</p>
            </>,
        );
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        expect(field()).toHaveAccessibleDescription('Pick a date in October');
    });
});

describe('DatePicker, attributes for the input', () => {
    it.each([
        ['a day', {}], ['a range', { range: true }], ['presets', { presets: true }],
    ])('an empty required field stops its form, wherever the form is: %s', (_, props) => {
        render(
            <>
                <form data-testid="around"><DatePicker aria-label="Around" name="day" required {...props} /></form>
                <form id="apart" data-testid="apart" />
                <DatePicker aria-label="Apart" name="other" required form="apart" {...props} />
            </>,
        );
        expect(field('Around')).toBeRequired();
        expect(screen.getByTestId('around').checkValidity()).toBe(false);
        expect(field('Apart').form).toBe(screen.getByTestId('apart'));
        expect(screen.getByTestId('apart').checkValidity()).toBe(false);
    });

    it('puts every attribute it does not name on the input, as the page wrote it', () => {
        const heard = vi.fn();
        const given = {
            title: 'Due', pattern: '.*2026', tabIndex: 3, lang: 'en', dir: 'ltr', maxLength: 30, minLength: 2, size: 12, min: 'a', max: 'b',
            list: 'days', inputMode: 'numeric', enterKeyHint: 'done', autoCapitalize: 'off', spellCheck: false, accessKey: 'd', hidden: false,
            'aria-label': 'Due', 'aria-describedby': 'hint', 'aria-required': 'true', 'aria-errormessage': 'wrong',
            'data-testid': 'due', 'data-mode': 'page', 'data-invalid': 'page', 'data-disabled': 'page', 'data-slot': 'page', 'data-open': 'page', 'data-closed': 'page',
        };
        render(<DatePicker {...given} onInput={heard} onKeyUp={heard} onPaste={heard} onInvalid={heard} />);
        const input = screen.getByTestId('due');
        const plain = render(<input {...given} />).container.firstChild;
        for (const { name, value } of plain.attributes) expect([name, input.getAttribute(name)]).toEqual([name, value]);
        fireEvent.input(input, { target: { value: '1' } });
        fireEvent.keyUp(input);
        fireEvent.paste(input);
        fireEvent.invalid(input);
        expect(heard).toHaveBeenCalledTimes(4);
    });

    it('takes no setting of ui-sdk\'s that it does not document', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const user = userEvent.setup();
        render(<DatePicker aria-label="Due" today="2026-10-21" month="2020-01" locale="de" months={2} defaultOpen />);
        expect(calendar()).toBeNull();
        await user.click(field('Due'));
        expect(await screen.findByRole('gridcell', { name: /October 21, 2026/ })).toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it('takes focus on mount with autoFocus', () => {
        render(<DatePicker aria-label="Due" autoFocus />);
        expect(field('Due')).toHaveFocus();
    });
});

describe('DatePicker, typing', () => {
    it('picks a typed date on Enter, reports it as ISO and shows it', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.type(field(), '10/21/2026{Enter}');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith('2026-10-21', expect.anything());
        expect(field()).toHaveValue('10/21/2026');
        expect(field()).not.toHaveAttribute('aria-invalid');
    });

    it.each([['a date', false, '10/21/2026'], ['a range', true, ['10/21/2026', '10/21/2026'].join(' – ')]])('takes %s typed the way its hint shows', async (_, range, shown) => {
        const user = userEvent.setup();
        render(<Dated text="Session date" range={range} />);
        const typed = field().placeholder.replaceAll('MM', '10').replaceAll('DD', '21').replaceAll('YYYY', '2026');
        await user.type(field(), `${typed}{Enter}`);
        expect(field()).not.toHaveAttribute('aria-invalid', 'true');
        expect(field()).toHaveValue(shown);
    });

    it('accepts one-digit months and days', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.type(field(), '3/4/2026{Enter}');
        expect(onChange).toHaveBeenLastCalledWith('2026-03-04', expect.anything());
        expect(field()).toHaveValue('03/04/2026');
    });

    it('reads typed text when focus leaves the field', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.type(field(), '10/21/2026');
        expect(onChange).not.toHaveBeenCalled();
        await user.tab();
        expect(onChange).toHaveBeenCalledWith('2026-10-21', expect.anything());
    });

    it.each([
        '13/45/2026', '02/31/2026', 'tomorrow',
        // Half typed, or a year nobody wrote out: never a day by guess.
        '10', '10/21', '10/21/2', '10/21/20', '10/21/202', '10/21/26', '10/21/0026', 'Oct 21', 'Oct 21, 20', '2026-10-2',
        // Dots are day first to the people who write them, so 10.11.2026 is November 10.
        '10.11.2026', '10.21.2026',
        // Close to a date the field reads, but not one.
        '10 21 2026', '10,21,2026', '$10/21/2026', '+10/21/2026', '10/21-2026', '2026/10/21', '10//21/2026',
        'Oct 21 2026', '21 October 2026', 'Octopus 21, 2026', 'Octo 21, 2026', 'February 30, 2026', 'Mon, Oct 21, 2026', 'Wed, Oct 21, 2026', 'Foo 21, 2026', '02312026', '2026-02-31',
    ])('keeps %s as typed, marks it invalid and reports nothing', async (text) => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.type(field(), `${text}{Enter}`);
        expect(field()).toHaveValue(text);
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        expect(onChange).not.toHaveBeenCalled();
    });

    it.each(['10/21/2026', '10-21-2026', '10212026', '2026-10-21', 'Oct 21, 2026', 'oct 21, 2026', '  10/21/2026 ', ' 2026-10-21 ', ' Oct 21, 2026 ', 'October 21, 2026', 'OCTOBER 21, 2026'])('reads %s as October 21, 2026', async (text) => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.type(field(), `${text}{Enter}`);
        expect(onChange).toHaveBeenCalledWith('2026-10-21', expect.anything());
        expect(field()).toHaveValue('10/21/2026');
    });

    it.each(['2026-10-05 – 2026-10-06', '2026-10-05 - 2026-10-06', '10/05/2026-10/06/2026', 'Oct 5, 2026 – Oct 6, 2026', 'October 5, 2026 - October 6, 2026'])('reads the range %s', async (text) => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range onValueChange={onChange} />);
        await user.type(field('Report period'), `${text}{Enter}`);
        expect(onChange).toHaveBeenCalledWith(['2026-10-05', '2026-10-06'], expect.anything());
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves a word being composed alone: %s', async (_, init) => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.click(field());
        await screen.findByRole('dialog');
        await user.type(field(), '10/2');
        fireEvent.keyDown(field(), { key: 'Escape', ...init });
        fireEvent.keyDown(field(), { key: 'Enter', ...init });
        expect(calendar()).not.toBeNull();
        expect(field()).toHaveValue('10/2');
        expect(field()).not.toHaveAttribute('aria-invalid');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('lifts the invalid mark as soon as the text changes', async () => {
        const user = userEvent.setup();
        render(<Dated text="Session date" />);
        await user.type(field(), '99/99/2026{Enter}');
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        await user.type(field(), '1');
        expect(field()).not.toHaveAttribute('aria-invalid');
    });

    it('refuses a typed date outside minDate and maxDate, and accepts the edges', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" minDate="2026-10-12" maxDate="2026-10-25" onValueChange={onChange} />);
        await user.type(field(), '10/11/2026{Enter}');
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        await user.clear(field());
        await user.type(field(), '10/26/2026{Enter}');
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        expect(onChange).not.toHaveBeenCalled();
        await user.clear(field());
        await user.type(field(), '10/12/2026{Enter}');
        expect(onChange).toHaveBeenLastCalledWith('2026-10-12', expect.anything());
        await user.clear(field());
        await user.type(field(), '10/25/2026{Enter}');
        expect(onChange).toHaveBeenLastCalledWith('2026-10-25', expect.anything());
    });

    it('reports an empty value when the text is erased after a pick', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.clear(field());
        await user.keyboard('{Enter}');
        expect(onChange).toHaveBeenLastCalledWith('', expect.anything());
    });

    it('reads a typed range of two dates joined by a dash', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range onValueChange={onChange} />);
        await user.type(field('Report period'), '10/05/2026 – 10/06/2026{Enter}');
        expect(onChange).toHaveBeenLastCalledWith(['2026-10-05', '2026-10-06'], expect.anything());
        expect(field('Report period')).toHaveValue('10/05/2026 – 10/06/2026');
    });

    it('refuses a typed range that ends before it starts', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range onValueChange={onChange} />);
        await user.type(field('Report period'), '10/06/2026 - 10/05/2026{Enter}');
        expect(field('Report period')).toHaveAttribute('aria-invalid', 'true');
        expect(onChange).not.toHaveBeenCalled();
    });
});

describe('DatePicker, the calendar', () => {
    it('opens on click with the value\'s month, and marks the value pressed', async () => {
        const user = userEvent.setup();
        render(<Dated text="Session date" defaultValue="2026-08-17" />);
        await user.click(field());
        expect(await screen.findByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
        expect(field()).toHaveAttribute('aria-expanded', 'true');
        expect(await screen.findByRole('gridcell', { name: /August 17, 2026/ })).toHaveAttribute('aria-selected', 'true');
        expect(day('August 18, 2026')).toHaveAttribute('aria-selected', 'false');
    });

    it('hugs its calendar: the popup is not given the field\'s width as a minimum', async () => {
        const user = userEvent.setup();
        render(<Dated text="Session date" />);
        await user.click(field());
        const popup = await screen.findByRole('dialog', { name: 'Choose a date' });
        expect(popup.style.minWidth).toBe('');
    });

    it('opens with ArrowDown, picks a day, reports it, closes and keeps focus in the field', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" today="2026-10-21" onValueChange={onChange} />);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        await user.click(await screen.findByRole('gridcell', { name: /October 14, 2026/ }));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith('2026-10-14', expect.anything());
        expect(field()).toHaveValue('10/14/2026');
        expect(field()).toHaveAttribute('aria-expanded', 'false');
        expect(field()).toHaveFocus();
    });

    it('closes and returns focus to the field when the day already picked is pressed', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.click(field());
        await user.click(await screen.findByRole('gridcell', { name: /October 21, 2026/ }));
        expect(onChange).toHaveBeenLastCalledWith('2026-10-21', expect.anything());
        expect(field()).toHaveValue('10/21/2026');
        expect(field()).toHaveAttribute('aria-expanded', 'false');
        expect(field()).toHaveFocus();
    });

    it('moves between days with the arrow keys once focus is in the calendar, and picks with Enter', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.click(field());
        await screen.findByRole('dialog');
        act(() => day('October 21, 2026').focus());
        await user.keyboard('{ArrowRight}{ArrowDown}');
        expect(day('October 29, 2026')).toHaveFocus();
        await user.keyboard('{PageDown}');
        expect(day('November 29, 2026')).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(onChange).toHaveBeenCalledWith('2026-11-29', expect.anything());
    });

    it('closes on Escape and reports nothing', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.click(field());
        await screen.findByRole('dialog');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(calendar()).toBeNull());
        expect(onChange).not.toHaveBeenCalled();
        expect(field()).toHaveValue('10/21/2026');
    });

    it('cannot pick a day outside minDate and maxDate', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" minDate="2026-10-12" maxDate="2026-10-25" onValueChange={onChange} />);
        await user.click(field());
        await screen.findByRole('dialog');
        expect(day('October 11, 2026')).toHaveAttribute('aria-disabled', 'true');
        expect(day('October 26, 2026')).toHaveAttribute('aria-disabled', 'true');
        expect(day('October 12, 2026')).not.toHaveAttribute('aria-disabled');
        await user.click(day('October 11, 2026'));
        expect(onChange).not.toHaveBeenCalled();
    });

    it('follows the typed date: the calendar opens on its month', async () => {
        const user = userEvent.setup();
        render(<Dated text="Session date" />);
        await user.type(field(), '03/09/2027{Enter}');
        await user.click(field());
        expect(await screen.findByRole('gridcell', { name: /March 9, 2027/ })).toHaveAttribute('aria-selected', 'true');
    });

    it('opens on `today`, which is where Tab lands in the days', async () => {
        const user = userEvent.setup();
        render(<Dated text="Session date" today="2026-10-21" />);
        await user.click(field());
        expect(await screen.findByRole('gridcell', { name: /October 21, 2026/ })).toHaveAttribute('tabindex', '0');
    });

    it('turns to the next month and picks a day there', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.click(field());
        await user.click(await screen.findByRole('button', { name: 'Next month' }));
        await user.click(await screen.findByRole('gridcell', { name: /November 3, 2026/ }));
        expect(onChange).toHaveBeenLastCalledWith('2026-11-03', expect.anything());
    });
});

describe('DatePicker, range', () => {
    it('starts a new range on a full one, and reports it once both days are picked', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range defaultValue={['2026-10-05', '2026-10-06']} onValueChange={onChange} />);
        await user.click(field('Report period'));
        await user.click(await screen.findByRole('gridcell', { name: /October 19, 2026/ }));
        expect(onChange).not.toHaveBeenCalled();
        expect(calendar()).not.toBeNull();
        await user.click(day('October 23, 2026'));
        expect(onChange).toHaveBeenLastCalledWith(['2026-10-19', '2026-10-23'], expect.anything());
        await waitFor(() => expect(calendar()).toBeNull());
        expect(field('Report period')).toHaveValue('10/19/2026 – 10/23/2026');
    });

    it('ends the range with the two days in order when the second click comes before the first day', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range defaultValue={['2026-10-05', '2026-10-06']} onValueChange={onChange} />);
        await user.click(field('Report period'));
        await user.click(await screen.findByRole('gridcell', { name: /October 19, 2026/ }));
        await user.click(day('October 12, 2026'));
        expect(onChange).toHaveBeenLastCalledWith(['2026-10-12', '2026-10-19'], expect.anything());
        await waitFor(() => expect(calendar()).toBeNull());
    });

    it('picks a one-day range when the same day is pressed twice', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range today="2026-10-21" onValueChange={onChange} />);
        await user.click(field('Report period'));
        await user.click(await screen.findByRole('gridcell', { name: /October 19, 2026/ }));
        await user.click(day('October 19, 2026'));
        expect(onChange).toHaveBeenLastCalledWith(['2026-10-19', '2026-10-19'], expect.anything());
        await waitFor(() => expect(calendar()).toBeNull());
    });

    it('Escape drops a first day picked alone, then closes, and reports nothing', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range today="2026-10-21" onValueChange={onChange} />);
        await user.click(field('Report period'));
        await user.click(await screen.findByRole('gridcell', { name: /October 19, 2026/ }));
        await user.keyboard('{Escape}');
        expect(day('October 19, 2026')).toHaveAttribute('aria-selected', 'false');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(calendar()).toBeNull());
        expect(onChange).not.toHaveBeenCalled();
    });
});

describe('DatePicker, the open calendar follows the page', () => {
    const month = () => screen.getByRole('dialog').querySelector('.plus-calendar-month').textContent;

    it.each([
        ['a day', { value: '' }, '2027-03-09', 1],
        ['a range', { range: true, value: [null, null] }, ['2027-03-09', '2027-03-11'], 3],
        ['a range with one end', { range: true, value: [null, null] }, [null, '2027-03-09'], 0],
        ['presets', { presets: true, lookBack: false, value: [null, null] }, ['2027-03-09', '2027-03-11'], 0],
        ['a filter', { label: 'Created', lookBack: false, value: [null, null] }, ['2027-03-09', '2027-03-11'], 0],
    ])('turns to the date it loads: %s', async (_, props, loaded, marked) => {
        const user = userEvent.setup();
        const draw = (value) => <DatePicker aria-label="Due" today="2026-10-21" {...props} value={value} />;
        const { rerender } = render(draw(props.value));
        await user.click(screen.queryByRole('combobox') ?? screen.getByRole('button', { name: /Created/ }));
        await screen.findByRole('dialog');
        expect(month()).toBe('October 2026');
        rerender(draw(loaded));
        await waitFor(() => expect(month()).toBe('March 2027'));
        await waitFor(() => expect(screen.queryByRole('gridcell', { name: /October/ })).toBeNull());
        expect(screen.getAllByRole('gridcell').filter((cell) => cell.getAttribute('aria-selected') === 'true')).toHaveLength(marked);
        // Emptied, it stays where it is.
        rerender(draw(props.value));
        expect(month()).toBe('March 2027');
    });

    it('turns to a date typed while it is open, once focus moves into the days', async () => {
        const user = userEvent.setup();
        render(<Dated text="Session date" today="2026-10-21" />);
        await user.type(field(), '03/09/2027');
        expect(month()).toBe('October 2026');
        act(() => day('October 21, 2026').focus());
        expect(field()).toHaveValue('03/09/2027');
        await waitFor(() => expect(month()).toBe('March 2027'));
    });

    it('opens on the month of a range with one end', async () => {
        const user = userEvent.setup();
        render(<Dated text="Report period" range today="2026-10-21" defaultValue={['2027-03-09', null]} />);
        await user.click(field('Report period'));
        await waitFor(() => expect(month()).toBe('March 2027'));
    });
});

describe('DatePicker, a first day picked alone', () => {
    it('goes when the calendar closes: it reopens on the range the field shows', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range defaultValue={['2026-10-05', '2026-10-06']} onValueChange={onChange} />);
        await user.click(field('Report period'));
        await user.click(await screen.findByRole('gridcell', { name: /October 19, 2026/ }));
        fireEvent.keyDown(field('Report period'), { key: 'Enter' });
        await waitFor(() => expect(calendar()).toBeNull());
        await user.click(field('Report period'));
        expect(await screen.findByRole('gridcell', { name: /October 5, 2026/ })).toHaveAttribute('aria-selected', 'true');
        expect(day('October 19, 2026')).toHaveAttribute('aria-selected', 'false');
        expect(onChange).not.toHaveBeenCalled();
    });

    it.each([
        ['before the earliest day', { minDate: '2026-10-12' }], ['after the latest day', { maxDate: '2026-10-19', today: '2026-10-19' }],
    ])('goes too when the range the field holds is %s', async (_, bounds) => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const held = bounds.minDate ? ['2026-10-05', '2026-10-06'] : ['2026-10-26', '2026-10-27'];
        render(<><Dated text="Report period" range defaultValue={held} onValueChange={onChange} {...bounds} /><button type="button">Outside</button></>);
        await user.click(field('Report period'));
        await user.click(await screen.findByRole('gridcell', { name: /October 14, 2026/ }));
        expect(day('October 14, 2026')).toHaveAttribute('aria-selected', 'true');
        await user.click(screen.getByRole('button', { name: 'Outside' }));
        await waitFor(() => expect(calendar()).toBeNull());
        await user.click(field('Report period'));
        expect(await screen.findByRole('gridcell', { name: /October 14, 2026/ })).toHaveAttribute('aria-selected', 'false');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('clears a range with only one end, and reports it', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range defaultValue={['2026-10-05', null]} onValueChange={onChange} />);
        expect(field('Report period').value).toMatch(/^10\/05\/2026/);
        await user.click(screen.getByRole('button', { name: 'Clear dates' }));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith([null, null], expect.anything());
        expect(field('Report period')).toHaveValue('');
    });
});

/** A day has no time zone. The spring and fall clock changes are the days most easily lost. */
describe.each(['America/Los_Angeles', 'UTC', 'Asia/Tokyo', 'Pacific/Kiritimati', 'America/Santiago'])('DatePicker in %s', (zone) => {
    const home = process.env.TZ;
    afterEach(() => {
        if (home === undefined) delete process.env.TZ;
        else process.env.TZ = home;
    });

    it.each(['2026-01-01', '2026-03-08', '2026-09-06', '2026-11-01', '2026-12-31', '2028-02-29'])('keeps %s the same day, given, typed, picked and submitted', async (iso) => {
        process.env.TZ = zone;
        expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
        const [y, m, d] = iso.split('-');
        const shown = `${m}/${d}/${y}`;
        const user = userEvent.setup();
        const onChange = vi.fn();
        const given = render(<form data-testid="form"><Dated text="Session date" name="day" defaultValue={iso} /></form>);
        expect(field()).toHaveValue(shown);
        expect(submitted(screen.getByTestId('form'))).toEqual([['day', iso]]);
        given.unmount();

        const bounded = render(<Dated text="Session date" minDate={iso} maxDate={iso} onValueChange={onChange} />);
        await user.type(field(), `${shown}{Enter}`);
        expect(onChange).toHaveBeenLastCalledWith(iso, expect.anything());
        bounded.unmount();

        onChange.mockClear();
        render(<Dated text="Session date" today={iso} onValueChange={onChange} />);
        await user.click(field());
        const name = new Date(+y, m - 1, +d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        await user.click(await screen.findByRole('gridcell', { name: new RegExp(name) }));
        expect(onChange).toHaveBeenLastCalledWith(iso, expect.anything());
        expect(field()).toHaveValue(shown);
    });
});

describe('DatePicker, for an agent', () => {
    const run = (agent, ref, action, ...args) => agent.act({ steps: [{ ref, action, args }] });
    // A snapshot also lists what was on the page before.
    const onPage = (agent) => agent.snapshot().filter((entry) => !entry.offPage);
    const entries = (agent, component) => onPage(agent).filter((entry) => entry.component === component);

    it('is one entry under the field\'s name, open or closed, with its value', async () => {
        const user = userEvent.setup();
        const agent = createAgent();
        render(<Dated text="Session date" defaultValue="2026-10-21" />);
        expect(onPage(agent)).toHaveLength(1);
        expect(entries(agent, 'date-picker')).toEqual([expect.objectContaining({ label: 'Session date', value: '2026-10-21', open: false })]);
        await user.click(field());
        await screen.findByRole('dialog');
        expect(entries(agent, 'date-picker')).toEqual([expect.objectContaining({ label: 'Session date', value: '2026-10-21', open: true })]);
        expect(entries(agent, 'calendar')).toEqual([]);
        expect(JSON.stringify(agent.snapshot())).not.toMatch(/October 21/);
    });

    it('sets, clears and opens it by name', async () => {
        const agent = createAgent();
        const onChange = vi.fn();
        render(<Dated text="Session date" maxDate="2026-12-31" onValueChange={onChange} />);
        expect((await run(agent, 'Session date', 'setValue', '2026-11-02')).ok).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith('2026-11-02', expect.anything());
        expect(field()).toHaveValue('11/02/2026');
        expect((await run(agent, 'Session date', 'setValue', '2027-01-01')).ok).toBe(false);
        expect(field()).toHaveValue('11/02/2026');
        expect((await run(agent, 'Session date', 'clear')).ok).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith('', expect.anything());
        expect((await run(agent, 'Session date', 'setOpen', true)).ok).toBe(true);
        expect(calendar()).not.toBeNull();
        expect((await run(agent, 'Session date', 'setValue', '2026-11-03')).ok).toBe(true);
        await waitFor(() => expect(calendar()).toBeNull());
    });

    it('sets a range, and a filter by the name on its trigger', async () => {
        const agent = createAgent();
        const onChange = vi.fn();
        const { unmount } = render(<Dated text="Report period" range onValueChange={onChange} />);
        expect((await run(agent, 'Report period', 'setValue', ['2026-10-05', '2026-10-06'])).ok).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith(['2026-10-05', '2026-10-06'], expect.anything());
        unmount();
        render(<DatePicker label="Created" today="2026-10-21" onValueChange={onChange} />);
        const { ref } = entries(agent, 'date-picker')[0];
        expect((await run(agent, ref, 'setValue', ['2026-10-15', '2026-10-21'])).ok).toBe(true);
        expect(screen.getByRole('button', { name: 'Created: Last 7 days' })).toBeInTheDocument();
    });

    it('keeps the draft in the presets popup to the person, and shows them the dates an agent sets', async () => {
        const user = userEvent.setup();
        const agent = createAgent();
        render(<Dated text="Report period" presets today="2026-10-21" />);
        await user.click(field('Report period'));
        const popup = await screen.findByRole('dialog');
        expect(onPage(agent)).toHaveLength(1);
        expect((await run(agent, 'Report period', 'setValue', ['2026-10-15', '2026-10-21'])).ok).toBe(true);
        expect(within(popup).getByRole('radio', { name: 'Last 7 days' })).toBeChecked();
    });

    it.each([
        ['a range with one end', { range: true, defaultValue: ['2026-10-05', null] }, null],
        ['a presets field with one end', { presets: true, today: '2026-10-21', defaultValue: ['2026-10-05', null] }, null],
        ['text that is no date', {}, 'soon'],
        ['text that is no range', { range: true }, 'soon'],
    ])('is never told ok while something is left: %s', async (_, props, typed) => {
        const user = userEvent.setup();
        const agent = createAgent();
        render(<><DatePicker aria-label="Due" data-agent-confirm="Changes the due date" {...props} /><button type="button">Outside</button></>);
        if (typed) {
            await user.type(field('Due'), typed);
            await user.click(screen.getByRole('button', { name: 'Outside' }));
            expect(field('Due')).toHaveAttribute('aria-invalid', 'true');
        }
        const before = field('Due').value;
        const allowed = { allow: () => true };
        const asked = createAgent(allowed);
        expect((await asked.act({ steps: [{ ref: 'Due', action: 'clear', args: [] }] })).ok).toBe(false);
        expect((await asked.act({ steps: [{ ref: 'Due', action: 'setValue', args: [null] }] })).ok).toBe(false);
        expect(field('Due')).toHaveValue(before);
        // The field's own Clear button does it, and still asks where the field asks.
        expect((await run(agent, 'Clear due', 'press')).ok).toBe(false);
        expect(field('Due')).toHaveValue(before);
        expect((await asked.act({ steps: [{ ref: 'Clear due', action: 'press', args: [] }] })).ok).toBe(true);
        expect(field('Due')).toHaveValue('');
        // Then the field is back under its own name.
        expect(onPage(agent).filter((entry) => entry.label === 'Due')).toEqual([expect.objectContaining({ component: 'date-picker', value: null })]);
        expect(onPage(agent).filter((entry) => /^Clear/.test(entry.label))).toEqual([]);
    });

    it('is refused on a filter that holds one end, which reads All time', async () => {
        const agent = createAgent();
        render(<DatePicker label="Created" today="2026-10-21" defaultValue={['2026-10-05', null]} />);
        expect((await run(agent, 'Created: All time', 'clear')).ok).toBe(false);
    });

    it('clears a date and the text left over it', async () => {
        const user = userEvent.setup();
        const agent = createAgent();
        const onChange = vi.fn();
        render(<><Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} /><button type="button">Outside</button></>);
        await user.type(field(), 'x');
        await user.click(screen.getByRole('button', { name: 'Outside' }));
        expect((await run(agent, 'Session date', 'clear')).ok).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith('', expect.anything());
        expect(field()).toHaveValue('');
    });

    it('offers no Clear while the person is still typing, or where the page hides the field', async () => {
        const user = userEvent.setup();
        const agent = createAgent();
        const { unmount } = render(<Dated text="Session date" />);
        await user.type(field(), '11/0');
        expect(onPage(agent).filter((entry) => /Clear/.test(entry.label))).toEqual([]);
        expect((await run(agent, 'Session date', 'setValue', '2026-12-01')).ok).toBe(false);
        expect((await run(agent, 'Session date', 'clear')).ok).toBe(false);
        expect(field()).toHaveValue('11/0');
        unmount();
        render(<DatePicker aria-label="Due" range data-agent-hidden="" defaultValue={['2026-10-05', null]} />);
        expect(onPage(agent)).toEqual([]);
    });

    it('waits while the person is typing a date: their text stays', async () => {
        const user = userEvent.setup();
        const agent = createAgent();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.clear(field());
        await user.type(field(), '11/0');
        expect((await run(agent, 'Session date', 'setValue', '2026-12-01')).ok).toBe(false);
        expect((await run(agent, 'Session date', 'clear')).ok).toBe(false);
        expect(field()).toHaveValue('11/0');
        expect(onChange).not.toHaveBeenCalled();
        expect(field()).toHaveFocus();
    });

    it('takes no actions when disabled or read-only', () => {
        const agent = createAgent();
        const { rerender } = render(<Dated text="Session date" defaultValue="2026-10-21" readOnly />);
        expect(entries(agent, 'date-picker')[0]).toMatchObject({ value: '2026-10-21', actions: [] });
        rerender(<Dated text="Session date" defaultValue="2026-10-21" disabled />);
        expect(entries(agent, 'date-picker')[0]).toMatchObject({ actions: [] });
    });
});

describe('DatePicker, with presets', () => {
    const Filter = ({ onChange }) => {
        const [value, setValue] = useState([null, null]);
        return (
            <DatePicker
                label="Created"
                today="2026-10-21"
                value={value}
                onValueChange={(next) => { setValue(next); onChange(next); }}
            />
        );
    };

    it('shows All time on its trigger and opens preset rows', async () => {
        const user = userEvent.setup();
        render(<Filter onChange={vi.fn()} />);
        await user.click(screen.getByRole('button', { name: 'Created: All time' }));
        const popup = await screen.findByRole('dialog', { name: 'Created' });
        expect(within(popup).getAllByRole('radio').map((r) => r.textContent)).toEqual(['All time', 'Today', 'Last 7 days', 'Last 30 days']);
        expect(within(popup).getByRole('button', { name: 'Apply' })).toBeDisabled();
    });

    it('marks the selected preset with its fill and a check mark, and Apply is primary', async () => {
        const user = userEvent.setup();
        render(<Filter onChange={vi.fn()} />);
        await user.click(screen.getByRole('button', { name: 'Created: All time' }));
        const popup = await screen.findByRole('dialog', { name: 'Created' });
        const allTime = within(popup).getByRole('radio', { name: 'All time' });
        expect(allTime).toHaveClass('is-selected');
        expect(allTime.querySelector('.plus-option-row-selected-mark')).not.toBeNull();
        expect(within(popup).getByRole('radio', { name: 'Today' }).querySelector('.plus-option-row-selected-mark')).toBeNull();
        expect(within(popup).getByRole('button', { name: 'Apply' })).toHaveClass('plus-btn--primary');
        expect(within(popup).getByRole('button', { name: 'Clear' })).toHaveClass('plus-btn--subtle');
    });

    it('a pointer open leaves focus on the trigger; a keyboard open moves it into the popup', async () => {
        const user = userEvent.setup();
        render(<Filter onChange={vi.fn()} />);
        const trigger = screen.getByRole('button', { name: 'Created: All time' });
        await user.click(trigger);
        const popup = await screen.findByRole('dialog', { name: 'Created' });
        expect(popup.contains(document.activeElement)).toBe(false);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Created' })).toBeNull());
        trigger.focus();
        await user.keyboard('{Enter}');
        const reopened = await screen.findByRole('dialog', { name: 'Created' });
        await waitFor(() => expect(reopened.contains(document.activeElement)).toBe(true));
    });

    it('applies a preset: reports the range and names the trigger after it', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Filter onChange={onChange} />);
        await user.click(screen.getByRole('button', { name: 'Created: All time' }));
        const popup = await screen.findByRole('dialog', { name: 'Created' });
        await user.click(within(popup).getByRole('radio', { name: 'Last 7 days' }));
        expect(onChange).not.toHaveBeenCalled();
        await user.click(within(popup).getByRole('button', { name: 'Apply' }));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(['2026-10-15', '2026-10-21']);
        expect(screen.getByRole('button', { name: 'Created: Last 7 days' })).toBeInTheDocument();
    });

    it('cancels with Escape: a draft pick is dropped and nothing is reported', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Filter onChange={onChange} />);
        await user.click(screen.getByRole('button', { name: 'Created: All time' }));
        const popup = await screen.findByRole('dialog', { name: 'Created' });
        await user.click(within(popup).getByRole('radio', { name: 'Today' }));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Created: All time' })).toBeInTheDocument();
        // Reopened, the draft starts from what was applied.
        await user.click(screen.getByRole('button', { name: 'Created: All time' }));
        const again = await screen.findByRole('dialog', { name: 'Created' });
        expect(within(again).getByRole('radio', { name: 'All time' })).toBeChecked();
    });

    it('does not offer days after today, and Apply waits for both ends', async () => {
        const user = userEvent.setup();
        render(<Filter onChange={vi.fn()} />);
        await user.click(screen.getByRole('button', { name: 'Created: All time' }));
        const popup = await screen.findByRole('dialog', { name: 'Created' });
        expect(within(popup).getByRole('gridcell', { name: /October 22, 2026/ })).toHaveAttribute('aria-disabled', 'true');
        await user.click(within(popup).getByRole('gridcell', { name: /October 8, 2026/ }));
        expect(within(popup).getByRole('button', { name: 'Apply' })).toBeDisabled();
        await user.click(within(popup).getByRole('gridcell', { name: /October 13, 2026/ }));
        expect(within(popup).getByRole('button', { name: 'Apply' })).toBeEnabled();
    });
});

describe('DatePicker, invalid icon', () => {
    const icon = (container) => container.querySelector('.plus-field__invalid-icon');

    it('draws the danger icon when invalid, and none when valid', () => {
        const { container, rerender } = render(<DatePicker aria-label="Session date" invalid />);
        expect(container.querySelector('.plus-field')).not.toBeNull();
        expect(icon(container)).not.toBeNull();
        rerender(<DatePicker aria-label="Session date" />);
        expect(icon(container)).toBeNull();
    });

    it('keeps the danger border but draws no icon when read-only', () => {
        const { container } = render(<DatePicker aria-label="Session date" invalid readOnly value="2026-10-25" />);
        expect(icon(container)).toBeNull();
    });

    it('draws no icon when disabled', () => {
        const { container } = render(<DatePicker aria-label="Session date" invalid disabled />);
        expect(icon(container)).toBeNull();
    });
});

describe('DatePicker, one popup at either field spacing', () => {
    const popupAt = async (spacing, props) => {
        const user = userEvent.setup();
        render(<DatePicker aria-label="Session date" spacing={spacing} today="2026-10-21" {...props} />);
        await user.click(field());
        const popup = await screen.findByRole('dialog');
        const buttons = within(popup).getAllByRole('button').filter((b) => /^(Clear|Apply)$/.test(b.textContent));
        return {
            popup,
            calendarSize: popup.querySelector('.plus-calendar').getAttribute('data-size'),
            buttons: buttons.map((b) => [b.textContent, b.className.includes('plus-btn--compact'), b.className.includes('plus-btn--primary')]),
            minWidth: popup.style.minWidth,
            rangeCalendar: Boolean(popup.querySelector('.plus-date-range-popup__calendar')),
        };
    };

    it('draws the calendar popup the same at default and compact', async () => {
        const normal = await popupAt('default', { defaultValue: '2026-10-14' });
        cleanup();
        const compact = await popupAt('compact', { defaultValue: '2026-10-14' });
        expect(compact.calendarSize).toBe('24');
        const { popup: _a, ...a } = normal;
        const { popup: _b, ...b } = compact;
        expect(b).toEqual(a);
        expect(b.buttons).toEqual([['Clear', true, false]]);
    });

    it('draws the presets popup the same at default and compact: 24 calendar, compact Clear and primary Apply', async () => {
        const normal = await popupAt('default', { presets: true });
        cleanup();
        const compact = await popupAt('compact', { presets: true });
        const { popup: _a, ...a } = normal;
        const { popup: _b, ...b } = compact;
        expect(b).toEqual(a);
        expect(b.calendarSize).toBe('24');
        expect(b.rangeCalendar).toBe(true);
        expect(b.buttons).toEqual([['Clear', true, false], ['Apply', true, true]]);
        expect(compact.popup.style.width).toBe('');
    });
});

describe('DatePicker, clearing', () => {
    it('clears with the field button, reports an empty value and keeps focus in the field', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.click(screen.getByRole('button', { name: 'Clear date' }));
        expect(onChange).toHaveBeenLastCalledWith('', expect.anything());
        expect(field()).toHaveValue('');
        expect(field()).toHaveFocus();
    });

    it('reports a cleared range as two nulls', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Report period" range defaultValue={['2026-10-05', '2026-10-06']} onValueChange={onChange} />);
        await user.click(screen.getByRole('button', { name: 'Clear dates' }));
        expect(onChange).toHaveBeenLastCalledWith([null, null], expect.anything());
    });

    it('clears typed text that was never a date without reporting a change', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        await user.type(field(), 'soon{Enter}');
        await user.click(screen.getByRole('button', { name: 'Clear date' }));
        expect(field()).toHaveValue('');
        expect(field()).not.toHaveAttribute('aria-invalid');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('clears from the calendar footer and closes it', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" defaultValue="2026-10-21" onValueChange={onChange} />);
        await user.click(field());
        const dialog = await screen.findByRole('dialog');
        await user.click(within(dialog).getByRole('button', { name: 'Clear' }));
        expect(onChange).toHaveBeenLastCalledWith('', expect.anything());
        await waitFor(() => expect(calendar()).toBeNull());
        expect(field()).toHaveFocus();
    });
});

describe('DatePicker, controlled and uncontrolled', () => {
    it('takes a new value from the parent, and follows a clear to an empty string', () => {
        const { rerender } = render(<Dated text="Session date" value="2026-10-21" />);
        expect(field()).toHaveValue('10/21/2026');
        rerender(<Dated text="Session date" value="2026-11-02" />);
        expect(field()).toHaveValue('11/02/2026');
        rerender(<Dated text="Session date" value="" />);
        expect(field()).toHaveValue('');
    });

    it('starts on defaultValue', () => {
        render(<Dated text="Session date" defaultValue="2026-10-21" />);
        expect(field()).toHaveValue('10/21/2026');
    });

    it('takes a valid typed date back out of an invalid state when the parent sets a value', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Dated text="Session date" value="" />);
        await user.type(field(), 'nope{Enter}');
        expect(field()).toHaveAttribute('aria-invalid', 'true');
        rerender(<Dated text="Session date" value="2026-10-21" />);
        expect(field()).toHaveValue('10/21/2026');
        expect(field()).not.toHaveAttribute('aria-invalid');
    });
});

describe('DatePicker, disabled and read-only', () => {
    it('does not open, take typing or change when disabled', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" disabled defaultValue="2026-10-21" onValueChange={onChange} />);
        expect(field()).toBeDisabled();
        await user.click(field());
        await user.keyboard('{ArrowDown}');
        expect(calendar()).toBeNull();
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
    });

    it('shows the date, stays focusable and cannot be opened, typed in or cleared when read-only', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Dated text="Session date" readOnly defaultValue="2026-10-21" onValueChange={onChange} />);
        expect(field()).toHaveAttribute('aria-readonly', 'true');
        await user.tab();
        expect(field()).toHaveFocus();
        await user.keyboard('{ArrowDown}1{Enter}');
        await user.click(field());
        expect(calendar()).toBeNull();
        expect(field()).toHaveValue('10/21/2026');
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
    });
});

describe('DatePicker, focus events', () => {
    it('reports focus, and reports blur after the typed text was checked', async () => {
        const user = userEvent.setup();
        const order = [];
        render(
            <DatePicker
                aria-label="Session date"
                onFocus={() => order.push('focus')}
                onValueChange={() => order.push('change')}
                onBlur={() => order.push('blur')}
            />,
        );
        await user.type(field(), '10/21/2026');
        await user.tab();
        expect(order).toEqual(['focus', 'change', 'blur']);
    });
});

describe('DatePicker, in a form', () => {
    // The field keeps the typed text; the form posts the ISO date `onValueChange` reports.
    it('submits the ISO date under its name while the field keeps the typed text', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <form>
                <Dated text="Session date" name="starts" />
            </form>,
        );
        const form = container.querySelector('form');
        expect(submitted(form)).toEqual([['starts', '']]);
        await user.type(field(), '10/21/2026{Enter}');
        expect(submitted(form)).toEqual([['starts', '2026-10-21']]);
        expect(field()).toHaveValue('10/21/2026');
    });

    it('submits a range as start/end, with an empty side when one end is unset', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <form>
                <Dated text="Session dates" name="span" range />
            </form>,
        );
        const form = container.querySelector('form');
        expect(submitted(form)).toEqual([['span', '']]);
        await user.type(field('Session dates'), '10/19/2026{Enter}');
        expect(submitted(form)).toEqual([['span', '2026-10-19/']]);
        await user.clear(field('Session dates'));
        await user.type(field('Session dates'), '10/19/2026 – 10/23/2026{Enter}');
        expect(submitted(form)).toEqual([['span', '2026-10-19/2026-10-23']]);
    });

    it('does not submit a disabled field', () => {
        const { container } = render(
            <form>
                <Dated text="Session date" name="starts" disabled defaultValue="2026-10-21" />
            </form>,
        );
        expect(submitted(container.querySelector('form'))).toEqual([]);
    });

    it('does not submit the form when Enter commits a typed date', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <Dated text="Session date" name="starts" />
            </form>,
        );
        await user.type(field(), '10/21/2026{Enter}');
        expect(onSubmit).not.toHaveBeenCalled();
    });
});

describe('DatePicker, invalid', () => {
    it('draws the danger border and the danger icon first, before the clear button and the calendar icon', () => {
        const { container } = render(<Dated text="Session date" invalid defaultValue="2026-10-25" />);
        expect(container.querySelector('.plus-field--invalid')).not.toBeNull();
        const order = Array.from(container.querySelector('.plus-field__trailing').children).map((el) => (
            el.classList.contains('plus-field__invalid-icon') ? 'invalid'
                : el.classList.contains('plus-field-clear') ? 'clear'
                    : el.classList.contains('plus-date-picker__icon') ? 'calendar' : '?'
        ));
        expect(order).toEqual(['invalid', 'clear', 'calendar']);
    });
});

describe('DatePicker, prop names', () => {
    it('takes disabled, readOnly and invalid', () => {
        const { rerender } = render(<DatePicker aria-label="Session date" disabled />);
        expect(field()).toBeDisabled();
        rerender(<DatePicker aria-label="Session date" readOnly />);
        expect(field()).toHaveAttribute('aria-readonly', 'true');
        rerender(<DatePicker aria-label="Session date" invalid />);
        expect(field()).toHaveAttribute('aria-invalid', 'true');
    });

    it('reports through onValueChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onValueChange} />);
        await user.type(field(), '10/21/2026{Enter}');
        expect(onValueChange).toHaveBeenCalledWith('2026-10-21', expect.anything());
    });

    it('hands a trigger function open, and Enter picks a preset', async () => {
        const user = userEvent.setup();
        const trigger = vi.fn(({ open }) => <button type="button">{open ? 'Open' : 'Shut'}</button>);
        render(<DatePicker label="Created" trigger={trigger} today="2026-10-21" />);
        await user.click(screen.getByRole('button', { name: 'Shut' }));
        await screen.findByRole('button', { name: 'Open' });
        expect(trigger).toHaveBeenLastCalledWith(expect.objectContaining({ open: true }));
        const preset = await screen.findByRole('radio', { name: 'Last 7 days' });
        preset.focus();
        await user.keyboard('{Enter}');
        expect(preset).toHaveAttribute('aria-checked', 'true');
    });
});

describe('DatePicker while an input method is composing', () => {
    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('Enter does not read the date yet: %s', (_, init) => {
        const onChange = vi.fn();
        render(<Dated text="Session date" onValueChange={onChange} />);
        fireEvent.change(field(), { target: { value: '10/05/2026' } });
        fireEvent.keyDown(field(), { key: 'Enter', ...init });
        expect(onChange).not.toHaveBeenCalled();
        fireEvent.keyDown(field(), { key: 'Enter' });
        expect(onChange).toHaveBeenCalledTimes(1);
    });
});
