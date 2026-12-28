# 17 Tabs

## Component API

### Tab
```json
{"name":"Tab","type":"COMPONENT_SET","properties":{"Label#7:1341":{"type":"TEXT","defaultValue":"Tab"},"Style":{"type":"VARIANT","defaultValue":"Underline","variantOptions":["Underline","Pill"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Active","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Tabs / Light" | 786x693 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Tabs" | 75x39 | w=hug h=hug | color=text | "Tabs" | font=Inter Semi Bold 32
  - TEXT "Underline and pill tabs in four states." | 243x17 | w=hug h=hug | color=text-muted | "Underline and pill tabs in four states." | font=Inter Regular 14
  - FRAME "Tab" | 690x279 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Tab" | 31x21 | w=hug h=hug | color=text | "Tab" | font=Inter Semi Bold 17
    - FRAME "matrix" | 642x190 | w=fixed h=fixed
      - COMPONENT_SET "Tab" | 472x162 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Underline, State=Default" | 41x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | at 16,16
          - TEXT "label" | 25x17 | w=hug h=hug | color=text-muted | "Tab" | font=Inter Medium 14
          - RECTANGLE "indicator" | 25x2 | w=fill h=fixed | radius=2
        - COMPONENT "Style=Underline, State=Hover" | 41x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | at 126,16
          - TEXT "label" | 25x17 | w=hug h=hug | color=text | "Tab" | font=Inter Medium 14
          - RECTANGLE "indicator" | 25x2 | w=fill h=fixed | radius=2 | fill=line-input
        - COMPONENT "Style=Underline, State=Active" | 41x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | at 236,16
          - TEXT "label" | 25x17 | w=hug h=hug | color=accent | "Tab" | font=Inter Medium 14
          - RECTANGLE "indicator" | 25x2 | w=fill h=fixed | radius=2 | fill=accent
        - COMPONENT "Style=Underline, State=Disabled" | 41x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | at 346,16
          - TEXT "label" | 25x17 | w=hug h=hug | color=disabled-text | "Tab" | font=Inter Medium 14
          - RECTANGLE "indicator" | 25x2 | w=fill h=fixed | radius=2
        - COMPONENT "Style=Pill, State=Default" | 57x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | at 16,81 | radius=999
          - TEXT "label" | 25x17 | w=hug h=hug | color=text-muted | "Tab" | font=Inter Medium 14
        - COMPONENT "Style=Pill, State=Hover" | 57x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | at 126,81 | radius=999 | fill=surface-pressed
          - TEXT "label" | 25x17 | w=hug h=hug | color=text | "Tab" | font=Inter Medium 14
        - COMPONENT "Style=Pill, State=Active" | 57x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | at 236,81 | radius=999 | fill=accent
          - TEXT "label" | 25x17 | w=hug h=hug | color=on-accent | "Tab" | font=Inter Medium 14
        - COMPONENT "Style=Pill, State=Disabled" | 57x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | at 346,81 | radius=999
          - TEXT "label" | 25x17 | w=hug h=hug | color=disabled-text | "Tab" | font=Inter Medium 14
  - FRAME "Examples" | 690x190 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "Underline" | 308x37 | row gap=8 justify=MIN align=MAX | w=hug h=hug
      - <Tab {"Label": "Overview", "Style": "Underline", "State": "Active"}> 80x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | w=hug h=hug
      - <Tab {"Label": "Activity", "Style": "Underline", "State": "Default"}> 67x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | w=hug h=hug
      - <Tab {"Label": "Members", "Style": "Underline", "State": "Default"}> 80x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | w=hug h=hug
      - <Tab {"Label": "Billing", "Style": "Underline", "State": "Disabled"}> 57x37 | column gap=8 pad=10 8 0 8 justify=MIN align=CENTER | w=hug h=hug
    - FRAME "Pill" | 368x44 | row gap=4 pad=4 4 4 4 justify=MIN align=MAX | w=hug h=hug | radius=999 | fill=surface-hover
      - <Tab {"Label": "Overview", "Style": "Pill", "State": "Active"}> 96x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
      - <Tab {"Label": "Activity", "Style": "Pill", "State": "Default"}> 83x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
      - <Tab {"Label": "Members", "Style": "Pill", "State": "Default"}> 96x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
      - <Tab {"Label": "Billing", "Style": "Pill", "State": "Disabled"}> 73x36 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
