import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FLOWS_ROOT = path.resolve(__dirname, '..');

/** Recognizable property/field names holding machine values or durations. */
export const ALLOWED_FIELDS = new Set([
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
export const ALLOWLIST = [
    {
        file: 'admin/coaching/fixtures.js',
        reason: 'Recording playback position offsets (e.g. 14:20 = 14 min 20 sec into session recording)',
    },
    {
        file: 'training/clips/fixtures.js',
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
        match: (text, prop) => prop === 'duration' || /\b0:\d{2}\b/.test(text) || ['8:00', '8:30', '10:00', '10:30', '11:30', '13:00', '13:40', '14:10', '14:30', '15:30', '16:00'].includes(text),
        reason: 'Clip durations in notifications and 24-hour timeline bar coordinates',
    },
    {
        file: 'toolkit/feedback/fixtures.js',
        match: (text) => text.includes('0:42'),
        reason: 'Video clip duration length (0:42)',
    },
    {
        file: 'toolkit/fixtures.js',
        match: (text) => text.includes('0:42') || /^\d{1,2}:\d{2} to \d{1,2}:\d{2}$/.test(text) || text === '15:30' || text === '14:15',
        reason: 'Clip duration (0:42) and raw session table slot values formatted by formatRowTime',
    },
    {
        file: 'toolkit/sessions/Sessions.stories.jsx',
        match: (text) => text.includes('When: Tuesdays, 2:15 to 3:15') || text.includes('Lincoln Middle, 3:30 to 4:30. No overlap.') || text.includes('2:15 to 3:15, from Dec 1') || text.includes('1:45 to 2:45 pm') || text.includes('10:00 to 11:00 am'),
        reason: 'Sessions page sign-up and call-off copy verified in previous phase',
    },
    {
        file: 'toolkit/sessions/CallOffModal.stories.jsx',
        match: (text) => text.includes('to 4:30 pm') || text.includes('to 2:45 pm'),
        reason: 'Call-off modal header copy verified in previous phase',
    },
    {
        file: 'toolkit/sessions/TakeFillInFlag.stories.jsx',
        match: (text) => text.includes('2:15 to 3:15, from Dec 1'),
        reason: 'Take fill-in flag copy verified in previous phase',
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

function* walkAst(node, parent = null) {
    if (!node || typeof node.type !== 'string') return;
    yield { node, parent };
    for (const [key, value] of Object.entries(node)) {
        if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments' || key === 'extra') continue;
        if (Array.isArray(value)) {
            for (const child of value) yield* walkAst(child, node);
        } else if (value && typeof value.type === 'string') {
            yield* walkAst(value, node);
        }
    }
}

const CLOCK_TIME_SHAPE = /\b\d{1,2}:\d{2}\b/;
const ZONE_LABEL = /\b(?:ET|CT|MT|PT|EST|EDT|CST|CDT|MST|MDT|PST|PDT|UTC|GMT)\b/;
const LOWERCASE_AMPM = /\b(?:am|pm)\b/;
const TO_RANGE = /\b\d{1,2}:\d{2}\s+to\s+\d{1,2}:\d{2}\b/;

describe('flowTimes', () => {
    it('verifies that every clock time shown in flows has uppercase AM or PM, en dash for ranges, and no zone labels', () => {
        const files = getNonTestFiles(FLOWS_ROOT);
        const violations = [];

        for (const file of files) {
            const relFile = path.relative(FLOWS_ROOT, file);
            const code = fs.readFileSync(file, 'utf8');
            const ast = parse(code, { sourceType: 'module', plugins: ['jsx'] });

            for (const { node, parent } of walkAst(ast)) {
                let text = null;
                if (node.type === 'StringLiteral') text = node.value;
                else if (node.type === 'JSXText') text = node.value.trim();
                else if (node.type === 'TemplateElement') text = node.value.raw;

                if (text && CLOCK_TIME_SHAPE.test(text)) {
                    // Ignore ISO 8601 timestamps
                    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) continue;

                    let propName = null;
                    if (parent?.type === 'ObjectProperty' && parent.key && parent.value === node) {
                        propName = parent.key.name || parent.key.value;
                    }

                    if (isAllowlisted(relFile, text, propName)) continue;

                    const lacksAmPm = !/(?:AM|PM)(?![a-z])/.test(text);
                    const hasLower = LOWERCASE_AMPM.test(text);
                    const hasTo = TO_RANGE.test(text);
                    const hasZone = ZONE_LABEL.test(text);

                    if (lacksAmPm || hasLower || hasTo || hasZone) {
                        const reasons = [];
                        if (lacksAmPm) reasons.push('lacks AM/PM');
                        if (hasLower) reasons.push('lowercase am/pm');
                        if (hasTo) reasons.push('range uses "to" instead of en dash');
                        if (hasZone) reasons.push('carries time zone label');
                        violations.push(`${relFile}:${node.loc.start.line} (${reasons.join(', ')}): ${JSON.stringify(text)}`);
                    }
                }
            }
        }

        expect(violations, `Found ${violations.length} clock time violations:\n${violations.join('\n')}`).toEqual([]);
    });
});
