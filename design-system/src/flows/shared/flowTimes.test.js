import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FLOWS_ROOT = path.resolve(__dirname, '..');

/** Recognizable property/field names holding machine values or durations. */
const ALLOWED_FIELDS = new Set([
    'start',      // 24-hour machine value parsed by formatters, not shown directly
    'end',        // 24-hour machine value parsed by formatters, not shown directly
    'startTime',  // 24-hour machine value parsed by formatters, not shown directly
    'endTime',    // 24-hour machine value parsed by formatters, not shown directly
    'sortTime',   // 24-hour machine value used for sorting rows, not shown directly
    'duration',   // Duration of clip or session in minutes or seconds (e.g. 60, 0:52)
    'length',     // Clip length specification (e.g. 0:52)
    'position',   // Video playback position offset
]);

/** Small explicit allowlist for not-clock-time cases: file, optional predicate, and one-line reason. */
const ALLOWLIST = [
    {
        file: 'admin/coaching/fixtures.js',
        match: (text) => /^\d{1,2}:\d{2}$/.test(text),
        reason: 'Recording playback position offsets (e.g. 14:20 = 14 min 20 sec into session recording)',
    },
    {
        file: 'admin/coaching/reviewFixtures.js',
        match: (text) => /^\d{1,2}:\d{2}$/.test(text),
        reason: '24-hour machine values joined into a session start, formatted before they show',
    },
    {
        file: 'admin/coaching/feedbackFixtures.js',
        match: (text) => /question at 22:48/.test(text),
        reason: 'Recording playback position a note points to (22 min 48 sec into the recording)',
    },
    {
        file: 'admin/coaching/debriefFixtures.js',
        match: (text) => /^A 0:47 clip/.test(text),
        reason: 'Highlight clip length (47 seconds)',
    },
    {
        file: 'research/ai-accuracy/fixtures.js',
        match: (text) => /^\d{1,2}:\d{2}$/.test(text),
        reason: 'Recording playback position offsets of sampled flags (e.g. 12:04 = 12 min 4 sec into the session recording)',
    },
    {
        file: 'training/clips/fixtures.js',
        match: (text) => /^\d{1,2}:\d{2}$/.test(text),
        reason: 'Video clip duration lengths (e.g. 0:52 = 52 seconds)',
    },
    {
        file: 'training/clips/ClipCard.jsx',
        reason: 'Clip length prop type documentation example ("0:52")',
    },
    {
        file: 'training/clips/Clips.stories.jsx',
        match: (text) => /\b\d{1,2}:\d{2}, video\b/.test(text),
        reason: 'Video clip duration in accessible button name (e.g. "0:52, video")',
    },
    {
        file: 'training/clips/ClipLibrary.stories.jsx',
        match: (text) => /\b\d{1,2}:\d{2}, video\b/.test(text),
        reason: 'Video clip duration in accessible button name (e.g. "0:52, video")',
    },
    {
        file: 'home/fixtures.js',
        match: (text, prop) => prop === 'duration' || /(?:^|· )0:\d{2}$/.test(text),
        reason: 'Clip durations in notifications and 24-hour timeline bar coordinates',
    },
    {
        file: 'toolkit/feedback/fixtures.js',
        match: (text) => /(?:^|· )0:\d{2}$/.test(text),
        reason: 'Video clip duration length (0:42)',
    },
    {
        file: 'toolkit/fixtures.js',
        match: (text, prop) => /(?:^|· )0:\d{2}$/.test(text) || ((!prop || prop === 'time') && /^\d{1,2}:\d{2} to \d{1,2}:\d{2}$/.test(text)),
        reason: 'Clip duration (0:42) and raw session table slot values formatted by formatRowTime',
    },
    {
        file: 'training/clips/ClipTrim.jsx',
        match: (text) => text === 'Write minutes and seconds, such as 2:05.',
        reason: 'How to write a place in a recording, in minutes and seconds',
    },
];

function isAllowlisted(relFile, text, propName) {
    if (propName && ALLOWED_FIELDS.has(propName)) return true;
    for (const rule of ALLOWLIST) {
        if (relFile === rule.file) {
            if (!rule.match || rule.match(text, propName)) return true;
        }
    }
    return false;
}

function getNonTestFiles(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let files = [];
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...getNonTestFiles(fullPath));
        } else if ((entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) && !entry.name.includes('.test.')) {
            files.push(fullPath);
        }
    }
    return files;
}

function* walkAst(node, parent = null, grandParent = null) {
    if (!node || typeof node.type !== 'string') return;
    yield { node, parent, grandParent };
    for (const [key, value] of Object.entries(node)) {
        if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments' || key === 'extra') continue;
        if (Array.isArray(value)) {
            for (const child of value) yield* walkAst(child, node, parent);
        } else if (value && typeof value.type === 'string') {
            yield* walkAst(value, node, parent);
        }
    }
}

const CLOCK_TIME_SHAPE = /\b\d{1,2}:\d{2}\b/;
const ZONE_LABEL = /\b(?:ET|CT|MT|PT|EST|EDT|CST|CDT|MST|MDT|PST|PDT|UTC|GMT)\b/;
const LOWERCASE_HOUR_OR_TIME = /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/;
const LOWERCASE_AMPM = /\b(?:am|pm)\b/;
const TO_RANGE = /\b\d{1,2}:\d{2}\s+to\s+\d{1,2}:\d{2}\b/;
const RANGE_WITH_SPACES = /\b\d{1,2}(?::\d{2})?\s+–|–\s+\d{1,2}(?::\d{2})?\b/;
const RANGE_WITH_HYPHEN = /\b\d{1,2}:\d{2}\s*-\s*\d{1,2}(?::\d{2})?\b|\b\d{1,2}(?::\d{2})?\s*-\s*\d{1,2}:\d{2}\b|\b\d{1,2}-\d{1,2}\s*(?:AM|PM)\b/;

describe('flowTimes', () => {
    it('verifies that every clock time shown in flows has uppercase AM or PM, en dash for ranges, and no zone labels', () => {
        const files = getNonTestFiles(FLOWS_ROOT);
        const violations = [];

        for (const file of files) {
            const relFile = path.relative(FLOWS_ROOT, file);
            const code = fs.readFileSync(file, 'utf8');
            const ast = parse(code, { sourceType: 'module', plugins: ['jsx'] });

            for (const { node, parent, grandParent } of walkAst(ast)) {
                if (node.type === 'TemplateLiteral') {
                    if (relFile !== 'shared/sessionTimes.js') {
                        node.quasis.forEach((quasi, idx) => {
                            if (idx > 0) {
                                const raw = quasi.value.raw;
                                if (/^\s*(?:AM|PM)\b/.test(raw)) {
                                    violations.push(`${relFile}:${quasi.loc.start.line} (literal AM/PM appended in template): ${JSON.stringify(raw)}`);
                                }
                                if (/^\s*(?:am|pm)\b/.test(raw)) {
                                    violations.push(`${relFile}:${quasi.loc.start.line} (lowercase am/pm in template): ${JSON.stringify(raw)}`);
                                }
                            }
                        });
                    }
                }

                let text = null;
                if (node.type === 'StringLiteral') text = node.value;
                else if (node.type === 'JSXText') text = node.value.trim();
                else if (node.type === 'TemplateElement') text = node.value.raw;

                if (text) {
                    const hasClockTime = CLOCK_TIME_SHAPE.test(text);
                    const hasLowerHourOrTime = LOWERCASE_HOUR_OR_TIME.test(text);
                    const hasRangeSpaces = RANGE_WITH_SPACES.test(text);
                    const hasRangeHyphen = RANGE_WITH_HYPHEN.test(text);

                    if (hasClockTime || hasLowerHourOrTime || hasRangeSpaces || hasRangeHyphen) {
                        // Ignore ISO 8601 timestamps
                        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) continue;

                        let propName = null;
                        if (parent?.type === 'ObjectProperty' && parent.key && parent.value === node) {
                            propName = parent.key.name || parent.key.value;
                        } else if (parent?.type === 'ConditionalExpression' && grandParent?.type === 'ObjectProperty' && grandParent.value === parent) {
                            propName = grandParent.key.name || grandParent.key.value;
                        }

                        if (isAllowlisted(relFile, text, propName)) continue;

                        const reasons = [];
                        if (hasLowerHourOrTime || (hasClockTime && LOWERCASE_AMPM.test(text))) {
                            reasons.push('lowercase am/pm');
                        }
                        if (hasClockTime && !/(?:AM|PM)(?![a-z])/.test(text)) {
                            reasons.push('lacks AM/PM');
                        }
                        if (hasClockTime && TO_RANGE.test(text)) {
                            reasons.push('range uses "to" instead of en dash');
                        }
                        if (hasClockTime && ZONE_LABEL.test(text)) {
                            reasons.push('carries time zone label');
                        }
                        if (hasRangeSpaces) {
                            reasons.push('range has spaces around en dash');
                        }
                        if (hasRangeHyphen) {
                            reasons.push('range uses hyphen instead of en dash');
                        }

                        if (reasons.length > 0) {
                            violations.push(`${relFile}:${node.loc.start.line} (${reasons.join(', ')}): ${JSON.stringify(text)}`);
                        }
                    }
                }
            }
        }

        expect(violations, `Found ${violations.length} clock time violations:\n${violations.join('\n')}`).toEqual([]);
    });
});
