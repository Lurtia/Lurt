# Lurt

A React UI library built on [Base UI](https://base-ui.com) and Tailwind CSS v4: accessible components with light and dark themes. What it contains is listed in the [changelog](CHANGELOG.md).

## Install

Lurt needs React 19. It is ESM only. Installing and building need Node 22.12 or later.

```sh
npm install @lurtia/lurt react react-dom
# or: pnpm add @lurtia/lurt react react-dom
# or: yarn add @lurtia/lurt react react-dom
```

Tailwind CSS is optional. If your app uses it, it needs to be version 4.3 or later.

## Use

Load the styles once, in one of two ways. With Tailwind CSS v4, so that your utilities share the theme (`bg-surface`, `text-text-muted`, …):

```css
@import 'tailwindcss';
@import '@lurtia/lurt/theme.css';
@import '@lurtia/lurt/fonts.css'; /* Inter and JetBrains Mono; leave out to bring your own */
```

A Tailwind prefix, as in `@import 'tailwindcss' prefix(tw)`, is not supported with `theme.css`: the build stops with `Cannot apply unprefixed utility class`.

Without Tailwind, one compiled stylesheet with the fonts:

```ts
import '@lurtia/lurt/styles.css';
```

This stylesheet includes Tailwind's [base reset](https://tailwindcss.com/docs/preflight) for the whole page: headings, lists and margins that rely on the browser's defaults lose them. It also has global utility classes, such as `.hidden` and `.flex`. It is all in cascade layers, so a rule of your own outside a layer wins.

```tsx
'use client';

import { useState } from 'react';
import {
  Button,
  Form,
  Modal,
  ModalClose,
  ModalContent,
  ModalTrigger,
  TextField,
} from '@lurtia/lurt';

export function Rename({ onRename }: { onRename: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Modal variant="form" open={open} onOpenChange={setOpen}>
      <ModalTrigger render={<Button variant="secondary" />}>Rename</ModalTrigger>
      <ModalContent
        title="Rename project"
        actions={
          <>
            <ModalClose render={<Button variant="ghost" />}>Cancel</ModalClose>
            <Button type="submit" form="rename">
              Save
            </Button>
          </>
        }
      >
        <Form
          id="rename"
          onFormSubmit={(values) => {
            onRename(String(values.name));
            setOpen(false);
          }}
        >
          <TextField label="Name" name="name" required />
        </Form>
      </ModalContent>
    </Modal>
  );
}
```

State works controlled or uncontrolled, as in [Base UI](https://base-ui.com): `value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`. `className` is merged over the component's own classes, and `cn` does the same merge for yours.

Toasts need a provider around the app:

```tsx
import { Button, ToastProvider, useToastManager } from '@lurtia/lurt';

function Save() {
  const toasts = useToastManager();
  return <Button onClick={() => toasts.add({ type: 'success', title: 'Saved' })}>Save</Button>;
}

export function App() {
  return (
    <ToastProvider>
      <Save />
    </ToastProvider>
  );
}
```

**Markdown and the editors.** `CodeBlock` and `MarkdownEditor` come with the rest and need nothing more. `Markdown` and `RichTextEditor` have entries of their own, and their dependencies are optional peers: add them only if you import that entry.

```tsx
import { Markdown } from '@lurtia/lurt/markdown';
import { RichTextEditor } from '@lurtia/lurt/rich-text-editor';
```

```sh
# @lurtia/lurt/markdown
npm install react-markdown remark-gfm
# @lurtia/lurt/rich-text-editor
npm install @tiptap/core @tiptap/pm @tiptap/react @tiptap/starter-kit @tiptap/markdown @tiptap/extension-list @tiptap/extension-table @tiptap/extension-image
```

The value of both editors is Markdown. A mention is stored as `[@Name](mention:id)`, which `Markdown` shows as a mention. An uploaded file goes where your `onUpload` says it is.

`Markdown` takes your `remarkPlugins`, `rehypePlugins` and `components`. A plugin changes what is in the text, such as turning a reference into a link, and a component says how it is drawn, such as with the link of your router:

```tsx
import { Markdown, MarkdownLink, type MarkdownLinkProps } from '@lurtia/lurt/markdown';

// Outside of rendering, so that it stays the same component.
function AppLink(props: MarkdownLinkProps) {
  // `//other.site` is not a page of yours.
  if (!/^\/(?![\\/])/.test(props.href ?? '')) return <MarkdownLink {...props} />;
  return (
    <RouterLink to={props.href!} className="text-accent underline">
      {props.children}
    </RouterLink>
  );
}

<Markdown remarkPlugins={[remarkReferences]} components={{ a: AppLink }}>
  {text}
</Markdown>;
```

Addresses are checked whatever made them, and raw HTML stays text even with a plugin that would parse it. An element that neither the library nor `components` draws leaves only its content. A plugin that makes `details` with a `summary`, by giving a node `data.hName`, gets a collapsible block.

`MarkdownEditor` opens lists of your own besides those of `@` and `/`, and `actionsRef` opens its file picker from a button of yours:

```tsx
const editor = useRef<MarkdownEditorActions>(null);

<MarkdownEditor
  actionsRef={editor}
  onUpload={upload}
  triggers={[
    {
      character: '#',
      label: 'Issues',
      // Searched on the server; `signal` is aborted as the query changes.
      items: async (query, { signal }) =>
        (await search(query, signal)).map((issue) => ({
          id: issue.key,
          label: issue.title,
          hint: issue.key,
          insert: `[${issue.key}](/issues/${issue.key})`,
        })),
    },
    // An array is matched here. `minQuery` keeps a colon in prose a colon.
    { character: ':', label: 'Emoji', minQuery: 2, items: emoji },
  ]}
/>;

<Button onClick={() => editor.current?.openFilePicker()}>Attach file</Button>;
```

**Dark theme.** The theme follows the system. To pick one, put `class="dark"` or `class="light"` (or `data-theme`) on `<html>`, so that popups rendered on `<body>` get it too.

**Your own look.** Colours, corners and spacing are CSS variables: `:root { --lurt-primary-color: #0f766e; }` recolours every component. See [theming](docs/theming.md).

**Server rendering.** Components render on the server. In the Next.js App Router they can be used from Server Components; the files that need the client are marked `'use client'`. As always there, event handlers and other functions can only be passed from your own Client Components.

**Languages.** Dates, times and the figure of a `ProgressCircle` are written in the visitor's language unless you pass `locale`. A server does not know it, so it writes `en-US`, and the visitor's follows once the page has hydrated. Pass `locale` for text that never changes like this. The words of the components themselves are English; replace them with their `labels` and label props.

**Touch screens.** Where the pointer is a finger (`pointer: coarse`), controls are at least 44px to press: the small ones keep their size and get a larger hit area, fields and list rows grow.

**Phones.** `<SheetOnPhonesProvider>` around the app presents popovers, menus, selects, pickers, the command palette and dialogs as a sheet from the bottom edge on screens under 40rem; `sheetOnPhones` on one of them says yes or no for that one.

**Content Security Policy.** Lurt works under one, with or without a nonce: see [docs/csp.md](docs/csp.md).

**Right to left.** Set `dir="rtl"` on `<html>` and wrap the app in `DirectionProvider` from `@lurtia/lurt` with `direction="rtl"`, so keyboard handling and popup placement mirror too. Not every component has been checked right to left yet.

## Data table

`DataTable` searches, filters, sorts, pages and selects the rows it is given. Where it is narrower than `stackBelow` (640px), each row becomes a card.

```tsx
<DataTable
  aria-label="Invoices"
  rows={invoices}
  getRowKey={(row) => row.id}
  columns={[
    { id: 'customer', header: 'Customer', value: (row) => row.customer, sortable: true },
    { id: 'status', header: 'Status', value: (row) => row.status, filter: true },
    { id: 'amount', header: 'Amount', value: (row) => row.amount, sortable: true, align: 'end' },
  ]}
  selectable
/>
```

With `manual`, the server does the work: keep `query`, `filters`, `sort` and `page` yourself, and pass the page of rows and `totalRows`.

## Event calendar

`EventCalendar` shows a month or a week of events. `view` and `date` can be controlled.

```tsx
<EventCalendar
  events={[{ id: '1', title: 'Standup', start: new Date(2027, 2, 17, 9), color: 'violet' }]}
  onEventClick={(event) => open(event.id)}
/>
```

## Develop

The design export is in `docs/design`, how a component is laid out in `docs/contributing.md`, and when one is done in `docs/quality.md`. Releases: `docs/releasing.md`.

```sh
pnpm install
pnpm storybook        # http://localhost:6006
pnpm test             # or pnpm test:watch
pnpm typecheck
pnpm e2e:changed      # while working: browser tests of what you changed, in Chromium
pnpm e2e:all          # before a merge: all browser tests, in three browsers
pnpm test:a11y        # axe on every story, light and dark
pnpm build
pnpm build-storybook
pnpm check            # typecheck, test, build, package and Storybook checks
pnpm test:consumer    # install the built package into throwaway apps
pnpm tokens           # after docs/design/tokens changes
```

The browser tests need their browsers once per machine: `pnpm exec playwright install chromium firefox webkit`.

## Licence

[MIT](LICENSE). The bundled Inter and JetBrains Mono fonts are under the SIL Open Font License, included next to them.
