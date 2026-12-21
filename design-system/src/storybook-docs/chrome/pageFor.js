/** Sidebar groups the app's addresses leave out. Admin stays: Sessions is both a Toolkit page and an Admin page. */
const GROUPS = new Set(['Toolkit', 'Training']);
/** Last words of a story title that say which view of a page it is, not which page. */
const VIEWS = new Set(['Overview', 'Detail']);

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The page a story shows, for the browser bar: its name and its path, read from
 * the story's own title. `Screens/Toolkit/Reflections/No-show` is "No-show" at
 * `/app/reflections/no-show`; Overview and Detail name the page they belong to.
 * The log-in pages come before the app, so they sit outside `/app`.
 *
 * Only a Screens title names a page. Any other story (a container, a Flow that
 * crosses pages) gets no name and the app's own address.
 *
 * `parameters.browserPage` (`{ title, path }`, either or both) overrides it for a story.
 */
export const pageFor = (storyTitle = '', parameters = {}) => {
    const [root, ...rest] = storyTitle.split('/');
    const names = root === 'Screens' ? rest.filter((name, i) => !(i === 0 && GROUPS.has(name))) : [];
    if (VIEWS.has(names.at(-1))) names.pop();
    const base = names[0] === 'Login' ? [] : ['app'];
    return {
        title: names.at(-1) ?? '',
        path: `/${[...base, ...names.map(slug)].join('/')}`,
        ...parameters.browserPage,
    };
};
