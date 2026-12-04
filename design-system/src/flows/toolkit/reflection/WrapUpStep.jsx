/**
 * Step 3, Wrap-up: the whole-session questions, then Submit. The step
 * contract is in `steps.js`.
 *
 * The body is not built yet: the page shows the step's title and help.
 */
const WrapUpScreen = () => null;

const WrapUpStep = {
    id: 'wrap-up',
    label: 'Wrap-up',
    title: 'Wrap-up',
    help: 'How the whole session went.',
    Screen: WrapUpScreen,
    validate: () => [],
};

export default WrapUpStep;
