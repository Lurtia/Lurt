# Lurt

React UI library. Design export: [docs/design](docs/design/README.md). Adding a component: [docs/contributing.md](docs/contributing.md).

## Use

With Tailwind CSS v4:

```css
@import 'tailwindcss';
@import 'lurt/theme.css';
@import 'lurt/fonts.css';
```

Without Tailwind:

```ts
import 'lurt/styles.css';
```

```tsx
import { Button } from 'lurt';

<Button variant="secondary" size="md">Cancel</Button>;
```

Dark theme: put `class="dark"` (or `data-theme="dark"`) on `<html>`, so that popups rendered on `<body>` get it too.

## Develop

```sh
pnpm install
pnpm storybook        # http://localhost:6006
pnpm test             # or pnpm test:watch
pnpm typecheck
pnpm build
pnpm build-storybook
pnpm check            # all four checks
pnpm tokens           # after docs/design/tokens changes
```
