import React from 'react';
import PropTypes from 'prop-types';

import { Facts, Select, TextArea } from '@/components';

import { column } from '../../admin/sessions/panelPieces.jsx';
import { ALL_AREAS, missingFrom, rateOf, REVIEWS_A_WEEK, STOP_AT } from './accuracyModel.js';

/** What an experiment is measured against and when it ends, which nobody types. */
const fixedFacts = (baseline) => {
    const rate = baseline && rateOf(baseline);
    return [
        { label: 'Baseline', value: baseline ? (rate === null ? 'Live, no flags decided last week' : `Live, ${rate}% agreement`) : 'Follows the area' },
        { label: 'Stops at', value: `${STOP_AT} decided flags` },
    ];
};

/** An experiment as facts: what the form would save. */
export const ExperimentFacts = ({ form, baseline }) => {
    const [live, stop] = fixedFacts(baseline);
    return (
        <Facts
            items={[
                { label: 'Area', value: form.area },
                { label: 'Change', value: form.change },
                live,
                stop,
                { label: 'Reviewers', value: form.reviewers.join(', ') },
            ]}
        />
    );
};

const formShape = PropTypes.shape({ area: PropTypes.string, change: PropTypes.string, reviewers: PropTypes.arrayOf(PropTypes.string) });

ExperimentFacts.propTypes = {
    form: formShape.isRequired,
    baseline: PropTypes.object,
};

/** What a researcher chooses for an experiment: the area, the one change, and who reviews it. */
const ExperimentForm = ({ form, onChange, areas, reviewers, baseline, others = [], isMissed = false }) => {
    const missing = isMissed ? missingFrom(form) : {};
    const other = others.find((run) => run.area === form.area && run.status === 'running');
    return (
        <div style={column('var(--stack-lg)')}>
            <Select
                label="Area"
                options={[ALL_AREAS, ...areas].map((value) => ({ value, label: value }))}
                value={form.area || null}
                onValueChange={(area) => onChange({ area: area ?? '' })}
                clearable={false}
                caption={other ? `${other.id} is running on this area too.` : undefined}
                invalid={Boolean(missing.area)}
                errorMessage={missing.area}
            />
            <TextArea
                label="Change"
                placeholder="One change, such as a new prompt or rule"
                value={form.change}
                onValueChange={(change) => onChange({ change })}
                invalid={Boolean(missing.change)}
                errorMessage={missing.change}
            />
            <Select
                multiple
                label="Reviewers"
                options={reviewers.map((value) => ({ value, label: value }))}
                value={form.reviewers}
                onValueChange={(next) => onChange({ reviewers: next })}
                caption={`Each gets up to ${REVIEWS_A_WEEK} of its flags a week.`}
                invalid={Boolean(missing.reviewers)}
                errorMessage={missing.reviewers}
            />
            <Facts items={fixedFacts(baseline)} />
        </div>
    );
};

ExperimentForm.propTypes = {
    form: formShape.isRequired,
    /** Called with the fields that changed. */
    onChange: PropTypes.func.isRequired,
    areas: PropTypes.arrayOf(PropTypes.string).isRequired,
    /** Who can review it. */
    reviewers: PropTypes.arrayOf(PropTypes.string).isRequired,
    /** Live's counts on the area last week. */
    baseline: PropTypes.object,
    /** The other experiments, to say when one runs on the same area. */
    others: PropTypes.arrayOf(PropTypes.object),
    /** Shows what is missing, once it was sent incomplete. */
    isMissed: PropTypes.bool,
};

export default ExperimentForm;
