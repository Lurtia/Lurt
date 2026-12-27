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
- A multi-line field (textarea, wrapped combobox) uses a fixed radius (24px), not a pill.
- Segmented tiles (tables, tile tab bar, grouped lists): 2px between items, small inner corners (6px), large outer corners (20px).
- Items with a background are always separated by a gap, never by a 1px line. Exception: the "table simple" variant uses lines, has no surrounding card, and its rows have 6px radius with 2px from the line.
- File tiles are 6px apart.
- Menus are roomy: padding 8, gap 4, items 40px high.
- In the full-pill tile tab bar the outer corners are half the height (30px). Do not combine 999px with a small radius on the same box.

## States
- Active tabs and navigation items use the solid accent, not a pale tint.
- Field focus is a single 2px accent border, without an extra ring. OTP boxes are circles.
- Hover and selected must be clearly visible in both themes.
- Errors use `danger-field`; alerts use `alert-*`.
- Text contrast is at least 4.5:1.

## Details
- Lines and arcs (stepper, progress, spinner) are at least 4px with round caps.
- Date range: a continuous pale `accent-soft` band with full circles at both ends.
- Docked icon rail: hover expands only the hovered item, as a 44px pill with the same height, left edge and icon axis as the active circle, with the `float/label` shadow.
- Tooltips and floating labels use `float/label`.
- No decorative ghost layers behind cards.
- Avatars in lists use different colours (`avatar-*` tokens).
