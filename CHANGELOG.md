# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## [0.3.2](https://github.com/Lurtia/Lurt/compare/v0.3.1...v0.3.2) (2026-12-31)


### Bug Fixes

* **alert:** close the gap of its column with a dismissed alert ([e842262](https://github.com/Lurtia/Lurt/commit/e8422628021fe55e1cd0709edf093febeec94087))
* **combobox:** hand on the event details of open and value changes ([c31d8d6](https://github.com/Lurtia/Lurt/commit/c31d8d6bf0b41701acb750210c89b2f66300cbcc))
* **date-picker:** give the focus back with the calendar in a shadow root ([f543f16](https://github.com/Lurtia/Lurt/commit/f543f16ca2bbe6024c4be504bbcf5e5dd6da9ec7))
* **date-picker:** open at the top for a pointer on a short screen ([54d631a](https://github.com/Lurtia/Lurt/commit/54d631a05b90a60119745ccb4ece87a893bb3abb))
* **date-picker:** take no number for the name of a month ([0e18329](https://github.com/Lurtia/Lurt/commit/0e18329d7ffb0d93a2e72b38fae25090c2225878))
* **emoji-picker:** give an emoji the width of its column on touch ([c01806d](https://github.com/Lurtia/Lurt/commit/c01806d6f6fa84e2496a8ea73c493141ce294f17))
* **forms:** leave typed text alone on a window switch in a shadow root ([dfecf8c](https://github.com/Lurtia/Lurt/commit/dfecf8ccfc954372ee61c57aadb16892f22b9ee9))
* **markdown-editor:** keep every file held while the editor could not be changed ([bc51497](https://github.com/Lurtia/Lurt/commit/bc514975d7c5d08f5d05578e747e859a8fb6d049))
* **markdown-editor:** take every upload string from the labels ([511909f](https://github.com/Lurtia/Lurt/commit/511909f9b9d6eed531909e2e39f1badf20b0635a))
* **pagination:** keep the pager inside containers sized by what they hold ([225c21d](https://github.com/Lurtia/Lurt/commit/225c21da23ef04637cfdd5077e4ed558f9094134))
* **popover:** fade out the old content where it was ([f09bc42](https://github.com/Lurtia/Lurt/commit/f09bc42e43795f92a78e0a3f1284ff3b9843199b))
* **reactions:** name who reacted on a long press ([3bdc2be](https://github.com/Lurtia/Lurt/commit/3bdc2bead10d01a6fbc1c1ac9be3658aa5fe456e))
* **release:** create the folder npm pack writes the package into ([bd315c9](https://github.com/Lurtia/Lurt/commit/bd315c93622909f1f8cf2cb97d937db7e360514f))
* **release:** create the folder npm pack writes the package into ([0b25b9b](https://github.com/Lurtia/Lurt/commit/0b25b9b42eb5c1259ceeefdea976c3a92b37f964))
* **rich-text-editor:** keep the order of files put into the middle of typing ([d119a21](https://github.com/Lurtia/Lurt/commit/d119a212c428f2e15a34f664eb09e7017030c15f))
* **sidebar:** show the rail's action where nothing can hover ([38ecefc](https://github.com/Lurtia/Lurt/commit/38ecefc8a3d134145b5100e733f836a888704abd))
* **styles:** leave the app's own tables and rich text alone ([8eb7b78](https://github.com/Lurtia/Lurt/commit/8eb7b78addc966beab43355c32cf82eaf177e503))
* **tag:** give Remove its 44px height on a touch screen ([8922ed3](https://github.com/Lurtia/Lurt/commit/8922ed3b91863145706f2e563b5769f3c9caa832))
* **text-field:** make buttons in a field 44px to press on touch ([0bb2ddf](https://github.com/Lurtia/Lurt/commit/0bb2ddf4854884f432efb18bc660a19dbb0496cc))
* the findings of the second review round ([ea1c902](https://github.com/Lurtia/Lurt/commit/ea1c9028770c1814e877b0208990ff55092386cf))
* **time-picker:** keep the times in sight while they change in Chromium ([fe1d124](https://github.com/Lurtia/Lurt/commit/fe1d124780e65c53ee10108397a494daf9de8a25))
* **types:** export the props type of every component ([a83afd6](https://github.com/Lurtia/Lurt/commit/a83afd6c394cf59a39aa850397476130dafdd98b))
* **types:** keep the TSDoc of AlertDialogContent and TableFooter ([9b37f51](https://github.com/Lurtia/Lurt/commit/9b37f51dbdf618581fe7db960fbda4c91eeabb10))

## [Unreleased]

### ⚠ Changes to check when updating

* **Editor labels:** `EditorLabels` has nine new keys, for the words of an upload. An object typed as the whole of it needs them.
* **Combobox:** `onValueChange` and `onOpenChange` are called with a second argument, `eventDetails`, as Select's are.
* **Class names:** the text of RichTextEditor has the class `lurt-rich-text`, not `rich-text`, and a table's own rules are on `lurt-table`, in the components layer, so an app's rules win over them.
* **Pagination:** its `nav` is a grid as wide as its items, with a smallest width, and shows fewer siblings where it is narrow.
* **Alert:** a dismissed alert takes the gap of its column or grid with it. `--collapse-gap` is needed only where the gap is made some other way.
* **Touch screens:** buttons inside a text field are 44px to press, and a collapsed Sidebar rail shows its button where the logo mark was.

## [0.3.1](https://github.com/Lurtia/Lurt/compare/v0.3.0...v0.3.1) (2026-12-31)

0.3.0 never reached npm. Coming from 0.2.0, read the list of changes to check under 0.3.0, below, too.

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

Never published to npm: use 0.3.1.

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
