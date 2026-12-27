# 20 Sidebar

## Component API

### Nav item
```json
{"name":"Nav item","type":"COMPONENT_SET","properties":{"Label#8:1534":{"type":"TEXT","defaultValue":"Item"},"Badge#8:1543":{"type":"BOOLEAN","defaultValue":false},"Icon#8:1552":{"type":"INSTANCE_SWAP","defaultValue":"6:3401","preferredValues":[]},"Collapsed":{"type":"VARIANT","defaultValue":"No","variantOptions":["No","Yes"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Active","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Sidebar / Light" | 1434x1232 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Sidebar" | 120x39 | w=hug h=hug | color=text | "Sidebar" | font=Inter Semi Bold 32
  - TEXT "App navigation with workspace header, search, groups and account. Expanded and collapsed." | 622x17 | w=hug h=hug | color=text-muted | "App navigation with workspace header, search, groups and account. Expanded and collapsed." | font=Inter Regular 14
  - FRAME "Nav item" | 1338x293 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Nav item" | 73x21 | w=hug h=hug | color=text | "Nav item" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1290x204 | w=fixed h=fixed
      - COMPONENT_SET "Nav item" | 1120x176 | at 170,28 | radius=5 | clip
        - COMPONENT "Collapsed=No, State=Default" | 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | at 16,16 | radius=999
          - icon/house 20px color=text-muted
          - TEXT "label" | 182x17 | w=fill h=hug | color=text-muted | "Item" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "3", "Style": "Soft", "Tone": "Neutral"}> 28x24 | hidden | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Collapsed=No, State=Hover" | 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | at 288,16 | radius=999 | fill=surface-hover
          - icon/house 20px color=text
          - TEXT "label" | 182x17 | w=fill h=hug | color=text | "Item" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "3", "Style": "Soft", "Tone": "Neutral"}> 28x24 | hidden | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Collapsed=No, State=Active" | 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | at 560,16 | radius=999 | fill=accent
          - icon/house 20px color=on-accent
          - TEXT "label" | 182x17 | w=fill h=hug | color=on-accent | "Item" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "3", "Style": "Soft", "Tone": "Neutral"}> 28x24 | hidden | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Collapsed=No, State=Disabled" | 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | at 832,16 | radius=999
          - icon/house 20px color=disabled-text
          - TEXT "label" | 182x17 | w=fill h=hug | color=disabled-text | "Item" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "3", "Style": "Soft", "Tone": "Neutral"}> 28x24 | hidden | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Collapsed=Yes, State=Default" | 44x44 | row gap=12 justify=CENTER align=CENTER | at 16,88 | radius=999
          - icon/house 20px color=text-muted
        - COMPONENT "Collapsed=Yes, State=Hover" | 44x44 | row gap=12 justify=CENTER align=CENTER | at 288,88 | radius=999 | fill=surface-hover
          - icon/house 20px color=text
        - COMPONENT "Collapsed=Yes, State=Active" | 44x44 | row gap=12 justify=CENTER align=CENTER | at 560,88 | radius=999 | fill=accent
          - icon/house 20px color=on-accent
        - COMPONENT "Collapsed=Yes, State=Disabled" | 44x44 | row gap=12 justify=CENTER align=CENTER | at 832,88 | radius=999
          - icon/house 20px color=disabled-text
  - FRAME "Examples" | 1338x715 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "sidebars" | 364x626 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "sidebar" | 264x626 | column gap=20 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=32 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "brand" | 240x40 | row gap=12 pad=0 0 0 4 justify=MIN align=CENTER | w=fill h=hug
          - FRAME "mark" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - TEXT "L" | 10x21 | w=hug h=hug | color=on-accent | "L" | font=Inter Semi Bold 17
          - FRAME "workspace" | 140x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "Lurt" | 30x18 | w=hug h=hug | color=text | "Lurt" | font=Inter Semi Bold 15
            - TEXT "Design system" | 84x15 | w=hug h=hug | color=text-muted | "Design system" | font=Inter Regular 12
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - FRAME "search" | 240x44 | row gap=10 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-inset
          - icon/search 18px color=text-muted
          - TEXT "Search" | 47x17 | w=hug h=hug | color=text-muted | "Search" | font=Inter Regular 14
        - FRAME "group" | 240x211 | column gap=4 justify=MIN align=MIN | w=hug h=hug
          - FRAME "heading" | 102x19 | row gap=0 pad=0 16 6 16 justify=MIN align=CENTER | w=hug h=hug
            - TEXT "WORKSPACE" | 70x13 | w=hug h=hug | color=text-subtle | "WORKSPACE" | font=Inter Semi Bold 11
          - <Nav item {"Badge": false, "Label": "Home", "Collapsed": "No", "State": "Active"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
          - <Nav item {"Badge": false, "Label": "Projects", "Collapsed": "No", "State": "Default"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Calendar", "Collapsed": "No", "State": "Default"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": true, "Label": "Inbox", "Collapsed": "No", "State": "Default"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - FRAME "group" | 240x163 | column gap=4 justify=MIN align=MIN | w=hug h=hug
          - FRAME "heading" | 81x19 | row gap=0 pad=0 16 6 16 justify=MIN align=CENTER | w=hug h=hug
            - TEXT "MANAGE" | 49x13 | w=hug h=hug | color=text-subtle | "MANAGE" | font=Inter Semi Bold 11
          - <Nav item {"Badge": false, "Label": "Team", "Collapsed": "No", "State": "Default"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Files", "Collapsed": "No", "State": "Default"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Settings", "Collapsed": "No", "State": "Default"}> 240x44 | row gap=12 pad=0 10 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - FRAME "account" | 240x64 | row gap=12 pad=0 8 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=20 | fill=surface-inset
          - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
          - FRAME "who" | 124x33 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "Anna Kowalska" | 96x16 | w=hug h=hug | color=text | "Anna Kowalska" | font=Inter Semi Bold 13
            - TEXT "anna@lurt.dev" | 83x15 | w=hug h=hug | color=text-muted | "anna@lurt.dev" | font=Inter Regular 12
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - FRAME "sidebar" | 68x560 | column gap=20 pad=12 12 12 12 justify=MIN align=CENTER | w=fixed h=hug | radius=32 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "brand" | 40x40 | row gap=12 justify=CENTER align=CENTER | w=hug h=hug
          - FRAME "mark" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - TEXT "L" | 10x21 | w=hug h=hug | color=on-accent | "L" | font=Inter Semi Bold 17
        - FRAME "search" | 44x44 | row gap=10 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-inset
          - icon/search 18px color=text-muted
        - FRAME "group" | 44x188 | column gap=4 justify=MIN align=MIN | w=hug h=hug
          - <Nav item {"Label": "Item", "Badge": false, "Collapsed": "Yes", "State": "Active"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
          - <Nav item {"Badge": false, "Label": "Item", "Collapsed": "Yes", "State": "Default"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Item", "Collapsed": "Yes", "State": "Default"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Item", "Collapsed": "Yes", "State": "Default"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - FRAME "group" | 44x140 | column gap=4 justify=MIN align=MIN | w=hug h=hug
          - <Nav item {"Badge": false, "Label": "Item", "Collapsed": "Yes", "State": "Default"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Item", "Collapsed": "Yes", "State": "Default"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - <Nav item {"Badge": false, "Label": "Item", "Collapsed": "Yes", "State": "Default"}> 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - FRAME "account" | 44x44 | row gap=12 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
