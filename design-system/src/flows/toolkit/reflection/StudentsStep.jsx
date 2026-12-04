/**
 * Step 2, Students: one section per present or late student, with the
 * session note and the student questions. The step contract is in `steps.js`.
 *
 * The body is not built yet: the page shows the step's title and help.
 */
const StudentsScreen = () => null;

const StudentsStep = {
    id: 'students',
    label: 'Students',
    title: 'How did each student do?',
    help: 'Ratings and tags go to your supervisor. Notes are visible to everyone who works with the student.',
    Screen: StudentsScreen,
    validate: () => [],
};

export default StudentsStep;
