// The repo's own Storybook setup, showing this folder's stories and the shipped ones in scope.
import root from '../../../.storybook/main.js';

const screens = '../../../design-system/src/screens';

export default {
    ...root,
    stories: [
        '../stories/*.stories.jsx',
        `${screens}/home/home/*.stories.jsx`,
        `${screens}/toolkit/sessions/*.stories.jsx`,
        `${screens}/toolkit/students/*.stories.jsx`,
    ],
    addons: [],
};
