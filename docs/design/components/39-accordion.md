# 39 Accordion

## Component API

### Accordion item
```json
{"name":"Accordion item","type":"COMPONENT_SET","properties":{"Title#11:1977":{"type":"TEXT","defaultValue":"How does billing work?"},"Answer#11:1986":{"type":"TEXT","defaultValue":"You pay monthly per workspace. Change or cancel your plan at any time."},"Open":{"type":"VARIANT","defaultValue":"No","variantOptions":["No","Yes"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Focus","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Accordion / Light" | 1914x1018 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Accordion" | 159x39 | w=hug h=hug | color=text | "Accordion" | font=Inter Semi Bold 32
  - TEXT "Stacked sections that open one at a time. Rows are tiles, or plain with dividers." | 520x17 | w=hug h=hug | color=text-muted | "Stacked sections that open one at a time. Rows are tiles, or plain with dividers." | font=Inter Regular 14
  - FRAME "Accordion item" | 1818x395 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Accordion item" | 125x21 | w=hug h=hug | color=text | "Accordion item" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1770x306 | w=fixed h=fixed
      - COMPONENT_SET "Accordion item" | 1600x278 | at 170,28 | radius=5 | clip
        - COMPONENT "Open=No, State=Default" | 360x56 | column gap=0 justify=MIN align=MIN | at 16,18 | radius=20 | fill=row
          - FRAME "header" | 360x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 294x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-down 18px color=text-muted
        - COMPONENT "Open=No, State=Hover" | 360x56 | column gap=0 justify=MIN align=MIN | at 408,18 | radius=20 | fill=row-hover
          - FRAME "header" | 360x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 294x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-down 18px color=text-muted
        - COMPONENT "Open=No, State=Focus" | 360x60 | column gap=0 justify=MIN align=MIN | at 800,16 | radius=20 | fill=row | stroke=focus-ring 2 inside
          - FRAME "header" | 356x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 290x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-down 18px color=text-muted
        - COMPONENT "Open=No, State=Disabled" | 360x56 | column gap=0 justify=MIN align=MIN | at 1192,18 | radius=20 | fill=row
          - FRAME "header" | 360x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 294x18 | w=fill h=hug | color=disabled-text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-down 18px color=disabled-text
        - COMPONENT "Open=Yes, State=Default" | 360x108 | column gap=0 justify=MIN align=MIN | at 16,141 | radius=20 | fill=row
          - FRAME "header" | 360x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 294x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-up 18px color=accent
          - FRAME "body" | 360x52 | column gap=0 pad=0 20 18 20 justify=MIN align=MIN | w=fill h=hug
            - TEXT "answer" | 320x34 | w=fill h=hug | color=text-muted | "You pay monthly per workspace. Change or cancel your plan at any time." | font=Inter Regular 14
        - COMPONENT "Open=Yes, State=Hover" | 360x108 | column gap=0 justify=MIN align=MIN | at 408,141 | radius=20 | fill=row-hover
          - FRAME "header" | 360x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 294x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-up 18px color=accent
          - FRAME "body" | 360x52 | column gap=0 pad=0 20 18 20 justify=MIN align=MIN | w=fill h=hug
            - TEXT "answer" | 320x34 | w=fill h=hug | color=text-muted | "You pay monthly per workspace. Change or cancel your plan at any time." | font=Inter Regular 14
        - COMPONENT "Open=Yes, State=Focus" | 360x112 | column gap=0 justify=MIN align=MIN | at 800,139 | radius=20 | fill=row | stroke=focus-ring 2 inside
          - FRAME "header" | 356x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 290x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-up 18px color=accent
          - FRAME "body" | 356x52 | column gap=0 pad=0 20 18 20 justify=MIN align=MIN | w=fill h=hug
            - TEXT "answer" | 316x34 | w=fill h=hug | color=text-muted | "You pay monthly per workspace. Change or cancel your plan at any time." | font=Inter Regular 14
        - COMPONENT "Open=Yes, State=Disabled" | 360x108 | column gap=0 justify=MIN align=MIN | at 1192,141 | radius=20 | fill=row
          - FRAME "header" | 360x56 | row gap=12 pad=0 16 0 20 justify=MIN align=CENTER | w=fill h=fixed
            - TEXT "title" | 294x18 | w=fill h=hug | color=disabled-text | "How does billing work?" | font=Inter Semi Bold 15
            - icon/chevron-up 18px color=disabled-text
          - FRAME "body" | 360x52 | column gap=0 pad=0 20 18 20 justify=MIN align=MIN | w=fill h=hug
            - TEXT "answer" | 320x34 | w=fill h=hug | color=disabled-text | "You pay monthly per workspace. Change or cancel your plan at any time." | font=Inter Regular 14
  - FRAME "Examples" | 1818x399 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "accordions" | 808x310 | row gap=48 justify=MIN align=MIN | w=hug h=hug
      - FRAME "tiles" | 360x310 | column gap=12 justify=MIN align=MIN | w=hug h=hug
        - TEXT "Tiles" | 30x16 | w=hug h=hug | color=text-muted | "Tiles" | font=Inter Medium 13
        - FRAME "list" | 360x282 | column gap=2 justify=MIN align=MIN | w=hug h=hug | radius=20
          - <Accordion item {"Answer": "You pay monthly per workspace. Change or cancel your plan at any time.", "Title": "How does billing work?", "Open": "Yes", "State": "Default"}> 360x108 | column gap=0 justify=MIN align=MIN | w=fixed h=hug | radius(tl tr br bl)=20 20 6 6 | fill=row
          - <Accordion item {"Answer": "You pay monthly per workspace. Change or cancel your plan at any time.", "Title": "Can I invite my team?", "Open": "No", "State": "Default"}> 360x56 | column gap=0 justify=MIN align=MIN | w=fixed h=hug | radius=6 | fill=row
          - <Accordion item {"Answer": "You pay monthly per workspace. Change or cancel your plan at any time.", "Title": "Is there a dark theme?", "Open": "No", "State": "Default"}> 360x56 | column gap=0 justify=MIN align=MIN | w=fixed h=hug | radius=6 | fill=row
          - <Accordion item {"Answer": "You pay monthly per workspace. Change or cancel your plan at any time.", "Title": "Can I export my data?", "Open": "No", "State": "Default"}> 360x56 | column gap=0 justify=MIN align=MIN | w=fixed h=hug | radius(tl tr br bl)=6 6 20 20 | fill=row
      - FRAME "plain" | 400x304 | column gap=12 justify=MIN align=MIN | w=hug h=hug
        - TEXT "Plain" | 30x16 | w=hug h=hug | color=text-muted | "Plain" | font=Inter Medium 13
        - FRAME "card" | 400x276 | column gap=0 pad=8 8 8 8 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "item" | 384x57 | column gap=0 justify=MIN align=MIN | w=fill h=hug
            - FRAME "header" | 384x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - TEXT "How does billing work?" | 322x18 | w=fill h=hug | color=text | "How does billing work?" | font=Inter Semi Bold 15
              - icon/plus 18px color=text-muted
            - FRAME "divider" | 384x1 | row gap=0 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - RECTANGLE "line" | 352x1 | w=fill h=fixed | fill=divider
          - FRAME "item" | 384x90 | column gap=0 justify=MIN align=MIN | w=fill h=hug
            - FRAME "header" | 384x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - TEXT "Can I invite my team?" | 322x18 | w=fill h=hug | color=text | "Can I invite my team?" | font=Inter Semi Bold 15
              - icon/minus 18px color=accent
            - FRAME "body" | 384x33 | column gap=0 pad=0 16 16 16 justify=MIN align=MIN | w=fill h=hug
              - TEXT "Yes. Invite people by email or share a link." | 352x17 | w=fill h=hug | color=text-muted | "Yes. Invite people by email or share a link." | font=Inter Regular 14
            - FRAME "divider" | 384x1 | row gap=0 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - RECTANGLE "line" | 352x1 | w=fill h=fixed | fill=divider
          - FRAME "item" | 384x57 | column gap=0 justify=MIN align=MIN | w=fill h=hug
            - FRAME "header" | 384x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - TEXT "Is there a dark theme?" | 322x18 | w=fill h=hug | color=text | "Is there a dark theme?" | font=Inter Semi Bold 15
              - icon/plus 18px color=text-muted
            - FRAME "divider" | 384x1 | row gap=0 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - RECTANGLE "line" | 352x1 | w=fill h=fixed | fill=divider
          - FRAME "item" | 384x56 | column gap=0 justify=MIN align=MIN | w=fill h=hug
            - FRAME "header" | 384x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed
              - TEXT "Can I export my data?" | 322x18 | w=fill h=hug | color=text | "Can I export my data?" | font=Inter Semi Bold 15
              - icon/plus 18px color=text-muted
