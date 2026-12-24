import React from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { createFileInputController } from '@ui-sdk/react/file-input';
import { createAgent } from '@ui-sdk/react/agent';
import FileUpload from './FileUpload';
import FileItem from '../FileItem';

vi.mock('@fortawesome/fontawesome-free', () => ({}));

describe('FileUpload', () => {
    it('renders children as the uploaded-file list below the button', () => {
        const { container } = render(
            <FileUpload label="Recording">
                <span>zoom_0.mp4</span>
            </FileUpload>
        );
        const files = container.querySelector('.plus-file-upload-files');
        expect(files).toContainElement(screen.getByText('zoom_0.mp4'));
        const button = screen.getByRole('button', { name: /Choose a file$/ });
        expect(button.compareDocumentPosition(files) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('renders no file list without children', () => {
        const { container } = render(<FileUpload label="Recording" />);
        expect(container.querySelector('.plus-file-upload-files')).toBeNull();
    });

    it('frames the description and button, not the label, file list or message', () => {
        const { container } = render(
            <FileUpload
                label="Recording"
                description="PDF, up to 10 MB"
                validation="invalid"
                validationMessage="Too large"
            >
                <span>big.pdf</span>
            </FileUpload>
        );
        const field = container.querySelector('.plus-file-upload-container');
        expect(field).toHaveClass('plus-file-upload-invalid');
        expect(field).toContainElement(screen.getByText('PDF, up to 10 MB'));
        expect(field).toContainElement(screen.getByRole('button', { name: /Choose a file$/ }));
        expect(field).not.toContainElement(screen.getByText('Recording'));
        expect(field).not.toContainElement(screen.getByText('big.pdf'));
        expect(field).not.toContainElement(screen.getByText('Too large'));
    });

    it('shows the description only when one is given', () => {
        const { container } = render(<FileUpload label="Recording" />);
        expect(container.querySelector('.plus-file-upload-description')).toBeNull();
    });

    it('marks a valid field and its message as valid', () => {
        const { container } = render(
            <FileUpload label="Recording" validation="valid" validationMessage="Looks good" />
        );
        expect(container.querySelector('.plus-file-upload-container')).toHaveClass('plus-file-upload-valid');
        expect(screen.getByText('Looks good').parentElement).toHaveClass('plus-field-caption__message--success');
        expect(screen.getByRole('button', { name: /Choose a file$/ })).toBeEnabled();
    });

    it('shows the files but offers no way to choose one when read-only', () => {
        const { container } = render(
            <FileUpload label="Recording" readOnly>
                <span>zoom_0.mp4</span>
            </FileUpload>
        );
        expect(screen.queryByRole('button', { name: /Choose a file$/ })).toBeNull();
        expect(container.querySelector('.plus-file-upload-container')).toHaveClass('plus-file-upload-readonly');
        expect(screen.getByText('zoom_0.mp4')).toBeInTheDocument();
    });

    it('keeps a read-only field in the tab order, named and described, and takes no files', () => {
        const onValueChange = vi.fn();
        const { container } = render(
            <FileUpload label="Recording" description="Uploaded after the session." readOnly onValueChange={onValueChange} />
        );
        const zone = screen.getByRole('group', { name: 'Recording' });
        expect(zone.tabIndex).toBe(0);
        expect(zone).toHaveAccessibleDescription('Uploaded after the session.');
        fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [new File(['x'], 'a.mp4')] } });
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('names the button with the label and its own words, and opens the picker from the label', () => {
        const { container } = render(<FileUpload id="rec" label="Recording" required description="MP4, up to 1 GB." />);
        const label = screen.getByText('Recording');
        expect(label.tagName).toBe('LABEL');
        expect(label).toHaveAttribute('for', 'rec');
        const button = screen.getByRole('button', { name: 'Recording Choose a file' });
        expect(button).toHaveAttribute('id', 'rec');
        expect(button).toHaveAccessibleDescription('Required. MP4, up to 1 GB.');
        const open = vi.spyOn(container.querySelector('input[type="file"]'), 'click');
        fireEvent.click(label);
        expect(open).toHaveBeenCalledTimes(1);
    });

    it("keeps the button's words in the name when the caller names the field", () => {
        render(
            <>
                <FileUpload aria-label="Zoom recording" allowFolders />
                <h2 id="section">Recording</h2>
                <FileUpload aria-labelledby="section" buttonText="Add a file" />
            </>
        );
        expect(screen.getByRole('button', { name: 'Zoom recording Choose files' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Recording Add a file' })).toBeInTheDocument();
    });

    it('renders the folder picker control and drop line when allowFolders is true', () => {
        const { container } = render(
            <FileUpload label="Session recordings" allowFolders />
        );

        expect(container.textContent).toContain('Choose files or a folder, or drop them here');

        const inputs = container.querySelectorAll('input[type="file"]');
        expect(inputs.length).toBe(2);
        const folderInput = Array.from(inputs).find((el) => el.hasAttribute('webkitdirectory'));
        expect(folderInput).toBeTruthy();

        const folderSpy = vi.spyOn(folderInput, 'click');
        fireEvent.click(screen.getByRole('button', { name: 'a folder' }));
        expect(folderSpy).toHaveBeenCalledTimes(1);

        const fileInput = Array.from(inputs).find((el) => !el.hasAttribute('webkitdirectory'));
        const fileSpy = vi.spyOn(fileInput, 'click');
        fireEvent.click(screen.getByRole('button', { name: /choose files/i }));
        expect(fileSpy).toHaveBeenCalledTimes(1);
    });

    it('shows the batch status in the label row while any FileItem child is uploading', () => {
        const { rerender } = render(
            <FileUpload label="Session recordings">
                <FileItem name="rec-1.mp4" status="done" meta="42 MB" />
                <FileItem name="rec-2.mp4" status="uploading" progress={64} />
                <FileItem name="rec-3.mp4" status="queued" />
                <FileItem name="rec-4.mp4" status="queued" />
                <FileItem name="rec-5.mp4" status="queued" />
                <FileItem name="rec-6.mp4" status="queued" />
            </FileUpload>
        );

        expect(screen.getByText('Uploading 2 of 6')).toBeInTheDocument();

        rerender(
            <FileUpload label="Session recordings">
                <FileItem name="rec-1.mp4" status="done" meta="42 MB" />
                <FileItem name="rec-2.mp4" status="done" meta="38 MB" />
            </FileUpload>
        );

        expect(screen.queryByText(/Uploading \d+ of \d+/)).toBeNull();
    });

    it('accepts .zip as an ordinary file when included in accept', () => {
        const { container } = render(
            <FileUpload label="Export" accept={['.zip', '.mp4']} />
        );
        expect(container.querySelector('input[type="file"]')).toHaveAttribute('accept', '.zip,.mp4');
    });

    it('propagates readOnly and disabled to FileItem children', () => {
        const { rerender } = render(
            <FileUpload label="Session recordings" readOnly>
                <FileItem name="zoom_0.mp4" status="done" meta="42 MB" onRemove={vi.fn()} />
            </FileUpload>
        );
        expect(screen.queryAllByRole('button')).toHaveLength(0);

        rerender(
            <FileUpload label="Session recordings" disabled>
                <FileItem name="zoom_0.mp4" status="done" meta="42 MB" onRemove={vi.fn()} />
            </FileUpload>
        );
        expect(screen.queryByRole('button', { name: /remove/i })).toBeNull();
    });

    describe('the files it takes', () => {
        const file = (name, type = '') => new File(['x'], name, { type });
        const drag = (...files) => ({
            dataTransfer: {
                types: ['Files'],
                files,
                items: files.map((f) => ({ kind: 'file', type: f.type, getAsFile: () => f, webkitGetAsEntry: () => null })),
            },
        });
        const zoneOf = (container) => container.querySelector('.plus-file-upload-container');

        it('shows what a drop would do, and clears when the drag leaves', () => {
            const { container } = render(<FileUpload label="Roster" accept=".csv" />);
            const zone = zoneOf(container);

            fireEvent.dragEnter(zone, drag(file('a.csv', 'text/csv')));
            expect(zone).toHaveAttribute('data-dragging');
            expect(zone).not.toHaveAttribute('data-drag-reject');
            fireEvent.dragLeave(zone, drag());
            expect(zone).not.toHaveAttribute('data-dragging');

            fireEvent.dragEnter(zone, drag(file('a.pdf', 'application/pdf')));
            expect(zone).toHaveAttribute('data-drag-reject');
        });

        it('turns away a dropped file the drag could not tell was wrong and says so, until a good one arrives', () => {
            const onValueChange = vi.fn();
            const onReject = vi.fn();
            const { container } = render(
                <FileUpload label="Roster" accept=".csv" onValueChange={onValueChange} onReject={onReject} />
            );
            const zone = zoneOf(container);

            // The drag looked fine: a browser gives no type for a file it doesn't know.
            const unknown = new File(['x'], 'roster.pdf');
            fireEvent.dragEnter(zone, drag(unknown));
            fireEvent.dragOver(zone, drag(unknown));
            expect(zone).toHaveAttribute('data-drag-accept');
            fireEvent.drop(zone, drag(unknown));
            expect(onValueChange).not.toHaveBeenCalled();
            expect(onReject.mock.calls[0][0]).toMatchObject([{ reasons: ['file-type'] }]);
            expect(screen.getByText("roster.pdf wasn't added. Choose a .csv file.")).toBeInTheDocument();
            const button = screen.getByRole('button', { name: /Choose a file$/ });
            expect(button).toHaveAttribute('aria-invalid', 'true');
            expect(button).toHaveAccessibleDescription(/roster\.pdf wasn't added/);

            const good = file('roster.csv', 'text/csv');
            fireEvent.drop(zone, drag(good));
            expect(onValueChange.mock.calls[0][0]).toEqual([good]);
            expect(screen.queryByText(/wasn't added/)).toBeNull();
        });

        it('looks turned off while it holds a wrong file, and does nothing when it is dropped', async () => {
            const onValueChange = vi.fn();
            const { container } = render(<FileUpload label="Roster" description="A .csv file." accept=".csv" onValueChange={onValueChange} />);
            const zone = zoneOf(container);
            const button = screen.getByRole('button');
            button.focus();
            const { textContent } = container;
            const bad = drag(file('wrong.pdf', 'application/pdf'));
            const settle = () => act(() => new Promise((done) => { setTimeout(done, 200); }));

            fireEvent.dragEnter(zone, bad);
            fireEvent.dragOver(zone, bad);
            expect(button).toHaveAttribute('data-disabled');
            expect(screen.getByText('A .csv file.')).toHaveAttribute('aria-disabled', 'true');
            expect(container.textContent).toBe(textContent);
            // False means the drop was stopped, so the browser never opens the file.
            expect(fireEvent.drop(zone, bad)).toBe(false);
            await settle();
            expect(onValueChange).not.toHaveBeenCalled();
            expect(container.textContent).toBe(textContent);
            // Nothing for a screen reader either.
            expect(document.body).not.toHaveTextContent('wrong.pdf');
            expect(button).not.toHaveAttribute('aria-invalid');
            expect(button).not.toHaveAttribute('data-disabled');
            expect(button).toHaveFocus();
        });

        it('says why a file over the size limit is refused, since the drag looked fine', () => {
            const { container } = render(<FileUpload label="Roster" accept=".csv" maxSize={2} />);
            const zone = zoneOf(container);
            const big = drag(new File(['too big'], 'roster.csv', { type: 'text/csv' }));
            fireEvent.dragEnter(zone, big);
            fireEvent.dragOver(zone, big);
            expect(zone).toHaveAttribute('data-drag-accept');
            fireEvent.drop(zone, big);
            expect(screen.getByText(/^roster\.csv wasn't added\. Choose a file up to/)).toBeInTheDocument();
        });

        it('takes the right files of a mixed drag and names the wrong ones', () => {
            const onValueChange = vi.fn();
            const { container } = render(<FileUpload label="Rosters" multiple accept=".csv" onValueChange={onValueChange} />);
            const zone = zoneOf(container);
            const good = file('a.csv', 'text/csv');
            const mixed = drag(good, file('b.pdf', 'application/pdf'));
            fireEvent.dragEnter(zone, mixed);
            fireEvent.dragOver(zone, mixed);
            fireEvent.drop(zone, mixed);
            expect(onValueChange.mock.calls[0][0]).toEqual([good]);
            expect(screen.getByText("b.pdf wasn't added. Choose a .csv file.")).toBeInTheDocument();
        });

        it('checks files from the picker too, where a person can override the filter', () => {
            const onValueChange = vi.fn();
            const { container } = render(<FileUpload label="Roster" accept=".csv" onValueChange={onValueChange} />);
            fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file('roster.pdf')] } });
            expect(onValueChange).not.toHaveBeenCalled();
            expect(screen.getByText(/roster\.pdf wasn't added/)).toBeInTheDocument();
        });

        it("holds a folder's files to the same rules as the rest", () => {
            const onValueChange = vi.fn();
            const { container } = render(
                <FileUpload label="Recordings" accept=".mp4" allowFolders onValueChange={onValueChange} />
            );
            const good = file('zoom_0.mp4');
            fireEvent.change(container.querySelector('input[webkitdirectory]'), { target: { files: [good, file('.DS_Store'), file('recording.conf')] } });
            expect(onValueChange).toHaveBeenCalledTimes(1);
            expect(onValueChange.mock.calls[0][0]).toEqual([good]);
            expect(screen.getByText("recording.conf wasn't added. Choose a .mp4 file.")).toBeInTheDocument();
        });

        it('says an error once: a refusal with its files, a passed-in one as an alert', () => {
            const { container, rerender } = render(<FileUpload label="Roster" accept=".csv" />);
            fireEvent.drop(zoneOf(container), drag(file('a.pdf')));
            expect(screen.getByText("a.pdf wasn't added. Choose a .csv file.", { selector: '.plus-field-caption__message *' })).toBeInTheDocument();
            expect(screen.queryByRole('alert')).toBeNull();

            rerender(<FileUpload label="Roster" accept=".csv" validation="invalid" validationMessage="Add a roster to continue." />);
            expect(screen.getByRole('alert')).toHaveTextContent('Add a roster to continue.');
        });

        it('drops the refusal once the field moves on', () => {
            const bad = (container) => fireEvent.drop(zoneOf(container), drag(file('a.pdf')));
            const field = (props) => <form><FileUpload label="Roster" accept=".csv" {...props} /></form>;
            const { container, rerender } = render(field());

            bad(container);
            fireEvent.reset(container.querySelector('form'));
            expect(screen.queryByText(/a\.pdf/)).toBeNull();

            bad(container);
            rerender(field({ validation: 'invalid', validationMessage: 'Add a roster to continue.' }));
            expect(screen.queryByText(/a\.pdf/)).toBeNull();
            expect(screen.getByText('Add a roster to continue.')).toBeInTheDocument();

            bad(container);
            rerender(field({ readOnly: true }));
            expect(screen.queryByText(/a\.pdf/)).toBeNull();
        });

        it('keeps the limit message through a mixed pick, and drops it when a file is removed', () => {
            const Held = () => {
                const [value, setValue] = React.useState([]);
                return (
                    <>
                        <FileUpload label="Notes" multiple maxFiles={2} value={value} onValueChange={(next) => setValue(next)} />
                        <button type="button" onClick={() => setValue(value.slice(1))}>Take one out</button>
                    </>
                );
            };
            const { container } = render(<Held />);
            fireEvent.drop(zoneOf(container), drag(file('a.txt'), file('b.txt'), file('c.txt')));
            expect(screen.getByText("c.txt wasn't added. You can add up to 2 files.")).toBeInTheDocument();
            fireEvent.click(screen.getByText('Take one out'));
            expect(screen.queryByText(/c\.txt/)).toBeNull();
        });

        it('still submits its files while read-only, and lets nobody change them', () => {
            const onValueChange = vi.fn();
            const held = [file('a.csv')];
            const controller = createFileInputController();
            const { container } = render(
                <form><FileUpload label="Roster" name="roster" readOnly defaultValue={held} controller={controller} onValueChange={onValueChange} /></form>
            );
            expect(container.querySelector('input[type="file"]')).toBeEnabled();
            controller.clear();
            controller.addFiles([file('b.csv')]);
            expect(controller.getValue()).toEqual(held);
            expect(onValueChange).not.toHaveBeenCalled();
        });

        it('takes nothing while disabled', () => {
            const onValueChange = vi.fn();
            const { container } = render(<FileUpload label="Roster" disabled onValueChange={onValueChange} />);
            fireEvent.drop(zoneOf(container), drag(file('a.csv')));
            expect(onValueChange).not.toHaveBeenCalled();
        });
    });
});

describe('FileUpload agent name', () => {
    const entry = (agent) => agent.snapshot().find((item) => item.component === 'file-upload');

    it('takes the words its aria-labelledby points to', async () => {
        const agent = createAgent();
        render(
            <>
                <h2 id="recording-title">Zoom recording</h2>
                <FileUpload aria-labelledby="recording-title" />
            </>,
        );
        await waitFor(() => expect(entry(agent)?.label).toBe('Zoom recording'));
    });

    it('follows a heading that changes, or that comes later', async () => {
        const agent = createAgent();
        const Field = ({ heading }) => (
            <>
                {heading && <h2 id="recording-title">{heading}</h2>}
                <FileUpload aria-labelledby="recording-title" />
            </>
        );
        const { rerender } = render(<Field />);
        expect(entry(agent)?.label).toBe('File upload');
        rerender(<Field heading="Zoom recording" />);
        await waitFor(() => expect(entry(agent)?.label).toBe('Zoom recording'));
        rerender(<Field heading="Class recording" />);
        await waitFor(() => expect(entry(agent)?.label).toBe('Class recording'));
    });

    it.each([
        ['aria-labelledby over a label', { label: 'Roster', 'aria-labelledby': 'head' }, 'Head'],
        ['an aria-label over a label', { label: 'Roster', 'aria-label': 'Class list' }, 'Class list'],
        ['a label that is not plain text', { label: <b>Roster</b>, required: true, labelMarker: 'required' }, 'Roster'],
    ])('goes by the name a person hears: %s', async (_, props, name) => {
        const agent = createAgent();
        render(<><h2 id="head">Head</h2><FileUpload {...props} /></>);
        expect(screen.getByRole('button', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
        await waitFor(() => expect(entry(agent)?.label).toBe(name));
    });

    it('names its file input too when read-only, with nothing more to hear', () => {
        const agent = createAgent();
        render(<FileUpload label="Recording" readOnly />);
        expect(agent.snapshot().filter((item) => !item.label && item.component === 'file-input')).toEqual([]);
        expect(screen.getAllByRole('group', { name: 'Recording' })).toHaveLength(1);
        expect(screen.queryByRole('list')).toBeNull();
    });

    it('falls back to the name its drop area already uses', () => {
        const agent = createAgent();
        render(<FileUpload />);
        expect(entry(agent)?.label).toBe('File upload');
    });
});
