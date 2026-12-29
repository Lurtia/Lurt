# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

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
