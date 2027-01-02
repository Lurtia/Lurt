# Lurt design rules

Lurt is its own library. It must not look like Material Design.

## Look
- Few borders; depth comes from shadows, and in dark from surfaces that step up from near black.
- The accent (cobalt blue) is for actions and the active state only.
- Dark and light themes; every component works in both. Use semantic tokens (`theme.json`), never palette values.
- Fonts: Inter for UI, JetBrains Mono for code. Icons: Lucide.

## Shape and spacing
The values below are the defaults of [the theme variables](../theming.md). They replace the corners written in the component pages of the export.

- Buttons, inputs and other controls are fully rounded. Checkboxes use 6px.
- Cards, panels and popups use 24px.
- Keep radii concentric: inner radius = outer radius - gap. Nested surfaces are 8px apart, so the steps are 24, 16 and 8px.
- No 1px outline around a card. The outlined card is there for who asks for it.
- A multi-line field (textarea, wrapped combobox) uses a fixed radius (24px), not a pill. This holds for the textarea too, although the Figma component says 20px.
- Segmented tiles (tables, tile tab bar, grouped lists): 2px between items, small inner corners (6px), large outer corners (16px).
- Items with a background are always separated by a gap, never by a 1px line. Exception: the plain table (`variant="plain"`) uses lines, has no surrounding card, and its rows have 6px radius with 2px from the line.
- File tiles are 6px apart.
- Button groups: full pill outside, 6px inner corners, 2px between buttons. This holds for vertical and split groups.
- A tags input stays on one line as a pill; one that wraps to more lines uses the fixed 24px radius.
- A form is a column of fields with 16px between them.
- Menus are roomy: padding 8, gap 4, items 40px high with a 16px corner.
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
- Lines and arcs (stepper, progress, spinner) are at least 4px with round caps. The field loading line is the exception: 2px.
- Date range: a continuous pale `accent-soft` band with full circles at both ends.
- Docked icon rail: hover expands only the hovered item, as a 44px pill with the same height, left edge and icon axis as the active circle, with the `float/label` shadow.
- Tooltips and floating labels use `float/label`.
- No decorative ghost layers behind cards.
- Avatars in lists use different colours (`avatar-*` tokens). An avatar without a colour is grey.
- A card is a plain surface unless it is interactive.
- Pagination has a fixed number of slots, 2 × `siblingCount` + 5, so its width does not change between pages. Where long numbers would not fit, `siblingCount` counts as less.
- An alert dialog has no close button: the answer is one of its two buttons.
- A hover card never holds anything that cannot be reached elsewhere.
- A scroll area has its own thin scrollbar; under the pointer the thumb grows and a track appears.
- A collapsible is one region under its own trigger; several in a set are an accordion.

## Loading fields
- A field that is loading shows an indeterminate line inside it, never a spinner: 2px at every size, round ends, `accent`, no track. The segment is about 35% of the line and travels left to right, the other way in a right-to-left layout. One pass takes 1.4s: the segment leaves slowly, speeds up and arrives slowly again, on the curves of the spinner's turn, between 0.45 and 1.55 of its average speed, so it never stops and one pass runs into the next without a seam.
- The line ends 5px above the field's bottom edge, 3px inside the 2px focus border, and stays there when the field is resting, focused or in error. It is 24px in from both sides.
- Text, icons, clear and reveal buttons stay as they are. Nothing moves or resizes when loading starts.
- Where addons, tags, chips or filled buttons sit in the bottom strip (input group, tags input, combobox, number input, chat composer), the line spans only the text area between them and follows it as it changes. A wrapped tags input has its tags above the strip and keeps the 24px inset.
- A multi-line field reserves the strip, so scrolled text never passes behind the line.
- A field with no component of its own uses the one of its parts: date and time fields are a text field; the search box of a select menu and of the command palette takes the same line.
- OTP input has no line. Its circles light up in `accent` one after another, left to right, 120ms (`duration/fast`) apart, in a 1.4s loop. Each rises over 120ms to a 1px accent border with a 1px inner accent ring, and fades over 240ms (`duration/base`), with `easing/standard`. All circles rest from 960ms until the loop ends. Digits stay and nothing moves.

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

- With `prefers-reduced-motion`, nothing moves, scales or changes size; fades and colour changes stay. Decorative loops (shimmer, pulse) stop. A spinner keeps turning, at a steady pace, because it is the only sign of progress. For the same reason the field loading line keeps travelling, also at a steady pace, and the OTP wave, which only changes colour, keeps running.
