# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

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
