import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STEPS_FILE = path.join(__dirname, 'intake-steps.json');
export const BRIEFINGS_DIR =
  process.env.UNO_PROTOTYPE_BRIEFINGS_DIR || path.join(__dirname, '..', 'briefings');

export const INTAKE_SPEC = JSON.parse(fs.readFileSync(STEPS_FILE, 'utf8'));
export const STEPS = INTAKE_SPEC.steps;
export const STEP_IDS = STEPS.map((s) => s.id);
export const DIMENSIONS = INTAKE_SPEC.dimensions;
export const DELIVERABLES = INTAKE_SPEC.deliverables;

const COMMANDS = {
  back: /^(back|previous|go back)$/i,
  restart: /^(restart|start over|upload (a )?new prd|use (a )?different prd)$/i,
  bypass: /^(#?skip-prd-gate|skip prd( upload)?|quit|terminate (this )?(prototyping )?(process|workflow|session)|cancel (this )?(workflow|process)|abort (workflow|process)|stop (this )?(process|workflow))$/i,
};

const MACHINE_TURN =
  /^\s*<(?:task-notification|system-reminder|local-command-stdout|command-message)\b|^\s*\[Request interrupted\b/;

/** Consecutive prompts that neither engage the step nor name the command before the card closes. */
export const IDLE_PROMPT_LIMIT = 2;

/** Blocks the designer did not type: relayed, pasted, tool output and system text. */
const FOREIGN_BLOCK_TAGS = [
  'agent-message',
  'cross-session-message',
  'pasted_content',
  'system-reminder',
  'task-notification',
  'side-sessions-event',
  'local-command-stdout',
  'local-command-caveat',
  'function_results',
  'tool_result',
];

/** One closed-block and one unclosed-block matcher per tag, compiled once. */
const FOREIGN_BLOCK_RES = FOREIGN_BLOCK_TAGS.map((tag) => ({
  closed: new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`, 'gi'),
  open: new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*$`, 'i'),
}));

/** Plain-text relay headers: the line is another session's, not the designer's. */
const RELAY_LINE = /^\s*(?:\[relayed\b[^\]\n]*\]|(?:relayed|forwarded)\b[^\n]*:|from (?:another|a different|the other) session\b[^\n]*:).*$/gim;

const COMMAND_NAME = String.raw`uno[-: ]prototype`;
const COMMAND_RE = new RegExp(String.raw`(?:^|[^\w/-])\/?${COMMAND_NAME}\b`, 'i');
const COMMAND_ONLY_RE = new RegExp(String.raw`^\s*\/?${COMMAND_NAME}\s*$`, 'i');
const COMMAND_TAG_RE = new RegExp(String.raw`<command-name>\s*\/?${COMMAND_NAME}\s*</command-name>`, 'i');

/**
 * The phrases that close the card at any step. `intake.md` quotes this same list
 * (`test-fsm.mjs` fails when the two differ).
 */
export const DECLINE_PHRASES = [
  'not now',
  'no thanks',
  'no thank you',
  'stop the intake',
  'stop the questions',
  'never mind',
  'cancel',
  'skip',
];

/** Decline shapes: each phrase above plus its natural variants, and "doing something else". */
const DECLINE_PATTERNS = [
  String.raw`(?:no,? )?not now`,
  String.raw`no thanks`,
  String.raw`no thank you`,
  String.raw`stop( the)? (?:uno[-: ]prototype )?(?:intake|questions)`,
  String.raw`(?:never ?mind|cancel|skip)(?: (?:this|it|the intake))?`,
  String.raw`(?:i'?m|i am|we'?re|we are|let'?s be) (?:doing|working on) something else`,
  String.raw`doing something else`,
  String.raw`something else (?:now|instead)`,
];
const DECLINE_ALWAYS = new RegExp(String.raw`^\s*(?:${DECLINE_PATTERNS.join('|')})[\s.!]*$`, 'i');
const DECLINE_BARE = /^\s*(?:no|nope|skip|nah)[\s.!]*$/i;
/** Steps whose natural answer can be a bare "no" or "skip". */
const BARE_ANSWER_STEPS = new Set(['prd_check', 'reflect_exclude', 'reflect_confirm']);

/**
 * A decline or exit command that closes the card at any step.
 * @param {string} own
 */
function isDeclineAnywhere(own) {
  return COMMANDS.bypass.test(own) || DECLINE_ALWAYS.test(own);
}

/**
 * A bare "no" or "skip" at a step whose answer is not yes or no: a decline.
 * @param {string} own
 * @param {typeof STEPS[number] | null} step
 */
function isBareDecline(own, step) {
  return Boolean(step) && DECLINE_BARE.test(own) && !BARE_ANSWER_STEPS.has(step.id);
}

/**
 * A bare "no" or "skip" at a step whose natural answer it is.
 * @param {string} own
 * @param {typeof STEPS[number] | null} step
 */
function isBareAnswer(own, step) {
  return Boolean(step) && BARE_ANSWER_STEPS.has(step.id) && DECLINE_BARE.test(own);
}

/**
 * Drop everything the designer did not type: relayed, pasted, tool-output and
 * system blocks, fenced code and quoted lines.
 * @param {string} prompt
 */
function ownText(prompt) {
  let text = String(prompt);
  for (const { closed, open } of FOREIGN_BLOCK_RES) text = text.replace(closed, ' ').replace(open, ' ');
  return text.replace(RELAY_LINE, ' ').replace(/(```|~~~)[\s\S]*?\1/g, ' ').replace(/^\s*>.*$/gm, ' ');
}

/** A pasted block, matched once for every prompt. */
const PASTED_CONTENT_RE = /<pasted_content\b[^>]*>([\s\S]*?)<\/pasted_content>/gi;

/**
 * The designer's own text plus what they pasted. A pasted PRD link is theirs to
 * hand over, so it counts toward the PRD reference; it never starts the intake,
 * which reads `ownText` alone.
 * @param {string} prompt
 */
function ownTextWithPastes(prompt) {
  return ownText(
    String(prompt).replace(PASTED_CONTENT_RE, '\n$1\n'),
  );
}

/**
 * Strip quoted text and non-invocation code spans so mentions of the command
 * inside a report or quote do not start the intake.
 * @param {string} prompt
 */
function stripQuoted(prompt) {
  return ownText(prompt)
    .replace(/`([^`\r\n]+)`/g, (_m, inner) =>
      COMMAND_ONLY_RE.test(inner) ? ` ${inner} ` : ' ',
    )
    .replace(/"[^"\r\n]{8,}"/g, ' ')
    .replace(/“[^”\r\n]{8,}”/g, ' ');
}

/**
 * The command in the designer's own text, at the start or inline
 * (`/uno-prototype`, "uno prototype", "uno-prototype", `skills/uno-prototype`).
 * @param {string} prompt
 */
export function isExplicitStart(prompt) {
  if (!prompt || MACHINE_TURN.test(prompt)) return false;
  if (COMMAND_TAG_RE.test(prompt)) return true;
  const text = stripQuoted(prompt);
  if (COMMAND_RE.test(text)) return true;
  return /(?:^|[\s(])@?skills\/uno-prototype\b/i.test(text);
}

/**
 * @param {string} sessionId
 * @param {string} [dir]
 */
export function cardPath(sessionId, dir = BRIEFINGS_DIR) {
  const safe = String(sessionId).replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(dir, `${safe}.json`);
}

/**
 * @param {Record<string, unknown>} card
 * @param {string} stepId
 */
function isFilled(card, stepId) {
  const val = card?.[stepId];
  return typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
}

/**
 * Create an empty brief card with one field per step in `intake-steps.json`.
 * @param {string} sessionId
 */
export function createEmptyCard(sessionId) {
  /** @type {Record<string, unknown>} */
  const card = { sessionId };
  for (const step of STEPS) card[step.id] = '';
  card._seen = 0;
  card.status = 'open';
  card.idle = 0;
  return card;
}

/** Markdown the harness itself owns; naming one in the start message is not handing over a PRD. */
const NON_PRD_PATH =
  /(?:^|\/)(?:skills|agents|docs\/(?:conventions|connectors|engineering|adr)|design-system|node_modules)\/|(?:^|\/)(?:AGENTS|CLAUDE|README|SKILL|GLOSSARY|CHANGELOG)\.md$/i;

/**
 * A PRD reference the designer put in the start prompt: a Notion URL or a
 * local `.md` path. Returns null when the prompt carries none.
 * @param {string} prompt
 * @returns {string | null}
 */
export function extractPrdRef(prompt) {
  const text = String(prompt || '');
  const notion = text.match(/https?:\/\/(?:[\w-]+\.)?notion\.(?:so|site|com)\/[^\s<>)\]"'`]+/i);
  const local = text.match(/(?:^|[\s(`])((?:\.{0,2}\/|~\/)?[\w./@-]+\.md)(?=$|[\s),.;:`])/i);
  const localRef =
    local?.[1] && !NON_PRD_PATH.test(local[1]) && /\/|prd/i.test(local[1]) ? local[1] : null;
  const ref = notion?.[0] || localRef || null;
  return ref ? ref.replace(/[.,;:]+$/, '') : null;
}

/** Labels a kickoff start message uses, one per reflection step; plain phrasings count too. */
const KICKOFF_LABELS = [
  ['reflect_learn', /^(?:goal(?: and audience)?|audience|why(?: we need it)?|the goal|who it'?s for)$/],
  [
    'reflect_artifact_open',
    /^(?:my words|in my words|what i picture|picture|what i have in mind|what i'?m picturing|the idea)$/,
  ],
  [
    'reflect_fidelity',
    /^(?:(?:the )?(?:five )?dials|fidelity|how finished|how polished|how far to take it)$/,
  ],
  ['reflect_artifact', /^(?:deliverable|what i'?d like back|what i want back|what to make)$/],
  [
    'reflect_exclude',
    /^(?:leave out|what to leave out|won'?t include|exclude|out of scope|skip|not this time)$/,
  ],
];

/**
 * A kickoff: a start message that answers every reflection step under its label
 * (`Goal:`, `My words:`, `Dials:`, `Deliverable:`, `Leave out:`, or the plain
 * phrasings listed in `KICKOFF_LABELS`). Lines after a
 * label belong to it until the next label. Returns null unless all five appear.
 * @param {string} text
 * @returns {Record<string, string> | null}
 */
export function extractKickoff(text) {
  /** @type {Record<string, string[]>} */
  const found = {};
  let current = null;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, '').trim();
    const m = line.match(/^([A-Za-z' ]{3,30}?)\s*[:—]\s*(.*)$/);
    const hit = m && KICKOFF_LABELS.find(([, re]) => re.test(m[1].trim().toLowerCase()));
    if (hit) {
      current = hit[0];
      (found[current] ||= []).push(m[2]);
    } else if (current && line) {
      found[current].push(line);
    } else if (!line) {
      current = null;
    }
  }
  const out = {};
  for (const [id] of KICKOFF_LABELS) {
    const value = (found[id] || []).join(' ').replace(/\s+/g, ' ').trim();
    if (!value) return null;
    out[id] = value;
  }
  return out;
}

/**
 * New brief card for an explicit start. A PRD reference in the start prompt
 * answers both PRD steps, so the card opens at the first reflection step; a
 * kickoff that also answers every reflection step opens it at the confirm.
 * @param {string} sessionId
 * @param {string} prompt
 */
function startCardFor(sessionId, prompt) {
  const card = createEmptyCard(sessionId);
  const ref = extractPrdRef(prompt);
  if (ref) {
    card.prd_check = 'Yes';
    card.prd_paste = ref;
    card._seen = 2;
    const kickoff = extractKickoff(prompt);
    if (kickoff) {
      Object.assign(card, kickoff);
      card._seen = filledStepsOf(card).length;
      card.kickoff = true;
    }
  }
  return card;
}

/**
 * @param {string} sessionId
 * @param {string} [dir]
 * @returns {Record<string, unknown> | null}
 */
export function readCard(sessionId, dir = BRIEFINGS_DIR) {
  const file = cardPath(sessionId, dir);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * @param {string} sessionId
 * @param {Record<string, unknown>} card
 * @param {string} [dir]
 */
export function writeCard(sessionId, card, dir = BRIEFINGS_DIR) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(cardPath(sessionId, dir), JSON.stringify(card, null, 2) + '\x0a');
}

/** A card untouched this long is stale: nobody is coming back to that session. */
export const CARD_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Delete cards untouched for more than a day. A card outlives its session so a
 * resumed session finds it; this is the only thing that removes one.
 * @param {string} [dir]
 * @param {number} [now]
 * @returns {string[]} the file names removed
 */
export function sweepStaleCards(dir = BRIEFINGS_DIR, now = Date.now()) {
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const removed = [];
  for (const name of names) {
    if (!name.endsWith('.json')) continue;
    const file = path.join(dir, name);
    try {
      if (now - fs.statSync(file).mtimeMs <= CARD_MAX_AGE_MS) continue;
      fs.unlinkSync(file);
      removed.push(name);
    } catch {
      // Gone already or unreadable: leave it for the next run.
    }
  }
  return removed;
}

/**
 * Mark the card closed (kept on disk): a closed card never injects.
 * @param {string} sessionId
 * @param {Record<string, unknown>} card
 * @param {string} reason
 * @param {string} dir
 */
function closeCard(sessionId, card, reason, dir) {
  card.status = 'closed';
  card.closedReason = reason;
  writeCard(sessionId, card, dir);
}

/**
 * Does the designer's own text engage the step in view?
 * @param {string} text
 * @param {typeof STEPS[number] | null} step
 */
function engagesStep(text, step) {
  if (!step?.options?.length) return false;
  const lower = text.toLowerCase();
  const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return step.options.some((opt) => new RegExp(`\\b${escape(opt.toLowerCase())}\\b`).test(lower));
}

/**
 * Current step = first empty field in the brief card.
 * @param {Record<string, unknown>} card
 */
export function currentStepOf(card) {
  return STEPS.find((step) => !isFilled(card, step.id)) || null;
}

/**
 * @param {Record<string, unknown>} card
 */
export function filledStepsOf(card) {
  return STEPS.filter((step) => isFilled(card, step.id));
}

/**
 * Clear the last filled field on the brief card ("back").
 * @param {Record<string, unknown>} card
 */
export function stepBack(card) {
  const filled = filledStepsOf(card);
  if (filled.length === 0) return { moved: false, cleared: null };
  const last = filled[filled.length - 1];
  card[last.id] = '';
  card._seen = filled.length - 1;
  return { moved: true, cleared: last.id };
}

/**
 * @param {string} [repoRoot]
 */
function isPrdGateEnabled(repoRoot) {
  if (!repoRoot) return true;
  const settingsFile = path.join(repoRoot, '.cursor', 'settings.json');
  if (!fs.existsSync(settingsFile)) return true;
  try {
    const settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
    return settings?.uno?.prdGate !== false;
  } catch {
    return true;
  }
}

/**
 * Format the prompt injection for the active step.
 * @param {typeof STEPS[number]} step
 * @param {string} file
 * @param {{ multiFieldCount?: number; outOfOrder?: boolean; alreadyFirst?: boolean; prdRef?: string; kickoff?: boolean }} [flags]
 */
function formatStepMessage(step, file, flags = {}) {
  const parts = [];
  if (flags.multiFieldCount && flags.multiFieldCount > 1) {
    parts.push(
      `WARNING: More than one field was filled in a turn (${flags.multiFieldCount} fields filled at once). Intake is strictly one step per turn — clear the extra field(s) in ${file} and ask only the current step.`,
    );
  } else if (flags.outOfOrder) {
    parts.push(
      `WARNING: A later field in ${file} was filled while ${step.id} is still empty. Fill fields strictly in step order, one per turn.`,
    );
  }
  if (flags.alreadyFirst) {
    parts.push('Already at the first step. Say "restart" to start over.');
  }
  parts.push(
    `uno-prototype intake active: current step = ${step.id} (${step.stepNumber} of ${INTAKE_SPEC.totalSteps}, ${step.progressLabel}), card at ${file}.`,
  );
  if (flags.kickoff) {
    parts.push(
      `The designer gave the whole brief in the start message: PRD ${flags.prdRef}, and every reflection answer is filled on the card from their own labels. Ask none of the reflection questions. Run Step 1 (ground, then summarize the PRD back and name this link as the source), then show the brief built from their answers, naming any place grounding contradicts them, and ask this confirm step.`,
    );
  } else if (flags.prdRef) {
    parts.push(
      `The designer already gave the PRD in the start message: ${flags.prdRef}. prd_check and prd_paste are filled from it, so ask neither. Run Step 1 (ground, then summarize the PRD back and name this link as the source), then ask this step. Saying "back" reopens the PRD paste.`,
    );
  }
  if (step.id === 'prd_check') {
    parts.push(`Flow map: "${INTAKE_SPEC.flowMap}".`);
  }
  parts.push(`Question: ${step.question}`);
  if (step.options?.length) {
    parts.push(`Options / vocabulary: ${step.options.join(' · ')}.`);
  }
  parts.push(step.guidance);
  parts.push(
    `Ask ONLY this one step in this message (never batch questions). When the designer replies, write their answer into "${step.id}" in ${file} (one field per turn) before asking the next empty step.`,
  );
  return parts.join(' ');
}

/**
 * @param {Record<string, unknown>} card
 */
function formatHandoffMessage(card) {
  return [
    'uno-prototype intake complete — brief card confirmed:',
    `- Goal & audience: ${card.reflect_learn}`,
    `- Designer's words: ${card.reflect_artifact_open}`,
    `- Fidelity dials: ${card.reflect_fidelity}`,
    `- Deliverable: ${card.reflect_artifact}`,
    `- Won't include: ${card.reflect_exclude}`,
    'Load the ONE deliverable reference selected by the confirmed deliverable (see skills/uno-prototype/SKILL.md § Deliverables & routing), restate this brief at the top of the plan, and proceed to Step 3 (Plan) → Step 4 (Generate).',
  ].join('\x0a');
}

/**
 * First message of a run: the current step, with the PRD reference when the
 * start prompt supplied one.
 * @param {Record<string, unknown>} card
 * @param {string} file
 */
function startMessage(card, file) {
  const step = currentStepOf(card) || STEPS[0];
  const prdRef = step.id === 'prd_check' ? undefined : String(card.prd_paste || '');
  return formatStepMessage(step, file, { prdRef, kickoff: Boolean(card.kickoff) && step.id === 'reflect_confirm' });
}

/**
 * Evaluate a user prompt against the session's brief card.
 * @param {{ prompt?: string; conversation_id?: string; session_id?: string; workspace_roots?: string[]; cwd?: string; briefingsDir?: string }} input
 * @returns {{ continue: true; agent_message?: string }}
 */
export function handleSubmit(input) {
  const prompt = String(input.prompt || '').trim();
  const sessionId = input.session_id || input.conversation_id;
  const repoRoot = input.cwd || input.workspace_roots?.[0];
  const dir = input.briefingsDir || BRIEFINGS_DIR;

  if (!prompt || !sessionId || MACHINE_TURN.test(prompt)) return { continue: true };
  if (!isPrdGateEnabled(repoRoot)) return { continue: true };

  // Only the designer's own words count; relayed and pasted blocks change nothing.
  const own = ownText(prompt).trim();
  if (!own) return { continue: true };

  const file = cardPath(sessionId, dir);
  let card = readCard(sessionId, dir);
  const started = isExplicitStart(prompt);
  const ownWithPastes = ownTextWithPastes(prompt);

  if (!card || card.status === 'closed') {
    if (!started) return { continue: true };
    card = startCardFor(sessionId, ownWithPastes);
    writeCard(sessionId, card, dir);
    return { continue: true, agent_message: startMessage(card, file) };
  }

  if (isDeclineAnywhere(own)) {
    closeCard(sessionId, card, 'declined', dir);
    return { continue: true };
  }

  if (COMMANDS.restart.test(own)) {
    card = createEmptyCard(sessionId);
    writeCard(sessionId, card, dir);
    return { continue: true, agent_message: startMessage(card, file) };
  }

  if (COMMANDS.back.test(own)) {
    const { moved } = stepBack(card);
    card.idle = 0;
    writeCard(sessionId, card, dir);
    const step = currentStepOf(card) || STEPS[0];
    return {
      continue: true,
      agent_message: formatStepMessage(step, file, { alreadyFirst: !moved }),
    };
  }

  // Check if the agent recorded "No" for prd_check.
  if (typeof card.prd_check === 'string' && /^no\b/i.test(card.prd_check.trim())) {
    closeCard(sessionId, card, 'no-prd', dir);
    return {
      continue: true,
      agent_message:
        'No PRD, so the intake is closed. A sketch can go ahead without one (skills/uno-prototype/references/method.md §0): build it from the designer\'s description and label it SKETCH. To hand it off, publish it or keep it, create a PRD first with skills/uno-synthesize (or message @uno-bot in Slack), then run /uno-prototype again.',
    };
  }

  // A PRD link in a fresh start, while the PRD gate is still unanswered, answers it.
  const startRef = started && !isFilled(card, 'prd_paste') ? extractPrdRef(ownWithPastes) : null;
  if (startRef) {
    card.prd_check = 'Yes';
    card.prd_paste = startRef;
    card._seen = filledStepsOf(card).length;
    card.idle = 0;
    writeCard(sessionId, card, dir);
    return { continue: true, agent_message: startMessage(card, file) };
  }

  const filled = filledStepsOf(card);
  const prevSeen = typeof card._seen === 'number' ? card._seen : 0;
  const delta = filled.length - prevSeen;
  const step = currentStepOf(card);
  // The PRD gate is two fields but one answer: a PRD already in the conversation
  // fills both in one turn.
  const prdPairAtOnce =
    prevSeen === 0 && delta === 2 && isFilled(card, 'prd_check') && isFilled(card, 'prd_paste');

  if (isBareDecline(own, step)) {
    closeCard(sessionId, card, 'declined', dir);
    return { continue: true };
  }

  // Idle count: the card advanced, the command was named, or the step's own vocabulary was used.
  const bareAnswer = isBareAnswer(own, step);
  const engaged = delta !== 0 || started || bareAnswer || engagesStep(own, step);
  const idle = engaged ? 0 : (typeof card.idle === 'number' ? card.idle : 0) + 1;
  if (step && idle >= IDLE_PROMPT_LIMIT) {
    card._seen = filled.length;
    closeCard(sessionId, card, 'idle', dir);
    return { continue: true };
  }
  card.idle = idle;

  const firstEmptyIdx = step ? STEPS.indexOf(step) : STEPS.length;
  const outOfOrder = STEPS.slice(firstEmptyIdx + 1).some((s) => isFilled(card, s.id));

  card._seen = filled.length;

  // All fields filled: if more than one field was filled in the final turn,
  // flag the violation; otherwise hand off to the build and close the card.
  if (!step) {
    if (delta > 1) {
      writeCard(sessionId, card, dir);
      return {
        continue: true,
        agent_message: formatStepMessage(STEPS[STEPS.length - 1], file, { multiFieldCount: delta }),
      };
    }
    if (started) {
      card = startCardFor(sessionId, ownWithPastes);
      writeCard(sessionId, card, dir);
      return { continue: true, agent_message: startMessage(card, file) };
    }
    closeCard(sessionId, card, 'built', dir);
    return { continue: true, agent_message: formatHandoffMessage(card) };
  }

  writeCard(sessionId, card, dir);
  return {
    continue: true,
    agent_message: formatStepMessage(step, file, {
      multiFieldCount: delta > 1 && !prdPairAtOnce ? delta : 0,
      outOfOrder,
    }),
  };
}
