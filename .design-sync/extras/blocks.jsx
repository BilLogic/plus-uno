// Blocks for the key pages, so a page can be rearranged: each is the product's own component with one
// plain text prop per visible string. An empty string removes a row; anything not given keeps the sample.
import * as React from 'react';
import TodayCard, { Next5DaysCard } from '@/flows/home/TodayCard.jsx';
import ToDoSection from '@/flows/home/ToDoSection.jsx';
import StudentsCard from '@/flows/home/StudentsCard.jsx';
import SemesterMap from '@/flows/home/SemesterMap.jsx';
import Clips from '@/flows/home/Clips.jsx';
import ToDoSectionSupervisor from '@/flows/home/ToDoSectionSupervisor.jsx';
import SessionsTable from '@/flows/toolkit/sessions/SessionsTable.jsx';
import RosterTable from '@/flows/admin/students/RosterTable.jsx';
import { STUDENTS } from '@/flows/admin/students/studentFixtures.js';
import { NOW } from '@/flows/admin/sessions/scheduleFixtures.js';
import { Button, Card, Heading, ProgressBar, StatusTag } from '@/components';
import {
  DEFAULT_NOW, HOME_SESSION_DEFAULT, DEFAULT_TODO_ITEMS, DEFAULT_STUDENTS, DEFAULT_STUDENTS_TITLE, DEFAULT_STUDENTS_MORE_COUNT,
  DEFAULT_CLIPS, SEMESTER_ACTIVITY, DEFAULT_SUPERVISOR_TODO_ITEMS, SUPERVISOR_TODAY_HERO, SUPERVISOR_FILL_INS, SUPERVISOR_KEEPING_UP,
} from '@/flows/home/fixtures.js';
import { SESSIONS_PAGE, SESSIONS_DEFAULT_NOW } from '@/flows/toolkit/fixtures.js';

const pick = (v, d) => (v === undefined ? d : String(v));
const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
const rows = (p, prefix, defaults, max, keyField, fields) =>
  Array.from({ length: max }, (_, i) => {
    const base = defaults[i] ?? { ...defaults[defaults.length - 1], id: `${prefix}-extra-${i}`, [keyField]: '' };
    const row = { ...base };
    for (const [prop, field, isNumber] of fields) {
      const v = p[`${prefix}${i + 1}${prop}`];
      row[field] = isNumber ? num(v, base[field]) : pick(v, base[field]);
    }
    return row;
  }).filter((row) => row[keyField]);
const column = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };
const quiet = { font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' };

export const HomeNextSession = ({ school, teacher, time, countdown }) => {
  const d = HOME_SESSION_DEFAULT;
  const session = { ...d, school: pick(school, d.school), teacher: pick(teacher, d.teacher), time: pick(time, d.time), countdown: countdown || undefined };
  return <TodayCard showNextDays={false} now={DEFAULT_NOW} session={session} />;
};
export const HomeNextDays = (p) => {
  const d = HOME_SESSION_DEFAULT;
  return <Next5DaysCard session={{ ...d, days: rows(p, 'day', d.days, 5, 'day', [['', 'day'], ['Time', 'time'], ['Status', 'status']]) }} />;
};
export const HomeToDo = (p) => (
  <ToDoSection hasTabs items={rows(p, 'task', DEFAULT_TODO_ITEMS, 10, 'title', [['Title', 'title'], ['Detail', 'fact'], ['Due', 'due'], ['Action', 'actionText']])} />
);
export const HomeStudents = (p) => {
  const students = rows(p, 'student', DEFAULT_STUDENTS, 6, 'name', [['Name', 'name'], ['Note', 'note'], ['Minutes', 'minutesDone', true], ['Skills', 'skillsDone', true]])
    .map((s) => ({ ...s, initials: s.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() }));
  return <StudentsCard title={pick(p.title, DEFAULT_STUDENTS_TITLE)} caption={pick(p.caption, 'Next session')} moreCount={num(p.moreCount, DEFAULT_STUDENTS_MORE_COUNT)} students={students} />;
};
export const HomeSessionsMap = () => <SemesterMap data={SEMESTER_ACTIVITY['2026-fall']} semester="2026-fall" onSemesterChange={() => {}} />;
export const HomeClips = () => <Clips clips={DEFAULT_CLIPS} />;

export const SessionsList = (p) => {
  const d = SESSIONS_PAGE.open;
  const open = rows(p, 'row', d.open, 10, 'date', [['Date', 'date'], ['Time', 'time'], ['School', 'school'], ['Teacher', 'period'], ['Tutors', 'tutors']]);
  for (const row of open) row.time = String(row.time).replace(/\s*[AP]M$/i, '').replace(/\s*[–-]\s*/, ' to ');
  return <SessionsTable {...d} open={open} now={SESSIONS_DEFAULT_NOW} />;
};

export const SupervisorToday = (p) => {
  const d = SUPERVISOR_TODAY_HERO;
  const fixes = rows(p, 'fix', d.needsFix, 4, 'text', [['Tag', 'tag'], ['Text', 'text']]);
  return (
    <Card surface="raised" gap="md" title={pick(p.title, d.title)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--inline-md)', flexWrap: 'wrap' }}>
        <div style={column}>
          <span style={{ font: 'var(--heading-xl)' }}>{pick(p.live, d.liveCount)}</span>
          <span style={quiet}>{pick(p.detail, `${d.liveLocations} · ${d.nextSession}`)}</span>
        </div>
        <Button appearance="default" text={pick(p.action, d.scheduleActionLabel)} />
      </div>
      {fixes.map((fix) => (
        <div key={fix.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
          <StatusTag appearance={fix.appearance || 'warning'}>{fix.tag}</StatusTag>
          <span style={{ font: 'var(--body-sm)' }}>{fix.text}</span>
        </div>
      ))}
    </Card>
  );
};
export const SupervisorToDo = (p) => (
  <ToDoSectionSupervisor items={rows(p, 'task', DEFAULT_SUPERVISOR_TODO_ITEMS, 12, 'title', [['Title', 'title'], ['Detail', 'fact'], ['Due', 'due'], ['Action', 'word']])} />
);
export const SupervisorFillIns = (p) => {
  const d = SUPERVISOR_FILL_INS;
  const items = rows(p, 'item', d.items, 4, 'schoolTime', [['School', 'schoolTime'], ['Detail', 'detail']]);
  return (
    <Card surface="sunken" gap="md" header={<Heading as="h2" size="sm">{pick(p.title, d.title)}</Heading>}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
        <span style={{ font: 'var(--metric-lg)', lineHeight: 1 }}>{pick(p.count, d.count)}</span>
        <span style={quiet}>{pick(p.countCaption, d.countSubtitle)}</span>
      </div>
      {items.map((item) => (
        <div key={item.id} style={column}>
          <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)' }}>{item.schoolTime}</span>
          <span style={quiet}>{item.detail}</span>
        </div>
      ))}
    </Card>
  );
};
export const SupervisorKeepingUp = (p) => {
  const d = SUPERVISOR_KEEPING_UP;
  const metrics = rows(p, 'metric', d.metrics, 4, 'label', [['Label', 'label'], ['Value', 'value', true], ['Text', 'labelValue']]);
  return (
    <Card surface="sunken" gap="md" header={<Heading as="h2" size="sm">{pick(p.title, d.title)}</Heading>}>
      {metrics.map((m) => (
        <div key={m.id} style={column}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--inline-md)' }}>
            <span style={{ font: 'var(--body-sm)' }}>{m.label}</span>
            <span style={quiet}>{m.labelValue}</span>
          </div>
          <ProgressBar value={m.value} label={m.label} />
        </div>
      ))}
      <span style={quiet}>{pick(p.note, d.footerNote)}</span>
    </Card>
  );
};

export const StudentsRoster = (p) => (
  <RosterTable now={NOW} students={rows(p, 'student', STUDENTS, 30, 'name', [['Name', 'name']])} />
);
