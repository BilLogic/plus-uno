---
embodiment: ide
summary: The reuse ladder (use, arrange, local component, core candidate) and when a build makes a local piece on PLUS components and ui-sdk.
---

# Local components and the reuse ladder

## The reuse ladder

Take the lowest rung that does the job. Each rung is allowed; none needs permission:

1. **Use.** A container slot or a component as it is, through its props.
2. **Arrange.** Existing components placed in a slot — JSX in the screen.
3. **Local component.** A named component in the build's own `components/` folder (`prototypes/<slug>/src/components/`; for a Screen or Flow, beside its other Parts), when an arrangement is used twice in the build or carries its own state or behavior. Built from existing components and tokens; where no PLUS component has the interactive behavior, `docs/engineering/ui-sdk.md` § Pick the path says what to build on (`ds/no-raw-control`, hard rule 5).
4. **Core candidate.** A local component on its second use. Keep it local so the build proceeds, record the gap in the artifact manifest or the PR, and file a `uno-maintain` intake for the missing core component; Bill approves the move.

Match the rung to each component's usage note: reach for a local composition when forcing a core component goes against its usage rule (such as a bare `Select` where Filtering calls for `FilterButton`, a `Table` used for layout, or a `Modal` where a `Panel` belongs).
