# 57 Color picker

## Component API

### Swatch
```json
{"name":"Swatch","type":"COMPONENT_SET","properties":{"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Selected"]}}}
```

### Color picker
```json
{"name":"Color picker","type":"COMPONENT_SET","properties":{"Type":{"type":"VARIANT","defaultValue":"Swatches","variantOptions":["Swatches","Custom"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Color picker / Light" | 954x1311 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Color picker" | 188x39 | w=hug h=hug | color=text | "Color picker" | font=Inter Semi Bold 32
  - TEXT "Ready-made swatches or any colour you like." | 300x17 | w=hug h=hug | color=text-muted | "Ready-made swatches or any colour you like." | font=Inter Regular 14
  - FRAME "Swatch" | 858x209 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Swatch" | 62x21 | w=hug h=hug | color=text | "Swatch" | font=Inter Semi Bold 17
    - FRAME "matrix" | 532x120 | w=fixed h=fixed
      - COMPONENT_SET "Swatch" | 362x92 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 32x32 | row gap=0 justify=CENTER align=CENTER | at 16,16 | radius=999 | fill=swatch/blue
        - COMPONENT "State=Hover" | 32x32 | row gap=0 justify=CENTER align=CENTER | at 126,16 | radius=999 | fill=swatch/blue | shadow=float/label
        - COMPONENT "State=Selected" | 32x32 | row gap=0 justify=CENTER align=CENTER | at 236,16 | radius=999 | fill=swatch/blue | stroke=text 2 outside
          - icon/check 16px color=knob
  - FRAME "Color picker" | 858x445 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Color picker" | 100x21 | w=hug h=hug | color=text | "Color picker" | font=Inter Semi Bold 17
    - FRAME "matrix" | 810x356 | w=fixed h=fixed
      - COMPONENT_SET "Color picker" | 640x328 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Swatches" | 272x132 | column gap=10 pad=16 16 16 16 justify=MIN align=MIN | at 16,84 | radius=24 | fill=surface-raised | shadow=soft/4
          - TEXT "Colour" | 42x16 | w=hug h=hug | color=text-muted | "Colour" | font=Inter Semi Bold 13
          - FRAME "row" | 240x32 | row gap=20 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/blue | stroke=text 2 outside
              - icon/check 16px color=knob
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/violet
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/pink
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/red
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/orange
          - FRAME "row" | 240x32 | row gap=20 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/yellow
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/green
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/teal
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/sky
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/slate
        - COMPONENT "Type=Custom" | 272x268 | column gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 320,16 | radius=24 | fill=surface-raised | shadow=soft/4
          - FRAME "area" | 248x160 | w=fixed h=fixed | radius=12 | clip
            - FRAME "saturation" | 248x160 | at 0,0 | fill=GRADIENT_LINEAR
            - FRAME "value" | 248x160 | at 0,0 | fill=GRADIENT_LINEAR
            - FRAME "knob" | 20x20 | at 179,20 | radius=999 | fill=swatch/blue | stroke=knob 3 inside | shadow=soft/3
          - FRAME "hue" | 248x20 | w=fixed h=fixed | radius=999
            - FRAME "track" | 248x12 | at 0,4 | radius=999 | fill=GRADIENT_LINEAR
            - FRAME "knob" | 20x20 | at 154,0 | radius=999 | fill=#0038FF | stroke=knob 3 inside | shadow=soft/3
          - FRAME "value row" | 248x40 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - FRAME "preview" | 40x40 | w=fixed h=fixed | radius=999 | fill=swatch/blue
            - FRAME "hex" | 160x40 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=row
              - TEXT "#2F52D6" | 58x16 | w=hug h=hug | color=text | "#2F52D6" | font=Inter Medium 13
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
  - FRAME "Examples" | 858x409 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 608x320 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "popover" | 272x320 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - FRAME "trigger" | 169x44 | row gap=10 pad=0 16 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised | shadow=soft/3
          - FRAME "dot" | 24x24 | w=fixed h=fixed | radius=999 | fill=swatch/blue
          - TEXT "Label colour" | 83x17 | w=hug h=hug | color=text | "Label colour" | font=Inter Medium 14
          - icon/chevron-down 16px color=text-muted
        - FRAME "custom" | 272x268 | column gap=12 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4
          - FRAME "area" | 248x160 | w=fixed h=fixed | radius=12 | clip
            - FRAME "saturation" | 248x160 | at 0,0 | fill=GRADIENT_LINEAR
            - FRAME "value" | 248x160 | at 0,0 | fill=GRADIENT_LINEAR
            - FRAME "knob" | 20x20 | at 179,20 | radius=999 | fill=swatch/blue | stroke=knob 3 inside | shadow=soft/3
          - FRAME "hue" | 248x20 | w=fixed h=fixed | radius=999
            - FRAME "track" | 248x12 | at 0,4 | radius=999 | fill=GRADIENT_LINEAR
            - FRAME "knob" | 20x20 | at 154,0 | radius=999 | fill=#0038FF | stroke=knob 3 inside | shadow=soft/3
          - FRAME "value row" | 248x40 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - FRAME "preview" | 40x40 | w=fixed h=fixed | radius=999 | fill=swatch/blue
            - FRAME "hex" | 160x40 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=row
              - TEXT "#2F52D6" | 58x16 | w=hug h=hug | color=text | "#2F52D6" | font=Inter Medium 13
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - FRAME "new label" | 304x271 | column gap=12 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "New label" | 76x19 | w=hug h=hug | color=text | "New label" | font=Inter Semi Bold 16
        - FRAME "name" | 272x44 | row gap=0 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=row
          - TEXT "Design" | 46x17 | w=hug h=hug | color=text | "Design" | font=Inter Regular 14
        - FRAME "swatches" | 272x100 | column gap=10 justify=MIN align=MIN | w=fixed h=hug | radius=24
          - TEXT "Colour" | 42x16 | w=hug h=hug | color=text-muted | "Colour" | font=Inter Semi Bold 13
          - FRAME "row" | 240x32 | row gap=20 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/blue | stroke=text 2 outside
              - icon/check 16px color=knob
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/violet
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/pink
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/red
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/orange
          - FRAME "row" | 240x32 | row gap=20 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/yellow
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/green
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/teal
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/sky
            - FRAME "swatch" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=swatch/slate
        - <Button {"Left icon": false, "Right icon": false, "Label": "Create label", "Variant": "Primary", "Size": "MD", "State": "Default"}> 272x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=accent
