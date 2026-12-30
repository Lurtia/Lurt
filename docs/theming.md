# Theming

The theme is CSS variables. Set them in your own stylesheet; nothing needs rebuilding, with Tailwind or without.

## Light, dark and the system

A page is dark when the system is, until the app picks a theme:

| On `<html>` | Theme |
|---|---|
| nothing | follows `prefers-color-scheme` |
| `class="light"` or `data-theme="light"` | light |
| `class="dark"` or `data-theme="dark"` | dark |

Put the class or attribute on `<html>`, so that popups rendered on `<body>` get it too. A part of the page can take the other theme the same way. An app that is light only should say so with `data-theme="light"`.

With Tailwind, `theme.css` makes your own `dark:` utilities follow the same rule, the system included.

## Primary colour

```css
:root {
  --lurt-primary-color: #0f766e; /* turquoise, on light */
  --lurt-primary-color-dark: #2dd4bf; /* and on dark */
}
```

That is the whole change. Hover, pressed, the soft fills, selected rows, focus rings and the first chart colour are mixed from it. Without `-dark`, the dark theme uses the light value.

In browsers with relative colour syntax the library also keeps the result readable: text on a primary fill turns white or black, and the colour used as text or as a focus ring is darkened on light and lightened on dark as far as contrast needs. A fill darkens under the pointer on light and lightens on dark, or the other way round where its text would become hard to read. To choose the text colour yourself, set `--lurt-on-primary-color` and `--lurt-on-primary-color-dark`.

The status colours work the same way:

| Variable (each also with `-dark`) | Family |
|---|---|
| `--lurt-primary-color` | accent, its states and soft fills, focus rings, selection |
| `--lurt-success-color` | success text, soft fill, alert, progress |
| `--lurt-warning-color` | warning text, soft fill, alert, progress |
| `--lurt-danger-color` | danger button and its states, soft fill, field and alert, focus ring |
| `--lurt-info-color` | info text, soft fill, alert |
| `--lurt-on-primary-color`, `--lurt-on-success-color`, `--lurt-on-danger-color` | text on those fills |

A status colour is also a text colour, so it is darkened or lightened where it would be too faint.

Set these on `:root`, or on an element that has a theme class or `data-theme`: the colours are worked out there.

## Other colours

Every colour is a token, `--lurt-<name>`, named in [theme.json](design/tokens/theme.json): `--lurt-bg`, `--lurt-surface`, `--lurt-surface-raised`, `--lurt-text`, `--lurt-text-muted`, `--lurt-line` and so on. Override a token per theme, after the library's stylesheet:

```css
:root,
.light,
[data-theme='light'] {
  --lurt-bg: #faf8f5;
}

.dark,
[data-theme='dark'] {
  --lurt-bg: #100e0c;
}

/* And when the dark theme comes from the system. */
@media (prefers-color-scheme: dark) {
  :root:not(.light, .dark, [data-theme='light'], [data-theme='dark']) {
    --lurt-bg: #100e0c;
  }
}
```

Check text contrast (4.5:1) after changing surfaces or text.

## Fonts

| Variable | Default | What it sets |
|---|---|---|
| `--lurt-font` | Inter | everything that is not code |
| `--lurt-font-mono` | JetBrains Mono | code blocks, inline code and `font-mono` |

Each takes a whole `font-family` list, so end it with a generic family:

```css
:root {
  --lurt-font: 'Geist', system-ui, sans-serif;
  --lurt-font-mono: 'Geist Mono', ui-monospace, monospace;
}
```

Set them on `:root`: the page takes its font there, and everything inherits it. Load the fonts yourself. A variable that another tool puts on `<body>`, as `next/font` can with its class there, is not seen from `:root`: put that class on `<html>`.

`styles.css` brings Inter and JetBrains Mono with it, and a browser downloads neither if nothing uses it. With Tailwind, leave out `@import '@lurtia/lurt/fonts.css'` once you have set both. Overriding `--font-sans` in your own `@theme` still works.

## Corners and spacing

| Variable | Default | What it sets |
|---|---|---|
| `--lurt-radius` | `1.5rem` (24px) | cards, panels, popups, dialogs |
| `--lurt-gap` | two spacing units (8px) | the space between nested surfaces |
| `--lurt-radius-control` | `9999px` | buttons, fields, chips, pills |
| `--lurt-radius-mark` | `0.375rem` (6px) | checkboxes, keys, inner corners of tiles |
| `--lurt-spacing` | `0.25rem` (4px) | the unit of every padding, gap and size |

Corners are concentric: each surface inside another takes the gap off its corner, so the steps are 24, 16 and 8px. `--lurt-radius-nested` and `--lurt-radius-inner` override the last two.

```css
:root {
  --lurt-radius: 14px;
  --lurt-gap: 6px; /* 14, 8, 2 */
  --lurt-radius-control: 8px;
}
```

Shapes that are round by nature stay round: avatars, radios, switches, spinners, dots. The drum of the time wheel keeps its size.

With Tailwind the same steps are utilities: `rounded-xl` (panel), `rounded-lg` (nested), `rounded-md` (inner), `rounded-xs` (mark), `rounded-control`, `p-surface` and `gap-surface`.

### Nested surfaces

Pad a surface by the gap when it holds other surfaces:

```tsx
<Card className="p-surface">
  <Card variant="flat">…</Card> {/* 16px inside 24px */}
</Card>
```

A card in a card takes the next corner down by itself.

The Storybook pages under **Foundations/Theming** show these variables at work.
