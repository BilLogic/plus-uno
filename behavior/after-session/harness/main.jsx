// Throwaway: the real screens with amounts no story draws. ?rows=60 fills the list, ?absent marks everyone absent.
import '@/styles/main.scss';
import React from 'react';
import { createRoot } from 'react-dom/client';
import ReflectionsJourney from '@/flows/toolkit/reflections/ReflectionsJourney.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { REFLECTIONS_PAGE, REFLECTION_SESSION } from '@/flows/toolkit/fixtures.js';

const query = new URLSearchParams(window.location.search);
const rows = REFLECTIONS_PAGE.owed.reflections;
const last = rows.at(-1);
while (rows.length < Number(query.get('rows') ?? 0)) rows.push({ ...last, id: `extra-${rows.length}`, date: `Mon, Oct ${(rows.length % 28) + 1}` });

const absent = { ...REFLECTION_SESSION, students: REFLECTION_SESSION.students.map((s) => ({ ...s, attendance: 'Absent', engagement: null })) };

createRoot(document.getElementById('root')).render(
    <div style={{ blockSize: '100vh' }}>
        {query.has('absent') ? <ReflectionFlow session={absent} /> : <ReflectionsJourney />}
    </div>,
);
