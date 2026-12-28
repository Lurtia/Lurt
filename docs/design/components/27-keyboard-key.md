# 27 Keyboard key

## Component API

### Key
```json
{"name":"Key","type":"COMPONENT_SET","properties":{"Label#11:1708":{"type":"TEXT","defaultValue":"K"},"Size":{"type":"VARIANT","defaultValue":"SM","variantOptions":["SM","MD"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Pressed"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Keyboard key / Light" | 659x770 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Keyboard key" | 210x39 | w=hug h=hug | color=text | "Keyboard key" | font=Inter Semi Bold 32
  - TEXT "A key cap for shortcuts in menus, tooltips and search fields." | 395x17 | w=hug h=hug | color=text-muted | "A key cap for shortcuts in menus, tooltips and search fields." | font=Inter Regular 14
  - FRAME "Key" | 563x261 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Key" | 31x21 | w=hug h=hug | color=text | "Key" | font=Inter Semi Bold 17
    - FRAME "matrix" | 422x172 | w=fixed h=fixed
      - COMPONENT_SET "Key" | 252x144 | at 170,28 | radius=5 | clip
        - COMPONENT "Size=SM, State=Default" | 22x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | at 16,16 | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - TEXT "label" | 8x13 | w=hug h=hug | color=text-muted | "K" | font=Inter Medium 11
        - COMPONENT "Size=SM, State=Pressed" | 22x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | at 126,16 | radius=6 | fill=key-pressed | stroke=divider 1 inside
          - TEXT "label" | 8x13 | w=hug h=hug | color=text | "K" | font=Inter Medium 11
        - COMPONENT "Size=MD, State=Default" | 29x28 | row gap=0 pad=0 9 0 9 justify=CENTER align=CENTER | at 16,72 | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - TEXT "label" | 9x16 | w=hug h=hug | color=text-muted | "K" | font=Inter Medium 13
        - COMPONENT "Size=MD, State=Pressed" | 29x28 | row gap=0 pad=0 9 0 9 justify=CENTER align=CENTER | at 126,72 | radius=6 | fill=key-pressed | stroke=divider 1 inside
          - TEXT "label" | 9x16 | w=hug h=hug | color=text | "K" | font=Inter Medium 13
  - FRAME "Examples" | 563x285 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 515x196 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "card" | 320x196 | column gap=4 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "item" | 296x40 | row gap=4 pad=0 10 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=12 | fill=surface-hover
          - TEXT "Search" | 219x17 | w=fill h=hug | color=text | "Search" | font=Inter Regular 14
          - <Key {"Label": "⌘", "Size": "SM", "State": "Default"}> 25x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - <Key {"Label": "K", "Size": "SM", "State": "Default"}> 22x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
        - FRAME "item" | 296x40 | row gap=4 pad=0 10 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=12
          - TEXT "New project" | 218x17 | w=fill h=hug | color=text | "New project" | font=Inter Regular 14
          - <Key {"Label": "⌘", "Size": "SM", "State": "Default"}> 25x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - <Key {"Label": "N", "Size": "SM", "State": "Default"}> 23x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
        - FRAME "item" | 296x40 | row gap=4 pad=0 10 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=12
          - TEXT "Save" | 219x17 | w=fill h=hug | color=text | "Save" | font=Inter Regular 14
          - <Key {"Label": "⌘", "Size": "SM", "State": "Default"}> 25x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - <Key {"Label": "S", "Size": "SM", "State": "Default"}> 22x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
        - FRAME "item" | 296x40 | row gap=4 pad=0 10 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=12
          - TEXT "Command menu" | 189x17 | w=fill h=hug | color=text | "Command menu" | font=Inter Regular 14
          - <Key {"Label": "⇧", "Size": "SM", "State": "Default"}> 26x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - <Key {"Label": "⌘", "Size": "SM", "State": "Default"}> 25x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
          - <Key {"Label": "P", "Size": "SM", "State": "Default"}> 22x20 | row gap=0 pad=0 6 0 6 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
      - FRAME "hint" | 163x52 | row gap=6 pad=12 12 12 12 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Press" | 35x16 | w=hug h=hug | color=text-muted | "Press" | font=Inter Regular 13
        - <Key {"Label": "Esc", "Size": "MD", "State": "Default"}> 43x28 | row gap=0 pad=0 9 0 9 justify=CENTER align=CENTER | w=hug h=fixed | radius=6 | fill=key | stroke=divider 1 inside | shadow=elevation/1 | clip
        - TEXT "to close" | 49x16 | w=hug h=hug | color=text-muted | "to close" | font=Inter Regular 13
