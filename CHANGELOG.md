# Changelog

All notable changes to Lurt are listed here. The version numbers follow [Semantic Versioning](https://semver.org); while the major version is 0, a minor release may change the API.

## [0.2.0](https://github.com/Lurtia/Lurt/compare/v0.1.0...v0.2.0) (2026-12-29)


### Features

* add a sidebar tree and docked variant, a resize handle and a carousel ([22775bd](https://github.com/Lurtia/Lurt/commit/22775bd9e71b6689f782481fea58f1a9f066f188))
* add BarChart, LineChart, ScatterChart and VirtualList ([df1b89f](https://github.com/Lurtia/Lurt/commit/df1b89fb039cf4c7152a0288eaf846b99c7c9a14))
* add CodeBlock, Markdown, MarkdownEditor and RichTextEditor ([6066693](https://github.com/Lurtia/Lurt/commit/60666936c0fb62af928a18cb9df160dbf588fd5b))
* add Picker, command steps, menu groups and an unavailable state ([682b345](https://github.com/Lurtia/Lurt/commit/682b345c9ccb2362047be8988cf3586a228d7b2c))
* add Slider, PictureField and rich options for Select and Combobox ([398db46](https://github.com/Lurtia/Lurt/commit/398db469af45e7379cd9d40245d148987029e74c))
* add SortableList, FilterBar, EditableTitle, EmojiPicker and Reactions ([45961fd](https://github.com/Lurtia/Lurt/commit/45961fd98e06d3f08183853876cbd669b484925e))
* add the eight missing components ([fe05237](https://github.com/Lurtia/Lurt/commit/fe052376c5a745b02e1016f0081528b632da587a))
* **badge,tag:** add a dot in a colour of the user's own ([0901aa5](https://github.com/Lurtia/Lurt/commit/0901aa536209faeb26fb7de904f00d402f363d27))
* **button:** add an unavailable state that keeps focus and says why ([7bc58fc](https://github.com/Lurtia/Lurt/commit/7bc58fcbc956b7a803c6743610798dce70a220b1))
* **button:** add neutral and danger ghosts and 24 and 28px sizes ([03ea3bc](https://github.com/Lurtia/Lurt/commit/03ea3bca73f08328ef0d0de5410693d70e6c33bc))
* **chart:** add BarChart ([f24baa5](https://github.com/Lurtia/Lurt/commit/f24baa519b7fac38dc1b064a23725181e116c01e))
* **chart:** add LineChart ([9a1d8d5](https://github.com/Lurtia/Lurt/commit/9a1d8d5898a54e1c2e68052c2cca6648df148e77))
* **chart:** add ScatterChart ([5ceafae](https://github.com/Lurtia/Lurt/commit/5ceafae7c19f93522192712360ad1fef7aea0e59))
* **chart:** add the parts the charts share ([2c97432](https://github.com/Lurtia/Lurt/commit/2c974320881b864836af68353aca1b8fff73cfe5))
* **chart:** tell BarChart's onSelect which series was picked ([7575a97](https://github.com/Lurtia/Lurt/commit/7575a971965771472d8e8609d080915a7415c5dc))
* close the Thrustq gaps in controls, tables, tabs, phones and CSP ([520d384](https://github.com/Lurtia/Lurt/commit/520d384a6c687a79686210d6b9c484f0d10d13d8))
* **code-block:** add CodeBlock ([f365646](https://github.com/Lurtia/Lurt/commit/f3656464d97a0e55c49fb8e2b768d9d09c8f9516))
* **color-dot:** add ColorDot, a small mark of a label or status colour ([79abb15](https://github.com/Lurtia/Lurt/commit/79abb1504ad6ee5b7864a174123e29f61b24e824))
* **combobox:** show the leading of an option in the menu, chips and input ([a8910f6](https://github.com/Lurtia/Lurt/commit/a8910f665a7e2f85bf2092f476be758384e27aa9))
* **command-palette:** add steps, details, reasons and match highlighting ([a468034](https://github.com/Lurtia/Lurt/commit/a468034d08303e8f1e569f163bce53ef8b92ffb1))
* **components:** take corners and spacing from the theme ([ff8c843](https://github.com/Lurtia/Lurt/commit/ff8c843adf5ec19f811141b39cc1f4e3c2808f7b))
* **components:** take the native table's, sheets' and tab links' corners from the theme ([c1ba305](https://github.com/Lurtia/Lurt/commit/c1ba3052d91cdbfff8a4e038715ea8114721a912))
* **components:** take the new components' corners and spacing from the theme ([1b2573b](https://github.com/Lurtia/Lurt/commit/1b2573b378d2764ac775a93488e3d5f48a936ce4))
* **components:** take the picker's and command palette's corners from the theme ([dccfd5f](https://github.com/Lurtia/Lurt/commit/dccfd5fc8509741523681f9da777f97d0df84542))
* **csp:** support a Content Security Policy, with or without a nonce ([b41a8f1](https://github.com/Lurtia/Lurt/commit/b41a8f1cd901723ce1f43fab9add0705ae19436f))
* **data:** add a carousel ([aa91d9d](https://github.com/Lurtia/Lurt/commit/aa91d9d80dd1fff78c9fdb453a2fc9a6fa4154c1))
* **editable-title:** add EditableTitle, a title edited in place ([e596ebd](https://github.com/Lurtia/Lurt/commit/e596ebd124273d4a542b972adade2a73b737a566))
* **emoji-picker:** add EmojiPicker, a searchable grid of emoji ([09cb999](https://github.com/Lurtia/Lurt/commit/09cb999f3f3d23a70cad958c307486afd5d630c1))
* extension points for Markdown, MarkdownEditor, BarChart and Menu ([d7011cc](https://github.com/Lurtia/Lurt/commit/d7011cc468e77293c3c8e7e3c5a54bef52ceaf2d))
* **filter-bar:** add FilterBar and FilterChip with editable filters ([11d2ed4](https://github.com/Lurtia/Lurt/commit/11d2ed401f598d1ed02335d95366c7844a18703b))
* **layout:** add a resize handle for panels ([2acc41b](https://github.com/Lurtia/Lurt/commit/2acc41b0a6cbb3618399d3b0ef0a9d41ead331a3))
* **markdown-editor:** add MarkdownEditor ([2791dce](https://github.com/Lurtia/Lurt/commit/2791dcebc731fad195e28400534ea1a6d1ced662))
* **markdown-editor:** open lists of your own and the file picker from outside ([41fe024](https://github.com/Lurtia/Lurt/commit/41fe02402915b338245b14cc284e2be366441d63))
* **markdown:** add a Markdown renderer with an entry of its own ([51cacff](https://github.com/Lurtia/Lurt/commit/51cacff346ae1a5e5014622852e72377e87307d5))
* **markdown:** take remark and rehype plugins and your own components ([3ec6b27](https://github.com/Lurtia/Lurt/commit/3ec6b27bd9d206ee9d64bc5651c1da1ceda16d61))
* **menu:** add a footnote to MenuGroup ([4d2d4ce](https://github.com/Lurtia/Lurt/commit/4d2d4cee99da720e785f11f3f7ad61c54f9868b4))
* **menu:** add groups with headings and a reason on unavailable items ([0037847](https://github.com/Lurtia/Lurt/commit/003784747bdd79af9c7745bc8d83829b749224d6))
* **overlays:** present popups as a bottom sheet on phones ([625ea34](https://github.com/Lurtia/Lurt/commit/625ea34e7099e4b21b885d4bedb78edb5f6481c3))
* **overlays:** present the picker and the command palette as sheets on phones ([062aa4b](https://github.com/Lurtia/Lurt/commit/062aa4bd46ec53531696a781e55a05a139a163e6))
* **picker:** add a searchable list opened from any element ([969ef36](https://github.com/Lurtia/Lurt/commit/969ef36ea987960fa0943d4c996e0344353aabc8))
* **picture-field:** add PictureField to pick, replace and remove a picture ([4fe1dfc](https://github.com/Lurtia/Lurt/commit/4fe1dfca84250177152d4373d87cb57ed80c478a))
* **reactions:** add Reactions, emoji reactions with an emoji picker ([d14b971](https://github.com/Lurtia/Lurt/commit/d14b971c705639a9d46021454c52b4cb02b1d378))
* **rich-text-editor:** add RichTextEditor with an entry of its own ([2fcb03a](https://github.com/Lurtia/Lurt/commit/2fcb03afdb739e28754d85d8f8d1f20d9b39d99c))
* **select:** show an icon, colour dot or avatar with an option ([0864e87](https://github.com/Lurtia/Lurt/commit/0864e87752a8822c33652cf9a039b34efd49617d))
* **sidebar:** add a compact density and actions on rows and group headers ([3baf055](https://github.com/Lurtia/Lurt/commit/3baf0557572063f5d9524233e351cfdad95cd4bb))
* **sidebar:** add a docked variant and three modes ([239b4c5](https://github.com/Lurtia/Lurt/commit/239b4c522b416699b370529fcd73b8b6d63476d1))
* **sidebar:** add an unavailable state to items ([dc1b7b8](https://github.com/Lurtia/Lurt/commit/dc1b7b82f29fc83351414fe0852eec83a821546b))
* **sidebar:** nest items under items ([93e6a67](https://github.com/Lurtia/Lurt/commit/93e6a67fa2c54161f5b2a41562522bcc59355a94))
* **slider:** add Slider for one value or a range ([463ddae](https://github.com/Lurtia/Lurt/commit/463ddaef19e472c4584b1f5e046e576c06ea1815))
* **slider:** give the thumb a 44px target on touch screens ([f2a9495](https://github.com/Lurtia/Lurt/commit/f2a949556488d5fa61e8758c88f6da8b757066a3))
* **sortable-list:** add SortableList with drag, keyboard and click reordering ([6a95a42](https://github.com/Lurtia/Lurt/commit/6a95a42d0b203b8f661ef0c93ae619a6090429c7))
* **table:** add a compact density for long lists ([13f76b2](https://github.com/Lurtia/Lurt/commit/13f76b24ccd15d5c525cf28ad943affa3bc58f2d))
* **table:** add NativeTable, the table looks on a real table element ([edce7de](https://github.com/Lurtia/Lurt/commit/edce7de9ab78864912770070cf86773a8e164e11))
* **table:** let select all cover rows that are not drawn ([72d033b](https://github.com/Lurtia/Lurt/commit/72d033b12198a5ffae670de6df15e157a429da10))
* **tabs:** add TabLinks, tabs that are links to pages ([d59c845](https://github.com/Lurtia/Lurt/commit/d59c845478a44369ab88fec6042f9a1b7ccbcab0))
* **theme:** darken the dark theme ([77ec0ea](https://github.com/Lurtia/Lurt/commit/77ec0eaafbde1e9d0badb0451a525941b2b5306e))
* **theme:** darker default theme, set with a few CSS variables ([101318a](https://github.com/Lurtia/Lurt/commit/101318a0507fdce6253c5aeba1e5998f2b306c66))
* **theme:** follow the system's dark setting ([74120ac](https://github.com/Lurtia/Lurt/commit/74120ac109b8ac3539e82ae4b115bc06368ab39a))
* **theme:** give controls a 44px target on touch screens ([4d0f71d](https://github.com/Lurtia/Lurt/commit/4d0f71d4fa06ced44445b98b3a96fd1e798a6434))
* **theme:** give the newer components 44px targets on touch screens ([5165254](https://github.com/Lurtia/Lurt/commit/5165254bd9ee146b375d1c3986946fe2be378eb0))
* **theme:** let a project set the main colours ([7fca5c5](https://github.com/Lurtia/Lurt/commit/7fca5c57f5ccf13ba42ccc9916d01b550ff1c009))
* **theme:** set corners and spacing with CSS variables ([dbeb1f9](https://github.com/Lurtia/Lurt/commit/dbeb1f931d8edb6efbd875b7084c131f95024847))
* **toast:** add an action button, such as Undo or Open ([8d379c0](https://github.com/Lurtia/Lurt/commit/8d379c0f5d6571a2030245527b1da1b65ab7a0e0))
* **virtual-list:** add the windowing of rows ([10a85e2](https://github.com/Lurtia/Lurt/commit/10a85e212eaced4c291cdb3b73638e5e447b765f))
* **virtual-list:** add VirtualList ([483f5eb](https://github.com/Lurtia/Lurt/commit/483f5ebb3628ea9c40ba5f3293209e2627d3ff42))


### Bug Fixes

* **card:** keep the hover of a flat card visible in dark ([510a012](https://github.com/Lurtia/Lurt/commit/510a012024f060485b1464991d05f18f8b4ade79))
* **carousel:** ignore presses that are not a swipe or a neighbour ([f898e13](https://github.com/Lurtia/Lurt/commit/f898e1368cf611cfdb1145bfa1dfe57735a4c88e))
* **carousel:** stop cutting off focus rings and shadows ([d92597f](https://github.com/Lurtia/Lurt/commit/d92597ff2a2dd8954f4d8584276553db51ae1764))
* **chart:** fill an area turned on after the values changed ([e99d124](https://github.com/Lurtia/Lurt/commit/e99d124c7d8bb7536d146c04399738db4c62065f))
* **chart:** open a tooltip shown from the start in its place ([42fedb6](https://github.com/Lurtia/Lurt/commit/42fedb687952990606c2c6112b3abf60cd2a300f))
* **chat-composer:** keep a dropped file off the browser while sending ([2539f75](https://github.com/Lurtia/Lurt/commit/2539f759dbc02b72aa9258f33dee0f6298aa5965))
* **components:** give the focus ring room in compact tab lists ([a1e84a2](https://github.com/Lurtia/Lurt/commit/a1e84a2f334fe4caf7b87bd6b59681a5f7a73e36))
* **date-picker:** keep a range off the days that cannot be picked ([63826ee](https://github.com/Lurtia/Lurt/commit/63826ee7dfc856bb7c8f73983f2924e8c8d3182f))
* **date-picker:** turn off in a disabled fieldset ([eeb9171](https://github.com/Lurtia/Lurt/commit/eeb91718f2781f5c44da0387fd851a891f79bf18))
* **date-picker:** write dates in the visitor's language by default ([53bfa46](https://github.com/Lurtia/Lurt/commit/53bfa461dca7ae53310f60713ca7e66647e2b84d))
* **emoji-picker:** show the whole focus ring of a row that is scrolled to ([293fe07](https://github.com/Lurtia/Lurt/commit/293fe071c78a1615dad3ccaeeecfe6e763e94f97))
* **filter-bar:** end a value that does not fit in an ellipsis ([6e43fa8](https://github.com/Lurtia/Lurt/commit/6e43fa8dcb12f50d23cc8352cb2a0986b741efc4))
* follow-ups on the date and time fields, plus table density and label dots ([1a1da3c](https://github.com/Lurtia/Lurt/commit/1a1da3cd203e6c688eeac4764f0d97cb13f337b3))
* **markdown-editor:** keep every file of uploads that end together ([939b76c](https://github.com/Lurtia/Lurt/commit/939b76cbc6d97ff0a71da5ff074b3b3d2ff2dab6))
* **markdown-editor:** open no list of your own inside a link ([2b6210e](https://github.com/Lurtia/Lurt/commit/2b6210e1bbb41f54e840adfae3df7e7ef1abb344))
* **markdown:** check addresses and raw HTML however a plugin spells them ([15e2f24](https://github.com/Lurtia/Lurt/commit/15e2f246562c7985a8797973b090b138fdba70f6))
* **markdown:** keep the elements of the text between renders ([f1c3b7c](https://github.com/Lurtia/Lurt/commit/f1c3b7cf47c52ffc39ec7f016d613df67c563140))
* **menu:** draw no footnote for an empty text ([1dcb8e6](https://github.com/Lurtia/Lurt/commit/1dcb8e65cfa4b96653902d5d916ea573aa086dd9))
* **overlays:** slide a dialog sheet up when a control in it takes the focus ([5e5c6e8](https://github.com/Lurtia/Lurt/commit/5e5c6e842861f2af8c17e1cc44941b99552e4629))
* **rich-text-editor:** add no style element, which a strict policy refuses ([3e0a601](https://github.com/Lurtia/Lurt/commit/3e0a601e55b4049b9e4d25faf5ac0c1d9821bebc))
* **rich-text-editor:** keep a value the parent refuses to change ([c627b1e](https://github.com/Lurtia/Lurt/commit/c627b1ed9afd7b19ea640c859c2665b5ae6575b0))
* **sidebar:** centre the rail under the tighter padding ([cd1b9c1](https://github.com/Lurtia/Lurt/commit/cd1b9c1d8831ec813460ef45f846266a17ed522b))
* **sidebar:** name a nested list after an item with its own id ([b67d7aa](https://github.com/Lurtia/Lurt/commit/b67d7aa89e007460263f4cf21aa9ab04645d2a95))
* **sidebar:** show the whole focus ring of a group's action ([db13b7f](https://github.com/Lurtia/Lurt/commit/db13b7f614464f81cbc19909863027f0f21eac57))
* **slider:** turn off in a disabled fieldset ([d82f7ea](https://github.com/Lurtia/Lurt/commit/d82f7eadee68ee065eec02826d1e073c997f4bca))
* **sortable-list:** keep a dropped item in sight in Firefox ([c1f8cdd](https://github.com/Lurtia/Lurt/commit/c1f8cdd745d8580daba9daf5faa57a548bf44fbb))
* **sortable-list:** keep the ring of a lifted item whole and keys working after Escape ([832cd87](https://github.com/Lurtia/Lurt/commit/832cd8781fb106d057a22d90e7ce3c9012597ee8))
* **table:** keep the ring of a row from taking a column ([5009c17](https://github.com/Lurtia/Lurt/commit/5009c172449eea60cb3af7741352032abee7de38))
* **table:** let the native table follow the spacing unit ([45af2df](https://github.com/Lurtia/Lurt/commit/45af2dffeb6931d7f9f50ed39239b43aecdbd1ef))
* **table:** move focus on from a removed row of NativeTable ([c7a4f87](https://github.com/Lurtia/Lurt/commit/c7a4f87bf2c311e4d091b5bdd44c53a9f434a78e))
* **tabs:** keep the open link of TabLinks open when it comes back while leaving ([98ea69a](https://github.com/Lurtia/Lurt/commit/98ea69a0d95730b17550b3be336b2d7415ff5c22))
* **theme:** keep a set colour readable under the pointer and when pressed ([516a6a6](https://github.com/Lurtia/Lurt/commit/516a6a6e764b28da424beae0cc8f14d3939f4d06))
* **time-picker:** leave the browser the keys a typed box does not take ([f805e33](https://github.com/Lurtia/Lurt/commit/f805e333bf8349b78d517ceecbd45aafe6a145a8))
* **time-picker:** show what is wrong with a typed time under the field ([1f81ba5](https://github.com/Lurtia/Lurt/commit/1f81ba59029425b9be1b47ee67ab9ffc62ea1714))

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
