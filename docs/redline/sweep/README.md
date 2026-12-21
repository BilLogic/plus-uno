# Redline sweep: result per layer

The rules for list axes, row pitch, sibling weight, tile inset and shared centers, run over every Storybook story (3,406) at 1440, 1280, 1024 and 768 wide. The folders beside this file hold the first pass, area by area: what was found, fixed and left.

This last pass found no layout to change. Every remaining finding is intended, and is accepted on its own story with a reason (`parameters.redline.accept`).

| Layer | Findings before | Stories | Not accepted after |
|---|---|---|---|
| Components | 29 | 4 | 0 |
| Patterns | 0 | 0 | 0 |
| Parts and Screens | 304 | 20 | 0 |
| Flows | 39 | 4 | 0 |

A finding is counted once per width.

## What is accepted, and why

| Where | Rule | Reason |
|---|---|---|
| Next 5 days tiles: Home, Today card, App journey | text-inset | The tiles stay as drawn by design. They share a narrow side column, so side padding is small, and widths and line breaks follow what each day holds. |
| Popup, Widths | text-inset | The story shows the width steps side by side. |
| Option row, Leading and trailing | list-axes | Tree rows are indented one step per level. |
| Popup select, Spacing | center-line | The story lines up two control heights at the top to compare them. |
| Text area, Subtle | center-line | The save status sits on the first line of a field that holds several lines. |
| Onboarding, Loading | center-line | The loaded title and count share a baseline, so their skeletons share a bottom edge. |

## Open

At 768 wide the last Next 5 days tiles run past the edge of their card. No redline rule measures this. The tiles stay as drawn until that is decided.
