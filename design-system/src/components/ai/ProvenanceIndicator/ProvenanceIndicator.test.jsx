import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ProvenanceIndicator, { PROVENANCE_DECISIONS, PROVENANCE_SOURCES } from '.';

describe('ProvenanceIndicator', () => {
    it.each([
        ['ai', 'AI', 'Suggested by AI'],
        ['research-team', 'Research team', 'Suggested by the Research team'],
        ['supervisor', 'Supervisor', 'Suggested by your supervisor'],
    ])('the %s source reads %s and is announced as %s', (source, label, spoken) => {
        render(<ProvenanceIndicator source={source} />);
        expect(screen.getByText(spoken)).toBeInTheDocument();
        expect(screen.getByText(label)).toBeInTheDocument();
    });

    it('defaults to the AI with no decision', () => {
        render(<ProvenanceIndicator />);
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.queryByText(/Supervisor (approved|edited)/)).toBeNull();
    });

    it('hides the visible label from assistive technology so the full words are heard once', () => {
        render(<ProvenanceIndicator source="research-team" />);
        expect(screen.getByText('Research team').closest('[aria-hidden="true"]')).not.toBeNull();
        expect(screen.getByText('Suggested by the Research team').closest('[aria-hidden="true"]')).toBeNull();
    });

    it.each([
        ['approved', 'Supervisor approved'],
        ['edited', 'Supervisor edited'],
    ])('an AI item a supervisor %s keeps its source and gains the note', (decision, note) => {
        render(<ProvenanceIndicator source="ai" decision={decision} />);
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.getByText(note)).toBeInTheDocument();
    });

    it('a Research-team item can be approved or edited too', () => {
        render(<ProvenanceIndicator source="research-team" decision="edited" />);
        expect(screen.getByText('Supervisor edited')).toBeInTheDocument();
    });

    it.each(PROVENANCE_DECISIONS)('a supervisor source never shows a decision note (decision: %s)', (decision) => {
        render(<ProvenanceIndicator source="supervisor" decision={decision} />);
        expect(screen.queryByText(/Supervisor (approved|edited)/)).toBeNull();
    });

    it('a name replaces the label and the announced words for a team or supervisor', () => {
        const { rerender } = render(<ProvenanceIndicator source="supervisor" name="Ms. Rivera" />);
        expect(screen.getByText('Ms. Rivera')).toBeInTheDocument();
        expect(screen.getByText('Suggested by Ms. Rivera')).toBeInTheDocument();
        rerender(<ProvenanceIndicator source="research-team" name="Learning science" />);
        expect(screen.getByText('Suggested by Learning science')).toBeInTheDocument();
    });

    it('ignores a name on the AI', () => {
        render(<ProvenanceIndicator source="ai" name="Someone" />);
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.queryByText('Someone')).toBeNull();
    });

    it('exports the sources and decisions it accepts', () => {
        expect(PROVENANCE_SOURCES).toEqual(['ai', 'research-team', 'supervisor']);
        expect(PROVENANCE_DECISIONS).toEqual(['none', 'approved', 'edited']);
    });
});
