# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## Unreleased

One concept now has one name across the whole API. The old names are gone, with no aliases: TypeScript reports every place to change, except the words inside `data` of a toast and your own CSS or tests that select the attributes below.

### ⚠ Changes to check when updating

**Props**

| Component | Before | After |
|---|---|---|
| Tooltip, MenuContent, PopoverContent, HoverCardContent, Picker | `placement` | `side` |
| Alert | `dismiss` | `closeButton` |
| Alert | `dismissLabel` (default `'Dismiss'`) | `closeLabel` (default `'Close'`) |
| Alert | `message` | `description` |
| Toast `data` | `close` | `closeButton` |
| Modal, Carousel, CodeBlock, EmptyState, ToggleGroup, InputAddon, PaginationItem, NavigationMenuContent | `type` | `variant` |
| `state` of the `renderLink` of Pagination | `type` | `variant` |
| TimePicker, TimeField | `type` | `mode` |
| MenuItem | `variant` (`default`, `danger`) | `tone` (`neutral`, `danger`) |
| EmptyState | `size` | `density` |
| Stack | `direction` | `orientation` |
| ButtonGroup, Field | `layout` | `orientation` |
| Divider | `variant="vertical"` | `orientation="vertical"` |
| Field | `state` | `status` |
| AlertDialogContent | `pending` | `loading` |
| TimeField | `popup="sheet"` | `sheet` |
| TabLink, NavigationMenuLink, NavigationMenuTrigger, DockedDrawerItem | `active` | `current` |
| NavigationMenuTrigger | `showChevron` | `chevron` |
| Button, SplitButton, InputAddonButton | `leftIcon`, `rightIcon` | `leadingIcon`, `trailingIcon` |
| BarChart, LineChart, ScatterChart | `emptyLabel` | `emptyMessage` |
| `labels` of EmojiPicker, and `labels.picker` of Reactions | `empty` | `emptyMessage` |
| Pagination | `getPageLabel` | `pageLabel` |
| DatePicker, DateRangePicker | `formatOptions` | `format` |
| KeyboardKey | `accessibleLabel` | `label` |
| CommandPalette | `escapeKey` | `escapeKeyLabel` |
| SidebarHeader | `subtitle` | `description` |
| SidebarAccount | `email` | `description` |

**Values**

| Component | Before | After |
|---|---|---|
| Card `variant` | `outlined` | `outline` |
| Table, NativeTable, DataTable `variant` | `tiled`, `simple` | `tiles`, `plain` |

**Types**

| Before | After |
|---|---|
| `OverlayPlacement` | `OverlaySide` |
| `ModalType` | `ModalVariant` |
| `CarouselType` | `CarouselVariant` |
| `CodeBlockType` | `CodeBlockVariant` |
| `EmptyStateType`, `EmptyStateSize` | `EmptyStateVariant`, `EmptyStateDensity` |
| `ToggleGroupType` | `ToggleGroupVariant` |
| `PaginationItemType` | `PaginationItemVariant` |
| `NavigationMenuPanelType` | `NavigationMenuPanelVariant` |
| `TimePickerType` | `TimePickerMode` |
| `MenuItemVariant` | `MenuItemTone` |
| `StackDirection` | `StackOrientation` |
| `FieldLayout`, `FieldState` | `FieldOrientation`, `FieldStatus` |

**Attributes**

| Element | Before | After |
|---|---|---|
| EmptyState | `data-type`, `data-size` | `data-variant`, `data-density` |
| NavigationMenuContent | `data-type` | `data-variant` |
| ButtonGroup, Field | `data-layout` | `data-orientation` |
| Table, NativeTable, DataTable | `data-variant="tiled"`, `"simple"` | `data-variant="tiles"`, `"plain"` |

## [0.4.0](https://github.com/Lurtia/Lurt/compare/v0.3.2...v0.4.0) (2027-01-02)

### ⚠ Changes to check when updating

* **Callbacks:** `onInputValueChange` of Combobox, `onValueChange` of CodeBlock and Picker, and `onOpenChange` of Picker, CommandPalette and TagsInput are called with a second argument, `eventDetails`. A function passed straight to one of them that has an optional second parameter of its own now receives it.
* **Editor labels:** `EditorLabels` has one new key, `taskItem`. An object typed as the whole of it needs it.
* **RichTextEditor:** `onDragEnter`, `onDragOver`, `onDragLeave` and `onDrop` now run, and `aria-invalid` and `aria-required` are on the text, not on the outermost element.
* **Pagination:** its `nav` is no longer a grid: it holds a spacer and a box with the list, so styles that reached into it need a look. In a tight row it keeps its smallest width inside a box or a grid column too, and a wider one for long page numbers.

### Features

* **data-table:** `DataTable`, a table worked from `columns` and `rows`: search, filter chips, sorting, pages, selection with bulk actions, loading, error and empty states, server mode, and cards with a sort menu where it is narrow
* **event-calendar:** `EventCalendar`, a month and a week of events: all-day and overlapping ones, full keyboard use, dots and a day list on a narrow screen

### Bug Fixes

* **table:** on a new set of rows with reduced motion, the old rows no longer stand beside the new ones for a moment
* **table:** the summary of a narrow `TableFooter` wraps above the pagination instead of breaking letter by letter
* **pagination:** long page numbers stay readable in a tight row, and the pager keeps its least width inside a box
* **event details:** `eventDetails` is passed on by Combobox, CodeBlock, Picker, CommandPalette and TagsInput
* **shadow roots:** focus and the caret stay where they belong in forms, data and feedback components
* **input methods:** the keys of a composition are left alone in Safari, in forms, CommandPalette and the emoji search
* **rich-text-editor:** your own drag and drop handlers are called, and `aria-required` and `aria-invalid` are on the text
* **rich-text-editor:** the box of a task shows focus in forced colours, and an empty task takes its name from `labels`
* **markdown:** the words of code blocks and task boxes can be set with props, and a task can be ticked in a text that starts with a byte order mark
* **file-upload:** an error made of elements is announced in its own words
* **carousel:** it can be dragged inside a grid or a list box
* **reactions:** the picker closes when the row is disabled or read-only
* **resize-handle:** the page gets its selection back after two drags at once
* **bottom-navigation:** the pill stays in the bar while the current item folds away
* **forced colours:** no frame round a list in a popup, and one edge round a reaction pill
* **types:** every optional prop takes `undefined`, as `exactOptionalPropertyTypes` needs

## [0.3.2](https://github.com/Lurtia/Lurt/compare/v0.3.1...v0.3.2) (2026-12-31)

0.3.0 and 0.3.1 never reached npm, so this is the first 0.3 release there. Coming from 0.2.0, read the lists of changes to check under 0.3.1 and 0.3.0, below, too.

### ⚠ Changes to check when updating

* **Editor labels:** `EditorLabels` has nine new keys, for the words of an upload. An object typed as the whole of it needs them.
* **Combobox:** `onValueChange` and `onOpenChange` are called with a second argument, `eventDetails`, as Select's are.
* **Class names:** the text of RichTextEditor has the class `lurt-rich-text`, not `rich-text`, and a table's own rules are on `lurt-table`, in the components layer, so an app's rules win over them.
* **Pagination:** its `nav` is a grid as wide as its items, with a smallest width, and shows fewer siblings where it is narrow.
* **Alert:** a dismissed alert takes the gap of its column or grid with it. `--collapse-gap` is needed only where the gap is made some other way.
* **Touch screens:** buttons inside a text field are 44px to press, and a collapsed Sidebar rail shows its button where the logo mark was.

### Bug Fixes

* **markdown-editor:** keep every file held while the editor could not be changed
* **rich-text-editor:** keep the order of files put into the middle of typing
* **editors:** every word of an upload comes from `labels`
* **time-picker:** the times stay in sight in Chromium while they change
* **popover:** content that changes fades out where it was
* **date-picker:** open at the top for a pointer on a short screen, give the focus back from a calendar in a shadow root, and take no number for the name of a month
* **forms:** a window switch leaves typed text alone in a shadow root too
* **combobox:** `onValueChange` and `onOpenChange` pass `eventDetails` on
* **pagination:** the pager no longer pushes the page sideways in a grid, a table cell or a box sized by its content
* **alert:** a dismissed alert leaves no gap behind
* **touch screens:** emoji, the Remove of a Tag, buttons in text fields and the button of a collapsed Sidebar are easier to press, and a long press on a reaction shows who reacted
* **styles:** the app's own tables and rich text are left alone
* **types:** every component exports the type of its props

## [0.3.1](https://github.com/Lurtia/Lurt/compare/v0.3.0...v0.3.1) (2026-12-31)

Never published to npm: use 0.3.2.

### ⚠ Changes to check when updating

* **DatePicker labels:** `DatePickerLabels` has two new required keys, `clearDate` and `clearDates`. An object typed as the whole of it needs both.
* **Calendar with `mode="range"`:** `onValueChange` is called with `null` when Escape drops a first day and there was no range before it.
* **Charts:** a series takes `label` in place of `name`.
* **Editors:** `keywords` of a command or a suggestion is a list of strings.
* **Drawer:** `DrawerContent` takes `actions` in place of `footer`.
* **Pagination** shows fewer pages beside the current one where long numbers would not fit.
* **AlertDialog:** one too long for the screen takes focus itself and opens at its title, not on Cancel.
* **styles.css** no longer defines global classes the library does not use, such as `.container`, `.collapse` and `.visible`. An app that leaned on them has to bring its own.
* **Theme:** with the Tailwind setup, `dark:` utilities follow the system until a theme is picked, as the tokens do.

### Features

* export `DirectionProvider`, for right to left without adding Base UI yourself
* **time-field:** add `sheetOnPhones`, and take any portal container

### Bug Fixes

* **alert-dialog:** open a dialog taller than the screen at its title
* **bottom-navigation:** keep the icons of tiles in a line
* **chart:** take series of any length, and light no dot for a point that is not drawn
* **checkbox-group:** a reset brings back the current `defaultValue`
* **command-palette:** leave out the key hints on a touch screen
* **date-picker:** Escape on the first day of a range gives `null`, not 1 January 1970
* **date-picker:** keep Apply and Cancel in sight on a short screen
* **date-picker:** read back the dates it writes in more locales
* **editors:** keep uploads in step with disabled, read-only and unmount
* **editors:** fade out a line between toolbar groups left at the end of a row
* **form:** `errors` returned by an `action` stay through React's own reset
* **forms:** typed text is not finished when the window loses focus
* **input-group:** `InputAddonButton` type-checks under `exactOptionalPropertyTypes`
* **pagination:** show fewer siblings where long numbers would collide
* **reactions:** a controlled parent is asked for the same change until it answers
* **styles:** `styles.css` no longer carries stray global utilities
* **table:** keep the selection bar's text readable on a phone
* **theme:** `dark:` utilities follow the system where no theme is picked
* **virtual-list:** copy rows only as they leave, and follow `estimateSize`

### Performance

* **table:** a long table with selection mounts much faster

## [0.3.0](https://github.com/Lurtia/Lurt/compare/v0.2.0...v0.3.0) (2026-12-30)

Never published to npm: use 0.3.2.

### ⚠ Changes to check when updating

* **Tag and PersonTag** show a remove button only where something handles it: with `onOpenChange`, or with `removable`. Add `removable` to keep a tag that closes by itself.
* **Avatar** `status` is no longer a boolean. Write `status="online"`, `"away"`, `"busy"` or `"offline"`.
* **DatePicker and DateRangePicker** show a clear button once filled, which adds a Tab stop. `clearable={false}` turns it off; `labels.clearDate` and `labels.clearDates` translate it.
* **Popups in a positioned `container`** are now placed with `position: fixed`, so a container with `overflow: hidden` no longer clips them.
* **AvatarGroup** overlaps less, by an amount that follows the size.
* **CommandPalette:** a shortcut read as `aria-keyshortcuts` is no longer part of the name of its command.
* **Toggle** in a ToggleGroup takes the `variant` and `size` of the group; its own are ignored.
* **ScrollArea:** content placed with `position: absolute` inside is now placed against the box that scrolls, not the root.

### Features

* **New components:** Link, SearchButton and SwatchPicker.
* **Forms:** Checkbox, Radio, RadioGroup and Switch show an invalid state. PictureField takes `color` for its initials and `unavailable` with a reason. Select, DatePicker and DateRangePicker take `container`, and both pickers `sheetOnPhones` and a clear button.
* **Editors:** MarkdownEditor and RichTextEditor take buttons of your own (`actions`) and can show the toolbar only over a selection (`toolbar="selection"`). Files from elsewhere go in through `actionsRef`.
* **CommandPalette:** `identifier` before a label, `onOpenChangeComplete`, `keyShortcuts`, and headings as titles with lines between groups (`groupLabelVariant`, `dividers`).
* **Navigation:** Pagination renders real links with `getPageHref` or `renderLink`. SidebarGroup takes `labelVariant` and `labelClassName`, and SidebarNav `dividers`.
* **Charts:** `height="fill"` takes the height of the container. ScatterChart takes `pointLabel` and `seriesLabel` for its table.
* **Theme:** `--lurt-font`, `--lurt-font-mono` and `--lurt-row-edge`.
* **SplitButton** takes `groupProps`, to name its group, and **Picker** `closeLabel`.

### Bug Fixes

* **avatar:** keep grouped avatars off the initials under them
* **bottom-navigation:** keep the line variant clear of the safe area
* **chart:** keep a scatter x axis that ends at zero
* **command-palette:** highlight the first command of each step, and close with an X on touch screens
* **date-picker, picker:** Tab goes round inside the open popup instead of leaving and closing it
* **editable-title:** Escape on a read-only title moves focus to its heading
* **file-upload:** a server-rendered list of files hydrates
* **form:** a reset leaves no errors behind
* **overlays:** a popover, menu or picker opened in a positioned container no longer scrolls the page
* **picture-field:** announce the error of a failed submit
* **presence:** content brought back just as it finished leaving no longer stays empty
* **rich-text-editor:** keep the first tap on a phone when the text ends with a list or table, and count an empty list, quote, code block or table as content
* **scroll-area:** a long Table in a VirtualList no longer stretches the page
* **search-button, sidebar:** icons, labels and chevrons change colour together with their row
* **sidebar:** give the label of an item without an icon the icon's room
* **table, segmented-control, accordion:** stay visible on `surface-inset` in the dark theme
* **time-picker:** long preset times keep off the ends of their buttons

## [0.2.0](https://github.com/Lurtia/Lurt/compare/v0.1.0...v0.2.0) (2026-12-29)

### ⚠ Changes to check when updating

* **Dark theme.** A page is dark when the system is, until it picks a theme. An app that is light only should put `data-theme="light"` on `<html>`. The dark theme itself is darker.
* **Corners and spacing** come from `--lurt-radius`, `--lurt-gap`, `--lurt-radius-control`, `--lurt-radius-mark` and `--lurt-spacing`, and the default corners are new. With Tailwind, `rounded-md`, `rounded-lg` and `rounded-xl` follow them.
* **Touch screens.** Controls are at least 44px to press, and fields and list rows grow.

### Features

* **Forms:** NumberInput, OtpInput, Combobox, DatePicker, DateRangePicker, Calendar, DatePresets, TimeField, TimePicker, TimeSlot, Slider, FileUpload, Dropzone, FileRow, FileRowList, PictureField, EditableTitle, FilterBar and FilterChip.
* **Editors and text:** MarkdownEditor and CodeBlock; Markdown in `@lurtia/lurt/markdown` and RichTextEditor in `@lurtia/lurt/rich-text-editor`, whose dependencies are optional peers.
* **Charts:** BarChart, LineChart and ScatterChart, with keyboard access and a table of the values for screen readers.
* **Data display:** NativeTable, VirtualList, SortableList, Carousel, ColorDot, ChatComposer, EmojiPicker and Reactions.
* **Overlays:** CommandPalette, Picker, and SheetOnPhonesProvider, which presents popups as a bottom sheet on phones.
* **Navigation and layout:** TabLinks, SidebarLayout, SidebarContent, SidebarAction and ResizeHandle.
* **Sidebar:** nested items, a compact density, a docked variant, three modes, actions on rows and group headers, and unavailable items.
* **Button:** neutral and danger ghosts, 24 and 28px sizes, and an unavailable state that keeps focus and says why.
* **Table:** a compact density, and select all that covers rows that are not drawn.
* **Menu:** groups with headings and footnotes, and a reason on unavailable items.
* **Toast:** an action button, such as Undo or Open.
* **Select, Badge and Tag:** icons, avatars and colour dots with options, and a dot in a colour of your own.
* **Popover and Drawer:** a popover can stand by another element than its trigger, and a sheet can go without its close button and handle.
* **Theme:** set the main colours with variables such as `--lurt-primary-color`; the states, soft fills and focus rings follow, and text on them stays readable.
* **Content Security Policy:** support with or without a nonce, through CSPProvider.

### Bug Fixes

* **card:** keep the hover of a flat card visible in dark
* **popover:** follow content that eases its own height
* **table:** keep the focus ring of a row from taking a column

The guides are in the repository: [theming](https://github.com/Lurtia/Lurt/blob/main/docs/theming.md) and [Content Security Policy](https://github.com/Lurtia/Lurt/blob/main/docs/csp.md).

## 0.1.0 - 2026-12-28

The first release: React 19 components built on [Base UI](https://base-ui.com) and Tailwind CSS v4, published as `@lurtia/lurt`.

### Components

- **Forms:** Button, IconButton, ButtonGroup, SplitButton, Toggle, ToggleGroup, Form, Field, TextField, Textarea, SearchInput, PasswordInput with PasswordStrength and PasswordRequirements, InputGroup and its addons, Select, Checkbox, CheckboxGroup, CheckboxTile, Radio, RadioGroup, Switch, TagsInput.
- **Overlays:** Modal, AlertDialog, Drawer, DockedDrawer, Popover, Tooltip, HoverCard with profile, project and link previews, Menu, ContextMenu.
- **Navigation:** Tabs, SegmentedControl, NavigationMenu, Sidebar, BottomNavigation, Breadcrumbs, Pagination.
- **Data display:** Table, Card, Accordion, Collapsible, Avatar, AvatarGroup, Badge, Tag, TagGroup, PersonTag, ChoiceChip, Divider, KeyboardKey, ScrollArea.
- **Feedback:** Alert, Toast, ProgressBar, ProgressCircle, Spinner, Skeleton, EmptyState.
- **Layout:** Container, Stack, Grid.
- **Typography:** Text, Heading.

### Helpers

- `cn`, which merges class names the way the components do.
- `createToastManager` and `useToastManager` for toasts, `useSidebar` for the sidebar.
- `Presence`, `usePresence` and `useIndicator` for enter, exit and sliding indicator motion.
- Class-variant functions that Server Components can call, such as `buttonVariants` and `textVariants`.

### Styles

- `@lurtia/lurt/theme.css`, the theme for apps with Tailwind CSS v4.
- `@lurtia/lurt/styles.css`, one compiled stylesheet for apps without Tailwind.
- `@lurtia/lurt/fonts.css`, Inter and JetBrains Mono.
- Light and dark themes, motion that respects reduced motion, and focus that stays visible in forced colours.
