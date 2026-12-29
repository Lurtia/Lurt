# Lurt design export

Snapshot of the Figma file "Lurt", taken 2026-12-27; pages 67 to 82 were added on 2026-12-28. The field loading states came later that day: pages 09, 10, 28, 29, 31, 43, 47, 49, 54, 67, 71, 72, 74 and 76 were exported again. Build components from these files; you do not need Figma.

- [rules.md](rules.md): design rules that every component follows. Read it first.
- [tokens/](tokens): variables by collection (`theme.json` has Light and Dark), plus text, effect and grid styles.
- `components/`: one file per Figma page: component API (variants and properties) and the layout tree with sizes, padding, gaps, radii, tokens and shadows.
- `screenshots/`: each page in light and dark. Use them to check the result, not to measure it.

## Changed since the snapshot

On 2026-12-28 the default look changed, by the owner's decision: a darker dark theme, a darker accent, 24/16/8px corners and tighter nested surfaces. `tokens/theme.json` and `tokens/shape.json` hold the new values; the component pages and screenshots still show the old corners and dark colours. Where they differ, [rules.md](rules.md) and the tokens win.

## Reading a layout tree

`row gap=6 pad=0 12 0 12` is a flex row, 6px gap, padding top right bottom left. `w=hug|fill|fixed` is the sizing.
`radius=999` is fully rounded. `fill=`, `color=`, `stroke=` name theme tokens; a `#hex` value is a literal.
`shadow=` names an effect style. `text=` names a text style. `<Button {...}>` is an instance of another component.
`icon/name` is a Lucide icon. Numbers are pixels. `at x,y` matters only outside flex layouts.

## Pages

| # | Page | Spec | Screenshots | Component sets |
|---|---|---|---|---|
| 01 | Foundations | [spec](components/01-foundations.md) | [light](screenshots/01-foundations-light.png) · [dark](screenshots/01-foundations-dark.png) |  |
| 02 | Colors | [spec](components/02-colors.md) | [light](screenshots/02-colors-light.png) · [dark](screenshots/02-colors-dark.png) |  |
| 03 | Typography | [spec](components/03-typography.md) | [light](screenshots/03-typography-light.png) · [dark](screenshots/03-typography-dark.png) |  |
| 04 | Layout | [spec](components/04-layout.md) | [light](screenshots/04-layout-light.png) · [dark](screenshots/04-layout-dark.png) |  |
| 05 | Effects & Motion | [spec](components/05-effects-motion.md) | [light](screenshots/05-effects-motion-light.png) · [dark](screenshots/05-effects-motion-dark.png) |  |
| 06 | States | [spec](components/06-states.md) | [light](screenshots/06-states-light.png) · [dark](screenshots/06-states-dark.png) |  |
| 07 | Icons | [spec](components/07-icons.md) | [light](screenshots/07-icons-light.png) |  |
| 08 | Buttons | [spec](components/08-buttons.md) | [light](screenshots/08-buttons-light.png) · [dark](screenshots/08-buttons-dark.png) | Button, Icon button |
| 09 | Inputs | [spec](components/09-inputs.md) | [light](screenshots/09-inputs-light.png) · [dark](screenshots/09-inputs-dark.png) | Text field, Textarea |
| 10 | Select | [spec](components/10-select.md) | [light](screenshots/10-select-light.png) · [dark](screenshots/10-select-dark.png) | Select, Select menu, Option |
| 11 | Checkbox | [spec](components/11-checkbox.md) | [light](screenshots/11-checkbox-light.png) · [dark](screenshots/11-checkbox-dark.png) | Checkbox |
| 12 | Radio | [spec](components/12-radio.md) | [light](screenshots/12-radio-light.png) · [dark](screenshots/12-radio-dark.png) | Radio |
| 13 | Switch | [spec](components/13-switch.md) | [light](screenshots/13-switch-light.png) · [dark](screenshots/13-switch-dark.png) | Switch |
| 14 | Avatar | [spec](components/14-avatar.md) | [light](screenshots/14-avatar-light.png) · [dark](screenshots/14-avatar-dark.png) | Avatar, Avatar color |
| 15 | Badge | [spec](components/15-badge.md) | [light](screenshots/15-badge-light.png) · [dark](screenshots/15-badge-dark.png) | Badge |
| 16 | Card | [spec](components/16-card.md) | [light](screenshots/16-card-light.png) · [dark](screenshots/16-card-dark.png) | Card |
| 17 | Tabs | [spec](components/17-tabs.md) | [light](screenshots/17-tabs-light.png) · [dark](screenshots/17-tabs-dark.png) | Tab |
| 18 | Breadcrumbs | [spec](components/18-breadcrumbs.md) | [light](screenshots/18-breadcrumbs-light.png) · [dark](screenshots/18-breadcrumbs-dark.png) | Crumb |
| 19 | Pagination | [spec](components/19-pagination.md) | [light](screenshots/19-pagination-light.png) · [dark](screenshots/19-pagination-dark.png) | Page item |
| 20 | Sidebar | [spec](components/20-sidebar.md) | [light](screenshots/20-sidebar-light.png) · [dark](screenshots/20-sidebar-dark.png) | Nav item |
| 21 | Tooltip | [spec](components/21-tooltip.md) | [light](screenshots/21-tooltip-light.png) · [dark](screenshots/21-tooltip-dark.png) | Tooltip |
| 22 | Alert | [spec](components/22-alert.md) | [light](screenshots/22-alert-light.png) · [dark](screenshots/22-alert-dark.png) | Alert |
| 23 | Toast | [spec](components/23-toast.md) | [light](screenshots/23-toast-light.png) · [dark](screenshots/23-toast-dark.png) | Toast |
| 24 | Modal | [spec](components/24-modal.md) | [light](screenshots/24-modal-light.png) · [dark](screenshots/24-modal-dark.png) | Modal |
| 25 | Table | [spec](components/25-table.md) | [light](screenshots/25-table-light.png) · [dark](screenshots/25-table-dark.png) | Cell, Sort header, Table row |
| 26 | Divider | [spec](components/26-divider.md) | [light](screenshots/26-divider-light.png) · [dark](screenshots/26-divider-dark.png) | Divider |
| 27 | Keyboard key | [spec](components/27-keyboard-key.md) | [light](screenshots/27-keyboard-key-light.png) · [dark](screenshots/27-keyboard-key-dark.png) | Key |
| 28 | OTP input | [spec](components/28-otp-input.md) | [light](screenshots/28-otp-input-light.png) · [dark](screenshots/28-otp-input-dark.png) | Code box |
| 29 | Number input | [spec](components/29-number-input.md) | [light](screenshots/29-number-input-light.png) · [dark](screenshots/29-number-input-dark.png) | Number input |
| 30 | Menu | [spec](components/30-menu.md) | [light](screenshots/30-menu-light.png) · [dark](screenshots/30-menu-dark.png) | Menu item |
| 31 | Date picker | [spec](components/31-date-picker.md) | [light](screenshots/31-date-picker-light.png) · [dark](screenshots/31-date-picker-dark.png) | Day |
| 32 | Slider | [spec](components/32-slider.md) | [light](screenshots/32-slider-light.png) · [dark](screenshots/32-slider-dark.png) | Slider |
| 33 | Progress | [spec](components/33-progress.md) | [light](screenshots/33-progress-light.png) · [dark](screenshots/33-progress-dark.png) | Progress bar, Progress circle |
| 34 | Spinner | [spec](components/34-spinner.md) | [light](screenshots/34-spinner-light.png) · [dark](screenshots/34-spinner-dark.png) | Spinner |
| 35 | Skeleton | [spec](components/35-skeleton.md) | [light](screenshots/35-skeleton-light.png) · [dark](screenshots/35-skeleton-dark.png) | Skeleton |
| 36 | Empty state | [spec](components/36-empty-state.md) | [light](screenshots/36-empty-state-light.png) · [dark](screenshots/36-empty-state-dark.png) | Empty state |
| 37 | Popover | [spec](components/37-popover.md) | [light](screenshots/37-popover-light.png) · [dark](screenshots/37-popover-dark.png) | Popover |
| 38 | Drawer | [spec](components/38-drawer.md) | [light](screenshots/38-drawer-light.png) · [dark](screenshots/38-drawer-dark.png) | Drawer, Docked drawer |
| 39 | Accordion | [spec](components/39-accordion.md) | [light](screenshots/39-accordion-light.png) · [dark](screenshots/39-accordion-dark.png) | Accordion item |
| 40 | Navbar | [spec](components/40-navbar.md) | [light](screenshots/40-navbar-light.png) · [dark](screenshots/40-navbar-dark.png) | Nav link, Navbar, Mobile navbar |
| 41 | Bottom navigation | [spec](components/41-bottom-navigation.md) | [light](screenshots/41-bottom-navigation-light.png) · [dark](screenshots/41-bottom-navigation-dark.png) | Bottom item, Tile bar |
| 42 | Drawer layout | [spec](components/42-drawer-layout.md) | [light](screenshots/42-drawer-layout-light.png) · [dark](screenshots/42-drawer-layout-dark.png) | Drawer layout, Docked layout |
| 43 | Combobox | [spec](components/43-combobox.md) | [light](screenshots/43-combobox-light.png) · [dark](screenshots/43-combobox-dark.png) | Chip, Combobox |
| 44 | Segmented control | [spec](components/44-segmented-control.md) | [light](screenshots/44-segmented-control-light.png) · [dark](screenshots/44-segmented-control-dark.png) | Segment |
| 45 | File upload | [spec](components/45-file-upload.md) | [light](screenshots/45-file-upload-light.png) · [dark](screenshots/45-file-upload-dark.png) | Dropzone, File row |
| 46 | Stepper | [spec](components/46-stepper.md) | [light](screenshots/46-stepper-light.png) · [dark](screenshots/46-stepper-dark.png) | Step |
| 47 | Command palette | [spec](components/47-command-palette.md) | [light](screenshots/47-command-palette-light.png) · [dark](screenshots/47-command-palette-dark.png) | Command palette |
| 48 | Stats and charts | [spec](components/48-stats-and-charts.md) | [light](screenshots/48-stats-and-charts-light.png) · [dark](screenshots/48-stats-and-charts-dark.png) | Stat tile |
| 49 | Time picker | [spec](components/49-time-picker.md) | [light](screenshots/49-time-picker-light.png) · [dark](screenshots/49-time-picker-dark.png) | Time slot, Time picker |
| 50 | List | [spec](components/50-list.md) | [light](screenshots/50-list-light.png) · [dark](screenshots/50-list-dark.png) | List item, List item state |
| 51 | Filters and bulk actions | [spec](components/51-filters-and-bulk-actions.md) | [light](screenshots/51-filters-and-bulk-actions-light.png) · [dark](screenshots/51-filters-and-bulk-actions-dark.png) | Filter chip, Bulk action bar |
| 52 | Timeline | [spec](components/52-timeline.md) | [light](screenshots/52-timeline-light.png) · [dark](screenshots/52-timeline-dark.png) | Timeline item |
| 53 | Notification center | [spec](components/53-notification-center.md) | [light](screenshots/53-notification-center-light.png) · [dark](screenshots/53-notification-center-dark.png) | Notification |
| 54 | Chat | [spec](components/54-chat.md) | [light](screenshots/54-chat-light.png) · [dark](screenshots/54-chat-dark.png) | Message, Composer |
| 55 | Tree view | [spec](components/55-tree-view.md) | [light](screenshots/55-tree-view-light.png) · [dark](screenshots/55-tree-view-dark.png) | Tree item |
| 56 | Kanban | [spec](components/56-kanban.md) | [light](screenshots/56-kanban-light.png) · [dark](screenshots/56-kanban-dark.png) | Task card, Column header |
| 57 | Color picker | [spec](components/57-color-picker.md) | [light](screenshots/57-color-picker-light.png) · [dark](screenshots/57-color-picker-dark.png) | Swatch, Color picker |
| 58 | Rating | [spec](components/58-rating.md) | [light](screenshots/58-rating-light.png) · [dark](screenshots/58-rating-dark.png) | Stars, Score |
| 59 | Carousel | [spec](components/59-carousel.md) | [light](screenshots/59-carousel-light.png) · [dark](screenshots/59-carousel-dark.png) | Indicator, Carousel |
| 60 | Link | [spec](components/60-link.md) | [light](screenshots/60-link-light.png) · [dark](screenshots/60-link-dark.png) | Link |
| 61 | Code block | [spec](components/61-code-block.md) | [light](screenshots/61-code-block-light.png) · [dark](screenshots/61-code-block-dark.png) | Code block |
| 62 | Banner | [spec](components/62-banner.md) | [light](screenshots/62-banner-light.png) · [dark](screenshots/62-banner-dark.png) | Banner |
| 63 | Pricing | [spec](components/63-pricing.md) | [light](screenshots/63-pricing-light.png) · [dark](screenshots/63-pricing-dark.png) | Plan |
| 66 | Example login | [spec](components/66-example-login.md) | [light](screenshots/66-example-login-light.png) · [dark](screenshots/66-example-login-dark.png) |  |
| 64 | Example dashboard | [spec](components/64-example-dashboard.md) | [light](screenshots/64-example-dashboard-light.png) · [dark](screenshots/64-example-dashboard-dark.png) |  |
| 65 | Example settings | [spec](components/65-example-settings.md) | [light](screenshots/65-example-settings-light.png) · [dark](screenshots/65-example-settings-dark.png) |  |
| 67 | Form and Field | [spec](components/67-form-and-field.md) | [light](screenshots/67-form-and-field-light.png) · [dark](screenshots/67-form-and-field-dark.png) | Field |
| 68 | Checkbox group | [spec](components/68-checkbox-group.md) | [light](screenshots/68-checkbox-group-light.png) · [dark](screenshots/68-checkbox-group-dark.png) | Checkbox tile, Checkbox group |
| 69 | Alert dialog | [spec](components/69-alert-dialog.md) | [light](screenshots/69-alert-dialog-light.png) · [dark](screenshots/69-alert-dialog-dark.png) | Alert dialog |
| 70 | Tag and Chip | [spec](components/70-tag-and-chip.md) | [light](screenshots/70-tag-and-chip-light.png) · [dark](screenshots/70-tag-and-chip-dark.png) | Tag, Choice chip, Person tag |
| 71 | Password input | [spec](components/71-password-input.md) | [light](screenshots/71-password-input-light.png) · [dark](screenshots/71-password-input-dark.png) | Password input, Password strength, Password requirement |
| 72 | Search input | [spec](components/72-search-input.md) | [light](screenshots/72-search-input-light.png) · [dark](screenshots/72-search-input-dark.png) | Search input |
| 73 | Scroll area | [spec](components/73-scroll-area.md) | [light](screenshots/73-scroll-area-light.png) · [dark](screenshots/73-scroll-area-dark.png) | Scrollbar, Scroll area |
| 74 | Tags input | [spec](components/74-tags-input.md) | [light](screenshots/74-tags-input-light.png) · [dark](screenshots/74-tags-input-dark.png) | Tags input, Tags input wrapped |
| 75 | Toggle and Toggle group | [spec](components/75-toggle-and-toggle-group.md) | [light](screenshots/75-toggle-and-toggle-group-light.png) · [dark](screenshots/75-toggle-and-toggle-group-dark.png) | Toggle, Toggle group |
| 76 | Input group | [spec](components/76-input-group.md) | [light](screenshots/76-input-group-light.png) · [dark](screenshots/76-input-group-dark.png) | Input addon, Input group |
| 77 | Button group | [spec](components/77-button-group.md) | [light](screenshots/77-button-group-light.png) · [dark](screenshots/77-button-group-dark.png) | Button group |
| 78 | Navigation menu | [spec](components/78-navigation-menu.md) | [light](screenshots/78-navigation-menu-light.png) · [dark](screenshots/78-navigation-menu-dark.png) | Navigation trigger, Navigation menu link, Navigation menu panel |
| 79 | Hover card | [spec](components/79-hover-card.md) | [light](screenshots/79-hover-card-light.png) · [dark](screenshots/79-hover-card-dark.png) | Hover card |
| 80 | Collapsible | [spec](components/80-collapsible.md) | [light](screenshots/80-collapsible-light.png) · [dark](screenshots/80-collapsible-dark.png) | Collapsible trigger, Collapsible |
| 81 | Text and Heading | [spec](components/81-text-and-heading.md) | [light](screenshots/81-text-and-heading-light.png) · [dark](screenshots/81-text-and-heading-dark.png) | Heading, Text, Text tone |
| 82 | Layout primitives | [spec](components/82-layout-primitives.md) | [light](screenshots/82-layout-primitives-light.png) · [dark](screenshots/82-layout-primitives-dark.png) | Stack, Grid, Container |
