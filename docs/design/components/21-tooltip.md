# 21 Tooltip

## Component API

### Tooltip
```json
{"name":"Tooltip","type":"COMPONENT_SET","properties":{"Label#8:1561":{"type":"TEXT","defaultValue":"Tooltip"},"Style":{"type":"VARIANT","defaultValue":"Inverse","variantOptions":["Inverse","Accent"]},"Placement":{"type":"VARIANT","defaultValue":"Top","variantOptions":["Top","Bottom","Left","Right"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Tooltip / Light" | 786x684 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Tooltip" | 107x39 | w=hug h=hug | color=text | "Tooltip" | font=Inter Semi Bold 32
  - TEXT "Four placements in two styles. The arrow is part of the bubble." | 414x17 | w=hug h=hug | color=text-muted | "Four placements in two styles. The arrow is part of the bubble." | font=Inter Regular 14
  - FRAME "Tooltip" | 690x285 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Tooltip" | 57x21 | w=hug h=hug | color=text | "Tooltip" | font=Inter Semi Bold 17
    - FRAME "matrix" | 642x196 | w=fixed h=fixed
      - COMPONENT_SET "Tooltip" | 472x168 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Inverse, Placement=Top" | 71x40 | column gap=-1 justify=MIN align=CENTER | at 16,16 | shadow=float/label
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=text
            - TEXT "label" | 43x16 | w=hug h=hug | color=surface | "Tooltip" | font=Inter Medium 13
          - FRAME "arrow" | 14x7 | w=fixed h=fixed
            - VECTOR "Vector" | 14x6.3 | at 0,0 | fill=text
        - COMPONENT "Style=Inverse, Placement=Bottom" | 71x40 | column gap=-1 justify=MIN align=CENTER | at 126,16 | shadow=float/label
          - FRAME "arrow" | 14x7 | w=fixed h=fixed
            - VECTOR "Vector" | 14x6.3 | at 0,0.7 | fill=text
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=text
            - TEXT "label" | 43x16 | w=hug h=hug | color=surface | "Tooltip" | font=Inter Medium 13
        - COMPONENT "Style=Inverse, Placement=Left" | 77x34 | row gap=-1 justify=MIN align=CENTER | at 236,19 | shadow=float/label
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=text
            - TEXT "label" | 43x16 | w=hug h=hug | color=surface | "Tooltip" | font=Inter Medium 13
          - FRAME "arrow" | 7x14 | w=fixed h=fixed
            - VECTOR "Vector" | 6.3x14 | at 0,0 | fill=text
        - COMPONENT "Style=Inverse, Placement=Right" | 77x34 | row gap=-1 justify=MIN align=CENTER | at 346,19 | shadow=float/label
          - FRAME "arrow" | 7x14 | w=fixed h=fixed
            - VECTOR "Vector" | 6.3x14 | at 0.7,0 | fill=text
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=text
            - TEXT "label" | 43x16 | w=hug h=hug | color=surface | "Tooltip" | font=Inter Medium 13
        - COMPONENT "Style=Accent, Placement=Top" | 71x40 | column gap=-1 justify=MIN align=CENTER | at 16,84 | shadow=float/label
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 43x16 | w=hug h=hug | color=on-accent | "Tooltip" | font=Inter Medium 13
          - FRAME "arrow" | 14x7 | w=fixed h=fixed
            - VECTOR "Vector" | 14x6.3 | at 0,0 | fill=accent
        - COMPONENT "Style=Accent, Placement=Bottom" | 71x40 | column gap=-1 justify=MIN align=CENTER | at 126,84 | shadow=float/label
          - FRAME "arrow" | 14x7 | w=fixed h=fixed
            - VECTOR "Vector" | 14x6.3 | at 0,0.7 | fill=accent
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 43x16 | w=hug h=hug | color=on-accent | "Tooltip" | font=Inter Medium 13
        - COMPONENT "Style=Accent, Placement=Left" | 77x34 | row gap=-1 justify=MIN align=CENTER | at 236,87 | shadow=float/label
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 43x16 | w=hug h=hug | color=on-accent | "Tooltip" | font=Inter Medium 13
          - FRAME "arrow" | 7x14 | w=fixed h=fixed
            - VECTOR "Vector" | 6.3x14 | at 0,0 | fill=accent
        - COMPONENT "Style=Accent, Placement=Right" | 77x34 | row gap=-1 justify=MIN align=CENTER | at 346,87 | shadow=float/label
          - FRAME "arrow" | 7x14 | w=fixed h=fixed
            - VECTOR "Vector" | 6.3x14 | at 0.7,0 | fill=accent
          - FRAME "bubble" | 71x34 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 43x16 | w=hug h=hug | color=on-accent | "Tooltip" | font=Inter Medium 13
  - FRAME "Examples" | 690x175 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "usage" | 283x86 | row gap=32 justify=MIN align=CENTER | w=hug h=hug
      - FRAME "with tooltip" | 86x86 | column gap=6 justify=MIN align=CENTER | w=hug h=hug
        - <Tooltip {"Label": "Copy link", "Style": "Inverse", "Placement": "Top"}> 86x40 | column gap=-1 justify=MIN align=CENTER | w=hug h=hug | shadow=float/label
        - <Icon button {"Variant": "Secondary", "Size": "MD", "State": "Default"}> 40x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
      - FRAME "with tooltip" | 69x86 | column gap=6 justify=MIN align=CENTER | w=hug h=hug
        - <Tooltip {"Label": "Delete", "Style": "Inverse", "Placement": "Top"}> 69x40 | column gap=-1 justify=MIN align=CENTER | w=hug h=hug | shadow=float/label
        - <Icon button {"Variant": "Secondary", "Size": "MD", "State": "Default"}> 40x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
      - FRAME "with tooltip" | 64x86 | column gap=6 justify=MIN align=CENTER | w=hug h=hug
        - <Tooltip {"Label": "Share", "Style": "Inverse", "Placement": "Top"}> 64x40 | column gap=-1 justify=MIN align=CENTER | w=hug h=hug | shadow=float/label
        - <Icon button {"Variant": "Secondary", "Size": "MD", "State": "Default"}> 40x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
