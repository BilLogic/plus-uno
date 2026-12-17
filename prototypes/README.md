# Prototypes

No prototype lives on `main`; it hosts Storybook only.

The old Specs screens, the Vibe app, the Full Demo Walkthrough (id `1028`) and
the prototypes built on the old Specs code are on the `archive/legacy-ds`
branch. Their old URLs (`/home`, `/app`, `/demo`) redirect to Storybook.

The Specs set did not return. Flows replaced it: coded redesign Flows live in
Storybook under Flows (`design-system/src/flows/`) and Screens (`design-system/src/screens/`), built from the design system.

## Ritual

Experiments stay on feature branches + Deploy Previews → Notion. Start one with
`bash skills/uno-prototype/scripts/scaffold-prototype.sh <slug>`. What an
accepted experiment proves folds into the design system.
