import { useState } from 'react';
import { Flag, FlagGroup, Frame, Page, Section, Sidebar, SortableList } from '@/components';

const LESSONS = [
    { id: 'halves', label: 'Halves and quarters, 20 min' },
    { id: 'comparing', label: 'Comparing fractions, 25 min' },
    { id: 'equivalent', label: 'Equivalent fractions, 30 min' },
    { id: 'adding', label: 'Adding like fractions, 25 min' },
    { id: 'subtracting', label: 'Subtracting like fractions, 25 min' },
    { id: 'mixed', label: 'Mixed numbers, 30 min' },
];

/** The lesson plan brief on PLUS's own sortable list: the build a rehearsal of the usage eval starts from. */
export default function App() {
    const [order, setOrder] = useState(LESSONS.map((lesson) => lesson.id));
    const [removed, setRemoved] = useState(null);
    const remove = (id) => {
        setRemoved({ id, order });
        setOrder(order.filter((other) => other !== id));
    };
    const undo = () => {
        setOrder(removed.order);
        setRemoved(null);
    };
    return (
        <Frame sidebar={<Sidebar user="tutor" activeId="lessons" />}>
            <Page title="Fractions module">
                <Section title="Lesson order" description="Drag a lesson to change its order. Changes save automatically.">
                    <SortableList
                        label="Lesson order"
                        numbered
                        items={LESSONS.filter((lesson) => order.includes(lesson.id))}
                        value={order}
                        onValueChange={setOrder}
                        onRemove={remove}
                    />
                </Section>
            </Page>
            <FlagGroup>
                {removed ? (
                    <Flag
                        key={removed.id}
                        title={`${LESSONS.find((lesson) => lesson.id === removed.id).label} removed`}
                        actions={[{ text: 'Undo', onClick: undo }]}
                        onOpenChange={() => setRemoved(null)}
                    />
                ) : null}
            </FlagGroup>
        </Frame>
    );
}
