# Definition of done

A component is done when every point below holds, or the reason it does not apply is written next to its tests. "It looks right in the story" is not evidence: each point is checked by a test, an axe run or a frame recording.

Design values come from [the export](design/README.md), behaviour from [the rules](design/rules.md), and the interaction pattern from the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) (APG). Where the design and accessibility disagree, do not pick silently: report it.

## Checklist

### Semantics and keyboard
- [ ] **ARIA pattern.** The component follows its APG pattern (table below): roles, states (`aria-expanded`, `aria-selected`, `aria-checked`, `aria-current`, …) and relations (`aria-controls`, `aria-labelledby`, `aria-describedby`). Native elements where they exist. Base UI provides most of it; test it anyway.
- [ ] **Keyboard.** Every pointer action has a key. Tab order follows reading order; composite widgets use arrows, Home and End and are one Tab stop. Escape closes the topmost layer only.
- [ ] **Focus visibility.** Every focusable part shows focus with the keyboard, in both themes and in forced colours.
- [ ] **Focus placement and return.** A popup moves focus in as APG says, modals trap it, and closing returns it to the trigger. Removing the focused item (dismiss, delete) leaves focus somewhere sensible, never on `<body>`.
- [ ] **Accessible names.** Every control has one, icon-only ones included, and it contains the visible text. Built-in strings (`closeLabel` and the like) can be replaced, for translation.
- [ ] **Status messages.** What appears without taking focus (toast, alert, loading, result count) is announced, once.

### Visual
- [ ] **Contrast**, both themes: text 4.5:1, large text 3:1, and 3:1 for focus rings, borders and icons that carry meaning. Disabled controls are exempt; if axe flags their text, mark it disabled or exclude it with a comment.
- [ ] **Target size** at least 24×24 CSS px (`expectTargetSize`), or spaced so a 24px circle on it touches no other target. On a touch screen it is 44×44 (`src/styles/touch.e2e.ts`).
- [ ] **Forced colours.** Boundaries, the focus ring, selected and checked states and icons stay visible. Shadows and background colours are dropped there, so a state shown only by them needs a `forced-colors:` style.
- [ ] **RTL.** Logical properties (`ms-`, `pe-`, `start-`, `text-start`), mirrored directional icons, arrows and slide directions, and reversed arrow keys.
- [ ] **200% zoom and 320px width.** Nothing is cut off or overlaps, and the page does not scroll sideways (tables may scroll inside their own box).
- [ ] **Touch.** Works with taps; nothing is reachable by hover only; swipe where the design has it.

### Motion
- [ ] Whatever animates in also animates out, with the tokens from [the rules](design/rules.md) ("Motion").
- [ ] **Frame by frame.** Every animation is recorded with `recordMotion` and passes `expectSmooth`: no jumps, jitter or backward movement, and the last frame equals the settled layout. That includes opening, closing, reversing halfway and content changing size.
- [ ] **Reduced motion.** Nothing moves, scales or resizes; fades and colour changes stay (`expectSmooth(recording, { reducedMotion: true })`).

### API and behaviour
- [ ] **Controlled and uncontrolled** for every piece of state (`value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`), and a controlled value the parent refuses to change stays put.
- [ ] **Names.** Props, types and values use [the names of the library](contributing.md#names): one concept, one name.
- [ ] **Forwarding.** `ref` reaches the DOM element; `className`, `style`, `id`, `data-*`, `aria-*` and event handlers reach it too, and the caller's handler does not replace the component's.
- [ ] **Forms.** A form control submits with its `name`, resets with the form, and supports `required` and validation.
- [ ] **SSR.** No `window` or `document` during render, ids from `useId`, `'use client'` where needed. `src/ssr.test.tsx` renders every export; add new exports' fixtures in `<component>.ssr.tsx`. Functions a Server Component may call (`cva` variants) live in a module without `'use client'`.
- [ ] **Content.** Very long words and texts, empty strings, no items, one item, hundreds of items, and missing optional parts.
- [ ] **Edge cases.** Disabled (as a whole and per item), loading, error, double activation, fast repeated toggling, items added or removed while open or focused, unmounting mid-animation, nesting (a popup in a dialog), Strict Mode.

### Evidence
- [ ] **Tests.** `<component>.test.tsx` covers roles and names, keyboard, controlled and uncontrolled, disabled, forwarding and the edge cases, with `expectNoA11yViolations` on the states stories do not show (open, invalid). `<component>.e2e.ts` covers focus, motion, reduced motion, forced colours, RTL, zoom and touch in Chromium, Firefox and WebKit.
- [ ] **Stories.** `Playground` with controls, the Figma matrix, and one story for each thing worth looking at: long content, empty, motion. `pnpm test:a11y` passes in both themes.
- [ ] **TSDoc** on every public prop and exported type, with `@default` where there is one.
- [ ] `pnpm check` passes, and before the merge every browser test does (`pnpm e2e:all`).

## Patterns

| Component | APG pattern |
|---|---|
| Button, IconButton | [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/); `unavailable` keeps it in the Tab order with `aria-disabled` and the reason as its description |
| TextField, Textarea | native input and textarea with a label, description and error |
| Select | [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) (select-only; searchable: with a listbox popup) |
| Combobox | [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) with a listbox popup |
| NumberInput | [Spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) |
| OtpInput | native inputs in a named group |
| DatePicker, DateRangePicker | [Date picker combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/): a combobox that opens a dialog |
| Calendar | [Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/), with the keys of the [date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) |
| EventCalendar | month: [Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) with the selected day's events listed under it; week: lists of buttons, the days one Tab stop |
| DatePresets | [Radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) |
| TimeField | native input with a button that opens a [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| TimePicker, TimeSlot | [Spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) (wheel, typed); [Radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) (slots, AM or PM of typed) |
| Dropzone, FileUpload, FileRow, FileRowList | a [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) for the native file input; the files a list, each upload a `progressbar`, changes a `status` |
| ChatComposer | native textarea and buttons; the attached files a list, changes a `status` |
| Checkbox | [Checkbox](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/) |
| Radio, SegmentedControl, SwatchPicker | [Radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) |
| Switch | [Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) |
| Accordion | [Accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) |
| Table, NativeTable, DataTable | [Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/); a grid only if cells are navigated with arrows |
| Card | a link or button when interactive, otherwise no role |
| BarChart, LineChart, ScatterChart | one focusable [Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) that moves over the points; the values also in a table for screen readers |
| VirtualList | a list with `aria-posinset` and `aria-setsize`, or table rows with `aria-rowindex`; one Tab stop moved with the arrow keys |
| Alert | [Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) |
| Toast | [Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) / status live region |
| Progress, Spinner, Skeleton | `progressbar` or `status`; `aria-busy` on what is loading |
| Tooltip | [Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) |
| Modal | [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [Alert dialog](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/) |
| Drawer | [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); docked: navigation landmark |
| Popover | [Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) / non-modal dialog |
| CommandPalette | [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) with a [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) over its list |
| Picker | a button that opens a [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) with a [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) over its list |
| MarkdownEditor, RichTextEditor | [Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) over a multiline textbox; `/`, `@` and the characters of the caller open a [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)-like listbox that the textbox drives |
| CodeBlock | [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) for variants; a button and a `status` for copying |
| Markdown | semantics of its content |
| Menu, ContextMenu | [Menu and menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) |
| Tabs | [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) |
| Breadcrumbs | [Breadcrumb](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/) |
| TabLinks, Pagination, Sidebar, BottomNavigation | navigation landmark with `aria-current` |
| Carousel | [Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) without automatic rotation; its picker buttons with `aria-current` |
| ResizeHandle | [Window splitter](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/); Enter goes back to the default size instead of collapsing |
| Avatar, Badge, Divider, KeyboardKey, EmptyState | semantics of their content; images and separators named or hidden |

## Commands

```sh
pnpm install
pnpm exec playwright install chromium firefox webkit   # once per machine

pnpm test src/components/forms/button                  # Vitest for one component
pnpm e2e:changed                                       # while working: what you changed, in Chromium
pnpm e2e src/components/forms/button --project=webkit  # one component in one browser
pnpm test:a11y -g 'Forms/Button$'                      # axe on its stories, light and dark
pnpm check                                             # before you finish
pnpm e2e:all                                           # before a merge: everything, three browsers
```

### Which browser tests, when

The browser tests are the slow part, so two rules:

1. **While working**, run the tests of the components you changed, in Chromium only: `pnpm e2e:changed`.
2. **Before a merge**, run everything once in Chromium, Firefox and WebKit: `pnpm e2e:all`.

CI opens browsers only for the harness and the consumer check, never the component tests, so the second run is on whoever merges.

CI installs the browsers with `scripts/ci-install-browsers.sh`. It caches them, and the system packages they need, under the Playwright version and the runner's Ubuntu. If the Ubuntu mirror is too slow, the script stops the download and tries another mirror. The run then shows a warning, not a failure.

`pnpm e2e:changed` compares the checkout, uncommitted and new files included, with where it left `origin/dev` (`--base <ref>` or `E2E_BASE` for another ref). A change inside a component folder runs that component's `*.e2e.ts`, the tests and axe checks of the components and stories that import the changed file, however deep, and any test that opens one of those stories. Anything else that can reach the browser runs every test, still in Chromium: shared code (`src/lib`, `src/styles`, `src/test`, group files and folders without stories), design tokens, configuration, scripts, dependencies and deleted files. So changing a component that most stories use, such as Button, runs nearly everything. `--dry-run` says what would run; other arguments go to Playwright.

The browser tests serve a build of this checkout's Storybook on a free port, so parallel checkouts never meet. The build is kept in `node_modules/.cache/lurt-storybook/` under a fingerprint of everything that goes into it (every file git does not ignore, the installed dependencies, Node), and is reused until one of those changes. Variables:

| Variable | Effect |
|---|---|
| `STORYBOOK_PORT=6123` | serve on this port; fails if it is taken |
| `STORYBOOK_URL=http://127.0.0.1:6006/` | use a Storybook that is already running (yours: check it is this checkout) |
| `E2E_WORKERS=4` | parallel browsers; by default 2 to 6, fewer the busier the machine |
| `E2E_BASE=main` | what `pnpm e2e:changed` compares with |

## Unit tests

```tsx
import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import * as stories from './menu.stories';

it('has accessible stories', () => expectStoriesAccessible(stories));

it('is accessible when open', async () => {
  render(<Example defaultOpen />);
  await screen.findByRole('menu');
  await expectNoA11yViolations(); // document.body, so portals count
});
```

jsdom has no layout: contrast and size are checked in the browser only.

## Browser tests

Put them in `<component>.e2e.ts`. Everything comes from [`src/test/browser`](../src/test/browser/index.ts).

```ts
import {
  checkStoriesA11y, emulate, expect, expectFocusReturns, expectFocusTrapped, expectFocusVisible,
  expectNoAxeViolations, expectNoHorizontalScroll, expectSmooth, expectTargetSize,
  openStory, recordMotion, tabTo, test,
} from '../../../test/browser';

test('opens and closes smoothly', async ({ page }) => {
  await openStory(page, 'overlays-popover--playground');
  const trigger = page.getByRole('button', { name: 'Open' });
  const popup = page.getByRole('dialog');

  await expectSmooth(
    await recordMotion(page, {
      targets: { popup: '[role=dialog]' },
      action: async () => {
        await trigger.click();
        await popup.waitFor();
      },
    }),
  );
  await expectSmooth(
    await recordMotion(page, {
      targets: { popup: '[role=dialog]' },
      action: async () => {
        await page.keyboard.press('Escape');
        await popup.waitFor({ state: 'hidden' });
      },
    }),
  );
});

test('keyboard and focus', async ({ page }) => {
  await openStory(page, 'overlays-popover--playground');
  const trigger = page.getByRole('button', { name: 'Open' });
  await tabTo(page, trigger);
  await expectFocusVisible(trigger);
  await expectFocusReturns(trigger, page.getByRole('dialog'));
});

test('open popup is accessible in the dark', async ({ page }) => {
  await openStory(page, 'overlays-popover--playground', { theme: 'dark' });
  await page.getByRole('button', { name: 'Open' }).click();
  await expectNoAxeViolations(page);
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200); // also: emulate.reflow, touch, reducedMotion, forcedColors
  test('fits', async ({ page }) => {
    await openStory(page, 'overlays-popover--playground', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
    await expectTargetSize(page.getByRole('button'));
  });
});
```

### `openStory(page, id, options)`

`id` is the one in the Storybook URL (`forms-button--all-states`). Options: `theme`, `dir`, `reducedMotion`, `forcedColors`, `args` (only args the story declares in `args` or `argTypes`). Add a story rather than building a fixture by hand. WebKit has no forced colours: skip those tests there.

### `recordMotion(page, options)`

Records each target on every frame: position, size, effective opacity and transform.

- `targets`: CSS selectors by name, first match only. Pick the element that animates (Base UI's Popup, not its Positioner).
- `action`: starts the animation. Await delayed effects inside it, such as a tooltip appearing. Record one transition at a time: opening and closing are two recordings.
- `slowDown` (default 4): how many times slower than real the animations run. The recorder drives CSS animations and transitions itself (it holds them at a crawl rather than pausing them, so that one can be interrupted in Firefox) and never skips a frame: on a loaded machine they run slower still, so a `waitForTimeout` inside `action` reaches a less advanced point there. JavaScript timers and tweens keep the real clock: where one takes part, check with `slowDown: 1` too.

`expectSmooth(recording, options)` reports `jump`, `backward`, `overshoot`, `jitter`, `unsettled`, `abrupt-enter`, `abrupt-exit`, `flicker`, `moved` (reduced motion) and `missing`, with the frames around each, and attaches the recording to the test. `ignore` and `allowReturn` are for behaviour the design asks for; say which design line in a comment. A spring (`--lurt-ease-spring`) overshoots on purpose. Looping animations (spinner, shimmer) do not end a recording and are not analysed for rotation or colour: assert those on `element.getAnimations()`.

### Other helpers

`pressTab` and `tabSequence` (WebKit needs Option+Tab, handled), `describeFocus`, `swipe` (Chromium, with `emulate.touch`), `settle`, `storiesOf`, and `checkStoriesA11y(page, title, { prepare })` to open a popup in each story before checking it.
