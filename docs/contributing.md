# Adding a component

Read [design/rules.md](design/rules.md), then the component's page in [design/components](design/README.md). Sizes, spacing, colours and states come from that export; screenshots are for checking. [`forms/button`](../src/components/forms/button) is the reference.

## Where it goes

| Folder | Design pages |
|---|---|
| `forms` | 08 Buttons (done), 09 Inputs, 10 Select, 11 Checkbox, 12 Radio, 13 Switch, 28 OTP input, 29 Number input, 31 Date picker, 32 Slider, 43 Combobox, 45 File upload, 49 Time picker, 57 Color picker, 58 Rating, 74 Tags input |
| `overlays` | 21 Tooltip, 24 Modal, 30 Menu, 37 Popover, 38 Drawer, 47 Command palette |
| `navigation` | 17 Tabs, 18 Breadcrumbs, 19 Pagination, 20 Sidebar, 40 Navbar, 41 Bottom navigation, 42 Drawer layout, 44 Segmented control, 46 Stepper, 60 Link, 78 Navigation menu |
| `data` | 14 Avatar, 15 Badge, 16 Card, 25 Table, 26 Divider, 27 Keyboard key, 39 Accordion, 48 Stats and charts, 50 List, 51 Filters and bulk actions, 52 Timeline, 54 Chat, 55 Tree view, 56 Kanban, 59 Carousel, 61 Code block, 63 Pricing, 70 Tag and Chip |
| `feedback` | 22 Alert, 23 Toast, 33 Progress, 34 Spinner, 35 Skeleton, 36 Empty state, 53 Notification center, 62 Banner |
| `typography` | 81 Text and Heading |
| `layout` | 82 Layout primitives |

Stay inside your folder. `src/index.ts`, `package.json`, the theme, the test setup and the [browser harness](quality.md#browser-tests) are already wired up. Add a dependency only together with the component that uses it. If you need a component from another folder that does not exist yet, take it as a `ReactNode` prop instead of writing a private copy.

## Files

```
src/components/<group>/
  index.ts            export * from './<component>';
  styles.css          keyframes or @utility rules of this group
  <component>/
    <component>.tsx
    <component>.stories.tsx
    <component>.test.tsx
    <component>.e2e.ts     browser tests (Playwright)
    <component>.ssr.tsx    server-render fixtures, for exports without one
    <component>-variants.ts  cva functions, without 'use client'
    index.ts          the public exports
```

A component with a heavy dependency does not join `src/index.ts`: it gets an entry of its own, such as `src/markdown.ts`, listed in `tsdown.config.ts` and in the `exports` of `package.json`, and its dependencies are optional peers. `pnpm check:package` fails if the main entry reaches one.

## API

- File names in `kebab-case`, components in `PascalCase`. Values are the Figma ones in lower case, and defaults are the Figma defaults. Prop names follow [the table below](#names), which wins where the Figma property is called something else (`Type` is `variant`).
- Start from the Base UI part when there is one, and pass its props through. `className` is a string, merged last with `cn`.
- Put `'use client'` on files that use hooks or Base UI. Functions a Server Component may call, such as `cva` variants, go in a file without it. Import with relative paths.
- Control it both ways where it holds state (`value` / `defaultValue` / `onValueChange`), as Base UI does.

### Names

One concept has one name, in every component. Look here before naming a prop, a type or a value; add a row when you bring in a new concept. Types are named after their prop (`variant` → `ModalVariant`), and `data-*` attributes that repeat a prop after it too (`data-orientation`).

| Concept | Name | Not |
|---|---|---|
| The side of an anchor, a screen or a panel that something sits on | `side` (`top`, `bottom`, `left`, `right`), with `align`, `sideOffset` and `alignOffset` as in Base UI | `placement` |
| A fixed place on the screen, both axes at once | `position` (`bottom-right`), of `ToastProvider` | `placement`, `side` |
| One of a component's forms: its look, its parts or a preset | `variant` | `type`, `kind` |
| The colour of a meaning | `tone` (`neutral`, `accent`, `success`, `warning`, `danger`, `info`) | `color`, `variant` |
| One of the ways a component works | `mode` (`range`, `typed`, `preview`) | `type` |
| The axis it runs along | `orientation` (`horizontal`, `vertical`) | `direction` (that is `ltr` and `rtl`), `layout` |
| A named arrangement that says more than the axis | `layout` (`nested`, `centered`) | `variant` |
| How big it is | `size` (`xs` … `2xl`) | |
| How tightly the same thing is packed | `density` (`default`, `compact`) | `size` |
| Where something stands at the moment | `status` (`online`, `uploading`, `invalid`) | `state` |
| Waiting for something | `loading`, and `loadingLabel` for what is heard | `pending`, `busy` |
| The item of where the user is (`aria-current`) | `current` | `active` |
| The item the pointer or the keyboard is on | `active` (`activeKey`, `activeIndex`) | `current` |
| What the user has chosen | `value`, `selected`, `checked`, `pressed` | |
| The name of something | `label`; `name` for a person or a file | |
| Its heading, and the line under the heading or under a label | `title`, `description` | `message`, `subtitle` |
| Under a form control: help, and what is wrong | `helper`, `error`; `message` on `Field`, coloured by its `status` | |
| The text or name of a built-in control | `<what>Label` (`closeLabel`); a function where it depends on data (`pageLabel(page)`) | `get<What>Label` |
| A sentence that is shown or announced | `<what>Message` | `<what>Label` |
| Many built-in words | `labels`, one object | |
| Nothing to show: one line, a title with a line, or your own node | `emptyMessage`; `emptyTitle` and `emptyDescription`; `empty` | `emptyLabel` |
| An X on a surface that can be shut, possibly in other ways too | `closeButton`, `closeLabel`, `open` and `onOpenChange` | `dismiss`, `closable` |
| An item that can be taken out of a collection | `removable`, `onRemove`, `removeLabel` | `closable` |
| A value that can be emptied | `clearable`, `clearLabel` | `removable` |
| Something else the user is offered | `<verb>able` (`copyable`, `searchable`) | `allow<Verb>` |
| A part that can be turned on or off | the name of the part (`arrow`, `chevron`, `handle`, `toolbar`); `show<Part>` only where that name is taken (`showValue`) | |
| Icons and other things before and after the words | `icon`, `leadingIcon`, `trailingIcon`, `leadingAddon`, `trailingAddon` | `left…`, `right…` (they swap in right-to-left) |
| One control beside something, and a row of them | `action`, `actions` | `footer` |
| A popup as a sheet from the bottom edge | `sheetOnPhones` on a phone, `sheet` on every screen | `popup` |
| `Intl` options, and your own writing of a value | `format`; `format<What>` for a function | `formatOptions` |
| What identifies an item | `value` for a choice, `id` for a record, `key` for a series of data | |
| A heading inside a component, and a text style of one | `headingLevel` (1 … 6); `level` of `Heading` and `EditableTitle` | |
| Reading something out of your data | `get<What>` (`getRowKey`, `getPageHref`) | |
| The same look or shape, in any component | the same value: `outline`, `plain`, `tiles`, `soft`, `compact` | `outlined`, `simple`, `tiled` |

`type` stays only where it belongs to the platform or to Base UI: the `type` of a button or an input, the MIME type of a file, the `type` of a toast. The state of what a component holds is `x`, `defaultX` and `onXChange`.

## Styling

- Tailwind classes, joined with `cn`; `cva` for variants. No hex values, no `dark:` colour overrides: the tokens switch themselves.
- Colours are the names in `theme.json`: `bg-surface`, `text-text-muted`, `border-line-input`, `bg-accent-soft`, `bg-surface-elevation-2`. The few the library adds to them (`accent-soft-hover`, `accent-soft-pressed`, `accent-text`) are in [the token generator](../scripts/generate-tokens.mjs). `text-accent` paints with `accent-text`, which is lighter than the fill in dark; where a shape has to match an accent fill, use `text-[var(--lurt-accent)]`.
- A project recolours, reshapes and respaces the library with [a few variables](theming.md). Do not write a value a variable stands for: no hex colour, no radius or padding in pixels. `src/styles/theme.test.ts` checks it. `bg-swatch-*` is for the colour picker.
- Hover is `surface-hover` on a surface (`bg`, `surface`, `surface-raised`) and `row-hover` on a tinted fill (`row`, `surface-inset`), where `surface-hover` is the same colour or close to it. Pill tabs are the exception: Figma gives them `surface-pressed`.
- Type is the Figma text style with `/` as `-`: `label/sm` → `text-label-sm`, `body/md/medium` → `text-body-md-medium`, `body/md/regular` → `text-body-md`. `code/*` also needs `font-mono`.
- Spacing is Tailwind's 4px scale: 2px `0.5`, 8px `2`, 12px `3`, 16px `4`, 24px `6`.
- Radii are theme steps. Surfaces: `rounded-xl` (24, a card, panel or popup), `rounded-lg` (16, what is nested in it, `p-surface` away), `rounded-md` (8, the level below), `rounded-snug` (20, 4px inside a panel). Controls: `rounded-control` for a pill, `rounded-control-sm`, `-md`, `-lg` for one that keeps its corner when it wraps (16, 20, 24). `rounded-xs` (6) for checkboxes, keys and inner tile corners, `rounded-sm` (4) for a focus ring round text. `rounded-full` is only for what is round by nature: an avatar, a radio, a dot.
- A padding in pixels, such as Figma's less a border, is written from the unit: `px-[calc(--spacing(4)-1px)]`. A gap a script needs is read from the element, not written as a number.
- Effect styles: `shadow-elevation-1`, `shadow-soft-3`, `shadow-inset-1`, `shadow-float-label`, `shadow-focus-accent`, `blur-2`, `backdrop-blur-2`.
- Focus is `outline-hidden focus-visible:shadow-focus-accent`. Fields use a 2px accent border instead (see the rules).
- Forced colours drop that shadow, and `outline-hidden` alone does not stand in for it: its outline is drawn there at rest too, so focus looks like rest. The [base styles](../src/styles/base.css) widen it in the highlight colour, but only on the focused element that has the class `outline-hidden`; where a container clips it, move it inside with `forced-colors:focus-visible:-outline-offset-4`. A control that draws its own border there takes `forcedColorsEdge` from `forms/choice`, so that the outline at rest is not seen as a second ring. Rows of a navigation or a pagination take `rowFocusRing` from `lib/focus-ring`, which draws no outline at rest, where it would run into the next row. When something else shows focus (a wrapper, a pseudo-element, a `focus-visible:outline-hidden` or `outline-none` part), give it `forced-colors:` outline classes of its own. Either way, check it with `expectFocusVisible` under `emulate.forcedColors`.
- A touch screen (`pointer: coarse`) needs 44×44 to press. A control drawn smaller takes `touch-target`, a hit area that is not seen ([touch.css](../src/styles/touch.css)); it needs a positioned box (`relative`) and no `::after` of its own, and an ancestor that clips it takes the area away. A field or a row in a list grows instead: `pointer-coarse:min-h-11`.
- Every portalled layer (backdrop, dialog, popover, menu, tooltip) uses `z-modal`, so DOM order stacks them and a select inside a dialog stays on top. Toasts use `z-toast`, sticky bars `z-sticky`.
- Icons are Lucide, passed in as elements; size them with a wrapper, as `iconSlot` does.
- In raw CSS use the `--lurt-*` variables (`var(--lurt-accent)`, `var(--lurt-duration-base)`).

## Motion

Put one `motion-*` utility on the element that changes. They set the transition, the hidden state and reduced motion, from [theme tokens](../src/styles/motion.css). Do not add your own `transition-*`, `duration-*` or `ease-*` on the same element.

Where no `motion-*` utility fits, a component-specific transition may live in the group's `styles.css` as its own utility or keyframes, built on the `--lurt-duration-*` and `--lurt-ease-*` variables and handling reduced motion itself.

| Utility | For |
|---|---|
| `motion-state` | anything with hover, press, focus, checked or selected |
| `motion-pop` | tooltip, hover label, popover, menu, select and combobox popups |
| `motion-dialog`, `motion-backdrop` | dialog popup and its backdrop |
| `motion-drawer-right` / `-left` / `-top` / `-bottom` | drawer and sheet popups |
| `motion-from-top` / `-bottom` / `-left` / `-right` | toasts, banners, alerts, floating bars |
| `motion-fade` | plain fade |
| `motion-collapse` | `Accordion.Panel`, `Collapsible.Panel` (padding goes on a child) |
| `motion-collapse-x` | a fixed-width item joining or leaving a row; set `--collapse-gap` |
| `motion-swap` | stacked alternatives; mark the hidden one `data-inactive` |
| `motion-indicator` | the sliding pill or underline |

- Base UI parts set `data-starting-style` and `data-ending-style` themselves; the utility is all you add. Do not turn transitions off on `data-instant`.
- For anything rendered conditionally by you, wrap it: `<Presence present={open}><div className="motion-from-bottom">…</div></Presence>`. `{open && …}` alone vanishes abruptly.
- Indicators: `Tabs.Indicator` works as is; elsewhere use `useIndicator`.
- Working examples: [`src/stories/motion.stories.tsx`](../src/stories/motion.stories.tsx) (Storybook: Foundations/Motion).

## Stories

Title `Group/Component`. Give each component a `Playground` with controls and one story that lays out the variants and states like the Figma page; `StateMatrix` and `pseudoStates` from [`src/stories`](../src/stories/state-matrix.tsx) force hover, press and focus. Check it against the screenshots in light and dark (toolbar theme switch).

## Tests

Vitest with Testing Library, next to the component. Test what a user does: roles and names, keyboard, controlled and uncontrolled values, disabled, and that closing or removing works. jsdom has no transitions, so exits finish at once; use `waitFor`.

## Before you finish

Go through the [definition of done](quality.md), then:

```sh
pnpm check         # typecheck, test, build, package, build-storybook
pnpm e2e:changed   # the browser tests of what you changed, axe included, in Chromium
pnpm e2e:all       # once, before the merge: everything, in three browsers
```

If another Storybook is running, start yours on a free port: `pnpm exec storybook dev -p 6007`.
