# 41 Bottom navigation

## Component API

### Bottom item
```json
{"name":"Bottom item","type":"COMPONENT_SET","properties":{"Label#11:2088":{"type":"TEXT","defaultValue":"Home"},"Style":{"type":"VARIANT","defaultValue":"Tiles","variantOptions":["Tiles","Dock","Line"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Active"]}}}
```

### Tile bar
```json
{"name":"Tile bar","type":"COMPONENT_SET","properties":{"Shape":{"type":"VARIANT","defaultValue":"Rounded","variantOptions":["Rounded","Full"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Bottom navigation / Light" | 1680x2339 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Bottom navigation" | 283x39 | w=hug h=hug | color=text | "Bottom navigation" | font=Inter Semi Bold 32
  - TEXT "Destinations within thumb reach: a row of tiles, a compact dock or a quiet line." | 518x17 | w=hug h=hug | color=text-muted | "Destinations within thumb reach: a row of tiles, a compact dock or a quiet line." | font=Inter Regular 14
  - FRAME "Bottom item" | 1584x413 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Bottom item" | 101x21 | w=hug h=hug | color=text | "Bottom item" | font=Inter Semi Bold 17
    - FRAME "matrix" | 426x324 | w=fixed h=fixed
      - COMPONENT_SET "Bottom item" | 256x296 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Tiles, State=Default" | 80x60 | column gap=4 justify=CENTER align=CENTER | at 16,16 | radius=6 | fill=surface-raised
          - icon/house 20px color=text-muted
          - TEXT "label" | 31x13 | w=hug h=hug | color=text-muted | "Home" | font=Inter Medium 11
        - COMPONENT "Style=Tiles, State=Active" | 80x60 | column gap=4 justify=CENTER align=CENTER | at 128,16 | radius=6 | fill=accent
          - icon/house 20px color=on-accent
          - TEXT "label" | 32x13 | w=hug h=hug | color=on-accent | "Home" | font=Inter Semi Bold 11
        - COMPONENT "Style=Dock, State=Default" | 48x48 | row gap=0 justify=CENTER align=CENTER | at 16,104 | radius=999
          - icon/house 22px color=text-muted
        - COMPONENT "Style=Dock, State=Active" | 48x48 | row gap=0 justify=CENTER align=CENTER | at 128,104 | radius=999 | fill=accent
          - icon/house 22px color=on-accent
        - COMPONENT "Style=Line, State=Default" | 80x55 | column gap=4 justify=MIN align=CENTER | at 16,192
          - FRAME "marker" | 20x4 | w=fixed h=fixed | radius=999
          - FRAME "space" | 4x4 | w=fixed h=fixed
          - icon/house 22px color=text-subtle
          - TEXT "label" | 31x13 | w=hug h=hug | color=text-subtle | "Home" | font=Inter Medium 11
        - COMPONENT "Style=Line, State=Active" | 80x55 | column gap=4 justify=MIN align=CENTER | at 128,192
          - FRAME "marker" | 20x4 | w=fixed h=fixed | radius=999 | fill=accent
          - FRAME "space" | 4x4 | w=fixed h=fixed
          - icon/house 22px color=text
          - TEXT "label" | 32x13 | w=hug h=hug | color=text | "Home" | font=Inter Semi Bold 11
  - FRAME "Tile bar" | 1584x237 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Tile bar" | 62x21 | w=hug h=hug | color=text | "Tile bar" | font=Inter Semi Bold 17
    - FRAME "matrix" | 918x148 | w=fixed h=fixed
      - COMPONENT_SET "Tile bar" | 748x120 | at 170,28 | radius=5 | clip
        - COMPONENT "Shape=Rounded" | 326x60 | row gap=2 justify=MIN align=CENTER | at 16,16 | shadow=soft/5
          - <Bottom item {"Label": "Home", "Style": "Tiles", "State": "Active"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=20 6 6 20 | fill=accent
          - <Bottom item {"Label": "Projects", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
          - <Bottom item {"Label": "Alerts", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
          - <Bottom item {"Label": "Profile", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 20 20 6 | fill=surface-raised
        - COMPONENT "Shape=Full" | 326x60 | row gap=2 justify=MIN align=CENTER | at 374,16 | shadow=soft/5
          - <Bottom item {"Label": "Home", "Style": "Tiles", "State": "Active"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=30 6 6 30 | fill=accent
          - <Bottom item {"Label": "Projects", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
          - <Bottom item {"Label": "Alerts", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
          - <Bottom item {"Label": "Profile", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 30 30 6 | fill=surface-raised
  - FRAME "Examples" | 1584x1441 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "phones" | 1536x666 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "Tiles" | 360x666 | column gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "screen" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
          - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
          - FRAME "card" | 312x108 | at 24,76 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,200 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,324 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,448 | radius=24 | fill=surface-raised
          - FRAME "tiles" | 326x60 | row gap=2 justify=MIN align=CENTER | at 17,564 | shadow=soft/5
            - <Bottom item {"Label": "Home", "Style": "Tiles", "State": "Active"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=20 6 6 20 | fill=accent
            - <Bottom item {"Label": "Projects", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
            - <Bottom item {"Label": "Alerts", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
            - <Bottom item {"Label": "Profile", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 20 20 6 | fill=surface-raised
        - TEXT "Tiles" | 30x16 | w=hug h=hug | color=text-muted | "Tiles" | font=Inter Medium 13
      - FRAME "Tiles, full" | 360x666 | column gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "screen" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
          - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
          - FRAME "card" | 312x108 | at 24,76 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,200 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,324 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,448 | radius=24 | fill=surface-raised
          - FRAME "tiles" | 326x60 | row gap=2 justify=MIN align=CENTER | at 17,564 | shadow=soft/5
            - <Bottom item {"Label": "Home", "Style": "Tiles", "State": "Active"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=30 6 6 30 | fill=accent
            - <Bottom item {"Label": "Projects", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
            - <Bottom item {"Label": "Alerts", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=surface-raised
            - <Bottom item {"Label": "Profile", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 30 30 6 | fill=surface-raised
        - TEXT "Tiles, full" | 56x16 | w=hug h=hug | color=text-muted | "Tiles, full" | font=Inter Medium 13
      - FRAME "Tiles with action" | 360x666 | column gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "screen" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
          - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
          - FRAME "card" | 312x108 | at 24,76 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,200 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,324 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,448 | radius=24 | fill=surface-raised
          - FRAME "tiles" | 244x60 | row gap=2 justify=MIN align=CENTER | at 16,564 | shadow=soft/5
            - <Bottom item {"Label": "Home", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=20 6 6 20 | fill=surface-raised
            - <Bottom item {"Label": "Projects", "Style": "Tiles", "State": "Active"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=accent
            - <Bottom item {"Label": "Alerts", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 20 20 6 | fill=surface-raised
          - FRAME "action" | 76x60 | row gap=0 justify=CENTER align=CENTER | at 268,564 | radius=20 | fill=text | shadow=soft/5
            - icon/plus 24px color=bg
        - TEXT "Tiles with action" | 102x16 | w=hug h=hug | color=text-muted | "Tiles with action" | font=Inter Medium 13
      - FRAME "Tiles with action, full" | 360x666 | column gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "screen" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
          - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
          - FRAME "card" | 312x108 | at 24,76 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,200 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,324 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,448 | radius=24 | fill=surface-raised
          - FRAME "tiles" | 244x60 | row gap=2 justify=MIN align=CENTER | at 24,564 | shadow=soft/5
            - <Bottom item {"Label": "Home", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=999 6 6 999 | fill=surface-raised
            - <Bottom item {"Label": "Projects", "Style": "Tiles", "State": "Active"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius=6 | fill=accent
            - <Bottom item {"Label": "Alerts", "Style": "Tiles", "State": "Default"}> 80x60 | column gap=4 justify=CENTER align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 999 999 6 | fill=surface-raised
          - FRAME "action" | 60x60 | row gap=0 justify=CENTER align=CENTER | at 276,564 | radius=999 | fill=text | shadow=soft/5
            - icon/plus 24px color=bg
        - TEXT "Tiles with action, full" | 128x16 | w=hug h=hug | color=text-muted | "Tiles with action, full" | font=Inter Medium 13
    - FRAME "phones" | 752x666 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "Dock" | 360x666 | column gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "screen" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
          - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
          - FRAME "card" | 312x108 | at 24,76 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,200 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,324 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,448 | radius=24 | fill=surface-raised
          - FRAME "dock" | 216x60 | row gap=4 pad=6 6 6 6 justify=MIN align=CENTER | at 72,564 | radius=999 | fill=surface-raised | shadow=soft/5
            - <Bottom item {"Label": "Home", "Style": "Dock", "State": "Active"}> 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - <Bottom item {"Label": "Home", "Style": "Dock", "State": "Default"}> 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - <Bottom item {"Label": "Home", "Style": "Dock", "State": "Default"}> 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - <Bottom item {"Label": "Home", "Style": "Dock", "State": "Default"}> 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - TEXT "Dock" | 32x16 | w=hug h=hug | color=text-muted | "Dock" | font=Inter Medium 13
      - FRAME "Line" | 360x666 | column gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "screen" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
          - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
          - FRAME "card" | 312x108 | at 24,76 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,200 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,324 | radius=24 | fill=surface-raised
          - FRAME "card" | 312x108 | at 24,448 | radius=24 | fill=surface-raised
          - FRAME "bar" | 360x80 | row gap=0 pad=0 8 8 8 justify=SPACE_BETWEEN align=CENTER | at 0,560 | fill=surface-raised | shadow=soft/5
            - <Bottom item {"Label": "Home", "Style": "Line", "State": "Active"}> 80x55 | column gap=4 justify=MIN align=CENTER | w=fixed h=hug
            - <Bottom item {"Label": "Projects", "Style": "Line", "State": "Default"}> 80x55 | column gap=4 justify=MIN align=CENTER | w=fixed h=hug
            - <Bottom item {"Label": "Alerts", "Style": "Line", "State": "Default"}> 80x55 | column gap=4 justify=MIN align=CENTER | w=fixed h=hug
            - <Bottom item {"Label": "Profile", "Style": "Line", "State": "Default"}> 80x55 | column gap=4 justify=MIN align=CENTER | w=fixed h=hug
        - TEXT "Line" | 26x16 | w=hug h=hug | color=text-muted | "Line" | font=Inter Medium 13
