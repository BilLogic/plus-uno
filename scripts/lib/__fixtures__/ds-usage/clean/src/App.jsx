// A prototype that stays inside the design system.
import { Button, Frame, SectionMessage, Sidebar } from '@/components';
import './App.scss';

export default function App() {
  return (
    <Frame sidebar={<Sidebar user="tutor" activeId="home" />}>
      <div className="app" style={{ padding: 'var(--pad-x-md)' }}>
        <SectionMessage appearance="info" />
        <Button appearance="primary" spacing="compact" onClick={() => {}}>Go</Button>
        <i className="fa-regular fa-bell" />
      </div>
    </Frame>
  );
}
