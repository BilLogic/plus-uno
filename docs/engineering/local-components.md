---
embodiment: ide
summary: The reuse ladder (use, arrange, local component, core candidate) and when a prototype builds a local piece on PLUS components and ui-sdk.
---

# Local components and the reuse ladder

## The reuse ladder

Take the lowest rung that does the job. Each rung is allowed; none needs permission:

1. **Use.** A container slot or a component as it is, through its props.
2. **Arrange.** Existing components placed in a slot — JSX in the screen.
3. **Local component.** A named component in the build's own `components/` folder (`prototypes/<slug>/src/components/`), when an arrangement is used twice in the build or carries its own state or behavior. Built from existing components and tokens; new interactive behavior is built with the `ui-sdk` skill, by `docs/engineering/ui-sdk.md` (`ds/no-raw-control`, hard rule 5).
4. **Core candidate.** A local component that another area would use unchanged. Keep it local so the build proceeds, record the gap in the artifact manifest, and file a `uno-maintain` intake for the missing core component.

Match the rung to each component's usage note: reach for a local composition when forcing a core component goes against its usage rule (such as a bare `Select` where Filtering calls for `FilterButton`, a `Table` used for layout, or a `Modal` where a `Panel` belongs).
