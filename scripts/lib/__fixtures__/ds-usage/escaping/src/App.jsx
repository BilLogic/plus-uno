// A prototype that escapes the design system once per fail-level rule.
import { Buton } from '@/components';
import StatusTag from '@/components/tags/StatusTag';
import { Button, DynamicTable, Frame, Image, Section, Select } from '@/components';

export default function App() {
  return (
    <div style={{ padding: '12px' }}>
      <Button variant="primary" />
      <i className="fa-light fa-house" />
      <span style={{ color: 'var(--palette-neutral-1000)' }} />
      <span style={{ color: 'var(--ds-txt)' }} />
      <Section title="Queue" filters={[{ text: 'All', menu: () => <Select options={[]} /> }]} />
      <button type="button">Raw</button>
      <Image src="/a.png" alt="" size="cover" />
      <DynamicTable label="Queue" head={[{ key: 'name', content: 'Name' }]} rows={[]} />
      <Frame>Queue</Frame>
      <ul role="listbox" />
      <hr style={{ background: 'var(--ds-text)' }} />
    </div>
  );
}
