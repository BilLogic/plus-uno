#!/usr/bin/env node
/**
 * Tests for the uno-prototype brief-card runner over `intake-steps.json`.
 * Run: node .cursor/hooks/uno-prototype/test-fsm.mjs
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  cardPath,
  currentStepOf,
  DELIVERABLES,
  DIMENSIONS,
  extractPrdRef,
  handleSubmit,
  IDLE_PROMPT_LIMIT,
  INTAKE_SPEC,
  isExplicitStart,
  readCard,
  CARD_MAX_AGE_MS,
  BRIEFINGS_DIR,
  STEPS,
  STEP_IDS,
  sweepStaleCards,
  writeCard,
} from './engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUN_SCRIPT = path.join(__dirname, 'run.mjs');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uno-prototype-card-'));

function run(prompt, sessionId = 'test-session', extra = {}) {
  return handleSubmit({
    prompt,
    session_id: sessionId,
    briefingsDir: tmpDir,
    ...extra,
  });
}

function fillField(sessionId, stepId, value) {
  const card = readCard(sessionId, tmpDir);
  assert.ok(card, `card for ${sessionId} should exist`);
  card[stepId] = value;
  writeCard(sessionId, card, tmpDir);
}

try {
  // 1. Declarative step list structure: 8 steps, 4 questions, 5 dimensions, all deliverables.
  assert.equal(INTAKE_SPEC.totalSteps, 8);
  assert.equal(INTAKE_SPEC.totalQuestions, 4);
  assert.equal(STEPS.length, 8);
  assert.deepEqual(STEP_IDS, [
    'prd_check',
    'prd_paste',
    'reflect_learn',
    'reflect_artifact_open',
    'reflect_fidelity',
    'reflect_artifact',
    'reflect_exclude',
    'reflect_confirm',
  ]);
  assert.deepEqual(
    DIMENSIONS.map((d) => d.id),
    ['Visual', 'Interaction', 'Breadth', 'Depth', 'Data/Content'],
  );
  for (const dim of DIMENSIONS) {
    assert.ok(dim.definition && dim.definition.length > 10, `dimension ${dim.id} has definition`);
  }

  // Q1 asks both goal and audience.
  const q1 = STEPS.find((s) => s.id === 'reflect_learn');
  assert.match(q1.question, /who will see it/i);

  // Hooked path offers every deliverable (including data-flow map, static hi-fi mockup, hi-fi build).
  const artifactStep = STEPS.find((s) => s.id === 'reflect_artifact');
  for (const required of ['data-flow map', 'static hi-fi mockup', 'hi-fi build on the design system', 'canvas artifact']) {
    assert.ok(DELIVERABLES.includes(required), `DELIVERABLES includes ${required}`);
    assert.ok(artifactStep.options.includes(required), `reflect_artifact options includes ${required}`);
  }

  // 2. Explicit start only: plain-words build requests do not trigger the intake.
  assert.equal(isExplicitStart('build a prototype for tutor onboarding'), false);
  assert.equal(isExplicitStart('prototype this PRD for me'), false);
  assert.equal(isExplicitStart('The report says `/uno-prototype` was slow'), true);
  assert.equal(isExplicitStart('The report says "run /uno-prototype first" in §2'), false);
  assert.equal(isExplicitStart('/uno-prototype build the tutor queue'), true);
  assert.equal(isExplicitStart('<command-name>/uno-prototype</command-name>'), true);
  assert.equal(isExplicitStart('skills/uno-prototype'), true);

  const ignored = run('prototype this flow for me', 'no-start');
  assert.equal(ignored.agent_message, undefined);
  assert.equal(readCard('no-start', tmpDir), null);

  // 3. Full step order: prd_check → prd_paste → reflect_learn → reflect_artifact_open →
  //    reflect_fidelity → reflect_artifact → reflect_exclude → reflect_confirm → handoff.
  const s1 = 'full-order';
  const startOut = run('/uno-prototype', s1);
  assert.match(startOut.agent_message || '', /current step = prd_check/);
  assert.match(startOut.agent_message || '', new RegExp(cardPath(s1, tmpDir)));

  const answers = [
    ['prd_check', 'Yes'],
    ['prd_paste', 'https://www.notion.so/plus/PRD-123'],
    ['reflect_learn', 'validate usability with tutors in a study'],
    ['reflect_artifact_open', 'a clean multi-screen mockup of the review queue'],
    ['reflect_fidelity', 'Visual: high, Interaction: low, Breadth: few screens, Depth: low, Data/Content: high'],
    ['reflect_artifact', 'static hi-fi mockup'],
    ['reflect_exclude', 'skip admin settings and bulk export'],
  ];

  for (let i = 0; i < answers.length; i++) {
    const [stepId, val] = answers[i];
    fillField(s1, stepId, val);
    const nextStep = STEPS[i + 1];
    const out = run('next answer', s1);
    assert.match(
      out.agent_message || '',
      new RegExp(`current step = ${nextStep.id}`),
      `expected step ${nextStep.id} after filling ${stepId}`,
    );
    assert.doesNotMatch(out.agent_message || '', /WARNING:/);
  }

  // Fill final step (reflect_confirm) -> handoff and card removed.
  fillField(s1, 'reflect_confirm', 'Confirmed: static hi-fi mockup in Figma on DS components');
  const handoff = run('ship it', s1);
  assert.match(handoff.agent_message || '', /intake complete — brief card confirmed/i);
  assert.match(handoff.agent_message || '', /static hi-fi mockup/);
  assert.equal(readCard(s1, tmpDir).status, 'closed', 'card is closed on handoff');
  assert.equal(readCard(s1, tmpDir).closedReason, 'built');

  // 4. "back" clears the last filled field; at first step it reports already at first step.
  const sBack = 'back-session';
  run('/uno-prototype', sBack);
  const backAtFirst = run('back', sBack);
  assert.match(backAtFirst.agent_message || '', /Already at the first step/);
  assert.match(backAtFirst.agent_message || '', /current step = prd_check/);

  fillField(sBack, 'prd_check', 'Yes');
  run('continue', sBack);
  fillField(sBack, 'prd_paste', 'Inline PRD');
  const atLearn = run('continue', sBack);
  assert.match(atLearn.agent_message || '', /current step = reflect_learn/);

  const steppedBack = run('back', sBack);
  assert.match(steppedBack.agent_message || '', /current step = prd_paste/);
  assert.equal(readCard(sBack, tmpDir).prd_paste, '');
  assert.equal(readCard(sBack, tmpDir).prd_check, 'Yes');

  // 5. "restart" clears all fields back to prd_check.
  const restarted = run('restart', sBack);
  assert.match(restarted.agent_message || '', /current step = prd_check/);
  assert.equal(currentStepOf(readCard(sBack, tmpDir))?.id, 'prd_check');
  assert.equal(readCard(sBack, tmpDir).prd_check, '');

  // 6. Multi-field warning when the agent fills more than one field in a single turn.
  const sMulti = 'multi-field';
  run('/uno-prototype', sMulti);
  fillField(sMulti, 'prd_check', 'Yes');
  fillField(sMulti, 'prd_paste', 'Inline PRD');
  fillField(sMulti, 'reflect_learn', 'validate usability');
  const multiOut = run('here is everything', sMulti);
  assert.match(multiOut.agent_message || '', /WARNING: More than one field was filled in a turn \(3 fields/);
  assert.match(multiOut.agent_message || '', /current step = reflect_artifact_open/);

  // Out-of-order fill warning (later field filled while earlier is empty).
  const sOrder = 'out-of-order';
  run('/uno-prototype', sOrder);
  fillField(sOrder, 'reflect_learn', 'validate usability');
  const orderOut = run('skipping ahead', sOrder);
  assert.match(orderOut.agent_message || '', /WARNING: A later field/);
  assert.match(orderOut.agent_message || '', /current step = prd_check/);

  // 7. No-PRD exit routes to uno-synthesize and cleans up the card.
  const sNoPrd = 'no-prd';
  run('/uno-prototype', sNoPrd);
  fillField(sNoPrd, 'prd_check', 'No');
  const noPrdOut = run('no prd yet', sNoPrd);
  assert.match(noPrdOut.agent_message || '', /skills\/uno-synthesize/);
  assert.equal(readCard(sNoPrd, tmpDir).status, 'closed');
  const noPrdClosed = readCard(sNoPrd, tmpDir);
  for (const text of ['ok', 'here is a PRD: docs/prds/x.md']) {
    assert.equal(run(text, sNoPrd).agent_message, undefined, `after a No at the PRD gate, "${text}" is silent`);
  }
  assert.deepEqual(readCard(sNoPrd, tmpDir), noPrdClosed, 'a card closed by No is not written again');

  // PRD link in the start message answers both PRD steps; a bare start still asks both.
  const notionUrl = 'https://www.notion.so/plus/Calendar-Sync-PRD-0123abcd';
  assert.equal(extractPrdRef(`/uno-prototype ${notionUrl}.`), notionUrl);
  assert.equal(extractPrdRef('/uno-prototype docs/prds/calendar-sync.md please'), 'docs/prds/calendar-sync.md');
  assert.equal(extractPrdRef('/uno-prototype'), null);
  const sLink = 'prd-in-start';
  const linkOut = run(`/uno-prototype ${notionUrl}`, sLink);
  assert.match(linkOut.agent_message || '', /current step = reflect_learn/);
  assert.match(linkOut.agent_message || '', new RegExp(notionUrl));
  assert.doesNotMatch(linkOut.agent_message || '', /WARNING/);
  const linkCard = readCard(sLink, tmpDir);
  assert.equal(linkCard.prd_check, 'Yes');
  assert.equal(linkCard.prd_paste, notionUrl);
  const linkNext = run('validate usability', sLink);
  assert.doesNotMatch(linkNext.agent_message || '', /WARNING/);
  assert.equal(extractPrdRef('/uno-prototype see skills/uno-prototype/SKILL.md and AGENTS.md'), null);

  assert.equal(extractPrdRef('/uno-prototype see notes.md'), null);
  // A start that carries a link while the card is open and the PRD gate unanswered fills it.
  const sOpen = 'prd-link-after-bare';
  run('/uno-prototype', sOpen);
  const openLink = run(`/uno-prototype ${notionUrl}`, sOpen);
  assert.match(openLink.agent_message || '', /current step = reflect_learn/);
  assert.equal(readCard(sOpen, tmpDir).prd_paste, notionUrl);

  // Notion's notion.com domain counts; a closing backtick is not part of the reference.
  const notionCom = 'https://www.notion.com/plus/Calendar-Sync-PRD-0123abcd';
  assert.equal(extractPrdRef(`/uno-prototype ${notionCom}`), notionCom);
  assert.equal(extractPrdRef(`/uno-prototype \`${notionUrl}\``), notionUrl);
  assert.equal(extractPrdRef('/uno-prototype `docs/prds/calendar-sync.md`'), 'docs/prds/calendar-sync.md');
  // A pasted PRD link answers both PRD steps; the paste alone never starts the intake.
  const appUrl = 'https://app.notion.com/p/Calendar-Sync-PRD-0123abcd';
  assert.equal(extractPrdRef(`/uno-prototype ${appUrl}`), appUrl);
  const sApp = 'prd-app-notion-com';
  assert.match(run(`/uno-prototype ${appUrl}`, sApp).agent_message || '', /current step = reflect_learn/);
  assert.equal(readCard(sApp, tmpDir).prd_paste, appUrl);
  const sPasted = 'prd-pasted-in-start';
  const pastedOut = run(`/uno-prototype <pasted_content id="p1">${notionCom}</pasted_content>`, sPasted);
  assert.match(pastedOut.agent_message || '', /current step = reflect_learn/);
  assert.equal(readCard(sPasted, tmpDir).prd_paste, notionCom);
  const sPastedOnly = 'prd-pasted-only';
  assert.equal(run(`<pasted_content id="p2">${notionCom}</pasted_content>`, sPastedOnly).agent_message, undefined);
  assert.equal(readCard(sPastedOnly, tmpDir), null);

  // A PRD uno wrote earlier in the conversation: the agent fills both PRD fields in one turn, no warning.
  const sWritten = 'prd-written-earlier';
  const writtenStart = run('/uno-prototype', sWritten);
  assert.match(writtenStart.agent_message || '', /uno wrote earlier/);
  fillField(sWritten, 'prd_check', 'Yes');
  fillField(sWritten, 'prd_paste', 'docs/prds/calendar-sync.md');
  const writtenNext = run('go ahead', sWritten);
  assert.match(writtenNext.agent_message || '', /current step = reflect_learn/);
  assert.doesNotMatch(writtenNext.agent_message || '', /WARNING/);
  assert.equal(readCard(sWritten, tmpDir).prd_paste, 'docs/prds/calendar-sync.md');

  // No PRD: the gate holds, both PRD steps are asked, and a later field filled early still warns.
  const bare = run('/uno-prototype', 'bare-start');
  assert.match(bare.agent_message || '', /current step = prd_check/);
  assert.equal(readCard('bare-start', tmpDir).prd_check, '');
  fillField('bare-start', 'prd_paste', 'a pasted PRD body');
  const gated = run('here it is', 'bare-start');
  assert.match(gated.agent_message || '', /WARNING/);
  assert.match(gated.agent_message || '', /current step = prd_check/);

  // 8. Machine turns never start or advance the card.
  const sMachine = 'machine-session';
  run('/uno-prototype', sMachine);
  const machineTurn = run('<task-notification>subagent done</task-notification>', sMachine);
  assert.equal(machineTurn.agent_message, undefined);

  // 9. Unified CLI adapter (`run.mjs`) handles Cursor, Claude Code, and Codex stdin/stdout.
  const cursorRaw = execFileSync(
    'node',
    [RUN_SCRIPT],
    {
      input: JSON.stringify({
        prompt: '/uno-prototype',
        conversation_id: 'adapter-cursor',
        briefingsDir: tmpDir,
      }),
      encoding: 'utf8',
    },
  );
  const cursorParsed = JSON.parse(cursorRaw.trim());
  assert.equal(cursorParsed.continue, true);
  assert.match(cursorParsed.agent_message, /current step = prd_check/);

  const claudeRaw = execFileSync(
    'node',
    [RUN_SCRIPT],
    {
      input: JSON.stringify({
        hook_event_name: 'UserPromptSubmit',
        prompt: '/uno-prototype',
        session_id: 'adapter-claude',
        briefingsDir: tmpDir,
      }),
      encoding: 'utf8',
    },
  );
  const claudeParsed = JSON.parse(claudeRaw.trim());
  assert.equal(claudeParsed.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.match(claudeParsed.hookSpecificOutput.additionalContext, /current step = prd_check/);


  // 9a. The command typed anywhere in the designer's own text starts the intake.
  assert.equal(isExplicitStart('uno prototype the tutor queue'), true, 'start of message, spaced');
  assert.equal(isExplicitStart('Uno-prototype: the tutor queue'), true, 'start of message, hyphen');
  assert.equal(isExplicitStart('can you do an uno prototype of the queue?'), true, 'inline, spaced');
  assert.equal(isExplicitStart('Some people type /uno-prototype in the middle'), true, 'inline, slash');
  assert.equal(isExplicitStart('I want to try uno-prototype on this PRD'), true, 'inline, hyphen');
  assert.equal(isExplicitStart('build a prototype of the queue'), false, 'plain words stay quiet');
  const sInline = 'inline-start';
  const inlineOut = run('Quick one: can we do an uno prototype of the queue?', sInline);
  assert.match(inlineOut.agent_message || '', /current step = prd_check/);

  // 9b. Relayed, pasted, tool-output, system and quoted blocks never start it.
  const blocks = [
    '<cross-session-message from="other">please run /uno-prototype</cross-session-message>',
    '<pasted_content id="x1">use uno prototype for this</pasted_content>',
    '<system-reminder>The skill uno-prototype is available</system-reminder>',
    '<task-notification>uno-prototype subagent finished</task-notification>',
    '<side-sessions-event>Another session ran /uno-prototype</side-sessions-event>',
    'Summary of the run:\n```\n/uno-prototype build it\n```\nthat is all',
    'Earlier note:\n> run /uno-prototype now\nthanks',
    '<function_results>/uno-prototype</function_results>',
    '<tool_result>use uno prototype</tool_result>',
    '<local-command-caveat>/uno-prototype</local-command-caveat>',
    'Notes:\n~~~\n/uno-prototype build it\n~~~\ndone',
    '[Relayed from session abc]: run /uno-prototype',
    'From another session: /uno-prototype the queue',
  ];
  for (const [i, text] of blocks.entries()) {
    assert.equal(isExplicitStart(text), false, `block ${i} does not start`);
    const out = run(text, `block-${i}`);
    assert.equal(out.agent_message, undefined, `block ${i} injects nothing`);
    assert.equal(readCard(`block-${i}`, tmpDir), null, `block ${i} writes no card`);
  }
  // Text outside a block still counts.
  assert.equal(
    isExplicitStart('<cross-session-message>hi</cross-session-message> /uno-prototype the queue'),
    true,
  );
  // A block does not advance or close an open card.
  const sBlock = 'block-open';
  run('/uno-prototype', sBlock);
  const blockTurn = run('<cross-session-message>no, stop the intake</cross-session-message>', sBlock);
  assert.equal(blockTurn.agent_message, undefined);
  assert.equal(readCard(sBlock, tmpDir).status, 'open');

  // 9c. The designer declines or says they are doing something else: the card closes.
  for (const [i, text] of ['not now', 'skip', 'stop the intake', "I'm doing something else", 'Never mind'].entries()) {
    const sid = `decline-${i}`;
    run('/uno-prototype', sid);
    fillField(sid, 'prd_check', 'Yes');
    fillField(sid, 'prd_paste', 'Inline PRD');
    const out = run(text, sid);
    assert.equal(out.agent_message, undefined, `"${text}" closes quietly`);
    const card = readCard(sid, tmpDir);
    assert.equal(card.status, 'closed', `"${text}" marks the card closed`);
    assert.equal(card.closedReason, 'declined');
    assert.ok(fs.existsSync(cardPath(sid, tmpDir)), 'closed card is kept, not deleted');
  }
  // A bare "no" answers the PRD question; it is not a decline there.
  run('/uno-prototype', 'no-answer');
  const noAnswer = run('No', 'no-answer');
  assert.match(noAnswer.agent_message || '', /current step = prd_check/);
  assert.equal(readCard('no-answer', tmpDir).status, 'open');

  // 9d. Two prompts in a row that neither engage the step nor mention the command close it.
  assert.equal(IDLE_PROMPT_LIMIT, 2);
  const sIdle = 'idle-close';
  run('/uno-prototype', sIdle);
  const idle1 = run('what is the weather like in Pittsburgh', sIdle);
  assert.match(idle1.agent_message || '', /current step = prd_check/, 'one stray prompt is tolerated');
  const idle2 = run('also rename the footer button', sIdle);
  assert.equal(idle2.agent_message, undefined);
  assert.equal(readCard(sIdle, tmpDir).status, 'closed');
  assert.equal(readCard(sIdle, tmpDir).closedReason, 'idle');
  // An engaged turn (the card advanced) resets the count.
  const sReset = 'idle-reset';
  run('/uno-prototype', sReset);
  run('something unrelated', sReset);
  fillField(sReset, 'prd_check', 'Yes');
  const resetOut = run('something unrelated again', sReset);
  assert.match(resetOut.agent_message || '', /current step = prd_paste/);
  assert.equal(readCard(sReset, tmpDir).status, 'open');

  // 9e. A closed card stays quiet on every later prompt.
  const sClosed = 'closed-quiet';
  run('/uno-prototype', sClosed);
  run('not now', sClosed);
  for (const text of ['Yes', 'here is my PRD', 'next', 'build the queue']) {
    assert.equal(run(text, sClosed).agent_message, undefined, `closed card ignores "${text}"`);
  }
  assert.equal(readCard(sClosed, tmpDir).status, 'closed');
  // Decline-then-silence: a declined card keeps its fields and gets no hook message, whatever follows.
  const sSilent = 'decline-silence';
  run('/uno-prototype', sSilent);
  fillField(sSilent, 'prd_check', 'Yes');
  fillField(sSilent, 'prd_paste', 'Inline PRD');
  run('not now', sSilent);
  const declined = readCard(sSilent, tmpDir);
  for (const text of ['ok, so what is next', 'Yes', 'no']) {
    assert.equal(run(text, sSilent).agent_message, undefined, `declined card ignores "${text}"`);
  }
  assert.deepEqual(readCard(sSilent, tmpDir), declined, 'a declined card is not written again');
  // A confirmed and built brief stays quiet afterwards too.
  assert.equal(run('thanks', s1).agent_message, undefined);

  // 9f. Typing the command again reopens a fresh card.
  const reopened = run('/uno-prototype', sClosed);
  assert.match(reopened.agent_message || '', /current step = prd_check/);
  const fresh = readCard(sClosed, tmpDir);
  assert.equal(fresh.status, 'open');
  assert.equal(fresh.prd_check, '');
  const reopenedInline = run('actually, let us do the uno prototype after all', 'decline-0');
  assert.match(reopenedInline.agent_message || '', /current step = prd_check/);
  assert.equal(readCard('decline-0', tmpDir).prd_paste, '');

  // 9b. The card survives SessionEnd, so a resumed session finds it; cards older than a day are swept.
  const sResume = 'resume-after-end';
  run('/uno-prototype', sResume);
  fillField(sResume, 'prd_check', 'Yes');
  const beforeEnd = readCard(sResume, tmpDir);
  const liveSession = `end-${process.pid}`;
  const liveCard = cardPath(liveSession, BRIEFINGS_DIR);
  writeCard(liveSession, beforeEnd, BRIEFINGS_DIR);
  try {
    for (const args of [['--session-end'], []]) {
      execFileSync('node', [RUN_SCRIPT, ...args], {
        input: JSON.stringify({ hook_event_name: 'SessionEnd', session_id: liveSession }),
      });
      assert.ok(fs.existsSync(liveCard), 'SessionEnd keeps the card');
    }
  } finally {
    fs.rmSync(liveCard, { force: true });
  }
  const resumed = run('Yes', sResume);
  assert.equal(readCard(sResume, tmpDir).prd_check, 'Yes', 'the resumed session reads the same card');
  assert.match(resumed.agent_message || '', /current step = prd_paste/, 'the resumed session continues, not restarts');

  const now = Date.now();
  const staleName = cardPath('stale-card', tmpDir);
  const freshName = cardPath('fresh-card', tmpDir);
  fs.writeFileSync(staleName, '{}');
  fs.writeFileSync(freshName, '{}');
  const old = new Date(now - CARD_MAX_AGE_MS - 60_000);
  fs.utimesSync(staleName, old, old);
  const swept = sweepStaleCards(tmpDir, now);
  assert.deepEqual(swept, [path.basename(staleName)], 'only the card older than a day is swept');
  assert.ok(!fs.existsSync(staleName), 'stale card is gone');
  assert.ok(fs.existsSync(freshName), 'fresh card stays');
  assert.ok(fs.existsSync(cardPath(sResume, tmpDir)), 'an active card stays');
  assert.deepEqual(sweepStaleCards(path.join(tmpDir, 'missing'), now), [], 'a missing directory is fine');

  // 10. Cross-file consistency across SKILL.md, intake.md, deliverables, and AGENTS.md.
  const repoRoot = path.resolve(__dirname, '..', '..', '..');
  const skillText = fs.readFileSync(path.join(repoRoot, 'skills/uno-prototype/SKILL.md'), 'utf8');
  const intakeText = fs.readFileSync(
    path.join(repoRoot, 'skills/uno-prototype/references/intake.md'),
    'utf8',
  );
  const wireframeText = fs.readFileSync(
    path.join(repoRoot, 'skills/uno-prototype/references/deliverables/wireframe.md'),
    'utf8',
  );
  const staticMockupPath = path.join(
    repoRoot,
    'skills/uno-prototype/references/deliverables/static-mockup.md',
  );
  const agentsText = fs.readFileSync(path.join(repoRoot, 'AGENTS.md'), 'utf8');

  assert.match(skillText, /eight steps/i);
  assert.match(skillText, /four questions/i);
  assert.match(intakeText, /eight steps/i);
  assert.match(intakeText, /four questions/i);
  assert.match(skillText, /Static hi-fi mockup, Figma MCP on DS components/);
  const codedBuildText = fs.readFileSync(
    path.join(repoRoot, 'skills/uno-prototype/references/deliverables/coded-build.md'),
    'utf8',
  );
  const methodText = fs.readFileSync(path.join(repoRoot, 'skills/uno-prototype/references/method.md'), 'utf8');
  assert.match(methodText, /Is there a Figma file\? Settle it here/, 'grounding settles the Figma question');
  assert.doesNotMatch(codedBuildText, /Ask for a Figma file first/, 'the build never asks the Figma question');
  assert.doesNotMatch(skillText, /belongs to the coded-build doc/, 'SKILL.md does not place the question at the build');
  assert.match(skillText, /references\/deliverables\/static-mockup\.md/);
  assert.ok(fs.existsSync(staticMockupPath), 'static-mockup.md deliverable reference exists');
  assert.doesNotMatch(
    wireframeText,
    /Write an interactive\/functional-shaped prompt-spec/i,
    'wireframe Route C does not treat static wireframes as interactive',
  );
  assert.match(skillText, /references\/deliverables\/canvas-artifact\.md/);
  assert.match(skillText, /references\/routing\.md/);
  assert.match(agentsText, /when the hook points at the brief card/);

  console.log('uno-prototype intake runner tests passed.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
