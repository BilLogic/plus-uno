// F15, moderate. An agent is told a step worked when nothing happened.
import { launch, openPage, startServer } from '../lib/harness.mjs';
const stop = await startServer(); const browser = await launch(); const wrong = [];
const tries = [
    ['BreadcrumbLab', 'a Breadcrumb level that is not there', 'breadcrumb', 'open', ['Geometry']],
    ['MessageLab', 'a SectionMessage action that is not there', 'section-message', 'choose', ['Break it']],
    ['InboxLab', 'marking a read NotificationItem as read', 'notification-item', 'markRead', [], async (p) => { const { ref } = (await p.snap()).find((entry) => entry.component === 'notification-item'); await p.act({ ref, action: 'markRead', args: [] }); }],
    ['FlagLab', 'dismissing a bold Flag, which only its action ends', 'flag', 'dismiss', [], (p) => p.evaluate(() => window.addFlag({ title: 'Not sent', appearance: 'error', children: 'Try again.' }))],
];
for (const [name, what, component, action, args, before] of tries) {
    const p = await openPage(browser, name); await before?.(p); await p.rest(900); await p.clear();
    const { ref } = (await p.snap()).find((entry) => entry.component === component && !entry.offPage);
    const result = await p.act({ ref, action, args }); await p.rest(300);
    if (result.ok && !(await p.ran()).length) wrong.push(what);
    await p.context().close();
}
await browser.close(); stop();
if (wrong.length) { console.log(`FAIL F15 an agent hears when a step did nothing\n  told "ok": ${wrong.join('; ')}`); process.exitCode = 1; } else console.log('PASS F15 an agent hears when a step did nothing');
