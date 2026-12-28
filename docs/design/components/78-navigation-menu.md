# 78 Navigation menu

## Component API

### Navigation trigger
```json
{"name":"Navigation trigger","type":"COMPONENT_SET","properties":{"Label#25:7":{"type":"TEXT","defaultValue":"Products"},"Show chevron#25:14":{"type":"BOOLEAN","defaultValue":true},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Open","Active","Focus","Disabled"]}}}
```

### Navigation menu link
```json
{"name":"Navigation menu link","type":"COMPONENT_SET","properties":{"Title#25:21":{"type":"TEXT","defaultValue":"Components"},"Description#25:26":{"type":"TEXT","defaultValue":"Buttons, fields and more"},"Show description#25:31":{"type":"BOOLEAN","defaultValue":true},"Show icon#25:36":{"type":"BOOLEAN","defaultValue":true},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Active","Disabled"]}}}
```

### Navigation menu panel
```json
{"name":"Navigation menu panel","type":"COMPONENT_SET","properties":{"Type":{"type":"VARIANT","defaultValue":"List","variantOptions":["List","Grid","Featured"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Navigation menu / Light" | 1660x1640 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Navigation menu" | 252x40 | w=hug h=hug | color=text | "Navigation menu" | text=display/xs
  - TEXT "Top level links of a site. A trigger opens a panel of links " | 567x20 | w=hug h=hug | color=text-muted | "Top level links of a site. A trigger opens a panel of links with an icon and a line of help." | text=body/md/regular
  - FRAME "Navigation trigger" | 1564x184 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Navigation trigger" | 140x24 | w=hug h=hug | color=text | "Navigation trigger" | text=heading/h5
    - FRAME "stage" | 1516x92 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "matrix" | 938x92 | w=fixed h=fixed
        - COMPONENT_SET "Navigation trigger" | 858x60 | at 80,32 | radius=4
          - COMPONENT "State=Default" | 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | at 20,12 | radius=999
            - TEXT "label" | 61x18 | w=hug h=hug | color=text-muted | "Products" | text=label/md
            - icon/chevron-down 14px color=text-muted
          - COMPONENT "State=Hover" | 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | at 163,12 | radius=999 | fill=surface-hover
            - TEXT "label" | 61x18 | w=hug h=hug | color=text | "Products" | text=label/md
            - icon/chevron-down 14px color=text
          - COMPONENT "State=Open" | 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | at 306,12 | radius=999 | fill=surface-hover
            - TEXT "label" | 61x18 | w=hug h=hug | color=text | "Products" | text=label/md
            - icon/chevron-up 14px color=text
          - COMPONENT "State=Active" | 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | at 449,12 | radius=999 | fill=accent
            - TEXT "label" | 61x18 | w=hug h=hug | color=on-accent | "Products" | text=label/md
            - icon/chevron-down 14px color=on-accent
          - COMPONENT "State=Focus" | 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | at 592,12 | radius=999 | fill=bg | shadow=focus/accent | clip
            - TEXT "label" | 61x18 | w=hug h=hug | color=text | "Products" | text=label/md
            - icon/chevron-down 14px color=text
          - COMPONENT "State=Disabled" | 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | at 735,12 | radius=999
            - TEXT "label" | 61x18 | w=hug h=hug | color=disabled-text | "Products" | text=label/md
            - icon/chevron-down 14px color=disabled-text
  - FRAME "Navigation menu link" | 1564x204 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Navigation menu link" | 162x24 | w=hug h=hug | color=text | "Navigation menu link" | text=heading/h5
    - FRAME "stage" | 1516x112 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "matrix" | 1216x112 | w=fixed h=fixed
        - COMPONENT_SET "Navigation menu link" | 1152x80 | at 64,32 | radius=4
          - COMPONENT "State=Default" | 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | at 12,12 | radius=20
            - FRAME "icon tile" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=12 | fill=accent-soft
              - icon/layout-grid 20px color=accent
            - FRAME "copy" | 196x36 | column gap=0 justify=MIN align=MIN | w=fill h=hug
              - TEXT "title" | 86x20 | w=hug h=hug | color=text | "Components" | text=body/md/medium
              - TEXT "description" | 139x16 | w=hug h=hug | color=text-muted | "Buttons, fields and more" | text=body/xs/regular
          - COMPONENT "State=Hover" | 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | at 300,12 | radius=20 | fill=surface-hover
            - FRAME "icon tile" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=12 | fill=accent-soft
              - icon/layout-grid 20px color=accent
            - FRAME "copy" | 196x36 | column gap=0 justify=MIN align=MIN | w=fill h=hug
              - TEXT "title" | 86x20 | w=hug h=hug | color=text | "Components" | text=body/md/medium
              - TEXT "description" | 139x16 | w=hug h=hug | color=text-muted | "Buttons, fields and more" | text=body/xs/regular
          - COMPONENT "State=Active" | 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | at 588,12 | radius=20 | fill=accent
            - FRAME "icon tile" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=12 | fill=surface
              - icon/layout-grid 20px color=accent
            - FRAME "copy" | 196x36 | column gap=0 justify=MIN align=MIN | w=fill h=hug
              - TEXT "title" | 86x20 | w=hug h=hug | color=on-accent | "Components" | text=body/md/medium
              - TEXT "description" | 139x16 | w=hug h=hug | color=on-accent | "Buttons, fields and more" | text=body/xs/regular
          - COMPONENT "State=Disabled" | 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | at 876,12 | radius=20
            - FRAME "icon tile" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=12 | fill=disabled-bg
              - icon/layout-grid 20px color=disabled-text
            - FRAME "copy" | 196x36 | column gap=0 justify=MIN align=MIN | w=fill h=hug
              - TEXT "title" | 86x20 | w=hug h=hug | color=disabled-text | "Components" | text=body/md/medium
              - TEXT "description" | 139x16 | w=hug h=hug | color=disabled-text | "Buttons, fields and more" | text=body/xs/regular
  - FRAME "Navigation menu panel" | 1564x340 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Navigation menu panel" | 177x24 | w=hug h=hug | color=text | "Navigation menu panel" | text=heading/h5
    - FRAME "stage" | 1516x248 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "matrix" | 1516x248 | w=fixed h=fixed
        - COMPONENT_SET "Navigation menu panel" | 1452x216 | at 64,32 | radius=4
          - COMPONENT "Type=List" | 280x192 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 20,12 | radius=28 | fill=surface-raised | shadow=soft/5
            - <Navigation menu link {"Show icon": true, "Description": "Buttons, fields and more", "Show description": true, "Title": "Components", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
            - <Navigation menu link {"Show icon": true, "Description": "Ready-made screens", "Show description": true, "Title": "Templates", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
            - <Navigation menu link {"Show icon": true, "Description": "Over a thousand glyphs", "Show description": true, "Title": "Icons", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
          - COMPONENT "Type=Grid" | 548x192 | row gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 340,12 | radius=28 | fill=surface-raised | shadow=soft/5
            - FRAME "column one" | 264x176 | column gap=4 justify=MIN align=MIN | w=hug h=hug
              - <Navigation menu link {"Show icon": true, "Description": "Buttons, fields and more", "Show description": true, "Title": "Components", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
              - <Navigation menu link {"Show icon": true, "Description": "Ready-made screens", "Show description": true, "Title": "Templates", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
              - <Navigation menu link {"Show icon": true, "Description": "Over a thousand glyphs", "Show description": true, "Title": "Icons", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
            - FRAME "column two" | 264x176 | column gap=4 justify=MIN align=MIN | w=hug h=hug
              - <Navigation menu link {"Show icon": true, "Description": "Colors, radius and type", "Show description": true, "Title": "Themes", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
              - <Navigation menu link {"Show icon": true, "Description": "Numbers made readable", "Show description": true, "Title": "Charts", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
              - <Navigation menu link {"Show icon": true, "Description": "What shipped this month", "Show description": true, "Title": "Changelog", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
          - COMPONENT "Type=Featured" | 504x192 | row gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 928,12 | radius=28 | fill=surface-raised | shadow=soft/5
            - FRAME "feature" | 220x176 | column gap=12 pad=16 16 16 16 justify=SPACE_BETWEEN align=MIN | w=fixed h=fixed | radius=20 | fill=accent-soft
              - FRAME "mark" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
                - icon/zap 20px color=on-accent
              - FRAME "copy" | 188x64 | column gap=4 justify=MIN align=MIN | w=fill h=hug
                - TEXT "What is new" | 95x24 | w=hug h=hug | color=text | "What is new" | text=heading/h5
                - TEXT "Sixteen new components and a calmer dark" | 188x36 | w=fill h=hug | color=text-muted | "Sixteen new components and a calmer dark theme." | text=body/sm/regular
            - FRAME "links" | 264x176 | column gap=4 justify=MIN align=MIN | w=hug h=hug
              - <Navigation menu link {"Show icon": true, "Description": "Buttons, fields and more", "Show description": true, "Title": "Components", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
              - <Navigation menu link {"Show icon": true, "Description": "Ready-made screens", "Show description": true, "Title": "Templates", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
              - <Navigation menu link {"Show icon": true, "Description": "Over a thousand glyphs", "Show description": true, "Title": "Icons", "State": "Default"}> 264x56 | row gap=12 pad=8 8 8 8 justify=MIN align=CENTER | w=fixed h=hug | radius=20
  - FRAME "Examples" | 1564x636 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 75x24 | w=hug h=hug | color=text | "Examples" | text=heading/h5
    - FRAME "stage" | 1516x544 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "open menu" | 760x256 | column gap=8 justify=MIN align=MIN | w=fixed h=hug
        - FRAME "bar" | 760x56 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised | shadow=soft/4
          - FRAME "logo" | 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - icon/zap 18px color=on-accent
          - TEXT "Acme" | 45x24 | w=hug h=hug | color=text | "Acme" | text=heading/h5
          - FRAME "gap" | 16x1 | row gap=0 justify=MIN align=MIN | w=fixed h=fixed
          - <Navigation trigger {"Show chevron": true, "Label": "Products", "State": "Open"}> 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-hover
          - <Navigation trigger {"Show chevron": true, "Label": "Solutions", "State": "Default"}> 105x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999
          - <Navigation trigger {"Show chevron": false, "Label": "Pricing", "State": "Default"}> 71x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999
          - <Navigation trigger {"Show chevron": false, "Label": "Docs", "State": "Default"}> 58x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999
          - FRAME "spacer" | 69x1 | row gap=0 justify=MIN align=MIN | w=fill h=fixed
          - <Button {"Right icon": false, "Left icon": false, "Label": "Sign in", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 66x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
          - <Button {"Left icon": false, "Right icon": false, "Label": "Get started", "Variant": "Primary", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - FRAME "anchor" | 644x192 | row gap=0 pad=0 0 0 96 justify=MIN align=MIN | w=hug h=hug
          - <Navigation menu panel {"Type": "Grid"}> 548x192 | row gap=4 pad=8 8 8 8 justify=MIN align=MIN | w=hug h=hug | radius=28 | fill=surface-raised | shadow=soft/5
      - FRAME "featured menu" | 760x256 | column gap=8 justify=MIN align=MIN | w=fixed h=hug
        - FRAME "bar" | 760x56 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised | shadow=soft/4
          - FRAME "logo" | 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - icon/zap 18px color=on-accent
          - TEXT "Acme" | 45x24 | w=hug h=hug | color=text | "Acme" | text=heading/h5
          - FRAME "gap" | 16x1 | row gap=0 justify=MIN align=MIN | w=fixed h=fixed
          - <Navigation trigger {"Show chevron": true, "Label": "Products", "State": "Default"}> 103x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999
          - <Navigation trigger {"Show chevron": true, "Label": "Resources", "State": "Open"}> 113x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-hover
          - <Navigation trigger {"Show chevron": false, "Label": "Pricing", "State": "Active"}> 71x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent
          - <Navigation trigger {"Show chevron": false, "Label": "Docs", "State": "Default"}> 58x36 | row gap=4 pad=0 10 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999
          - FRAME "spacer" | 61x1 | row gap=0 justify=MIN align=MIN | w=fill h=fixed
          - <Button {"Right icon": false, "Left icon": false, "Label": "Sign in", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 66x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
          - <Button {"Left icon": false, "Right icon": false, "Label": "Get started", "Variant": "Primary", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - FRAME "anchor" | 712x192 | row gap=0 pad=0 0 0 208 justify=MIN align=MIN | w=hug h=hug
          - <Navigation menu panel {"Type": "Featured"}> 504x192 | row gap=4 pad=8 8 8 8 justify=MIN align=MIN | w=hug h=hug | radius=28 | fill=surface-raised | shadow=soft/5
