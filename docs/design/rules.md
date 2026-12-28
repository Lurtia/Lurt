# Lurt design rules

Lurt is its own library. It must not look like Material Design.

## Look
- Few borders; depth comes from shadows.
- The accent (cobalt blue) is for actions and the active state only.
- Dark and light themes; every component works in both. Use semantic tokens (`theme.json`), never palette values.
- Fonts: Inter for UI, JetBrains Mono for code. Icons: Lucide.

## Shape and spacing
- Buttons, inputs and other controls are fully rounded. Checkboxes use 6px.
- Cards and panels use 24px or 32px.
- Keep radii concentric: outer radius = inner radius + padding.
- A multi-line field (textarea, wrapped combobox) uses a fixed radius (24px), not a pill. This holds for the textarea too, although the Figma component says 20px.
- Segmented tiles (tables, tile tab bar, grouped lists): 2px between items, small inner corners (6px), large outer corners (20px).
- Items with a background are always separated by a gap, never by a 1px line. Exception: the "table simple" variant uses lines, has no surrounding card, and its rows have 6px radius with 2px from the line.
- File tiles are 6px apart.
- Button groups: full pill outside, 6px inner corners, 2px between buttons. This holds for vertical and split groups.
- A tags input stays on one line as a pill; one that wraps to more lines uses the fixed 24px radius.
- A form is a column of fields with 16px between them.
- Menus are roomy: padding 8, gap 4, items 40px high.
- A dropdown under a field is as wide as the field and centred on it (at least 160px), and grows from its centre.
- In the full-pill tile tab bar the outer corners are half the height (30px). Do not combine 999px with a small radius on the same box.

## States
- Active tabs and navigation items use the solid accent, not a pale tint.
- A pressed toggle uses the solid accent too.
- Field focus is a single 2px accent border, without an extra ring. OTP boxes are circles.
- Hover and selected must be clearly visible in both themes.
- Hover and pressed stay in the control's colour family: a blue control does not turn grey under the pointer.
- A hover hint sits under a sliding indicator, never over it.
- In a lined table, the lines next to a hovered row fade.
- Errors use `danger-field`; alerts use `alert-*`.
- Text contrast is at least 4.5:1.

## Details
- Lines and arcs (stepper, progress, spinner) are at least 4px with round caps.
- Date range: a continuous pale `accent-soft` band with full circles at both ends.
- Docked icon rail: hover expands only the hovered item, as a 44px pill with the same height, left edge and icon axis as the active circle, with the `float/label` shadow.
- Tooltips and floating labels use `float/label`.
- No decorative ghost layers behind cards.
- Avatars in lists use different colours (`avatar-*` tokens). An avatar without a colour is grey.
- A card is a plain surface unless it is interactive.
- Pagination has a fixed number of slots, 2 × `siblingCount` + 5, so its width does not change between pages.
- An alert dialog has no close button: the answer is one of its two buttons.
- A hover card never holds anything that cannot be reached elsewhere.
- A scroll area has its own thin scrollbar; under the pointer the thumb grows and a track appears.
- A collapsible is one region under its own trigger; several in a set are an accordion.

## Motion
Nothing appears, disappears or changes state abruptly.

- Hover, press, focus, checked and selected changes are transitioned.
- Whatever animates in also animates out: tooltips, hover labels, popovers, menus, dialogs, drawers, toasts, banners, alerts, accordion panels, and items added to or removed from a list.
- Entering and leaving is a fade, plus a small slide or scale where it helps. Drawers slide from their edge; accordion panels animate their height.
- The indicator of tabs, segments and navigation slides to the new item. In the bottom navigation it takes `slow`.
- A tab that is closed folds shut sideways and one that is added folds open; its panel fades. The indicator moves with them.
- Content that replaces other content in the same spot (icon to spinner, copy to check) cross-fades. When the two differ in height, the height eases too.
- Content that mounts inside a control does not move the layout.
- Items in an overlapping row (an avatar group) never change size when they join or leave.
- Text in a surface that changes width is clipped, never ellipsized.
- A switch thumb stretches while it is pressed.
- A checkbox mark draws itself in and retracts.
- A spinner speeds up and slows down as it turns.
- Durations and easings come from the motion tokens only. Exits are shorter than entrances:

| What | In | Out |
|---|---|---|
| Hover, focus, selection | `quick` · `standard` | same |
| Press | `instant` · `standard` | `quick` · `standard` |
| Tooltip, popover, menu, select | `quick` · `enter` | `fast` · `exit` |
| Dialog, command palette | `base` · `emphasized` | `quick` · `exit` |
| Drawer, sheet | `slow` · `emphasized` | `base` · `exit` |
| Toast | `slower` (480ms), with a soft start | `base` · `exit` |
| Banner, floating bar | `base` · `emphasized` | `quick` · `exit` |
| Accordion, indicator | `base` · `standard` | same |

- With `prefers-reduced-motion`, nothing moves, scales or changes size; fades and colour changes stay. Decorative loops (shimmer, pulse) stop. A spinner keeps turning, at a steady pace, because it is the only sign of progress.
