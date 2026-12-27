# 40 Navbar

## Component API

### Nav link
```json
{"name":"Nav link","type":"COMPONENT_SET","properties":{"Label#11:2015":{"type":"TEXT","defaultValue":"Overview"},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Active"]}}}
```

### Navbar
```json
{"name":"Navbar","type":"COMPONENT_SET","properties":{"Style":{"type":"VARIANT","defaultValue":"Edge","variantOptions":["Edge","Floating"]},"Device":{"type":"VARIANT","defaultValue":"Desktop","variantOptions":["Desktop"]}}}
```

### Mobile navbar
```json
{"name":"Mobile navbar","type":"COMPONENT_SET","properties":{"Title#11:2019":{"type":"TEXT","defaultValue":"Projects"},"Style":{"type":"VARIANT","defaultValue":"Edge","variantOptions":["Edge","Floating"]},"Device":{"type":"VARIANT","defaultValue":"Mobile","variantOptions":["Mobile"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Navbar / Light" | 1258x2218 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Navbar" | 112x39 | w=hug h=hug | color=text | "Navbar" | font=Inter Semi Bold 32
  - TEXT "The top bar of an app. Edge sits on the screen edge, Floating hovers above the content." | 582x17 | w=hug h=hug | color=text-muted | "The top bar of an app. Edge sits on the screen edge, Floating hovers above the content." | font=Inter Regular 14
  - FRAME "Nav link" | 1162x213 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Nav link" | 65x21 | w=hug h=hug | color=text | "Nav link" | font=Inter Semi Bold 17
    - FRAME "matrix" | 574x124 | w=fixed h=fixed
      - COMPONENT_SET "Nav link" | 404x96 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 92x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | at 16,16 | radius=999
          - TEXT "label" | 64x17 | w=hug h=hug | color=text-muted | "Overview" | font=Inter Medium 14
        - COMPONENT "State=Hover" | 92x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | at 140,16 | radius=999 | fill=surface-hover
          - TEXT "label" | 64x17 | w=hug h=hug | color=text | "Overview" | font=Inter Medium 14
        - COMPONENT "State=Active" | 92x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | at 264,16 | radius=999 | fill=accent
          - TEXT "label" | 64x17 | w=hug h=hug | color=on-accent | "Overview" | font=Inter Medium 14
  - FRAME "Navbar" | 1162x333 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Navbar" | 60x21 | w=hug h=hug | color=text | "Navbar" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1114x244 | w=fixed h=fixed
      - COMPONENT_SET "Navbar" | 944x216 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Edge, Device=Desktop" | 880x64 | row gap=16 pad=0 24 0 24 justify=SPACE_BETWEEN align=CENTER | at 16,16 | fill=surface-raised
          - FRAME "left" | 431x36 | row gap=24 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "logo" | 74x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
              - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=10 | fill=accent
                - icon/zap 18px color=on-accent
              - TEXT "Lurt" | 34x21 | w=hug h=hug | color=text | "Lurt" | font=Inter Semi Bold 17
            - FRAME "links" | 333x36 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
              - FRAME "link" | 92x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
                - TEXT "label" | 64x17 | w=hug h=hug | color=on-accent | "Overview" | font=Inter Medium 14
              - FRAME "link" | 83x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
                - TEXT "label" | 55x17 | w=hug h=hug | color=text-muted | "Projects" | font=Inter Medium 14
              - FRAME "link" | 65x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
                - TEXT "label" | 37x17 | w=hug h=hug | color=text-muted | "Team" | font=Inter Medium 14
              - FRAME "link" | 81x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
                - TEXT "label" | 53x17 | w=hug h=hug | color=text-muted | "Reports" | font=Inter Medium 14
          - FRAME "right" | 112x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
        - COMPONENT "Style=Floating, Device=Desktop" | 880x64 | row gap=16 pad=0 16 0 16 justify=SPACE_BETWEEN align=CENTER | at 16,108 | radius=999 | fill=surface-raised | shadow=soft/4
          - FRAME "left" | 431x36 | row gap=24 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "logo" | 74x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
              - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=10 | fill=accent
                - icon/zap 18px color=on-accent
              - TEXT "Lurt" | 34x21 | w=hug h=hug | color=text | "Lurt" | font=Inter Semi Bold 17
            - FRAME "links" | 333x36 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
              - FRAME "link" | 92x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
                - TEXT "label" | 64x17 | w=hug h=hug | color=on-accent | "Overview" | font=Inter Medium 14
              - FRAME "link" | 83x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
                - TEXT "label" | 55x17 | w=hug h=hug | color=text-muted | "Projects" | font=Inter Medium 14
              - FRAME "link" | 65x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
                - TEXT "label" | 37x17 | w=hug h=hug | color=text-muted | "Team" | font=Inter Medium 14
              - FRAME "link" | 81x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
                - TEXT "label" | 53x17 | w=hug h=hug | color=text-muted | "Reports" | font=Inter Medium 14
          - FRAME "right" | 112x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
  - FRAME "Mobile navbar" | 1162x325 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Mobile navbar" | 117x21 | w=hug h=hug | color=text | "Mobile navbar" | font=Inter Semi Bold 17
    - FRAME "matrix" | 594x236 | w=fixed h=fixed
      - COMPONENT_SET "Mobile navbar" | 424x208 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Edge, Device=Mobile" | 360x60 | row gap=8 pad=0 12 0 12 justify=SPACE_BETWEEN align=CENTER | at 16,16 | fill=surface-raised
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - TEXT "title" | 64x19 | w=hug h=hug | color=text | "Projects" | font=Inter Semi Bold 16
          - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
        - COMPONENT "Style=Floating, Device=Mobile" | 360x60 | row gap=8 pad=0 12 0 12 justify=SPACE_BETWEEN align=CENTER | at 16,104 | radius=999 | fill=surface-raised | shadow=soft/4
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - TEXT "title" | 64x19 | w=hug h=hug | color=text | "Projects" | font=Inter Semi Bold 16
          - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
  - FRAME "Examples" | 1162x1075 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "Edge" | 912x294 | column gap=10 justify=MIN align=MIN | w=hug h=hug
      - TEXT "Edge" | 32x16 | w=hug h=hug | color=text-muted | "Edge" | font=Inter Medium 13
      - FRAME "window" | 912x268 | column gap=16 justify=MIN align=MIN | w=fixed h=hug | radius=32 | fill=bg | shadow=soft/4 | clip
        - <Navbar {"Style": "Edge", "Device": "Desktop"}> 912x64 | row gap=16 pad=0 24 0 24 justify=SPACE_BETWEEN align=CENTER | w=fixed h=fixed | fill=surface-raised
        - FRAME "page" | 912x188 | column gap=12 pad=8 24 24 24 justify=MIN align=MIN | w=fill h=hug
          - FRAME "title" | 200x24 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "cards" | 864x120 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "card" | 280x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
            - FRAME "card" | 280x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
            - FRAME "card" | 280x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
    - FRAME "With search" | 912x358 | column gap=10 justify=MIN align=MIN | w=hug h=hug
      - TEXT "With search" | 75x16 | w=hug h=hug | color=text-muted | "With search" | font=Inter Medium 13
      - FRAME "window" | 912x332 | column gap=16 justify=MIN align=MIN | w=fixed h=hug | radius=32 | fill=bg | shadow=soft/4 | clip
        - FRAME "navbar" | 912x72 | row gap=16 pad=0 24 0 24 justify=SPACE_BETWEEN align=CENTER | w=fixed h=fixed | fill=surface-raised
          - FRAME "logo" | 74x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=10 | fill=accent
              - icon/zap 18px color=on-accent
            - TEXT "Lurt" | 34x21 | w=hug h=hug | color=text | "Lurt" | font=Inter Semi Bold 17
          - FRAME "search" | 360x44 | row gap=10 pad=0 8 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/search 18px color=text-muted
            - TEXT "Search projects" | 258x17 | w=fill h=hug | color=text-muted | "Search projects" | font=Inter Regular 14
            - FRAME "key" | 40x28 | row gap=0 pad=0 10 0 10 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=key
              - TEXT "⌘K" | 20x15 | w=hug h=hug | color=text-muted | "⌘K" | font=Inter Medium 12
          - FRAME "right" | 115x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": true, "Right icon": false, "Label": "New", "Variant": "Primary", "Size": "SM", "State": "Default"}> 75x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
        - FRAME "page" | 912x244 | column gap=12 pad=8 24 24 24 justify=MIN align=MIN | w=fill h=hug
          - FRAME "subnav" | 220x44 | row gap=4 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
            - FRAME "link" | 45x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
              - TEXT "label" | 17x17 | w=hug h=hug | color=on-accent | "All" | font=Inter Medium 14
            - FRAME "link" | 71x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 43x17 | w=hug h=hug | color=text-muted | "Active" | font=Inter Medium 14
            - FRAME "link" | 88x36 | row gap=8 pad=0 14 0 14 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 60x17 | w=hug h=hug | color=text-muted | "Archived" | font=Inter Medium 14
          - FRAME "title" | 200x24 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "cards" | 864x120 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "card" | 280x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
            - FRAME "card" | 280x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
            - FRAME "card" | 280x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
    - FRAME "Floating" | 912x294 | column gap=10 justify=MIN align=MIN | w=hug h=hug
      - TEXT "Floating" | 50x16 | w=hug h=hug | color=text-muted | "Floating" | font=Inter Medium 13
      - FRAME "window" | 912x268 | column gap=16 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=32 | fill=bg | shadow=soft/4 | clip
        - <Navbar {"Style": "Floating", "Device": "Desktop"}> 880x64 | row gap=16 pad=0 16 0 16 justify=SPACE_BETWEEN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised | shadow=soft/4
        - FRAME "page" | 880x156 | column gap=12 justify=MIN align=MIN | w=fill h=hug
          - FRAME "title" | 200x24 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "cards" | 879x120 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "card" | 285x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
            - FRAME "card" | 285x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
            - FRAME "card" | 285x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
