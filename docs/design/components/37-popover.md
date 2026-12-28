# 37 Popover

## Component API

### Popover
```json
{"name":"Popover","type":"COMPONENT_SET","properties":{"Title#11:1995":{"type":"TEXT","defaultValue":"Popover title"},"Body#11:2000":{"type":"TEXT","defaultValue":"Short help or a few controls."},"Placement":{"type":"VARIANT","defaultValue":"Top","variantOptions":["Top","Bottom","Left","Right"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Popover / Light" | 1386x822 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Popover" | 129x39 | w=hug h=hug | color=text | "Popover" | font=Inter Semi Bold 32
  - TEXT "A small floating panel tied to a button, for extra controls or details." | 438x17 | w=hug h=hug | color=text-muted | "A small floating panel tied to a button, for extra controls or details." | font=Inter Regular 14
  - FRAME "Popover" | 1290x254 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Popover" | 69x21 | w=hug h=hug | color=text | "Popover" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1242x165 | w=fixed h=fixed
      - COMPONENT_SET "Popover" | 1072x137 | at 170,28 | radius=5 | clip
        - COMPONENT "Placement=Top" | 220x76.9 | column gap=0 justify=MIN align=CENTER | at 16,16 | shadow=soft/5
          - FRAME "panel" | 220x69 | column gap=4 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised
            - TEXT "title" | 86x17 | w=hug h=hug | color=text | "Popover title" | font=Inter Semi Bold 14
            - TEXT "body" | 188x16 | w=fill h=hug | color=text-muted | "Short help or a few controls." | font=Inter Regular 13
          - VECTOR "arrow" | 20x7.9 | w=fixed h=fixed | fill=surface-raised
        - COMPONENT "Placement=Bottom" | 220x76.9 | column gap=0 justify=MIN align=CENTER | at 276,16 | shadow=soft/5
          - VECTOR "arrow" | 20x7.9 | w=fixed h=fixed | fill=surface-raised
          - FRAME "panel" | 220x69 | column gap=4 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised
            - TEXT "title" | 86x17 | w=hug h=hug | color=text | "Popover title" | font=Inter Semi Bold 14
            - TEXT "body" | 188x16 | w=fill h=hug | color=text-muted | "Short help or a few controls." | font=Inter Regular 13
        - COMPONENT "Placement=Left" | 227.9x69 | row gap=0 justify=MIN align=CENTER | at 536,20 | shadow=soft/5
          - FRAME "panel" | 220x69 | column gap=4 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised
            - TEXT "title" | 86x17 | w=hug h=hug | color=text | "Popover title" | font=Inter Semi Bold 14
            - TEXT "body" | 188x16 | w=fill h=hug | color=text-muted | "Short help or a few controls." | font=Inter Regular 13
          - VECTOR "arrow" | 7.9x20 | w=fixed h=fixed | fill=surface-raised
        - COMPONENT "Placement=Right" | 227.9x69 | row gap=0 justify=MIN align=CENTER | at 796,20 | shadow=soft/5
          - VECTOR "arrow" | 7.9x20 | w=fixed h=fixed | fill=surface-raised
          - FRAME "panel" | 220x69 | column gap=4 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised
            - TEXT "title" | 86x17 | w=hug h=hug | color=text | "Popover title" | font=Inter Semi Bold 14
            - TEXT "body" | 188x16 | w=fill h=hug | color=text-muted | "Short help or a few controls." | font=Inter Regular 13
  - FRAME "Examples" | 1290x344 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "popovers" | 960x255 | row gap=40 justify=MIN align=MIN | w=hug h=hug
      - FRAME "filter" | 280x255 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - <Button {"Right icon": false, "Left icon": true, "Label": "Filter", "Variant": "Secondary", "Size": "MD", "State": "Default"}> 90x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
        - FRAME "popover" | 280x207 | column gap=14 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=surface-raised | shadow=soft/5 | clip
          - TEXT "Filter" | 40x19 | w=hug h=hug | color=text | "Filter" | font=Inter Semi Bold 16
          - FRAME "row" | 240x20 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - TEXT "Show completed" | 196x17 | w=fill h=hug | color=text | "Show completed" | font=Inter Regular 14
            - <Switch {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Switch label", "Size": "MD", "Checked": "On", "State": "Default"}> 36x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "row" | 240x20 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - TEXT "Only mine" | 196x17 | w=fill h=hug | color=text | "Only mine" | font=Inter Regular 14
            - <Switch {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Switch label", "Size": "MD", "Checked": "Off", "State": "Default"}> 36x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "row" | 240x20 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - TEXT "Include archived" | 196x17 | w=fill h=hug | color=text | "Include archived" | font=Inter Regular 14
            - <Switch {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Switch label", "Size": "MD", "Checked": "Off", "State": "Default"}> 36x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "actions" | 240x32 | row gap=8 justify=MAX align=CENTER | w=fixed h=hug
            - <Button {"Right icon": false, "Left icon": false, "Label": "Reset", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 60x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - <Button {"Left icon": false, "Right icon": false, "Label": "Apply", "Variant": "Primary", "Size": "SM", "State": "Default"}> 60x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
      - FRAME "profile" | 280x216 | column gap=8 justify=MIN align=CENTER | w=hug h=hug
        - <Avatar {"Status": false, "Initials": "MK", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
        - FRAME "popover" | 280x168 | column gap=12 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=surface-raised | shadow=soft/5 | clip
          - FRAME "who" | 150x40 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
            - <Avatar {"Status": false, "Initials": "MK", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
            - FRAME "t" | 98x35 | column gap=2 justify=MIN align=MIN | w=hug h=hug
              - TEXT "Marek Kowal" | 93x18 | w=hug h=hug | color=text | "Marek Kowal" | font=Inter Semi Bold 15
              - TEXT "Product designer" | 98x15 | w=hug h=hug | color=text-muted | "Product designer" | font=Inter Regular 12
          - TEXT "Works on the design system and the mobile app." | 240x32 | w=fill h=hug | color=text-muted | "Works on the design system and the mobile app." | font=Inter Regular 13
          - FRAME "actions" | 187x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Message", "Variant": "Primary", "Size": "SM", "State": "Default"}> 81x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Left icon": false, "Right icon": false, "Label": "View profile", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 98x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
      - FRAME "share" | 320x211 | column gap=8 justify=MIN align=MAX | w=hug h=hug
        - <Button {"Left icon": false, "Right icon": false, "Label": "Share", "Variant": "Primary", "Size": "MD", "State": "Default"}> 71x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - FRAME "popover" | 320x163 | column gap=12 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=surface-raised | shadow=soft/5 | clip
          - TEXT "Share this project" | 137x19 | w=hug h=hug | color=text | "Share this project" | font=Inter Semi Bold 16
          - <Text field {"Show label": false, "Trailing icon": false, "Leading icon": false, "Show helper": false, "Label": "Label", "Size": "MD", "State": "Filled"}> 280x40 | column gap=6 justify=MIN align=MIN | w=fixed h=hug
          - <Button {"Right icon": false, "Left icon": true, "Label": "Copy link", "Variant": "Secondary", "Size": "MD", "State": "Default"}> 118x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
