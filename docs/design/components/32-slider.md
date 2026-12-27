# 32 Slider

## Component API

### Slider
```json
{"name":"Slider","type":"COMPONENT_SET","properties":{"Type":{"type":"VARIANT","defaultValue":"Single","variantOptions":["Single","Range"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Focus","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Slider / Light" | 1434x707 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Slider" | 90x39 | w=hug h=hug | color=text | "Slider" | font=Inter Semi Bold 32
  - TEXT "Pick a value or a range by dragging." | 237x17 | w=hug h=hug | color=text-muted | "Pick a value or a range by dragging." | font=Inter Regular 14
  - FRAME "Slider" | 1338x261 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Slider" | 48x21 | w=hug h=hug | color=text | "Slider" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1290x172 | w=fixed h=fixed
      - COMPONENT_SET "Slider" | 1120x144 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Single, State=Default" | 240x28 | at 16,16
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 144x6 | at 0,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 134,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
        - COMPONENT "Type=Single, State=Hover" | 240x28 | at 288,16
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 144x6 | at 0,11 | radius=999 | fill=accent
          - FRAME "halo" | 36x36 | at 126,-4 | radius=999 | fill=accent | opacity=0.18
          - FRAME "thumb" | 20x20 | at 134,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
        - COMPONENT "Type=Single, State=Focus" | 240x28 | at 560,16
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 144x6 | at 0,11 | radius=999 | fill=accent
          - FRAME "halo" | 36x36 | at 126,-4 | radius=999 | fill=accent | opacity=0.18
          - FRAME "thumb" | 20x20 | at 134,4 | radius=999 | fill=key | stroke=accent 3 inside | shadow=soft/2
        - COMPONENT "Type=Single, State=Disabled" | 240x28 | at 832,16
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 144x6 | at 0,11 | radius=999 | fill=disabled-text
          - FRAME "thumb" | 20x20 | at 134,4 | radius=999 | fill=disabled-bg | stroke=disabled-text 2 inside
        - COMPONENT "Type=Range, State=Default" | 240x28 | at 16,72
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 128x6 | at 56,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 46,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
          - FRAME "thumb" | 20x20 | at 174,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
        - COMPONENT "Type=Range, State=Hover" | 240x28 | at 288,72
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 128x6 | at 56,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 46,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
          - FRAME "halo" | 36x36 | at 166,-4 | radius=999 | fill=accent | opacity=0.18
          - FRAME "thumb" | 20x20 | at 174,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
        - COMPONENT "Type=Range, State=Focus" | 240x28 | at 560,72
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 128x6 | at 56,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 46,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
          - FRAME "halo" | 36x36 | at 166,-4 | radius=999 | fill=accent | opacity=0.18
          - FRAME "thumb" | 20x20 | at 174,4 | radius=999 | fill=key | stroke=accent 3 inside | shadow=soft/2
        - COMPONENT "Type=Range, State=Disabled" | 240x28 | at 832,72
          - FRAME "track" | 240x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 128x6 | at 56,11 | radius=999 | fill=disabled-text
          - FRAME "thumb" | 20x20 | at 46,4 | radius=999 | fill=disabled-bg | stroke=disabled-text 2 inside
          - FRAME "thumb" | 20x20 | at 174,4 | radius=999 | fill=disabled-bg | stroke=disabled-text 2 inside
  - FRAME "Examples" | 1338x222 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "sliders" | 1032x133 | row gap=24 justify=MIN align=MIN | w=hug h=hug
      - FRAME "Volume" | 328x106 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "head" | 280x18 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
          - icon/music 18px color=text-muted
          - TEXT "Volume" | 217x17 | w=fill h=hug | color=text | "Volume" | font=Inter Semi Bold 14
          - TEXT "70%" | 29x17 | w=hug h=hug | color=text-muted | "70%" | font=Inter Medium 14
        - FRAME "slider" | 280x28 | w=fixed h=fixed
          - FRAME "track" | 280x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 196x6 | at 0,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 186,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
      - FRAME "Price range" | 328x133 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "head" | 280x18 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
          - icon/tag 18px color=text-muted
          - TEXT "Price range" | 162x17 | w=fill h=hug | color=text | "Price range" | font=Inter Semi Bold 14
          - TEXT "$120 – $460" | 84x17 | w=hug h=hug | color=text-muted | "$120 – $460" | font=Inter Medium 14
        - FRAME "slider" | 280x28 | w=fixed h=fixed
          - FRAME "track" | 280x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 159x6 | at 56,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 46,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
          - FRAME "thumb" | 20x20 | at 205,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
        - FRAME "scale" | 280x15 | row gap=0 justify=SPACE_BETWEEN align=CENTER | w=fixed h=hug
          - TEXT "$0" | 16x15 | w=hug h=hug | color=text-muted | "$0" | font=Inter Regular 12
          - TEXT "$150" | 29x15 | w=hug h=hug | color=text-muted | "$150" | font=Inter Regular 12
          - TEXT "$300" | 31x15 | w=hug h=hug | color=text-muted | "$300" | font=Inter Regular 12
          - TEXT "$450" | 31x15 | w=hug h=hug | color=text-muted | "$450" | font=Inter Regular 12
          - TEXT "$600" | 31x15 | w=hug h=hug | color=text-muted | "$600" | font=Inter Regular 12
      - FRAME "Brightness" | 328x133 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "head" | 280x18 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
          - icon/sun 18px color=text-muted
          - TEXT "Brightness" | 216x17 | w=fill h=hug | color=text | "Brightness" | font=Inter Semi Bold 14
          - TEXT "40%" | 30x17 | w=hug h=hug | color=text-muted | "40%" | font=Inter Medium 14
        - FRAME "slider" | 280x28 | w=fixed h=fixed
          - FRAME "track" | 280x6 | at 0,11 | radius=999 | fill=neutral-soft
          - FRAME "fill" | 112x6 | at 0,11 | radius=999 | fill=accent
          - FRAME "thumb" | 20x20 | at 102,4 | radius=999 | fill=key | stroke=accent 2 inside | shadow=soft/2
        - FRAME "scale" | 280x15 | row gap=0 justify=SPACE_BETWEEN align=CENTER | w=fixed h=hug
          - TEXT "Min" | 21x15 | w=hug h=hug | color=text-muted | "Min" | font=Inter Regular 12
          - TEXT "Max" | 24x15 | w=hug h=hug | color=text-muted | "Max" | font=Inter Regular 12
