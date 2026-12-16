/**
 * Test helpers for Work with students' rows, shared by the jsdom tests and
 * the stories' plays. `scope` is a Testing Library query set (`screen`, or
 * `within(element)`); `page` is one over the whole document, where menus draw.
 */

/** A student's attendance tag, by its accessible name "Attendance for <name>: <value>". */
export const attendanceOf = (scope, name) => scope.getByRole('button', { name: new RegExp(`^Attendance for ${name}`) });

/** A student's engagement tag, or null when the cell is empty (an absent student). */
export const engagementOf = (scope, name) => scope.queryByRole('button', { name: new RegExp(`^Engagement for ${name}`) });

/**
 * Whether an element draws nothing on screen: it, or an ancestor that clips
 * it, is at most one pixel. Run in a real browser; jsdom has no layout.
 */
export const drawsNothing = (element) => {
    for (let node = element; node; node = node.parentElement) {
        const { width, height } = node.getBoundingClientRect();
        const clips = node === element || getComputedStyle(node).overflow !== 'visible';
        if (clips && width * height <= 1) return true;
    }
    return false;
};

/** Resolves once no menu is open, or rejects after `timeout` ms. */
const menusClosed = (page, timeout = 2000) => new Promise((resolve, reject) => {
    const started = Date.now();
    const look = () => {
        if (page.queryAllByRole('menu').length === 0) resolve();
        else if (Date.now() - started > timeout) reject(new Error('A menu is still open'));
        else setTimeout(look, 20);
    };
    look();
});

/** Opens a tag's menu, picks `value` and waits for the menu to close. */
export const pick = async (user, page, trigger, value) => {
    await user.click(trigger);
    await user.click(await page.findByRole('menuitem', { name: value }));
    await menusClosed(page);
};
