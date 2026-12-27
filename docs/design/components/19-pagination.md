# 19 Pagination

## Component API

### Page item
```json
{"name":"Page item","type":"COMPONENT_SET","properties":{"Number#7:1354":{"type":"TEXT","defaultValue":"1"},"Type":{"type":"VARIANT","defaultValue":"Number","variantOptions":["Number","Previous","Next"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Current","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Pagination / Light" | 786x690 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Pagination" | 165x39 | w=hug h=hug | color=text | "Pagination" | font=Inter Semi Bold 32
  - TEXT "Page numbers with previous and next." | 253x17 | w=hug h=hug | color=text-muted | "Page numbers with previous and next." | font=Inter Regular 14
  - FRAME "Page item" | 690x341 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Page item" | 82x21 | w=hug h=hug | color=text | "Page item" | font=Inter Semi Bold 17
    - FRAME "matrix" | 642x252 | w=fixed h=fixed
      - COMPONENT_SET "Page item" | 472x224 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Number, State=Default" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 16,16 | radius=999
          - TEXT "number" | 7x17 | w=hug h=hug | color=text | "1" | font=Inter Medium 14
        - COMPONENT "Type=Number, State=Hover" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 126,16 | radius=999 | fill=surface-hover
          - TEXT "number" | 7x17 | w=hug h=hug | color=text | "1" | font=Inter Medium 14
        - COMPONENT "Type=Number, State=Current" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 236,16 | radius=999 | fill=accent
          - TEXT "number" | 7x17 | w=hug h=hug | color=on-accent | "1" | font=Inter Medium 14
        - COMPONENT "Type=Number, State=Disabled" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 346,16 | radius=999
          - TEXT "number" | 7x17 | w=hug h=hug | color=disabled-text | "1" | font=Inter Medium 14
        - COMPONENT "Type=Previous, State=Default" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 16,80 | radius=999
          - icon/chevron-left 16px color=text
        - COMPONENT "Type=Previous, State=Hover" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 126,80 | radius=999 | fill=surface-hover
          - icon/chevron-left 16px color=text
        - COMPONENT "Type=Previous, State=Current" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 236,80 | radius=999 | fill=accent
          - icon/chevron-left 16px color=on-accent
        - COMPONENT "Type=Previous, State=Disabled" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 346,80 | radius=999
          - icon/chevron-left 16px color=disabled-text
        - COMPONENT "Type=Next, State=Default" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 16,144 | radius=999
          - icon/chevron-right 16px color=text
        - COMPONENT "Type=Next, State=Hover" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 126,144 | radius=999 | fill=surface-hover
          - icon/chevron-right 16px color=text
        - COMPONENT "Type=Next, State=Current" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 236,144 | radius=999 | fill=accent
          - icon/chevron-right 16px color=on-accent
        - COMPONENT "Type=Next, State=Disabled" | 36x36 | row gap=0 justify=CENTER align=CENTER | at 346,144 | radius=999
          - icon/chevron-right 16px color=disabled-text
  - FRAME "Examples" | 690x125 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "pager" | 276x36 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
      - <Page item {"Number": "1", "Type": "Previous", "State": "Disabled"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - <Page item {"Number": "1", "Type": "Number", "State": "Current"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
      - <Page item {"Number": "2", "Type": "Number", "State": "Default"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - <Page item {"Number": "3", "Type": "Number", "State": "Default"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - <Page item {"Number": "…", "Type": "Number", "State": "Default"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - <Page item {"Number": "12", "Type": "Number", "State": "Default"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - <Page item {"Number": "1", "Type": "Next", "State": "Default"}> 36x36 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
