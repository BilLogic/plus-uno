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
  DECLINE_PHRASES,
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
  const relayed = run('<agent-message from="a1">\nThe report covers uno-prototype.\n</agent-message>', 'relayed-session');
  assert.equal(relayed.agent_message, undefined);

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

  // 9b. The card survives SessionEnd, so a resumed session finds it; cards older than a day are swept by the hook.
  const sResume = 'resume-after-end';
  run('/uno-prototype', sResume);
  fillField(sResume, 'prd_check', 'Yes');
  const hookEnv = { ...process.env, UNO_PROTOTYPE_BRIEFINGS_DIR: tmpDir };
  const staleFile = cardPath('stale-card', tmpDir);
  const freshFile = cardPath('fresh-card', tmpDir);
  fs.writeFileSync(staleFile, '{}');
  fs.writeFileSync(freshFile, '{}');
  const old = new Date(Date.now() - CARD_MAX_AGE_MS - 60_000);
  fs.utimesSync(staleFile, old, old);
  for (const args of [['--session-end'], []]) {
    execFileSync('node', [RUN_SCRIPT, ...args], {
      env: hookEnv,
      input: JSON.stringify({ hook_event_name: 'SessionEnd', session_id: sResume }),
    });
    assert.ok(fs.existsSync(cardPath(sResume, tmpDir)), 'SessionEnd keeps the card');
  }
  assert.ok(!fs.existsSync(staleFile), 'the hook run clears a card older than a day');
  assert.ok(fs.existsSync(freshFile), 'the hook run keeps a fresh card');
  const resumed = run('Yes', sResume);
  assert.equal(readCard(sResume, tmpDir).prd_check, 'Yes', 'the resumed session reads the same card');
  assert.match(resumed.agent_message || '', /current step = prd_paste/, 'the resumed session continues, not restarts');
  assert.deepEqual(sweepStaleCards(path.join(tmpDir, 'missing')), [], 'a missing directory is fine');

  // 10. Cross-file consistency across SKILL.md, intake.md, deliverables, and AGENTS.md.
  // Kickoff: a start message that carries the whole brief (pasted or typed) fills
  // every reflection step at once and opens at the confirm.
  {
    const sid = 'kickoff-full';
    const body = [
      'https://www.notion.so/Reflection-Form-Insights-257b7cca498280eabf1ecac6a7c41f26',
      'Goal: align stakeholders; audience designers and engineers.',
      '- **My words:** extend Coaching Flags with critical reflection notes,',
      '  grouped by student, session, tutor or school.',
      'Dials: Visual high, Interaction low, Breadth low, Depth main plus edge states, Data/Content high.',
      'Deliverable: canvas artifact, then a Figma spec on Core.',
      "Leave out: the tutor's flag button and the digest.",
    ].join('\n');
    const res = run(`<command-name>/uno-prototype</command-name>\n<pasted_content id="k1">\n${body}\n</pasted_content>`, sid);
    const card = readCard(sid, tmpDir);
    assert.equal(card.prd_check, 'Yes');
    assert.match(card.prd_paste, /notion\.so/);
    assert.match(card.reflect_learn, /align stakeholders/);
    assert.match(card.reflect_artifact_open, /Coaching Flags.*grouped by student/s, 'continuation lines join the field');
    assert.match(card.reflect_fidelity, /Visual high/);
    assert.match(card.reflect_artifact, /canvas artifact/);
    assert.match(card.reflect_exclude, /flag button/);
    assert.equal(currentStepOf(card).id, 'reflect_confirm');
    assert.match(res.agent_message, /current step = reflect_confirm/);
    assert.match(res.agent_message, /whole brief in the start message/);
    assert.doesNotMatch(res.agent_message, /WARNING/);

    // The designer's confirm hands off to the build with no warning.
    fillField(sid, 'reflect_confirm', 'Ship it');
    const done = run('Ship it', sid);
    assert.match(done.agent_message, /intake complete/);
  }
  {
    // Plain human phrasing fills the brief like the labels do.
    const sid = 'kickoff-plain';
    const plain = [
      'https://www.notion.so/Reflection-Form-Insights-257b7cca498280eabf1ecac6a7c41f26',
      'Why we need it: stakeholders cannot see how tutors reflect.',
      "Who it's for: designers and engineers.",
      "What I'm picturing: Coaching Flags with critical reflection notes,",
      '  grouped by student or session.',
      'How polished: Visual high, Interaction low, Breadth low, Depth main plus edge states, Data/Content high.',
      "What I'd like back: a canvas artifact.",
      'Skip: the tutor flag button.',
    ].join('\n');
    run(`/uno-prototype ${plain}`, sid);
    const card = readCard(sid, tmpDir);
    assert.match(card.reflect_learn, /stakeholders.*designers and engineers/, "who it's for joins the goal");
    assert.match(card.reflect_artifact_open, /Coaching Flags.*grouped by student/s);
    assert.match(card.reflect_fidelity, /Visual high/);
    assert.match(card.reflect_artifact, /canvas artifact/);
    assert.match(card.reflect_exclude, /flag button/);
    assert.equal(currentStepOf(card).id, 'reflect_confirm');
  }
  {
    // A plain-phrased start missing one field stays one step per turn.
    const sid = 'kickoff-plain-partial';
    run("/uno-prototype https://www.notion.so/x-257b7cca498280eabf1ecac6a7c41f26\nThe goal: align stakeholders.\nThe idea: a flag digest.\nHow finished: mid.\nWhat I want back: canvas.", sid);
    const card = readCard(sid, tmpDir);
    assert.equal(card.reflect_learn, '');
    assert.equal(currentStepOf(card).id, 'reflect_learn');
  }
  {
    // A start missing one label stays one step per turn.
    const sid = 'kickoff-partial';
    run('/uno-prototype https://www.notion.so/x-257b7cca498280eabf1ecac6a7c41f26\nGoal: align stakeholders.\nDeliverable: canvas.', sid);
    const card = readCard(sid, tmpDir);
    assert.equal(card.reflect_learn, '');
    assert.equal(card.reflect_artifact, '');
    assert.equal(currentStepOf(card).id, 'reflect_learn');
  }
  {
    // Labels relayed from another session never fill the card.
    const sid = 'kickoff-relayed';
    run('/uno-prototype https://www.notion.so/x-257b7cca498280eabf1ecac6a7c41f26', sid);
    run('<cross-session-message>Goal: a\nMy words: b\nDials: c\nDeliverable: d\nLeave out: e</cross-session-message>', sid);
    assert.equal(readCard(sid, tmpDir).reflect_learn, '');
  }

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

  // The decline phrases the intake reference quotes are the hook's list.
  const declinesIn = (text) => {
    const quoted = text.match(/designer declines \(([^)]*)\)/)?.[1] ?? '';
    return [...quoted.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  };
  const sameList = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  assert.ok(sameList(declinesIn(intakeText), DECLINE_PHRASES), 'intake.md and the hook engine list the same decline phrases');
  assert.ok(
    !sameList(declinesIn(intakeText.replace('"cancel", ', '')), DECLINE_PHRASES),
    'the phrase check fails when the reference drops a phrase',
  );
  assert.ok(
    !sameList(declinesIn(intakeText.replace('"skip")', '"skip", "later")')), DECLINE_PHRASES),
    'the phrase check fails when the reference adds a phrase',
  );
  for (const phrase of DECLINE_PHRASES) {
    const sid = `decline-${phrase.replace(/\W+/g, '-')}`;
    run('/uno-prototype', sid);
    run(phrase, sid);
    assert.equal(readCard(sid, tmpDir).closedReason, 'declined', `"${phrase}" closes the card`);
  }

  console.log('uno-prototype intake runner tests passed.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
