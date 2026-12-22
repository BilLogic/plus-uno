# PLUS Design System

The PLUS component library, consumed inside this repository by Storybook and
the prototypes. It is private and unpublished; what ships outside the repo is the `@plus-uno/cli` package (ADR-047).

## Installation

Run `npm ci` at the repository root. That one install carries everything the
design system and its tests import; `design-system/package.json` holds only its
scripts and peer ranges. Run the suite with `npm run test:design-system`.

## Setup (CDN Resources)

Add these to your `index.html` `<head>`:

```html
<!-- Fonts via Google Fonts CDN -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,ROND@6..144,400..700,100&family=Google+Sans+Code:wght@400..500&display=swap" rel="stylesheet">

<!-- Font Awesome Icons -->
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css" rel="stylesheet">
```

## Usage

```jsx
import '@/styles/main.scss';
import { Button, SectionMessage, StatusTag, Accordion, Breadcrumb } from '@/components';

function App() {
  return (
    <div style={{ padding: 'var(--page-pad)' }}>
      <Button appearance="primary">Click me</Button>
      <SectionMessage appearance="success" title="Session logged">Your notes are saved.</SectionMessage>
      <StatusTag appearance="info">New</StatusTag>
      
      <Accordion items={[
        { value: "0", header: "Section", body: "Content" }
      ]} />
      
      <Breadcrumb items={[
        { text: "Home", href: "/" },
        { text: "Current Page" }
      ]} />
    </div>
  );
}
```

## Available components

`agent-views/components/index.md` lists every component that exists, and each component's `index.md` lists its props. Load the CDN resources before the design system CSS.

## Guidelines

See the `guidelines/` folder for detailed documentation.
