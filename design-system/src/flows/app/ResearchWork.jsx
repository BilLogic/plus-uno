import { useMemo } from 'react';
import PropTypes from 'prop-types';

import { researchSidebarGroups } from '../research/ai-accuracy/fixtures.js';
import useResearchSession from '../research/ai-accuracy/useResearchSession.js';

/**
 * What a signed-in researcher has done, held above the page and gone at Log
 * out. `children` is called with `research`, what the AI accuracy view takes,
 * and `groups`, the Sidebar's rows with the new reports counted.
 */
const ResearchWork = ({ account, children }) => {
    const research = useResearchSession({ researcher: account.name });
    const { newReports } = research.research;
    const groups = useMemo(() => researchSidebarGroups(newReports), [newReports]);
    return children({ research, groups });
};

ResearchWork.propTypes = {
    /** The signed-in researcher. */
    account: PropTypes.shape({ name: PropTypes.string.isRequired }).isRequired,
    /** Draws the app with what is held here. */
    children: PropTypes.func.isRequired,
};

export default ResearchWork;
