# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## [0.3.1](https://github.com/Lurtia/Lurt/compare/v0.3.0...v0.3.1) (2026-12-31)


### ⚠ BREAKING CHANGES

* **drawer:** DrawerContent takes actions in place of footer.
* **editor:** keywords of EditorCommand and EditorSuggestion is readonly string[], not a string.
* **chart:** ChartSeries, LineChartSeries and the series of ScatterChart take label in place of name.
* **date-picker:** onValueChange of a range Calendar is called with DateRangeSelection | null.

### Features

* **chart:** name a series by its label ([a5dff54](https://github.com/Lurtia/Lurt/commit/a5dff5480844efaf88be11996dbc364183c98785))
* **drawer:** take the buttons as actions, as Modal does ([a4aad4c](https://github.com/Lurtia/Lurt/commit/a4aad4c42b797e8ebfb568a557875d0962e7e04c))
* **editor:** take keywords as a list, as Picker and CommandPalette do ([a624652](https://github.com/Lurtia/Lurt/commit/a624652c74eb4b78d5f17841abb8609a97668411))
* export DirectionProvider ([1189c66](https://github.com/Lurtia/Lurt/commit/1189c66530a76f0fa07b63c75369993e645b2b00))
* **time-field:** add sheetOnPhones, and take any portal container ([c3ccf7b](https://github.com/Lurtia/Lurt/commit/c3ccf7bb4b0628e3f9131540f148f6347955825d))


### Bug Fixes

* **alert-dialog:** open a dialog taller than the screen at its title ([d8be057](https://github.com/Lurtia/Lurt/commit/d8be05753a17c545ef66c365ac81446c1d3f554b))
* **bottom-navigation:** keep the icons of tiles in a line ([4a1ef35](https://github.com/Lurtia/Lurt/commit/4a1ef35008bf9aea1a8eea31bee69c31a2c48c04))
* **chart:** take long series, and light no dot for a point that is not drawn ([65c2b1c](https://github.com/Lurtia/Lurt/commit/65c2b1c9eede451a7bd4401caef806c6e34a6f48))
* **checkbox-group:** reset to the default it has by then ([2e24c1c](https://github.com/Lurtia/Lurt/commit/2e24c1c7f75a8cee670c89904c76907ae9b698c3))
* **command-palette:** leave out the key hints on a touch screen ([6859287](https://github.com/Lurtia/Lurt/commit/685928766863cafef6b7f9646e2df39358b73427))
* **date-picker:** give null, not 1 January 1970, when Escape drops a first day ([b7794dd](https://github.com/Lurtia/Lurt/commit/b7794dd9c62fdc23781ed58712597818ccc5691c))
* **date-picker:** keep Apply and Cancel in sight on a short screen ([bd5cdcf](https://github.com/Lurtia/Lurt/commit/bd5cdcfdfee31553cb9d9b9a3e02ca3c5e1c0180))
* **date-picker:** read back the dates it writes in more locales ([2e3a849](https://github.com/Lurtia/Lurt/commit/2e3a8492fef3610d072ed70d44f56687a6fd886b))
* **editor:** fade out a line between groups left at the end of a row ([a7c3e30](https://github.com/Lurtia/Lurt/commit/a7c3e30dd7d2a1eb50addc972bde25ff2dfe624e))
* **editor:** keep uploads in step with disabled, read only and unmount ([faa0091](https://github.com/Lurtia/Lurt/commit/faa0091d5bd6472c0c62397db1f4de9b842a0e8b))
* **form:** keep what an action answered through React's own reset ([0467185](https://github.com/Lurtia/Lurt/commit/0467185c4192b568832c4271b26fdbbc3848bd8c))
* **form:** keep what an action answered through React's own reset ([76a3fe2](https://github.com/Lurtia/Lurt/commit/76a3fe21fa0c62032705147d00f5b42d940531f5))
* **forms:** do not finish typed text when the window loses focus ([ee88c76](https://github.com/Lurtia/Lurt/commit/ee88c7606ee25cf696ea0ff90c7981e7434bf3c0))
* **input-group:** type-check InputAddonButton under exactOptionalPropertyTypes ([027145e](https://github.com/Lurtia/Lurt/commit/027145efe81bf0708842b72d8522f61c7bfc5131))
* **pagination:** measure the room without widening the pager ([a4792ac](https://github.com/Lurtia/Lurt/commit/a4792ac35a654d28462a5b0cdfded5b76df40237))
* **pagination:** show fewer siblings where long numbers would collide ([29e4a6f](https://github.com/Lurtia/Lurt/commit/29e4a6f10e0b066064cff01608f665575a5dbd9e))
* **reactions:** ask a controlled parent for the same change until it answers ([0eb8871](https://github.com/Lurtia/Lurt/commit/0eb8871d36689ce46c928e407f16514ed888f30d))
* **styles:** leave stray global utilities out of styles.css ([a7e731f](https://github.com/Lurtia/Lurt/commit/a7e731f70b58eab154277f362a4efe2bdace429c))
* **table:** keep the selection bar's text readable on a phone ([167c16a](https://github.com/Lurtia/Lurt/commit/167c16a1aa84b7513d6664965d44f94376cbb223))
* the findings of the browser, animation and accessibility review ([94401e8](https://github.com/Lurtia/Lurt/commit/94401e84ee96a4895dd14230284bc71d6447641b))
* the findings of the component-logic and package reviews ([78bae4a](https://github.com/Lurtia/Lurt/commit/78bae4a87396769bf21e5b83ae5a969558bee38c))
* **theme:** make dark: utilities follow the system where no theme is picked ([b56d611](https://github.com/Lurtia/Lurt/commit/b56d6112ff9462406d18727bfd398ba0043c572a))
* **virtual-list:** copy rows only as they leave, and follow estimateSize ([d5c0b3f](https://github.com/Lurtia/Lurt/commit/d5c0b3f4e4bafba41cc4bb537d9574574c795e43))


### Performance Improvements

* **table:** register the selectable rows of a commit at once ([c5d8a10](https://github.com/Lurtia/Lurt/commit/c5d8a108fa5a54ec594901289ad4ab36b0fa0f38))

## [Unreleased]

### ⚠ Changes to check when updating

0.3.0 never reached npm, so coming from 0.2.0, read its list below too.

* **DatePicker labels:** `DatePickerLabels` has two more keys since 0.3.0, `clearDate` and `clearDates`. An object typed as the whole of it needs both.
* **Calendar with `mode="range"`:** `onValueChange` is called with `null` when Escape drops a first day and there was no range before it.
* **Charts:** a series takes `label` in place of `name`.
* **Editors:** `keywords` of a command or a suggestion is a list of strings.
* **Drawer:** `DrawerContent` takes `actions` in place of `footer`.
* **Pagination** shows fewer pages beside the current one where long numbers would not fit.
* **AlertDialog:** one too long for the screen takes focus itself and opens at its title, not on Cancel.
* **styles.css** no longer defines global classes the library does not use, such as `.container`, `.collapse` and `.visible`. An app that leaned on them has to bring its own.
* **Theme:** with the Tailwind setup, `dark:` utilities follow the system until a theme is picked, as the tokens do.

## [0.3.0](https://github.com/Lurtia/Lurt/compare/v0.2.0...v0.3.0) (2026-12-30)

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
