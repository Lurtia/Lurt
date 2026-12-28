# 26 Divider

## Component API

### Divider
```json
{"name":"Divider","type":"COMPONENT_SET","properties":{"Label#11:1703":{"type":"TEXT","defaultValue":"Label"},"Type":{"type":"VARIANT","defaultValue":"Full","variantOptions":["Full","Inset","Label","Vertical"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Divider / Light" | 1434x702 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Divider" | 111x39 | w=hug h=hug | color=text | "Divider" | font=Inter Semi Bold 32
  - TEXT "Separates content without boxes: full, inset, with a label, or vertical." | 448x17 | w=hug h=hug | color=text-muted | "Separates content without boxes: full, inset, with a label, or vertical." | font=Inter Regular 14
  - FRAME "Divider" | 1338x217 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Divider" | 59x21 | w=hug h=hug | color=text | "Divider" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1290x128 | w=fixed h=fixed
      - COMPONENT_SET "Divider" | 1120x100 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Full" | 240x1 | row gap=12 justify=MIN align=CENTER | at 16,16
          - RECTANGLE "line" | 240x1 | w=fill h=fixed | fill=divider
        - COMPONENT "Type=Inset" | 240x1 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | at 288,16
          - RECTANGLE "line" | 208x1 | w=fill h=fixed | fill=divider
        - COMPONENT "Type=Label" | 240x20 | row gap=12 justify=MIN align=CENTER | at 560,16
          - RECTANGLE "line" | 92x1 | w=fill h=fixed | fill=divider
          - TEXT "label" | 32x15 | w=hug h=hug | color=text-muted | "Label" | font=Inter Medium 12
          - RECTANGLE "line" | 92x1 | w=fill h=fixed | fill=divider
        - COMPONENT "Type=Vertical" | 1x40 | row gap=0 justify=MIN align=CENTER | at 832,16
          - RECTANGLE "line" | 1x40 | w=fixed h=fixed | fill=divider
  - FRAME "Examples" | 1338x261 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 945x172 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "card" | 360x149 | column gap=14 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "line item" | 320x17 | row gap=8 justify=MIN align=CENTER | w=fill h=hug
          - TEXT "Plan" | 275x17 | w=fill h=hug | color=text-muted | "Plan" | font=Inter Regular 14
          - TEXT "Team" | 37x17 | w=hug h=hug | color=text | "Team" | font=Inter Medium 14
        - <Divider {"Label": "Label", "Type": "Full"}> 320x1 | row gap=12 justify=MIN align=CENTER | w=fill h=fixed
        - FRAME "line item" | 320x17 | row gap=8 justify=MIN align=CENTER | w=fill h=hug
          - TEXT "Seats" | 258x17 | w=fill h=hug | color=text-muted | "Seats" | font=Inter Regular 14
          - TEXT "12 of 20" | 54x17 | w=hug h=hug | color=text | "12 of 20" | font=Inter Medium 14
        - <Divider {"Label": "Label", "Type": "Full"}> 320x1 | row gap=12 justify=MIN align=CENTER | w=fill h=fixed
        - FRAME "line item" | 320x17 | row gap=8 justify=MIN align=CENTER | w=fill h=hug
          - TEXT "Renews" | 250x17 | w=fill h=hug | color=text-muted | "Renews" | font=Inter Regular 14
          - TEXT "14 March" | 62x17 | w=hug h=hug | color=text | "14 March" | font=Inter Medium 14
      - FRAME "card" | 360x172 | column gap=16 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - <Button {"Left icon": false, "Right icon": false, "Label": "Sign in with email", "Variant": "Primary", "Size": "MD", "State": "Default"}> 320x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=accent
        - <Divider {"Label": "or continue with", "Type": "Label"}> 320x20 | row gap=12 justify=MIN align=CENTER | w=fill h=fixed
        - <Button {"Right icon": false, "Left icon": false, "Label": "GitHub", "Variant": "Outline", "Size": "MD", "State": "Default"}> 320x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | stroke=line-input 1 inside
      - FRAME "toolbar" | 161x56 | row gap=8 pad=8 8 8 8 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=surface-raised | shadow=soft/4 | clip
        - <Icon button {"Variant": "Ghost", "Size": "MD", "State": "Default"}> 40x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - <Icon button {"Variant": "Ghost", "Size": "MD", "State": "Default"}> 40x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - <Divider {"Label": "Label", "Type": "Vertical"}> 1x40 | row gap=0 justify=MIN align=CENTER | w=fixed h=fixed
        - <Icon button {"Variant": "Ghost", "Size": "MD", "State": "Default"}> 40x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
