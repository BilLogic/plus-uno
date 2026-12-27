// What the synced bundle exports: every component, plus the screens and art for full-page starting points.
export * from '../design-system/src/components/index.js';
export { screens, renderScreen, art } from './extras/screens.jsx';
export * from './extras/blocks.jsx';
// Screen parts with a card of their own (extras/cards/): the badges and the shared student notes.
export { default as BadgeArt } from '../design-system/src/flows/training/certificates/BadgeArt.jsx';
export { default as MilestoneShelf } from '../design-system/src/flows/training/certificates/MilestoneShelf.jsx';
export { areaMilestones, tutoringMilestones } from '../design-system/src/flows/training/certificates/milestones.js';
export { default as SharedNotesSection } from '../design-system/src/flows/toolkit/reflection/SharedNotesSection.jsx';
export { sharedNotesOf } from '../design-system/src/flows/toolkit/reflection/sharedNotes.js';
// For finish.mjs, which runs the `play` of the stories that open a popup card.
export * as storyTest from './extras/storybook-test.js';
// The Logo docs drawings are story-only, so the barrel never imports their sheets.
import '../design-system/src/assets/Logo/LogoClearSpace.scss';
import '../design-system/src/assets/Logo/LogoConstruction.scss';
