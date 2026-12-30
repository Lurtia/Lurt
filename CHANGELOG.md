# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## [0.3.0](https://github.com/Lurtia/Lurt/compare/v0.2.0...v0.3.0) (2026-12-30)


### ⚠ BREAKING CHANGES

* **toggle:** in a ToggleGroup the variant and size of a Toggle are ignored.
* **avatar:** status is no longer a boolean. Write status="online" where it was status or status={true}.
* **tag:** Tag and PersonTag without onOpenChange are plain labels. Pass removable to keep an X that closes an uncontrolled tag by itself.

### Features

* **avatar:** choose the status the dot shows ([08be7f2](https://github.com/Lurtia/Lurt/commit/08be7f2b0ed122b473b1a01d3183727ba649aa3a))
* **chart:** fill the height of the container ([55b3c80](https://github.com/Lurtia/Lurt/commit/55b3c8019e898b59e4b0bf2b8c4e80bab885a6c8))
* **chart:** translate the headers of a scatter chart's table ([044e118](https://github.com/Lurtia/Lurt/commit/044e118cbd0050858d23cb9fc67c056b52227f2e))
* **checkbox,radio,switch:** show an invalid state ([af09ddb](https://github.com/Lurtia/Lurt/commit/af09ddbee7ea9bbc9295e55f0c0508769d937732))
* **command-palette:** add onOpenChangeComplete ([b925f66](https://github.com/Lurtia/Lurt/commit/b925f66157cb3302840bf1851a65253a6f634e17))
* **command-palette:** add title headings and dividers between groups ([22cf073](https://github.com/Lurtia/Lurt/commit/22cf073bbad87ba6aa571ce70c5ea608f6260162))
* **command-palette:** say shortcuts with aria-keyshortcuts ([880ab52](https://github.com/Lurtia/Lurt/commit/880ab521c2758ff4a4e64b1778d5f74649c5e116))
* **command-palette:** show an identifier before a command's label ([b68404a](https://github.com/Lurtia/Lurt/commit/b68404aee2a3821d827a0796b788452a37ffc0da))
* **date-picker:** add a clear button to both pickers ([6042da0](https://github.com/Lurtia/Lurt/commit/6042da059b33fb08744a1cf3cdda1ef3e7a24bc6))
* **date-picker:** add a container prop to both pickers ([d9b2c75](https://github.com/Lurtia/Lurt/commit/d9b2c75af7bad457a22c9f5d599048552d8a5ed1))
* **date-picker:** add sheetOnPhones to both pickers ([1821485](https://github.com/Lurtia/Lurt/commit/18214854a4a89d280539c45069ff75f85ddbd225))
* **editors:** add an actions slot for buttons inside the field ([58000e0](https://github.com/Lurtia/Lurt/commit/58000e046c642693a42f7f9dae652fa17b6c744d))
* **link:** add the Link component ([78b8cbb](https://github.com/Lurtia/Lurt/commit/78b8cbb0e17af62e95677762fcdfb3a319b7367a))
* **markdown-editor:** show the toolbar beside selected text with toolbar="selection" ([0a1f37b](https://github.com/Lurtia/Lurt/commit/0a1f37b1c9ededc9ab71c6af0e1696693e104c81))
* **markdown-editor:** take files from outside with actionsRef.addFiles ([95577ea](https://github.com/Lurtia/Lurt/commit/95577ea0984701f1a38933e0f77fdc2a76926a48))
* **pagination:** render pages as links ([9e6662a](https://github.com/Lurtia/Lurt/commit/9e6662a9c599d5155909de28ec53889abe1d9da8))
* **picture-field:** add coloured initials and an unavailable state ([1e05870](https://github.com/Lurtia/Lurt/commit/1e05870213ff0925c5682b4dc7a97ad247985da0))
* **rich-text-editor:** add actionsRef with openFilePicker and addFiles ([2ef83be](https://github.com/Lurtia/Lurt/commit/2ef83be93ded6b257e0dc72a3f87a2660cae644c))
* **rich-text-editor:** show the toolbar beside selected text with toolbar="selection" ([dbc3e18](https://github.com/Lurtia/Lurt/commit/dbc3e18c6beb2534cc0937d2ed976be68e338936))
* **search-button:** add a search button for headers ([ff6ea80](https://github.com/Lurtia/Lurt/commit/ff6ea80d9209ded39fedfb3634d448d828131f3e))
* **select:** add a container prop for the menu ([dabce75](https://github.com/Lurtia/Lurt/commit/dabce75d0231ec72d9e96bb069f21dc68dfc5d4f))
* **sidebar:** add group heading variants and dividers between groups ([79b5b32](https://github.com/Lurtia/Lurt/commit/79b5b323f21c6abfb1ad3c550bda5757e9c3f98f))
* **split-button:** add groupProps, which can name the group ([bf7943e](https://github.com/Lurtia/Lurt/commit/bf7943e0ecff57d1454ec6fff495330094506d65))
* **swatch-picker:** add SwatchPicker, a colour picked from swatches ([f458ec8](https://github.com/Lurtia/Lurt/commit/f458ec863ac798b1776d4cee7ed161293d0cba88))
* **tag:** offer removal only where something handles it ([1b9d759](https://github.com/Lurtia/Lurt/commit/1b9d75998ba3c95d8a6fd7260e152cf645a00842))
* **theme:** add the row-edge token ([69cc08f](https://github.com/Lurtia/Lurt/commit/69cc08f07109f1cba2c5961fb715aab7b6609fd2))
* **theme:** set the fonts with --lurt-font and --lurt-font-mono ([675a6e1](https://github.com/Lurtia/Lurt/commit/675a6e1943fcba952ae5081817cb8ee83c1397c3))


### Bug Fixes

* **avatar:** keep grouped avatars off the initials under them ([7cd8e30](https://github.com/Lurtia/Lurt/commit/7cd8e301670300ca86b2047b3d8b9815f4f6c441))
* **bottom-navigation:** keep the line variant clear of the safe area ([2bececb](https://github.com/Lurtia/Lurt/commit/2bececb73a281c7d04c1b3de53b27369c7ea641d))
* **chart:** keep a scatter x axis that ends at zero ([f5da69c](https://github.com/Lurtia/Lurt/commit/f5da69ceeef58182ead7459109fbef2f1f6f6d51))
* **command-palette:** close with an X on touch screens ([6186a55](https://github.com/Lurtia/Lurt/commit/6186a557193ee2dacf81e259d06615afe9703038))
* **command-palette:** highlight the first command of each step ([1ca829f](https://github.com/Lurtia/Lurt/commit/1ca829f03cd3ce4f388cabdc164e368a12db1353))
* **date-picker:** keep the focus in the open calendar on Tab ([142f004](https://github.com/Lurtia/Lurt/commit/142f00438cf2cbe3a3e692e3e1f4d508908d0520))
* **editable-title:** leave a read-only title for its heading on Escape ([7dcfaf4](https://github.com/Lurtia/Lurt/commit/7dcfaf4e5621616fe06b5d33994bcd1ea1d045e0))
* **editors:** show the focus ring on the selection toolbar in Safari ([e082e24](https://github.com/Lurtia/Lurt/commit/e082e24143fb55a2ac6c675d7290d511215a9679))
* **file-upload:** hydrate a server-rendered list of files ([12c828e](https://github.com/Lurtia/Lurt/commit/12c828e916bb00fbb6f8f984f5fe77416c02bfd6))
* **form:** leave no errors behind after a reset ([5a02127](https://github.com/Lurtia/Lurt/commit/5a02127968fa117b9e14bb6baf11168b645b1e40))
* known bugs and gaps for 0.3.0 ([925e4f6](https://github.com/Lurtia/Lurt/commit/925e4f6b907d6a32e85bb8f4d77f275673974b8b))
* **overlays:** leave the page where it is when a popup opens in a container ([33e9cc9](https://github.com/Lurtia/Lurt/commit/33e9cc92dc31b4278dc7ed6ba442d0df4aa66817))
* **picker:** keep the focus in the popup on Tab ([2ac7d74](https://github.com/Lurtia/Lurt/commit/2ac7d7482c5575e6f6a6b8ca72394ab18459efb4))
* **picture-field:** announce the error of a failed submit ([1c622d4](https://github.com/Lurtia/Lurt/commit/1c622d42b09b0cb1eec8284f7a8d195ed2d6a018))
* **presence:** keep content that comes back as its exit ends ([7bb5a14](https://github.com/Lurtia/Lurt/commit/7bb5a143630b23994ab486b41ba84173c768817d))
* **presence:** keep content that comes back as its exit ends ([1513c9e](https://github.com/Lurtia/Lurt/commit/1513c9ed8708b973bb9ab8c20359f4d51d38ab34))
* **rich-text-editor:** count an empty list, table or code block as content ([db91884](https://github.com/Lurtia/Lurt/commit/db918840f56096491a6f62d467a6a7088f2db0a8))
* **rich-text-editor:** keep the first tap on a phone when the text ends with a list or table ([a7a741e](https://github.com/Lurtia/Lurt/commit/a7a741e36462f684b901e1a4c85317c6b01550a3))
* **scroll-area:** keep absolutely placed content inside the box that scrolls ([f0a06d4](https://github.com/Lurtia/Lurt/commit/f0a06d47389a064e8f6cf78381f1a61f9f7a7aad))
* **search-button:** let the label keep up with the button's colour ([53ddfac](https://github.com/Lurtia/Lurt/commit/53ddfacd2732857a057c508301e0f20befe4c217))
* **sidebar:** give the label of an item without an icon the icon's room ([4b3a450](https://github.com/Lurtia/Lurt/commit/4b3a4501dc1b9bf2f1fe3d0a6cd00bb1b328c204))
* **sidebar:** let icons, labels and chevrons keep up with their colour ([2f9ca99](https://github.com/Lurtia/Lurt/commit/2f9ca99b44eee832241433b5c26b9cc33a4e97b3))
* **table:** keep rows and tracks visible on surface-inset in the dark ([6338e9a](https://github.com/Lurtia/Lurt/commit/6338e9a7cf36e841c587a6acdff29b2265c0bdb1))
* **time-picker:** keep long preset times off the ends of their buttons ([d7f8717](https://github.com/Lurtia/Lurt/commit/d7f8717dfba62af13305e15d9f42d0a14d9f7538))
* **toggle:** let a ToggleGroup decide the variant and size of its toggles ([7201bad](https://github.com/Lurtia/Lurt/commit/7201badd1d0bdfd40a8f672f1331baf79c218e01))

## [Unreleased]

The next release, 0.3.0.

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
