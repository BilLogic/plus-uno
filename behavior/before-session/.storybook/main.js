// The repo's own Storybook setup, showing only this folder's stories.
import root from '../../../.storybook/main.js';

export default { ...root, stories: ['../stories/*.stories.jsx'], addons: [] };
