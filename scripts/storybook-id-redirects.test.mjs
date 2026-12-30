import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { PAGES } from './check-docs-landing.mjs';
import { storybookId, storyNameFromExport } from './lib/storybook-id.mjs';

const toId = storybookId;

const toml = fs.readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');

/**
 * Strict TOML parser checking table headers, duplicate keys within a table,
 * and empty tables (e.g. adjacent headers).
 */
export function parseTomlStrict(raw) {
  const lines = raw.split('\n');
  let currentTable = null;
  let currentKeys = null;
  let keyCount = 0;
  let inMultiline = false;
  const tables = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    if (inMultiline) {
      if (line.includes(']')) inMultiline = false;
      continue;
    }

    const arrayMatch = line.match(/^\[\[([^\]]+)\]\]$/);
    const tableMatch = line.match(/^\[([^\]]+)\]$/);
    if (arrayMatch || tableMatch) {
      if (currentTable) {
        assert.ok(keyCount > 0, `empty table ${currentTable} at line ${i + 1}`);
      }
      currentTable = line;
      currentKeys = new Set();
      keyCount = 0;
      tables.push({ header: line, line: i + 1, keys: currentKeys });
      continue;
    }

    if (line.includes('=[') || line.includes('= [')) {
      if (!line.includes(']')) inMultiline = true;
    }

    const keyMatch = line.match(/^([A-Za-z0-9_.-]+)\s*=/);
    if (keyMatch) {
      const key = keyMatch[1];
      assert.ok(currentKeys, `key '${key}' before any table at line ${i + 1}`);
      assert.ok(!currentKeys.has(key), `duplicate key '${key}' in table ${currentTable} at line ${i + 1}`);
      currentKeys.add(key);
      keyCount++;
    }
  }
  if (currentTable) {
    assert.ok(keyCount > 0, `empty table ${currentTable} at end of file`);
  }
  return tables;
}

test('netlify.toml parses as valid TOML with no empty tables or duplicate keys', () => {
  parseTomlStrict(toml);
});

const rules = [...toml.matchAll(/from = "\/storybook\/"\n\s+query = \{ path = "\/docs\/([a-z0-9-]+)--docs" \}\n\s+to = "\/storybook\/\?path=\/docs\/([a-z0-9-]+)--docs(?:&tab=plus-usage)?(#[a-z0-9-]+)?"/g)].map(
  (m) => ({ from: m[1], to: m[2], anchor: m[3] }),
);
const ids = new Set(PAGES.map((p) => p.id));
/** Get started pages that moved when Develop became a folder and took in Tech stack. */
const MOVED_DEVELOP = {
  'get-started-develop': 'Get started/Develop/Overview',
  'tech-stack-overview': 'Get started/Develop/Tech stack',
  'tech-stack-base-ui': 'Get started/Develop/ui-sdk',
  'get-started-develop-base-ui': 'Get started/Develop/ui-sdk',
  'tech-stack-font-awesome': 'Get started/Develop/Tech stack',
  'tech-stack-highcharts': 'Get started/Develop/Tech stack',
  'tech-stack-motion': 'Get started/Develop/Tech stack',
};

/** Thin and duplicate pages merged on 2026-12-30: each old docs id, and where its content went. */
const MERGED = {
  'get-started-design': 'get-started-about',
  'get-started-develop-font-awesome': 'get-started-develop-tech-stack#foundation-font-awesome',
  'get-started-develop-highcharts': 'get-started-develop-tech-stack#foundation-highcharts',
  'get-started-develop-motion': 'get-started-develop-tech-stack#foundation-motion',
  'foundations-expression-sound-overview': 'foundations-expression-sound-when-to-play',
  'foundations-expression-sound-with-motion': 'foundations-expression-sound-sounds#foundation-with-motion',
  'foundations-expression-sound-settings-and-accessibility': 'foundations-expression-sound-when-to-play#foundation-settings-and-accessibility',
  'foundations-visual-elevation-overview': 'foundations-visual-elevation-usage',
  'foundations-visual-elevation-accessibility': 'foundations-accessibility#foundation-contrast',
  'ai-ui-foundations-color': 'ai-ui-foundations-look#foundation-color',
  'ai-ui-foundations-elevation': 'ai-ui-foundations-look#foundation-elevation',
  'ai-ui-foundations-motion': 'ai-ui-foundations-look#foundation-motion',
  'ai-ui-components-button': 'components-buttons-button#keep-one-ai-button-to-a-region-for-an-action-that-calls-the-ai',
  'ai-ui-components-skills-tag': 'ai-ui-components-prompt-input#skills-tag',
};

test('every merged page id redirects to a live page, and no rule still points at a removed one', async () => {
  const { scanStorybookPages } = await import('./lib/storybook-pages.mjs');
  const live = new Set(scanStorybookPages(new URL('..', import.meta.url).pathname).map((p) => p.docsId?.split('--')[0]));
  for (const [from, target] of Object.entries(MERGED)) {
    const rule = rules.find((r) => r.from === from);
    assert.equal(rule && rule.to + (rule.anchor ?? ''), target, `${from} target`);
    assert.ok(!live.has(from), `${from} is still a page`);
    assert.ok(live.has(rule.to), `${rule.to} is not a page`);
  }
  for (const r of rules) assert.ok(!(r.to in MERGED), `${r.from} redirects to ${r.to}, a removed page`);
});

/** Component pages that moved category on 2026-12-20 (ADR-056), each to its new docs id. */
const MOVED_CATEGORY = {
  'components-forms-and-inputs-button-button': 'components-buttons-button',
  'components-forms-and-inputs-button-button-group': 'components-buttons-button-group',
  'components-forms-and-inputs-button-close-button': 'components-buttons-close-button',
  'components-forms-and-inputs-button-filter-button': 'components-buttons-filter-button',
  'components-forms-and-inputs-button-footer-actions': 'components-buttons-footer-actions',
  'components-forms-and-inputs-button-icon-button': 'components-buttons-icon-button',
  'components-forms-and-inputs-button-link-button': 'components-buttons-link-button',
  'components-forms-and-inputs-button-link-icon-button': 'components-buttons-link-icon-button',
  'components-forms-and-inputs-button-split-button': 'components-buttons-split-button',
  'components-forms-and-inputs-dropdown-menu': 'components-buttons-dropdown-menu',
  'components-layout-and-structure-accordion': 'components-text-and-data-display-accordion',
  'components-layout-and-structure-accordion-disabled': 'components-text-and-data-display-accordion',
  'components-layout-and-structure-carousel': 'components-text-and-data-display-carousel',
  'components-layout-and-structure-scrollbar': 'components-utilities-scrollbar',
  'components-layout-and-structure-separator': 'components-utilities-separator',
  'components-layout-and-structure-slide-content-escaping': 'components-text-and-data-display-carousel',
  'components-loading-progress-bar': 'components-progress-and-loading-progress-bar',
  'components-loading-progress-ring': 'components-progress-and-loading-progress-ring',
  'components-loading-skeleton': 'components-progress-and-loading-skeleton',
  'components-loading-spinner': 'components-progress-and-loading-spinner',
  'components-overlays-and-layering-command-menu': 'components-navigation-command-menu',
  'components-overlays-and-layering-tooltip': 'components-messaging-tooltip',
  'components-status-indicators-progress-indicator': 'components-progress-and-loading-progress-indicator',
  'components-status-indicators-progress-tracker': 'components-progress-and-loading-progress-tracker',
  'components-text-and-data-display-inline-edit': 'components-forms-and-inputs-inline-edit',
  'components-text-and-data-display-visually-hidden': 'components-utilities-visually-hidden',
  'components-labels-tag': 'components-tags-tag-tag',
  'components-labels-tag-tag': 'components-tags-tag-tag',
  'components-labels-tag-competency-tag': 'components-tags-tag-competency-tag',
  'components-labels-change-tag': 'components-tags-change-tag',
  'components-labels-count-tag': 'components-tags-count-tag',
  'components-labels-date-tag': 'components-tags-date-tag',
  'components-labels-status-tag': 'components-tags-status-tag',
  'components-labels-tag-group': 'components-tags-tag-group',
  'components-navigation-breadcrumbs': 'components-navigation-breadcrumb',
  'components-navigation-navigation-system': 'components-navigation-sidebar-sidebar',
  'components-navigation-navigation-system-navigation-system': 'components-navigation-sidebar-sidebar',
  'components-navigation-navigation-system-sidebar-tab': 'components-navigation-sidebar-sidebar-tab',
  'components-forms-and-inputs-form': 'components-forms-and-inputs-label-and-caption',
};

const FAMILIES = {
  'components-forms-and-inputs-file-upload': 'Components/Forms and inputs/File upload/File upload',
  'components-forms-and-inputs-checkbox': 'Components/Forms and inputs/Checkbox/Checkbox',
  'components-forms-and-inputs-radio': 'Components/Forms and inputs/Radio/Radio',
  'components-forms-and-inputs-select': 'Components/Forms and inputs/Select/Select',
  'components-forms-and-inputs-date-time-picker': 'Components/Forms and inputs/Date time picker/Date time picker',
  'components-text-and-data-display-code': 'Components/Text and data display/Code/Code',
  'ai-ui-components-ai-message': 'AI UI/Components/AI message/AI message',
};

const FLATTENED = {
  'components-forms-and-inputs-date-time-picker-date-picker-date-picker':
    'Components/Forms and inputs/Date time picker/Date picker',
};

const RENAMED_COMPONENTS = {
  'components-labels-tag-smart-tag': 'Components/Tags/Tag/Competency tag',
  'components-messaging-modal': 'Components/Containers/Modal',
  'ai-ai-chat': 'AI UI/Components/AI chat',
};

/** AI UI pages that moved: standalone MDX pages, so each target is held to its page's `<Meta title>`. */
const MOVED_AI = {
  'ai-ui-modes-ai-asks': 'AI UI/AI asks a question',
  'ai-ui-modes-ai-proposes': 'AI UI/AI suggests, you decide',
  'ai-ui-ai-suggestions': 'AI UI/AI suggests, you decide',
  'ai-ui-modes-writing-alongside-people': 'AI UI/AI and people write together',
  'ai-ui-modes-ask-the-ai': 'AI UI/You ask the AI',
};

const MOVED_FLOW_PARTS = {
  'flows-toolkit-parts-sessions-list': 'Screens/Toolkit/Sessions/Sessions table',
  'flows-toolkit-parts-sign-up': 'Screens/Toolkit/Sessions/Sign-up modal',
  'flows-toolkit-parts-take-a-fill-in': 'Screens/Toolkit/Sessions/Fill-in flag',
  'flows-toolkit-parts-call-off': 'Screens/Toolkit/Sessions/Call-off modal',
};

/** Home's docs ids that moved with the area, by the page each now opens (the flat Parts list became Parts under the Home Screen; Key flows folded into the Overview). */
const MOVED_HOME_DOCS = {
  'flows-home-overview': 'Flows/Overview',
  'flows-home-key-flows': 'Flows/Overview',
  'flows-home-parts-inbox': 'Screens/Home/Inbox panel',
  'flows-home-parts-notice': 'Screens/Home/Notice message',
  'flows-home-parts-profile-menu': 'Screens/Home/Profile menu',
  'flows-home-parts-to-do': 'Screens/Home/To do section',
  'flows-home-parts-supervisor-to-do': 'Screens/Home/To do section (Supervisor)',
  'flows-home-parts-today-card': 'Screens/Home/Today card',
  'flows-home-parts-today-card-lead-tutor': 'Screens/Home/Today card (Lead tutor)',
  'flows-home-parts-students-card': 'Screens/Home/Students card',
};

const MOVED_PILOT_DOCS = {
  'flows-toolkit-screens-sessions': 'Screens/Toolkit/Sessions/Overview',
  'flows-toolkit-flows-pick-up-a-fill-in-or-sign-up': 'Flows/Pre-session/Fill-in Request/Pick up a fill-in',
  'flows-toolkit-flows-call-off-or-ask-for-a-swap': 'Flows/Pre-session/Call-off Request/Call off a session',
  'flows-toolkit-parts-sessions-sessions-list': 'Screens/Toolkit/Sessions/Sessions table',
  'flows-toolkit-parts-sessions-sign-up': 'Screens/Toolkit/Sessions/Sign-up modal',
  'flows-toolkit-parts-sessions-take-a-fill-in': 'Screens/Toolkit/Sessions/Fill-in flag',
  'flows-toolkit-parts-sessions-call-off': 'Screens/Toolkit/Sessions/Call-off modal',
  'flows-toolkit-parts-sessions-calendar-sync': 'Screens/Toolkit/Sessions/Calendar sync modal',
};

const MOVED_TOOLKIT_DOCS = {
  'screens-toolkit-sessions-sessions-list': 'Screens/Toolkit/Sessions/Sessions table',
  'screens-toolkit-sessions-sign-up': 'Screens/Toolkit/Sessions/Sign-up modal',
  'screens-toolkit-sessions-call-off': 'Screens/Toolkit/Sessions/Call-off modal',
  'screens-toolkit-sessions-take-a-fill-in': 'Screens/Toolkit/Sessions/Fill-in flag',
  'screens-toolkit-sessions-calendar-sync': 'Screens/Toolkit/Sessions/Calendar sync modal',
  'flows-toolkit-session-view': 'Screens/Toolkit/Sessions/Detail',
  'flows-toolkit-parts-student-rows': 'Screens/Toolkit/Sessions/Student table',
  'flows-toolkit-parts-student-pop-up': 'Screens/Toolkit/Sessions/Student modal',
  'flows-toolkit-parts-checklist-row': 'Screens/Toolkit/Sessions/Checklist row',
  'flows-toolkit-parts-goal-check-in': 'Screens/Toolkit/Sessions/Goal check-in section',
  'flows-toolkit-parts-roster-changes': 'Screens/Toolkit/Sessions/Roster changes section',
  'flows-toolkit-reflection': 'Screens/Toolkit/Reflections/Detail',
  'flows-toolkit-reflection-session-information': 'Screens/Toolkit/Reflections/Detail',
  'flows-toolkit-reflection-students': 'Screens/Toolkit/Reflections/Detail',
  'flows-toolkit-reflection-wrap-up': 'Screens/Toolkit/Reflections/Detail',
  'flows-toolkit-reflection-submitted': 'Screens/Toolkit/Reflections/Detail',
  'flows-toolkit-parts-session-information': 'Screens/Toolkit/Reflections/Session info card',
  'flows-toolkit-parts-student-questions': 'Screens/Toolkit/Reflections/Student questions section',
  'flows-toolkit-parts-whole-session-questions': 'Screens/Toolkit/Reflections/Whole session section',
  'flows-toolkit-parts-form-feedback': 'Screens/Toolkit/Reflections/Form feedback section',
  'flows-toolkit-parts-roster-changes-you-sent': 'Screens/Toolkit/Reflections/Roster recap section',
  'flows-toolkit-parts-recording-upload': 'Screens/Toolkit/Reflections/Recording upload section',
  'flows-toolkit-parts-submitted-modal': 'Screens/Toolkit/Reflections/Submitted modal',
  'flows-toolkit-parts-ai-follow-up-question': 'Screens/Toolkit/Reflections/AI question block',
  'flows-toolkit-parts-ai-note-cleanup': 'Screens/Toolkit/Reflections/AI note cleanup',
  'flows-toolkit-no-show': 'Screens/Toolkit/Reflections/No-show',
  'flows-toolkit-no-show-form': 'Screens/Toolkit/Reflections/No-show',
  'flows-toolkit-no-show-sent': 'Screens/Toolkit/Reflections/No-show',
  'flows-toolkit-parts-no-show': 'Screens/Toolkit/Reflections/No-show modal',
  'flows-toolkit-report-what-happened': 'Screens/Toolkit/Reflections/Report what happened',
  'flows-toolkit-parts-report-what-happened': 'Screens/Toolkit/Reflections/Report card',
  'flows-toolkit-reflections': 'Screens/Toolkit/Reflections/Overview',
  'flows-toolkit-parts-reflections-table': 'Screens/Toolkit/Reflections/Reflections table',
  'flows-toolkit-parts-charts': 'Screens/Toolkit/Reflections/Reflection charts card',
  'flows-toolkit-parts-due-banner': 'Screens/Toolkit/Reflections/Reflection due card',
  'flows-toolkit-students': 'Screens/Toolkit/Students/Overview',
  'flows-toolkit-parts-students-list': 'Screens/Toolkit/Students/Students table',
  'flows-toolkit-feedback': 'Screens/Toolkit/Feedback/Overview',
  'flows-toolkit-parts-feedback-item': 'Screens/Toolkit/Feedback/Feedback item',
  'flows-toolkit-parts-feedback-streak': 'Screens/Toolkit/Feedback/Feedback streak',
  'flows-toolkit-overview': 'Flows/Overview',
  'flows-toolkit-key-flows': 'Flows/Overview',
};

const MOVED_LOGIN_APP_DOCS = {
  'flows-login-overview': 'Flows/Overview',
  'flows-login-key-flows': 'Flows/Overview',
  'flows-login-journey': 'Flows/Onboarding/Employment & Access/Log in',
  'flows-login-log-in': 'Screens/Login/Overview',
  'flows-login-before-you-start': 'Screens/Login/Before you start',
  'flows-login-try-a-demo': 'Screens/Login/Try a demo',
  'flows-login-parts-log-in-card': 'Screens/Login/Login card',
  'flows-login-parts-login-shell': 'Screens/Login/Login page',
  'flows-app-overview': 'Flows/Program Administration/No blueprint scenario/Move between areas of the app',
  'flows-app-key-flows': 'Flows/Program Administration/No blueprint scenario/Move between areas of the app',
  'flows-app-app-journey': 'Flows/Program Administration/No blueprint scenario/Move between areas of the app',
};

const MOVED_TRAINING_DOCS = {
  'flows-training-lessons': 'Screens/Training/Lessons/Overview',
  'flows-training-lesson': 'Screens/Training/Lessons/Detail',
  'flows-training-lessons-journey': 'Flows/Post-session/Continued learning/Take a lesson',
  'flows-training-onboarding': 'Screens/Training/Onboarding/Overview',
  'flows-training-parts-onboarding-steps': 'Screens/Training/Onboarding/Onboarding steps table',
  'flows-training-parts-certificate-and-completed-steps': 'Screens/Training/Onboarding/Certificate card',
  'flows-training-parts-lead-tutor-onboarding': 'Screens/Training/Onboarding/Onboarding module card (Lead tutor)',
  'flows-training-clips': 'Screens/Training/Clips/Overview',
  'flows-training-parts-clip-library': 'Screens/Training/Clips/Clip library section',
};

const MOVED_ADMIN_DOCS = {
  'flows-admin-overview': 'Flows/Overview',
  'flows-admin-parts-flags-table': 'Screens/Admin/Coaching/Flags table',
  'flows-admin-parts-approvals': 'Screens/Admin/Sessions/Approvals table',
};


const MOVED_SCREEN_SHELF = {
  'screens-login-shared-parts-login-page': 'Screens/Login/Login page',
  'screens-toolkit-reflection-student-questions-section': 'Screens/Toolkit/Reflections/Student questions section',
  'screens-toolkit-reflection-recording-upload-section': 'Screens/Toolkit/Reflections/Recording upload section',
  'screens-toolkit-session-view-roster-changes-section': 'Screens/Toolkit/Sessions/Roster changes section',
  'screens-toolkit-session-view-goal-check-in-section': 'Screens/Toolkit/Sessions/Goal check-in section',
  'screens-toolkit-reflection-form-feedback-section': 'Screens/Toolkit/Reflections/Form feedback section',
  'screens-toolkit-reflection-whole-session-section': 'Screens/Toolkit/Reflections/Whole session section',
  'screens-toolkit-report-what-happened-report-card': 'Screens/Toolkit/Reflections/Report card',
  'screens-toolkit-reflection-roster-recap-section': 'Screens/Toolkit/Reflections/Roster recap section',
  'screens-home-home-to-do-section-supervisor': 'Screens/Home/To do section (Supervisor)',
  'screens-toolkit-reflection-ai-question-block': 'Screens/Toolkit/Reflections/AI question block',
  'screens-toolkit-reflection-session-info-card': 'Screens/Toolkit/Reflections/Session info card',
  'screens-admin-tutor-record-attendance-strip': 'Screens/Admin/Tutors/Attendance strip',
  'screens-toolkit-reflection-ai-note-cleanup': 'Screens/Toolkit/Reflections/AI note cleanup',
  'screens-toolkit-reflection-submitted-modal': 'Screens/Toolkit/Reflections/Submitted modal',
  'screens-toolkit-session-view-checklist-row': 'Screens/Toolkit/Sessions/Checklist row',
  'screens-toolkit-session-view-student-modal': 'Screens/Toolkit/Sessions/Student modal',
  'screens-toolkit-session-view-student-table': 'Screens/Toolkit/Sessions/Student table',
  'screens-home-home-today-card-lead-tutor': 'Screens/Home/Today card (Lead tutor)',
  'screens-toolkit-no-show-no-show-modal': 'Screens/Toolkit/Reflections/No-show modal',
  'screens-toolkit-report-what-happened': 'Screens/Toolkit/Reflections/Report what happened',
  'screens-home-home-notice-message': 'Screens/Home/Notice message',
  'screens-home-home-students-card': 'Screens/Home/Students card',
  'screens-home-home-to-do-section': 'Screens/Home/To do section',
  'screens-login-log-in-login-card': 'Screens/Login/Login card',
  'screens-home-home-profile-menu': 'Screens/Home/Profile menu',
  'screens-home-home-inbox-panel': 'Screens/Home/Inbox panel',
  'screens-home-home-today-card': 'Screens/Home/Today card',
  'screens-toolkit-session-view': 'Screens/Toolkit/Sessions/Detail',
  'screens-toolkit-reflections': 'Screens/Toolkit/Reflections/Overview',
  'screens-training-onboarding': 'Screens/Training/Onboarding/Overview',
  'screens-admin-tutor-record': 'Screens/Admin/Tutors/Detail',
  'screens-toolkit-reflection': 'Screens/Toolkit/Reflections/Detail',
  'screens-toolkit-feedback': 'Screens/Toolkit/Feedback/Overview',
  'screens-toolkit-sessions': 'Screens/Toolkit/Sessions/Overview',
  'screens-toolkit-students': 'Screens/Toolkit/Students/Overview',
  'screens-training-lessons': 'Screens/Training/Lessons/Overview',
  'screens-toolkit-no-show': 'Screens/Toolkit/Reflections/No-show',
  'screens-training-lesson': 'Screens/Training/Lessons/Detail',
  'screens-admin-coaching': 'Screens/Admin/Coaching/Overview',
  'screens-admin-sessions': 'Screens/Admin/Sessions/Overview',
  'screens-training-clips': 'Screens/Training/Clips/Overview',
  'screens-admin-tutors': 'Screens/Admin/Tutors/Overview',
  'screens-login-log-in': 'Screens/Login/Overview',
  'screens-home-home': 'Screens/Home/Overview',
  'screens-training-overview': 'Screens/Overview',
};
/** Flow docs ids that moved when the Flows shelf grouped each phase by blueprint scenario: the title the Flow had, and the title it has. */
function flowShelfMoves() {
  const root = new URL('../design-system/src/flows/', import.meta.url).pathname;
  const moves = [];
  for (const phaseDir of fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    for (const file of fs.readdirSync(root + phaseDir.name).filter((f) => f.endsWith('.stories.jsx'))) {
      const src = fs.readFileSync(`${root}${phaseDir.name}/${file}`, 'utf8');
      const title = src.match(/export default \{[\s\S]*?title: (['"])((?:(?!\1).)+)\1/)?.[2];
      const segs = title?.split('/') ?? [];
      if (segs[0] === 'Flows' && segs.length === 4 && src.includes('FlowPage')) {
        moves.push({ oldTitle: `Flows/${segs[1]}/${segs[3]}`, newTitle: title });
      }
    }
  }
  return moves;
}

test('every Flow docs id from before the scenario folders redirects to the Flow page now in its scenario folder', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const redirectMap = new Map(rules.map((r) => [r.from, r.to]));
  // A Flow written after the move never had the shorter id, so it has no redirect. The count catches a lost one.
  const moves = flowShelfMoves().filter(({ oldTitle }) => redirectMap.has(storybookId(oldTitle, 'Docs').replace(/--docs$/, '')));
  assert.equal(moves.length, 87);
  for (const { oldTitle, newTitle } of moves) {
    const from = storybookId(oldTitle, 'Docs').replace(/--docs$/, '');
    assert.equal(redirectMap.get(from), storybookId(newTitle, 'Docs').replace(/--docs$/, ''), `redirect target for ${oldTitle}`);
  }
});

test('no Flow overview of a single phase has a page: the old per-phase overview ids are not live', () => {
  for (const phase of ['application', 'onboarding', 'pre-session', 'in-session', 'post-session', 'program-administration']) {
    assert.ok(!ids.has(`flows-${phase}-overview`), `flows-${phase}-overview is a live page`);
  }
});

const storyRules = [
  ...toml.matchAll(
    /from = "\/storybook\/"\n\s+query = \{ path = "\/story\/([a-z0-9-]+--[a-z0-9-]+)" \}\n\s+to = "\/storybook\/\?path=\/story\/([a-z0-9-]+--[a-z0-9-]+)"/g,
  ),
].map((m) => ({ from: m[1], to: m[2] }));

test('the renamed and folded docs ids each redirect to a live page', () => {
  const movedFlowIds = new Set(
    flowShelfMoves().flatMap(({ oldTitle, newTitle }) => [toId(oldTitle), toId(newTitle)]),
  );
  assert.equal(rules.length, 357);
  for (const r of rules) {
    if (movedFlowIds.has(r.from) && movedFlowIds.has(r.to)) continue;
    assert.ok(!ids.has(r.from), `${r.from} is a live page and should not redirect`);
    if (r.from in MERGED || r.from in MOVED_DEVELOP || r.from in FAMILIES || r.from in FLATTENED || r.from in RENAMED_COMPONENTS || r.from in MOVED_AI || r.from in MOVED_FLOW_PARTS || r.from in MOVED_PILOT_DOCS || r.from in MOVED_HOME_DOCS || r.from in MOVED_TOOLKIT_DOCS || r.from in MOVED_TRAINING_DOCS || r.from in MOVED_LOGIN_APP_DOCS || r.from in MOVED_ADMIN_DOCS || r.from in MOVED_SCREEN_SHELF || r.from in MOVED_CATEGORY) continue;
    assert.ok(ids.has(r.to), `${r.from} redirects to ${r.to}, which is not a page`);
  }
});

test('every component that moved category redirects to its new docs id, a live page', async () => {
  const { scanStorybookPages } = await import('./lib/storybook-pages.mjs');
  const live = new Set(scanStorybookPages(new URL('..', import.meta.url).pathname).map((p) => p.docsId?.split('--')[0]));
  for (const [from, to] of Object.entries(MOVED_CATEGORY)) {
    assert.equal(rules.find((r) => r.from === from)?.to, to, `${from} target`);
    assert.ok(live.has(to), `${to} is not a page`);
  }
});

test('every moved Develop id redirects to a page with that title', () => {
  const root = new URL('../design-system/src/storybook-docs/', import.meta.url);
  const sources = ['landing', 'tech-stack']
    .flatMap((dir) => fs.readdirSync(new URL(`${dir}/`, root)).filter((f) => f.endsWith('.mdx')).map((f) => fs.readFileSync(new URL(`${dir}/${f}`, root), 'utf8')))
    .join('\n');
  for (const [from, title] of Object.entries(MOVED_DEVELOP)) {
    assert.equal(rules.find((r) => r.from === from)?.to, toId(title), `${from} target`);
    assert.ok(sources.includes(`<Meta title="${title}"`), `no page is titled ${title}`);
  }
});

test('every moved AI UI id redirects to a page with that title', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const root = new URL('../design-system/src/storybook-docs/ai/', import.meta.url).pathname;
  const sources = fs
    .readdirSync(root, { recursive: true })
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => fs.readFileSync(root + f, 'utf8'))
    .join('\n');
  for (const [from, title] of Object.entries(MOVED_AI)) {
    const rule = rules.find((r) => r.from === from);
    assert.equal(rule?.to + '--docs', storybookId(title, 'Docs'), `${from} target`);
    assert.ok(sources.includes(`<Meta title="${title}"`), `no page is titled ${title}`);
  }
});

test('every pre-regroup Foundations id lands on its page in the new groups', () => {
  const to = Object.fromEntries(rules.map((r) => [r.from, r.to]));
  const expected = {
    'foundations-basics-overview': 'foundations-overview',
    'foundations-basics-tokens': 'foundations-tokens-library',
    'foundations-tokens': 'foundations-tokens-library',
    'foundations-basics-accessibility': 'foundations-accessibility',
    'foundations-motion-principles': 'foundations-expression-motion-principles',
    'foundations-motion-library': 'foundations-expression-motion-library',
    'foundations-sound-overview': 'foundations-expression-sound-when-to-play',
    'foundations-sound-settings-and-accessibility': 'foundations-expression-sound-when-to-play',
    'foundations-color': 'foundations-visual-color',
    'foundations-visual-elevation': 'foundations-visual-elevation-usage',
  };
  for (const [from, target] of Object.entries(expected)) {
    assert.equal(to[from], target, `${from} should redirect to ${target}`);
    assert.ok(ids.has(target), `${target} is not a page`);
  }
});

test('a folded page lands on its parent section, a renamed page on the page', () => {
  const mergedTargets = new Set(Object.values(MERGED));
  const folded = rules.filter((r) => r.anchor && !mergedTargets.has(r.to + r.anchor));
  assert.deepEqual(folded.map((r) => r.from).sort(), [
    'components-layout-and-structure-page-header',
    'components-messaging-dialog',
    'components-overlays-and-layering-popup',
    'components-text-and-data-display-dynamic-table',
    'components-text-and-data-display-static-table',
    'components-text-and-data-display-tree-table',
    'templates-modal-backdrop',
    'templates-page-heading-outline',
    'templates-templates-and-patterns',
  ]);
});

test('the id rules sit before the catch-all /storybook/* rule', () => {
  assert.ok(toml.lastIndexOf('query = { path') < toml.indexOf('from = "/storybook/*"'));
});

test('the retired Get started > Content design id lands on Voice and tone', () => {
  const rule = rules.find((r) => r.from === 'get-started-content-design');
  assert.equal(rule?.to, 'foundations-brand-content-voice-and-tone');
  assert.ok(ids.has('foundations-brand-content-voice-and-tone'));
});

test('a component family parent redirects to its Name/Name page, whose story is titled that way', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const root = new URL('../design-system/src/', import.meta.url).pathname;
  const sources = fs
    .readdirSync(root, { recursive: true })
    .filter((f) => f.endsWith('.stories.jsx'))
    .map((f) => fs.readFileSync(root + f, 'utf8'))
    .join('\n');
  for (const [from, title] of Object.entries({ ...FAMILIES, ...FLATTENED, ...RENAMED_COMPONENTS })) {
    const rule = rules.find((r) => r.from === from);
    assert.equal(rule?.to + '--docs', storybookId(title, 'Docs'), `${from} target`);
    assert.ok(sources.includes(`title: '${title}',`), `no story is titled ${title}`);
  }
});

test('every retired tag story id redirects to the matching CompetencyTag story id', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const storyFile = new URL('../design-system/src/components/tags/CompetencyTag/CompetencyTag.stories.jsx', import.meta.url);
  const src = fs.readFileSync(storyFile, 'utf8');
  const storyExports = [...src.matchAll(/^export const ([A-Z][A-Za-z0-9]*)\s*=/gm)].map((m) =>
    m[1].replace(/([a-z0-9])([A-Z])/g, '$1 $2'),
  );
  assert.ok(storyExports.length > 0, 'expected CompetencyTag story exports');
  const targets = new Set(storyExports.map((name) => storybookId('Components/Tags/Tag/Competency tag', name)));
  const smartTagRules = storyRules.filter((r) => r.from.startsWith('components-labels-tag-smart-tag--'));
  assert.ok(smartTagRules.length > 0, 'expected retired tag story redirects');
  for (const rule of smartTagRules) {
    assert.ok(targets.has(rule.to), `redirect target ${rule.to} is not a live CompetencyTag story`);
    assert.equal(rule.from, rule.to.replace('components-tags-tag-competency-tag--', 'components-labels-tag-smart-tag--'), `unexpected redirect source ${rule.from}`);
  }
});

test('every retired Modal component story id redirects to a live Dialog or Modal story id', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const exportIds = (relPath, title) => {
    const src = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
    const names = [...src.matchAll(/^export const ([A-Z][A-Za-z0-9]*)\b[^\n]*\n(?:[A-Za-z0-9_]+\.storyName = '([^']+)';)?/gm)]
      .map((m) => m[2] || m[1].replace(/([a-z0-9])([A-Z])/g, '$1 $2'));
    return names.map((name) => storybookId(title, name));
  };
  const targets = new Set([
    ...exportIds('../design-system/src/components/messaging/Dialog/Dialog.stories.jsx', 'Components/Containers/Modal/Dialog'),
    ...exportIds('../design-system/src/components/containers/Modal/Modal.stories.jsx', 'Components/Containers/Modal'),
  ]);
  const modalRules = storyRules.filter((r) => r.from.startsWith('components-messaging-modal--'));
  assert.equal(modalRules.length, 26);
  for (const rule of modalRules) {
    assert.ok(targets.has(rule.to), `redirect target ${rule.to} is not a live Dialog or Modal story`);
  }
});


test('every retired table-pattern story id redirects to a live Table template or Table shell story id', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const exportIds = (relPath, title) => {
    const src = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
    return [...src.matchAll(/^export const ([A-Z][A-Za-z0-9]*)\b/gm)]
      .map((m) => storybookId(title, m[1].replace(/([a-z0-9])([A-Z])/g, '$1 $2')));
  };
  const targets = new Set([
    ...exportIds('../design-system/src/components/text-and-data-display/Table/Table.stories.jsx', 'Components/Text and data display/Table'),
    ...exportIds('../design-system/src/components/text-and-data-display/Table/TableShell.stories.jsx', 'Components/Text and data display/Table/Table shell'),
  ]);
  const tableRules = storyRules.filter((r) => r.from.startsWith('templates-table--'));
  assert.equal(tableRules.length, 13);
  for (const rule of tableRules) {
    assert.ok(targets.has(rule.to), `redirect target ${rule.to} is not a live story id`);
  }
});

test('historical Modal Backdrop bookmarks land on the Blanket section', () => {
  assert.deepEqual(rules.find((r) => r.from === 'templates-modal-backdrop'), {
    from: 'templates-modal-backdrop', to: 'components-containers-modal', anchor: '#blanket',
  });
});

test('every Templates docs id lands on its Components › Containers page', () => {
  const target = (page) => (page === 'table' ? 'components-text-and-data-display-table' : `components-containers-${page}`);
  for (const page of ['overview', 'frame', 'page', 'section', 'card', 'table', 'modal', 'panel', 'popup']) {
    assert.equal(rules.find((r) => r.from === `templates-${page}`)?.to, target(page), `templates-${page} target`);
    assert.ok(ids.has(target(page)), `${target(page)} is not a page`);
  }
});

test('the retired Form template id lands on the Forms pattern', () => {
  assert.deepEqual(rules.find((r) => r.from === 'templates-form'), {
    from: 'templates-form', to: 'patterns-forms', anchor: undefined,
  });
  assert.ok(ids.has('patterns-forms'));
  assert.ok(!ids.has('templates-form'));
});

// The story ids Toolkit Sessions had before it moved to the three shelves. A retired id never changes, so the
// list is written out: reading it from another branch would tie the test to that branch.
const RETIRED_SESSIONS_STORIES = [
  'flows-toolkit-sessions--open-to-you-schedule',
  'flows-toolkit-sessions--nothing-open',
  'flows-toolkit-sessions--earlier',
  'flows-toolkit-sessions--taken',
  'flows-toolkit-sessions--taken-by-someone-else',
  'flows-toolkit-sessions--sign-up-one-step',
  'flows-toolkit-sessions--slot-filled-while-deciding',
  'flows-toolkit-sessions--signed-up',
  'flows-toolkit-sessions--call-off-menu',
  'flows-toolkit-sessions--call-off-form',
  'flows-toolkit-sessions--call-off-late',
  'flows-toolkit-sessions--call-off-sent',
  'flows-toolkit-sessions--call-off-withdraw',
  'flows-toolkit-sessions--call-off-excused',
  'flows-toolkit-sessions--schedule-calendar',
  'flows-toolkit-sessions--schedule-calendar-next-week',
  'flows-toolkit-sessions--schedule-calendar-sign-ups',
  'flows-toolkit-sessions--schedule-calendar-busy',
  'flows-toolkit-sessions--schedule-calendar-max',
];

const RETIRED_SESSIONS_PARTS = [
  {
    oldTitle: 'Flows/Toolkit/Parts/Sessions list',
    newTitle: 'Screens/Toolkit/Sessions/Sessions table',
    stories: [
      'flows-toolkit-parts-sessions-list--part-page-story',
      'flows-toolkit-parts-sessions-list--open-to-you',
      'flows-toolkit-parts-sessions-list--schedule-mine',
      'flows-toolkit-parts-sessions-list--schedule-all-sessions',
      'flows-toolkit-parts-sessions-list--schedule-calendar',
      'flows-toolkit-parts-sessions-list--nothing-open',
      'flows-toolkit-parts-sessions-list--earlier-reflected',
      'flows-toolkit-parts-sessions-list--earlier-owed',
      'flows-toolkit-parts-sessions-list--earlier-upload-stopped',
    ],
  },
  {
    oldTitle: 'Flows/Toolkit/Parts/Sign up',
    newTitle: 'Screens/Toolkit/Sessions/Sign-up modal',
    stories: [
      'flows-toolkit-parts-sign-up--part-page-story',
      'flows-toolkit-parts-sign-up--sign-up-one-step',
      'flows-toolkit-parts-sign-up--slot-filled',
    ],
  },
  {
    oldTitle: 'Flows/Toolkit/Parts/Take a fill-in',
    newTitle: 'Screens/Toolkit/Sessions/Fill-in flag',
    stories: [
      'flows-toolkit-parts-take-a-fill-in--part-page-story',
      'flows-toolkit-parts-take-a-fill-in--taken',
      'flows-toolkit-parts-take-a-fill-in--taken-by-someone-else',
      'flows-toolkit-parts-take-a-fill-in--signed-up',
    ],
  },
  {
    oldTitle: 'Flows/Toolkit/Parts/Call off',
    newTitle: 'Screens/Toolkit/Sessions/Call-off modal',
    stories: [
      'flows-toolkit-parts-call-off--part-page-story',
      'flows-toolkit-parts-call-off--call-off-form',
      'flows-toolkit-parts-call-off--late-call-off',
      'flows-toolkit-parts-call-off--row-menu',
      'flows-toolkit-parts-call-off--row-menu-after-sending',
      'flows-toolkit-parts-call-off--sent',
      'flows-toolkit-parts-call-off--sent-late',
      'flows-toolkit-parts-call-off--status-in-the-row',
      'flows-toolkit-parts-call-off--unexcused-row-status',
    ],
  },
];

test('every retired Toolkit Sessions story and Part id redirects to its Screen or Part docs entry', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');

  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:story|docs)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/(?:story|docs)\/[^"#]+)(#[^"]+)?"/g,
    )].map((m) => [m[1], m[2]]),
  );

  // An id that never existed gets no rule.
  assert.ok(!redirectMap.has('/story/flows-toolkit-sessions--sessions'));
  assert.ok(!redirectMap.has('/docs/flows-toolkit-sessions--sessions'));

  const screenDocs = `/docs/${storybookId('Screens/Toolkit/Sessions/Overview', 'Docs')}`;
  for (const id of RETIRED_SESSIONS_STORIES) {
    assert.equal(redirectMap.get(`/story/${id}`), screenDocs, `redirect target for /story/${id}`);
  }

  for (const { oldTitle, newTitle, stories } of RETIRED_SESSIONS_PARTS) {
    const partDocs = `/docs/${storybookId(newTitle, 'Docs')}`;
    const oldDocs = `/docs/${storybookId(oldTitle, 'Docs')}`;
    assert.equal(redirectMap.get(oldDocs), partDocs, `redirect target for ${oldDocs}`);
    for (const id of stories) {
      assert.equal(redirectMap.get(`/story/${id}`), partDocs, `redirect target for /story/${id}`);
    }
  }
});

test('every retired pilot 1 docs id redirects to its new Flow or Screen docs entry', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:story|docs)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/(?:story|docs)\/[^"#]+)(#[^"]+)?"/g,
    )].map((m) => [m[1], m[2]]),
  );

  for (const [oldId, newTitle] of Object.entries(MOVED_PILOT_DOCS)) {
    const target = `/docs/${storybookId(newTitle, 'Docs')}`;
    assert.equal(redirectMap.get(`/docs/${oldId}--docs`), target, `redirect target for /docs/${oldId}--docs`);
  }
});

/** Story ids retired in pilot 2, by the docs page each now opens. */
const RETIRED_PILOT_2_STORIES = {
  'screens-toolkit-sessions-calendar-sync-modal--docs': [
    'flows-toolkit-parts-sessions-calendar-sync--part-page-story',
    'flows-toolkit-parts-sessions-calendar-sync--default',
    'flows-toolkit-parts-sessions-calendar-sync--link-copied',
    'flows-toolkit-parts-sessions-calendar-sync--clipboard-blocked',
    'flows-toolkit-parts-sessions-calendar-sync--apple-did-not-open',
    'flows-toolkit-parts-sessions-calendar-sync--apple-did-not-open-clipboard-blocked',
    'flows-toolkit-parts-sessions-calendar-sync--test-focus-tooltips-and-close',
    'flows-toolkit-parts-sessions-calendar-sync--test-copy-link',
    'flows-toolkit-parts-sessions-calendar-sync--test-copy-link-refused',
    'flows-toolkit-parts-sessions-calendar-sync--test-apple-opens',
    'flows-toolkit-parts-sessions-calendar-sync--test-apple-does-not-open',
    'flows-toolkit-parts-sessions-calendar-sync--test-modal-fit-at-1280',
    'flows-toolkit-parts-sessions-calendar-sync--test-modal-fit-at-1024',
  ],
  'screens-toolkit-sessions-call-off-modal--docs': [
    'flows-toolkit-parts-sessions-call-off--part-page-story',
    'flows-toolkit-parts-sessions-call-off--call-off-form',
    'flows-toolkit-parts-sessions-call-off--late-call-off',
    'flows-toolkit-parts-sessions-call-off--row-menu',
    'flows-toolkit-parts-sessions-call-off--row-menu-after-sending',
    'flows-toolkit-parts-sessions-call-off--sent',
    'flows-toolkit-parts-sessions-call-off--sent-late',
    'flows-toolkit-parts-sessions-call-off--status-in-the-row',
    'flows-toolkit-parts-sessions-call-off--unexcused-row-status',
  ],
  'flows-pre-session-call-off-request-call-off-a-session--docs': [
    'flows-toolkit-flows-call-off-or-ask-for-a-swap--call-off-or-ask-for-a-swap',
  ],
  'flows-pre-session-fill-in-request-pick-up-a-fill-in--docs': [
    'flows-toolkit-flows-pick-up-a-fill-in-or-sign-up--pick-up-a-fill-in-or-sign-up',
  ],
  'screens-toolkit-sessions-overview--docs': [
    'flows-toolkit-screens-sessions-states--open-to-you-schedule',
    'flows-toolkit-screens-sessions-states--nothing-open',
    'flows-toolkit-screens-sessions-states--earlier',
    'flows-toolkit-screens-sessions-states--taken',
    'flows-toolkit-screens-sessions-states--taken-by-someone-else',
    'flows-toolkit-screens-sessions-states--sign-up-one-step',
    'flows-toolkit-screens-sessions-states--slot-filled-while-deciding',
    'flows-toolkit-screens-sessions-states--signed-up',
    'flows-toolkit-screens-sessions-states--view-in-schedule',
    'flows-toolkit-screens-sessions-states--see-other-slots',
    'flows-toolkit-screens-sessions-states--take-then-undo',
    'flows-toolkit-screens-sessions-states--switch-to-all-sessions',
    'flows-toolkit-screens-sessions-states--page-open-to-you',
    'flows-toolkit-screens-sessions-states--row-actions',
    'flows-toolkit-screens-sessions-states--change-range',
    'flows-toolkit-screens-sessions-states--search-schedule',
    'flows-toolkit-screens-sessions-states--earlier-band',
    'flows-toolkit-screens-sessions-states--earlier-actions',
    'flows-toolkit-screens-sessions-states--call-off-menu',
    'flows-toolkit-screens-sessions-states--call-off-form',
    'flows-toolkit-screens-sessions-states--call-off-late',
    'flows-toolkit-screens-sessions-states--call-off-sent',
    'flows-toolkit-screens-sessions-states--call-off-withdraw',
    'flows-toolkit-screens-sessions-states--call-off-excused',
    'flows-toolkit-screens-sessions-states--call-off-then-withdraw',
    'flows-toolkit-screens-sessions-states--test-tables-fit-at-1280',
    'flows-toolkit-screens-sessions-states--test-tables-fit-at-1024',
    'flows-toolkit-screens-sessions-states--test-earlier-tables-fit-at-1280',
    'flows-toolkit-screens-sessions-states--test-nov-13-tables-fit-at-1280',
    'flows-toolkit-screens-sessions-states--test-busy-week-tables-fit-at-1280',
    'flows-toolkit-screens-sessions-states--test-call-off-fits-at-1280',
    'flows-toolkit-screens-sessions-states--schedule-calendar',
    'flows-toolkit-screens-sessions-states--schedule-calendar-next-week',
    'flows-toolkit-screens-sessions-states--schedule-calendar-sign-ups',
    'flows-toolkit-screens-sessions-states--schedule-calendar-busy',
    'flows-toolkit-screens-sessions-states--schedule-calendar-max',
    'flows-toolkit-screens-sessions-states--calendar-walk',
    'flows-toolkit-screens-sessions-states--test-block-titles-fit',
    'flows-toolkit-screens-sessions-states--calendar-sync-open',
    'flows-toolkit-screens-sessions-states--test-calendar-sync-closes',
    'flows-toolkit-screens-sessions--sessions',
  ],
  'screens-toolkit-sessions-sessions-table--docs': [
    'flows-toolkit-parts-sessions-sessions-list--part-page-story',
    'flows-toolkit-parts-sessions-sessions-list--open-to-you',
    'flows-toolkit-parts-sessions-sessions-list--schedule-mine',
    'flows-toolkit-parts-sessions-sessions-list--schedule-all-sessions',
    'flows-toolkit-parts-sessions-sessions-list--schedule-calendar',
    'flows-toolkit-parts-sessions-sessions-list--nothing-open',
    'flows-toolkit-parts-sessions-sessions-list--earlier-reflected',
    'flows-toolkit-parts-sessions-sessions-list--earlier-owed',
    'flows-toolkit-parts-sessions-sessions-list--earlier-upload-stopped',
  ],
  'screens-toolkit-sessions-sign-up-modal--docs': [
    'flows-toolkit-parts-sessions-sign-up--part-page-story',
    'flows-toolkit-parts-sessions-sign-up--sign-up-one-step',
    'flows-toolkit-parts-sessions-sign-up--slot-filled',
  ],
  'screens-toolkit-sessions-fill-in-flag--docs': [
    'flows-toolkit-parts-sessions-take-a-fill-in--part-page-story',
    'flows-toolkit-parts-sessions-take-a-fill-in--taken',
    'flows-toolkit-parts-sessions-take-a-fill-in--taken-by-someone-else',
    'flows-toolkit-parts-sessions-take-a-fill-in--signed-up',
  ],
};

test('every retired pilot 2 story id opens the docs page that now holds it', () => {
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/story\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/docs\/[^"#]+)"/g,
    )].map((m) => [m[1], m[2]]),
  );
  for (const [docs, ids] of Object.entries(RETIRED_PILOT_2_STORIES)) {
    for (const id of ids) assert.equal(redirectMap.get(`/story/${id}`), `/docs/${docs}`, `redirect target for /story/${id}`);
  }
});

/** Ids retired when Home moved to the three shelves, by the docs page each now opens: the Tutor and Supervisor state stories, Key flows, and the flat Parts list. */
const RETIRED_HOME = {
  'screens-home-overview--docs': {
    stories: [
      'flows-home-tutor--tutor',
      'flows-home-tutor--tutor-loading',
      'flows-home-tutor--tutor-error',
      'flows-home-tutor--test-try-again-loads-card',
      'flows-home-tutor--test-write-reflection-climb-back',
      'flows-home-tutor--test-start-lesson-climb-back',
      'flows-home-tutor--new-tutor',
      'flows-home-tutor--onboarded',
      'flows-home-tutor--waiting',
      'flows-home-tutor--test-locked-toolkit-row',
      'flows-home-tutor--lead',
      'flows-home-tutor--lead-error',
      'flows-home-tutor--tutor-inbox',
      'flows-home-tutor--certificate-earned',
      'flows-home-tutor--lead-inbox',
      'flows-home-tutor--tutor-menu',
      'flows-home-tutor--lead-menu',
      'flows-home-supervisor--supervisor',
      'flows-home-supervisor--supervisor-filter',
      'flows-home-supervisor--supervisor-loading',
      'flows-home-supervisor--supervisor-error',
      'flows-home-supervisor--test-kind-filter-narrows-and-counts',
      'flows-home-supervisor--supervisor-inbox',
      'flows-home-supervisor--supervisor-menu',
    ],
  },
  'flows-overview--docs': {
    docs: [
      'flows-home-overview--docs',
      'flows-home-key-flows--docs',
    ],
    stories: [
      'flows-home-overview--overview',
      'flows-home-key-flows--key-flows-page',
    ],
  },
  'screens-home-inbox-panel--docs': {
    docs: [
      'flows-home-parts-inbox--docs',
    ],
    stories: [
      'flows-home-parts-inbox--part-page-story',
      'flows-home-parts-inbox--lead-tutor',
      'flows-home-parts-inbox--supervisor',
      'flows-home-parts-inbox--tutor',
      'flows-home-parts-inbox--all-tab',
      'flows-home-parts-inbox--empty-unread',
    ],
  },
  'screens-home-notice-message--docs': {
    docs: [
      'flows-home-parts-notice--docs',
    ],
    stories: [
      'flows-home-parts-notice--part-page-story',
      'flows-home-parts-notice--fill-in-open',
      'flows-home-parts-notice--fill-in-taken',
      'flows-home-parts-notice--fill-ins-this-week',
      'flows-home-parts-notice--feedback-ready',
      'flows-home-parts-notice--new-clip',
      'flows-home-parts-notice--after-cancellation',
    ],
  },
  'screens-home-profile-menu--docs': {
    docs: [
      'flows-home-parts-profile-menu--docs',
    ],
    stories: [
      'flows-home-parts-profile-menu--part-page-story',
      'flows-home-parts-profile-menu--lead-tutor',
      'flows-home-parts-profile-menu--supervisor',
      'flows-home-parts-profile-menu--tutor',
    ],
  },
  'screens-home-to-do-section--docs': {
    docs: [
      'flows-home-parts-to-do--docs',
    ],
    stories: [
      'flows-home-parts-to-do--part-page-story',
      'flows-home-parts-to-do--default',
      'flows-home-parts-to-do--to-do-view',
      'flows-home-parts-to-do--done-view',
      'flows-home-parts-to-do--reflections-owed',
      'flows-home-parts-to-do--busiest',
      'flows-home-parts-to-do--all-caught-up',
      'flows-home-parts-to-do--certificate-earned',
    ],
  },
  'screens-home-to-do-section-supervisor--docs': {
    docs: [
      'flows-home-parts-supervisor-to-do--docs',
    ],
    stories: [
      'flows-home-parts-supervisor-to-do--part-page-story',
      'flows-home-parts-supervisor-to-do--default',
      'flows-home-parts-supervisor-to-do--kind-coaching',
      'flows-home-parts-supervisor-to-do--call-offs-failed',
      'flows-home-parts-supervisor-to-do--kind-menu-open',
      'flows-home-parts-supervisor-to-do--quiet-day',
      'flows-home-parts-supervisor-to-do--busiest',
    ],
  },
  'screens-home-today-card--docs': {
    docs: [
      'flows-home-parts-today-card--docs',
    ],
    stories: [
      'flows-home-parts-today-card--part-page-story',
      'flows-home-parts-today-card--before-the-session',
      'flows-home-parts-today-card--starts-soon',
      'flows-home-parts-today-card--starting-now',
      'flows-home-parts-today-card--live',
      'flows-home-parts-today-card--ending-soon',
      'flows-home-parts-today-card--ended',
      'flows-home-parts-today-card--two-sessions-today',
      'flows-home-parts-today-card--free-day',
      'flows-home-parts-today-card--today-canceled',
      'flows-home-parts-today-card--semester-over',
      'flows-home-parts-today-card--loading',
      'flows-home-parts-today-card--sessions-didnt-load',
    ],
  },
  'screens-home-today-card-lead-tutor--docs': {
    docs: [
      'flows-home-parts-today-card-lead-tutor--docs',
    ],
    stories: [
      'flows-home-parts-today-card-lead-tutor--part-page-story',
      'flows-home-parts-today-card-lead-tutor--lead-join-opens',
      'flows-home-parts-today-card-lead-tutor--lead-live',
      'flows-home-parts-today-card-lead-tutor--lead-done-earlier-today',
      'flows-home-parts-today-card-lead-tutor--lead-no-session-today',
      'flows-home-parts-today-card-lead-tutor--lead-before-the-session',
    ],
  },
  'screens-home-students-card--docs': {
    docs: [
      'flows-home-parts-students-card--docs',
    ],
    stories: [
      'flows-home-parts-students-card--part-page-story',
      'flows-home-parts-students-card--default',
      'flows-home-parts-students-card--during-the-session',
      'flows-home-parts-students-card--no-student-history',
    ],
  },
};

test('every retired Home id opens the docs page that now holds it, and that page is a live title', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:story|docs)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/docs\/[^"#]+)"/g,
    )].map((m) => [m[1], m[2]]),
  );

  // Every docs page a Home id lands on is the docs entry of a title some stories file carries.
  const live = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else if (/\.(stories\.jsx|mdx)$/.test(entry.name)) {
        const src = fs.readFileSync(full, 'utf8');
        const title = src.match(/export default\s*\{\s*title:\s*['"]([^'"]+)['"]/)?.[1] ?? src.match(/<Meta\b[^>]*?\btitle=['"]([^'"]+)['"]/)?.[1];
        if (title) live.add(storybookId(title, 'Docs'));
      }
    }
  };
  walk(new URL('../design-system/src', import.meta.url).pathname);

  let rules = 0;
  for (const [docs, { docs: docsIds = [], stories = [] }] of Object.entries(RETIRED_HOME)) {
    assert.ok(live.has(docs), `${docs} is the docs entry of a live title`);
    for (const id of docsIds) {
      assert.equal(redirectMap.get(`/docs/${id}`), `/docs/${docs}`, `redirect target for /docs/${id}`);
      rules += 1;
    }
    for (const id of stories) {
      assert.equal(redirectMap.get(`/story/${id}`), `/docs/${docs}`, `redirect target for /story/${id}`);
      rules += 1;
    }
  }
  assert.equal(rules, 91);
});

test('netlify.toml keeps one from and one to per redirect and the Storybook catch-all after every Storybook id rule', () => {
  const tables = toml.split('[[redirects]]').slice(1);
  for (const table of tables) {
    const keys = table.split('\n').filter((l) => /^\s+(from|to) = /.test(l)).map((l) => l.trim().split(' ')[0]);
    assert.deepEqual(keys, ['from', 'to'], `one from and one to in: ${table.slice(0, 120)}`);
  }
  const catchAll = toml.indexOf('from = "/storybook/*"');
  const lastIdRule = toml.lastIndexOf('from = "/storybook/"\n  query');
  assert.ok(catchAll > lastIdRule, 'the catch-all comes after every Storybook id rule');
});

test('every Screen shelf id that moved redirects to the docs entry of its new title', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const titles = new Set();
  const walkTitles = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walkTitles(full);
      else if (/\.(stories\.jsx|mdx)$/.test(entry.name)) {
        const src = fs.readFileSync(full, 'utf8');
        const title = src.match(/export default\s*\{[\s\S]*?\btitle:\s*['"]([^'"]+)['"]/)?.[1] ?? src.match(/<Meta\b[^>]*?\btitle=['"]([^'"]+)['"]/)?.[1];
        if (title) titles.add(title);
      }
    }
  };
  walkTitles(new URL('../design-system/src/screens/', import.meta.url).pathname);
  for (const [oldId, newTitle] of Object.entries(MOVED_SCREEN_SHELF)) {
    const rule = toml.match(new RegExp(`query = \\{ path = "/docs/${oldId}--docs" \\}\\n\\s+to = "/storybook/\\?path=/docs/([a-z0-9-]+--docs)"`));
    assert.equal(rule?.[1], storybookId(newTitle, 'Docs'), `redirect target for /docs/${oldId}--docs`);
    assert.ok(titles.has(newTitle), `${newTitle} is a live Screen title`);
  }
});

test('every moved Home docs id redirects to the docs entry of its new title', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  for (const [oldId, newTitle] of Object.entries(MOVED_HOME_DOCS)) {
    const rule = toml.match(new RegExp(`query = \\{ path = "/docs/${oldId}--docs" \\}\\n\\s+to = "/storybook/\\?path=/docs/([a-z0-9-]+--docs)"`));
    assert.equal(rule?.[1], storybookId(newTitle, 'Docs'), `redirect target for /docs/${oldId}--docs`);
  }
});

test('every moved Toolkit docs id redirects to its new Screen or Part docs entry', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:story|docs)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/(?:story|docs)\/[^"#]+)(#[^"]+)?"/g,
    )].map((m) => [m[1], m[2]]),
  );

  for (const [oldId, newTitle] of Object.entries(MOVED_TOOLKIT_DOCS)) {
    const target = `/docs/${storybookId(newTitle, 'Docs')}`;
    assert.equal(redirectMap.get(`/docs/${oldId}--docs`), target, `redirect target for /docs/${oldId}--docs`);
  }
});

/** Story ids retired when Toolkit Screens moved off Flows/Toolkit, by the docs page each now opens. */
const RETIRED_TOOLKIT_MOVE_STORIES = {
  'screens-toolkit-feedback-overview--docs': [
    'flows-toolkit-feedback--current',
    'flows-toolkit-feedback--earlier',
    'flows-toolkit-feedback--new-tutor',
  ],
  'screens-toolkit-feedback-feedback-item--docs': [
    'flows-toolkit-parts-feedback-item--part-page-story',
  ],
  'screens-toolkit-feedback-feedback-streak--docs': [
    'flows-toolkit-parts-feedback-streak--on-a-streak',
  ],
  'screens-toolkit-students-overview--docs': [
    'flows-toolkit-students--students-list',
    'flows-toolkit-students--no-match',
  ],
  'screens-toolkit-students-students-table--docs': [
    'flows-toolkit-parts-students-list--part-page-story',
    'flows-toolkit-parts-students-list--all-students',
  ],
  'screens-toolkit-sessions-detail--docs': [
    'flows-toolkit-session-view--get-ready',
    'flows-toolkit-session-view--work-with-students',
  ],
  'screens-toolkit-sessions-student-table--docs': [
    'flows-toolkit-parts-student-rows--part-page-story',
  ],
  'screens-toolkit-sessions-student-modal--docs': [
    'flows-toolkit-parts-student-pop-up--part-page-story',
  ],
  'screens-toolkit-sessions-goal-check-in-section--docs': [
    'flows-toolkit-parts-goal-check-in--part-page-story',
  ],
  'screens-toolkit-reflections-detail--docs': [
    'flows-toolkit-reflection--whole-flow',
    'flows-toolkit-reflection-session-information--default',
    'flows-toolkit-reflection-students--tidy',
    'flows-toolkit-reflection-wrap-up--default',
    'flows-toolkit-reflection-submitted--default',
  ],
  'screens-toolkit-reflections-session-info-card--docs': [
    'flows-toolkit-parts-session-information--part-page-story',
  ],
  'screens-toolkit-reflections-submitted-modal--docs': [
    'flows-toolkit-parts-submitted-modal--part-page-story',
  ],
  'screens-toolkit-reflections-no-show--docs': [
    'flows-toolkit-no-show--whole-flow',
    'flows-toolkit-no-show-form--default',
    'flows-toolkit-no-show-sent--default',
  ],
  'screens-toolkit-reflections-no-show-modal--docs': [
    'flows-toolkit-parts-no-show--part-page-story',
  ],
  'screens-toolkit-reflections-report-what-happened--docs': [
    'flows-toolkit-report-what-happened--whole-flow',
  ],
  'screens-toolkit-reflections-report-card--docs': [
    'flows-toolkit-parts-report-what-happened--part-page-story',
  ],
  'screens-toolkit-reflections-overview--docs': [
    'flows-toolkit-reflections--owed',
    'flows-toolkit-reflections--caught-up-to-write',
  ],
  'screens-toolkit-reflections-reflection-charts-card--docs': [
    'flows-toolkit-parts-charts--part-page-story',
  ],
  'screens-toolkit-reflections-reflection-due-card--docs': [
    'flows-toolkit-parts-due-banner--part-page-story',
  ],
  'flows-overview--docs': [
    'flows-toolkit-overview--overview',
    'flows-toolkit-key-flows--key-flows-page',
  ],
};

test('every retired Toolkit move story id opens the docs page that now holds it', () => {
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/story\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/docs\/[^"#]+)"/g,
    )].map((m) => [m[1], m[2]]),
  );
  for (const [docs, ids] of Object.entries(RETIRED_TOOLKIT_MOVE_STORIES)) {
    for (const id of ids) {
      assert.equal(redirectMap.get(`/story/${id}`), `/docs/${docs}`, `redirect target for /story/${id}`);
    }
  }
});

test('the Submitted modal Part page name change keeps a story-level redirect', () => {
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/story\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/(?:story|docs)\/[^"#]+)"/g,
    )].map((m) => [m[1], m[2]]),
  );
  assert.equal(
    redirectMap.get('/story/screens-toolkit-reflection-submitted-modal--part-page'),
    '/docs/screens-toolkit-reflections-submitted-modal--docs',
  );
});

test('every retired Login and App docs and story id redirects to its new shelf page', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:story|docs)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/(?:story|docs)\/[^"#]+)(#[^"]+)?"/g,
    )].map((m) => [m[1], m[2]]),
  );

  for (const [oldId, newTitle] of Object.entries(MOVED_LOGIN_APP_DOCS)) {
    const target = `/docs/${storybookId(newTitle, 'Docs')}`;
    assert.equal(redirectMap.get(`/docs/${oldId}--docs`), target, `redirect target for /docs/${oldId}--docs`);
  }

  const loginAppStories = {
    'flows-overview--docs': [
      'flows-login-overview--overview',
      'flows-login-key-flows--key-flows-page',
    ],
    'flows-onboarding-employment-access-log-in--docs': [
      'flows-login-journey--whole-flow',
      'flows-login-journey--test-logging-back-in-when-already-accepted',
      'flows-login-journey--test-clever-for-school-admin',
    ],
    'flows-onboarding-employment-access-accept-the-tutor-agreements--docs': ['flows-login-journey--test-first-login'],
    'flows-onboarding-employment-access-log-back-in-after-a-timeout--docs': ['flows-login-journey--test-logging-back-in-when-not-accepted'],
    'flows-onboarding-no-blueprint-scenario-try-a-demo--docs': [
      'flows-login-journey--test-demo-as-supervisor',
      'flows-login-journey--test-demo-then-back',
    ],
    'flows-onboarding-employment-access-try-again-after-a-failed-log-in--docs': ['flows-login-journey--test-login-failed'],
    'flows-onboarding-employment-access-ask-for-access-when-i-have-no-invitation--docs': ['flows-login-journey--test-no-invitation'],
    'flows-onboarding-employment-access-try-again-when-my-agreement-did-not-save--docs': ['flows-login-journey--test-agreement-save-rejected'],
    'screens-login-overview--docs': [
      'flows-login-log-in--login',
      'flows-login-log-in--no-invitation',
      'flows-login-log-in--logged-out',
      'flows-login-log-in--session-ended',
      'flows-login-log-in--login-failed',
      'flows-login-log-in--google-pending',
      'flows-login-log-in--clever-pending',
    ],
    'screens-login-before-you-start--docs': [
      'flows-login-before-you-start--before-you-start',
      'flows-login-before-you-start--required-box-missing',
      'flows-login-before-you-start--saving',
      'flows-login-before-you-start--did-not-save',
    ],
    'screens-login-try-a-demo--docs': [
      'flows-login-try-a-demo--demo',
      'flows-login-try-a-demo--nothing-picked',
    ],
    'screens-login-login-card--docs': [
      'flows-login-parts-log-in-card--part-page-story',
      'flows-login-parts-log-in-card--default',
    ],
    'screens-login-login-page--docs': ['flows-login-parts-login-shell--part-page-story', 'screens-login-shared-parts-login-page--part-page-story'],
    'flows-onboarding-no-blueprint-scenario-log-out--docs': [
      'flows-app-app-journey--test-log-out-returns-to-log-in',
    ],
    'flows-program-administration-no-blueprint-scenario-move-between-areas-of-the-app--docs': [
      'flows-app-overview--overview-page',
      'flows-app-key-flows--key-flows-page',
      'flows-app-app-journey--whole-app',
      'flows-app-app-journey--test-log-in-land-home',
      'flows-app-app-journey--test-change-area-lessons-and-back',
      'flows-app-app-journey--open-tabs',
      'flows-app-app-journey--test-close-session-tabs',
      'flows-app-app-journey--test-unbuilt-row-does-nothing',
      'flows-app-app-journey--whole-app-supervisor',
      'flows-app-app-journey--test-supervisor-log-in',
      'flows-app-app-journey--test-supervisor-reduced-motion',
      'flows-app-app-journey--test-tutor-walks-the-whole-app',
      'flows-app-app-journey--test-supervisor-walks-the-whole-app',
      'flows-app-app-journey--test-tutor-walks-reduced-motion',
      'flows-app-app-journey--test-supervisor-walks-reduced-motion',
    ],
    'screens-toolkit-reflections-detail--docs': [
      'flows-app-app-journey--test-drill-write-and-ways-out',
      'flows-app-app-journey--test-drill-reflection-steps',
      'flows-app-app-journey--test-drill-reduced-motion',
    ],
    'screens-toolkit-reflections-overview--docs': [
      'flows-app-app-journey--test-drill-due-banner',
      'flows-app-app-journey--test-drill-view-and-return',
      'flows-app-app-journey--test-drill-then-area-change',
    ],
    'screens-toolkit-reflections-no-show--docs': ['flows-app-app-journey--test-drill-explain-absence-and-ways-out'],
    'screens-toolkit-reflections-report-what-happened--docs': ['flows-app-app-journey--test-drill-report-and-ways-out'],
    'flows-post-session-personalized-coaching-claim-and-share-my-certified-tutor-certificate--docs': [
      'flows-app-app-journey--test-claim-certificate-from-home',
    ],
  };

  for (const [docs, storyIds] of Object.entries(loginAppStories)) {
    for (const id of storyIds) {
      assert.equal(redirectMap.get(`/story/${id}`), `/docs/${docs}`, `redirect target for /story/${id}`);
    }
  }

  for (const id of [
    'flows-app-app-journey--test-drill-lesson-resume-to-finish',
    'flows-app-app-journey--test-drill-lesson-done-read-only',
    'flows-app-app-journey--test-drill-lesson-reduced-motion',
  ]) {
    assert.equal(redirectMap.get(`/story/${id}`), '/docs/flows-post-session-continued-learning-take-a-lesson--docs', `redirect target for /story/${id}`);
  }
  assert.equal(
    redirectMap.get('/story/flows-app-app-journey--test-supervisor-record-journey'),
    '/story/flows-program-administration-supervisor-program-administration-tutors-journey--whole-flow',
  );
});

test('every moved Training docs id redirects to its new Flow, Screen, or Part docs entry', async () => {
  const { storybookId } = await import('./lib/storybook-id.mjs');
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:story|docs)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/(?:story|docs)\/[^"#]+)(#[^"]+)?"/g,
    )].map((m) => [m[1], m[2]]),
  );

  for (const [oldId, newTitle] of Object.entries(MOVED_TRAINING_DOCS)) {
    const target = `/docs/${storybookId(newTitle, 'Docs')}`;
    assert.equal(redirectMap.get(`/docs/${oldId}--docs`), target, `redirect target for /docs/${oldId}--docs`);
  }
});

/** Story ids retired when Training moved off Flows/Training, by the docs page each now opens. */
const RETIRED_TRAINING_MOVE_STORIES = {
  'screens-training-lessons-overview--docs': [
    'flows-training-lessons--lessons',
    'flows-training-lessons--many-lessons-assigned',
    'flows-training-lessons--first-visit',
    'flows-training-lessons--nothing-assigned',
    'flows-training-lessons--every-lesson-done',
    'flows-training-lessons--loading',
    'flows-training-lessons--couldnt-load-lessons',
    'flows-training-lessons--filter-with-no-match',
    'flows-training-lessons--lesson-complete',
    'flows-training-lessons--test-filters',
    'flows-training-lessons--test-sorting-and-pagination',
    'flows-training-lessons--test-handlers',
    'flows-training-lessons--test-retry',
  ],
  'screens-training-lessons-detail--docs': [
    'flows-training-lesson--lesson',
    'flows-training-lesson--answer-too-short',
    'flows-training-lesson--reading-the-answer',
    'flows-training-lesson--feedback-to-rate',
    'flows-training-lesson--rating-picked',
    'flows-training-lesson--rating-submitted',
    'flows-training-lesson--all-feedback-used',
    'flows-training-lesson--feedback-didnt-come',
    'flows-training-lesson--loading',
    'flows-training-lesson--couldnt-load-this-lesson',
    'flows-training-lesson--save-and-exit-didnt-save',
    'flows-training-lesson--check-yourself',
    'flows-training-lesson--done-lesson-reopened',
    'flows-training-lesson--test-handlers',
    'flows-training-lesson--test-get-feedback',
    'flows-training-lesson--test-retry',
    'flows-training-lesson--test-typing-enables-next',
    'flows-training-lesson--test-feedback-transition',
    'flows-training-lesson--test-reading-to-failed',
    'flows-training-lesson--test-failed-try-again-shown',
    'flows-training-lesson--test-pick-submit-and-next',
    'flows-training-lesson--test-three-rounds-to-all-used',
    'flows-training-lesson--test-failure-then-next',
    'flows-training-lesson--test-revise-countdown',
    'flows-training-lesson--test-check-yourself-reveal-and-next',
    'flows-training-lesson--test-done-lesson-read-only',
    'flows-training-lesson--test-last-section-reads-finish',
  ],
  'flows-post-session-continued-learning-take-a-lesson--docs': [
    'flows-training-lessons-journey--whole-flow',
    'flows-training-lessons-journey--test-resume-to-finish',
    'flows-training-lessons-journey--test-save-and-exit',
    'flows-training-lessons-journey--test-open-done-lesson',
    'flows-training-lessons-journey--test-feedback-failure-path',
    'flows-training-lessons-journey--test-save-failure',
  ],
  'screens-training-onboarding-overview--docs': [
    'flows-training-onboarding--onboarding',
    'flows-training-onboarding--loading',
    'flows-training-onboarding--done',
    'flows-training-onboarding--done-modules-open',
    'flows-training-onboarding--lead-tutor',
  ],
  'screens-training-onboarding-onboarding-steps-table--docs': [
    'flows-training-parts-onboarding-steps--part-page-story',
    'flows-training-parts-onboarding-steps--modules-in-progress',
    'flows-training-parts-onboarding-steps--loading',
  ],
  'screens-training-onboarding-certificate-card--docs': [
    'flows-training-parts-certificate-and-completed-steps--part-page-story',
    'flows-training-parts-certificate-and-completed-steps--done',
  ],
  'screens-training-onboarding-onboarding-module-card-lead-tutor--docs': [
    'flows-training-parts-lead-tutor-onboarding--part-page-story',
    'flows-training-parts-lead-tutor-onboarding--module-to-start',
  ],
  'screens-training-clips-overview--docs': [
    'flows-training-clips--library',
    'flows-training-clips--see-all',
    'flows-training-clips--filtered',
    'flows-training-clips--saved',
    'flows-training-clips--saved-empty',
    'flows-training-clips--first-visit',
    'flows-training-clips--loading',
    'flows-training-clips--load-error',
  ],
  'screens-training-clips-clip-library-section--docs': [
    'flows-training-parts-clip-library--part-page-story',
    'flows-training-parts-clip-library--library',
    'flows-training-parts-clip-library--filter-on',
    'flows-training-parts-clip-library--saved',
    'flows-training-parts-clip-library--no-match',
    'flows-training-parts-clip-library--nothing-saved',
    'flows-training-parts-clip-library--loading',
    'flows-training-parts-clip-library--load-error',
  ],
};

test('every retired Training move story id opens the docs page that now holds it', () => {
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/story\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/docs\/[^"#]+)"/g,
    )].map((m) => [m[1], m[2]]),
  );
  for (const [docs, storyIds] of Object.entries(RETIRED_TRAINING_MOVE_STORIES)) {
    for (const id of storyIds) {
      assert.equal(redirectMap.get(`/story/${id}`), `/docs/${docs}`, `redirect target for /story/${id}`);
    }
  }
});

/**
 * Original Admin story titles and exported story names retired when Admin moved
 * to the Flows / Screens / Parts shelves, paired with the live docs page each
 * now opens. Expected `from` ids are derived via Storybook's own `toId` and
 * `storyNameFromExport` (never hardcoded).
 */
const RETIRED_ADMIN_SOURCES = [
  {
    title: 'Flows/Admin/Coaching',
    targetDocs: 'screens-admin-coaching-overview--docs',
    hasAutodocs: false,
    exports: [
      'Mine',
      'RecordingOpen',
      'OpenAndStep',
      'SortAndStep',
      'ReviewActions',
      'AllTutorsHigh',
      'NothingClippedAt1280',
      'SearchAndReset',
      'Decided',
      'ExportCsv',
      'CaughtUpSeeAll',
    ],
  },
  {
    title: 'Flows/Admin/Parts/Flags table',
    targetDocs: 'screens-admin-coaching-flags-table--docs',
    hasAutodocs: true,
    exports: [
      'PartPageStory',
      'Mine',
      'RecordingOpen',
      'Decided',
      'Loading',
      'CouldntLoad',
      'CaughtUp',
    ],
  },
  {
    title: 'Flows/Admin/Sessions',
    targetDocs: 'screens-admin-sessions-overview--docs',
    hasAutodocs: false,
    exports: [
      'CallOffsToDecide',
      'DecideInThePanel',
      'NothingToDecide',
      'RowsSelected',
      'CountSeveralAsUnexcused',
      'Decided',
      'Automated',
      'TestBulkExcuse',
      'TestBulkUnexcused',
      'TestViews',
      'TestExcuseAndUndo',
      'TestMakeLeadThenUnexcused',
      'TestDecideEverything',
      'TestScopeAndSearch',
      'TestNoClippedCellsAt1280',
    ],
  },
  {
    title: 'Flows/Admin/Parts/Approvals',
    targetDocs: 'screens-admin-sessions-approvals-table--docs',
    hasAutodocs: true,
    exports: [
      'PartPageStory',
      'ToDecide',
      'AllTutors',
      'DecisionPanelNoLead',
      'DecisionPanelFilled',
      'WeeklyChangeRequest',
      'NothingToDecide',
      'RowsSelected',
      'CountSeveralAsUnexcused',
      'Decided',
      'Automated',
    ],
  },
  {
    title: 'Flows/Admin/Tutors',
    targetDocs: 'screens-admin-tutors-overview--docs',
    hasAutodocs: false,
    exports: [
      'MyTutors',
      'Loading',
      'CouldntLoad',
      'FilterWithNoMatch',
      'Onboarding',
      'NoTutorsOnboarding',
      'AllTutors',
      'Missing',
      'TestFilterMissing',
      'TestSwitchView',
      'TestSearchAndReset',
      'TestRowAndHeaderActions',
      'BulkSelection',
      'ExportThisList',
      'ExportSelectedRows',
      'ReminderSent',
      'ReminderDidntSend',
      'ReminderSentToSelectedRows',
      'SelectedRowsWerentReminded',
      'TestBulkRemind',
      'TestModalCountAndExport',
      'TestBulkExport',
      'TestExportModalDismissalAndFocus',
      'TestDismissFlag',
      'AddOneTutor',
      'FieldErrors',
      'DuplicateEmail',
      'AddDidntWork',
      'ChooseACSV',
      'ReadingTheFile',
      'RowsNeedAttention',
      'Done',
      'TestAddOneTutorFlow',
      'TestFixAttentionRows',
      'TestChooseFileFlow',
      'TestImportFlow',
      'TestAddTutorsDismissAndFocus',
    ],
  },
  {
    title: 'Flows/Admin/Tutors/Tutor record',
    targetDocs: 'screens-admin-tutors-detail--docs',
    hasAutodocs: false,
    exports: [
      'Record',
      'EditProfile',
      'Saved',
      'SaveDidntWork',
      'Status',
      'Schedule',
      'RemoveTutor',
      'RemoveDidntWork',
      'Loading',
      'CouldntLoad',
      'TestEditAndSave',
      'TestSaveFailureAndRetry',
      'TestCancelEdit',
      'TestTabSwitching',
      'TestRemoveModalAndDismissal',
      'TestDisabledMenuItems',
      'TestSidebarClose',
    ],
  },
  {
    title: 'Flows/Admin/Tutors/Attendance strip',
    targetDocs: 'screens-admin-tutors-attendance-strip--docs',
    hasAutodocs: false,
    exports: [
      'Default',
      'AllAttended',
      'MissedWeeks',
      'ExcusedWeek',
      'NoSessionsYet',
    ],
  },
  {
    title: 'Flows/Admin/Tutors journey',
    targetDocs: 'flows-overview--docs',
    hasAutodocs: false,
    exports: [
      'WholeFlow',
      'TestTutorList',
      'TestTutorListStates',
      'TestRemindTutors',
      'TestTutorRecord',
      'TestTutorRecordStates',
      'TestAddTutors',
    ],
  },
];

test('every retired Admin id opens the live docs page that now holds it', () => {
  const redirectMap = new Map(
    [...toml.matchAll(
      /from = "\/storybook\/"\s+query = \{ path = "(\/(?:docs|story)\/[^"]+)" \}\s+to = "\/storybook\/\?path=(\/docs\/[^"#]+)"/g,
    )].map((m) => [m[1], m[2]]),
  );
  const live = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(stories\.[jt]sx?|mdx)$/.test(entry.name)) {
        const src = fs.readFileSync(full, 'utf8');
        const title = src.match(/<Meta\b[^>]*?\btitle=['"]([^'"]+)['"]/)?.[1]
          ?? src.match(/\btitle:\s*(['"])((?:(?!\1)[^\n])+)\1/)?.[2];
        if (title) live.add(`${storybookId(title)}--docs`);
      }
    }
  };
  walk(new URL('../design-system/src', import.meta.url).pathname);

  let docsRules = 0;
  let storyRulesCount = 0;
  for (const { title, targetDocs, hasAutodocs, exports } of RETIRED_ADMIN_SOURCES) {
    assert.ok(live.has(targetDocs), `${targetDocs} is the docs entry of a live title`);
    if (hasAutodocs) {
      const oldDocsId = toId(title, 'Docs');
      assert.equal(redirectMap.get(`/docs/${oldDocsId}`), `/docs/${targetDocs}`, `redirect target for /docs/${oldDocsId}`);
      docsRules += 1;
    }
    for (const exportName of exports) {
      const oldStoryId = toId(title, storyNameFromExport(exportName));
      assert.equal(redirectMap.get(`/story/${oldStoryId}`), `/docs/${targetDocs}`, `redirect target for /story/${oldStoryId}`);
      storyRulesCount += 1;
    }
  }
  assert.equal(docsRules, 2);
  assert.equal(storyRulesCount, 110);
  assert.equal(docsRules + storyRulesCount, 112);
  assert.equal(redirectMap.get('/docs/flows-admin-overview--docs'), '/docs/flows-overview--docs');
  assert.equal(redirectMap.get('/story/flows-admin-overview--overview'), '/docs/flows-overview--docs');
});
