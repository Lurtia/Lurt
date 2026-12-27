# 44 Segmented control

## Component API

### Segment
```json
{"name":"Segment","type":"COMPONENT_SET","properties":{"Label#11:2032":{"type":"TEXT","defaultValue":"Month"},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Active","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Segmented control / Light" | 1022x767 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Segmented control" | 296x39 | w=hug h=hug | color=text | "Segmented control" | font=Inter Semi Bold 32
  - TEXT "A short set of views or options, always one selected." | 349x17 | w=hug h=hug | color=text-muted | "A short set of views or options, always one selected." | font=Inter Regular 14
  - FRAME "Segment" | 926x209 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Segment" | 74x21 | w=hug h=hug | color=text | "Segment" | font=Inter Semi Bold 17
    - FRAME "matrix" | 642x120 | w=fixed h=fixed
      - COMPONENT_SET "Segment" | 472x92 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 76x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | at 16,16 | radius=999
          - TEXT "label" | 44x17 | w=hug h=hug | color=text-muted | "Month" | font=Inter Medium 14
        - COMPONENT "State=Hover" | 76x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | at 126,16 | radius=999 | fill=surface-hover
          - TEXT "label" | 44x17 | w=hug h=hug | color=text | "Month" | font=Inter Medium 14
        - COMPONENT "State=Active" | 76x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | at 236,16 | radius=999 | fill=accent
          - TEXT "label" | 44x17 | w=hug h=hug | color=on-accent | "Month" | font=Inter Medium 14
        - COMPONENT "State=Disabled" | 76x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | at 346,16 | radius=999
          - TEXT "label" | 44x17 | w=hug h=hug | color=disabled-text | "Month" | font=Inter Medium 14
  - FRAME "Examples" | 926x334 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "rows" | 878x245 | row gap=48 justify=MIN align=MIN | w=hug h=hug
      - FRAME "sizes" | 290x245 | column gap=16 justify=MIN align=MIN | w=hug h=hug
        - TEXT "SM" | 19x15 | w=hug h=hug | color=text-muted | "SM" | font=Inter Medium 12
        - FRAME "control" | 270x32 | row gap=2 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
          - FRAME "segment" | 56x24 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 24x16 | w=hug h=hug | color=text-muted | "Day" | font=Inter Medium 13
          - FRAME "segment" | 67x24 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 35x16 | w=hug h=hug | color=on-accent | "Week" | font=Inter Medium 13
          - FRAME "segment" | 73x24 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 41x16 | w=hug h=hug | color=text-muted | "Month" | font=Inter Medium 13
          - FRAME "segment" | 60x24 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 28x16 | w=hug h=hug | color=text-muted | "Year" | font=Inter Medium 13
        - TEXT "MD" | 20x15 | w=hug h=hug | color=text-muted | "MD" | font=Inter Medium 12
        - FRAME "control" | 280x40 | row gap=2 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
          - FRAME "segment" | 58x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 26x17 | w=hug h=hug | color=text-muted | "Day" | font=Inter Medium 14
          - FRAME "segment" | 70x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 38x17 | w=hug h=hug | color=on-accent | "Week" | font=Inter Medium 14
          - FRAME "segment" | 76x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 44x17 | w=hug h=hug | color=text-muted | "Month" | font=Inter Medium 14
          - FRAME "segment" | 62x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 30x17 | w=hug h=hug | color=text-muted | "Year" | font=Inter Medium 14
        - TEXT "LG" | 16x15 | w=hug h=hug | color=text-muted | "LG" | font=Inter Medium 12
        - FRAME "control" | 290x48 | row gap=2 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
          - FRAME "segment" | 60x40 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 28x18 | w=hug h=hug | color=text-muted | "Day" | font=Inter Medium 15
          - FRAME "segment" | 72x40 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "label" | 40x18 | w=hug h=hug | color=on-accent | "Week" | font=Inter Medium 15
          - FRAME "segment" | 79x40 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 47x18 | w=hug h=hug | color=text-muted | "Month" | font=Inter Medium 15
          - FRAME "segment" | 65x40 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 33x18 | w=hug h=hug | color=text-muted | "Year" | font=Inter Medium 15
      - FRAME "icons" | 172x158 | column gap=16 justify=MIN align=MIN | w=hug h=hug
        - TEXT "With icons" | 61x15 | w=hug h=hug | color=text-muted | "With icons" | font=Inter Medium 12
        - FRAME "control" | 172x40 | row gap=2 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
          - FRAME "segment" | 83x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - icon/layout-grid 16px color=on-accent
            - TEXT "label" | 29x17 | w=hug h=hug | color=on-accent | "Grid" | font=Inter Medium 14
          - FRAME "segment" | 79x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - icon/list 16px color=text-muted
            - TEXT "label" | 25x17 | w=hug h=hug | color=text-muted | "List" | font=Inter Medium 14
        - TEXT "Icons only" | 59x15 | w=hug h=hug | color=text-muted | "Icons only" | font=Inter Medium 12
        - FRAME "control" | 156x40 | row gap=2 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
          - FRAME "segment" | 48x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - icon/sun 16px color=on-accent
          - FRAME "segment" | 48x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - icon/moon 16px color=text-muted
          - FRAME "segment" | 48x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - icon/monitor 16px color=text-muted
      - FRAME "card" | 320x198 | column gap=16 justify=MIN align=MIN | w=hug h=hug
        - TEXT "Full width in a card" | 108x15 | w=hug h=hug | color=text-muted | "Full width in a card" | font=Inter Medium 12
        - FRAME "pricing" | 320x167 | column gap=16 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "control" | 280x40 | row gap=2 pad=4 4 4 4 justify=MIN align=CENTER | w=fixed h=hug | radius=999 | fill=row
            - FRAME "segment" | 135x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999
              - TEXT "label" | 55x17 | w=hug h=hug | color=text-muted | "Monthly" | font=Inter Medium 14
            - FRAME "segment" | 135x32 | row gap=6 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=accent
              - TEXT "label" | 42x17 | w=hug h=hug | color=on-accent | "Yearly" | font=Inter Medium 14
          - FRAME "price" | 124x39 | row gap=6 justify=MIN align=MAX | w=hug h=hug
            - TEXT "$96" | 63x39 | w=hug h=hug | color=text | "$96" | font=Inter Semi Bold 32
            - TEXT "per year" | 55x17 | w=hug h=hug | color=text-muted | "per year" | font=Inter Regular 14
          - TEXT "Two months free compared to monthly." | 242x16 | w=hug h=hug | color=text-muted | "Two months free compared to monthly." | font=Inter Regular 13
