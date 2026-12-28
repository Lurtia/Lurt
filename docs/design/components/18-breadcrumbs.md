# 18 Breadcrumbs

## Component API

### Crumb
```json
{"name":"Crumb","type":"COMPONENT_SET","properties":{"Label#8:1526":{"type":"TEXT","defaultValue":"Page"},"Icon#8:1530":{"type":"BOOLEAN","defaultValue":false},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Current"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Breadcrumbs / Light" | 676x622 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Breadcrumbs" | 208x39 | w=hug h=hug | color=text | "Breadcrumbs" | font=Inter Semi Bold 32
  - TEXT "A trail of pills. The last one is the current page." | 308x17 | w=hug h=hug | color=text-muted | "A trail of pills. The last one is the current page." | font=Inter Regular 14
  - FRAME "Crumb" | 580x209 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Crumb" | 56x21 | w=hug h=hug | color=text | "Crumb" | font=Inter Semi Bold 17
    - FRAME "matrix" | 532x120 | w=fixed h=fixed
      - COMPONENT_SET "Crumb" | 362x92 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 78x32 | row gap=4 justify=MIN align=CENTER | at 16,16
          - FRAME "pill" | 58x32 | row gap=8 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - icon/house 16px color=text-muted hidden
            - TEXT "label" | 34x17 | w=hug h=hug | color=text-muted | "Page" | font=Inter Medium 14
          - FRAME "separator" | 16x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/chevron-right 16px color=text-subtle
        - COMPONENT "State=Hover" | 78x32 | row gap=4 justify=MIN align=CENTER | at 126,16
          - FRAME "pill" | 58x32 | row gap=8 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=surface-hover
            - icon/house 16px color=text-muted hidden
            - TEXT "label" | 34x17 | w=hug h=hug | color=text | "Page" | font=Inter Medium 14
          - FRAME "separator" | 16x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/chevron-right 16px color=text-subtle
        - COMPONENT "State=Current" | 58x32 | row gap=4 justify=MIN align=CENTER | at 236,16
          - FRAME "pill" | 58x32 | row gap=8 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
            - icon/house 16px color=accent hidden
            - TEXT "label" | 34x17 | w=hug h=hug | color=accent | "Page" | font=Inter Medium 14
  - FRAME "Examples" | 580x189 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "trail" | 379x40 | row gap=4 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=surface-inset
      - <Crumb {"Icon": true, "Label": "Home", "State": "Default"}> 108x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
      - <Crumb {"Icon": false, "Label": "Projects", "State": "Default"}> 99x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
      - <Crumb {"Icon": false, "Label": "Lurt", "State": "Default"}> 72x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
      - <Crumb {"Icon": false, "Label": "Settings", "State": "Current"}> 80x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
    - FRAME "trail" | 293x40 | row gap=4 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=surface-inset
      - <Crumb {"Icon": true, "Label": "Home", "State": "Default"}> 108x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
      - <Crumb {"Icon": false, "Label": "Team", "State": "Default"}> 81x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
      - <Crumb {"Icon": false, "Label": "Members", "State": "Current"}> 88x32 | row gap=4 justify=MIN align=CENTER | w=hug h=fixed
