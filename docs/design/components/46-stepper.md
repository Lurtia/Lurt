# 46 Stepper

## Component API

### Step
```json
{"name":"Step","type":"COMPONENT_SET","properties":{"Label#11:2078":{"type":"TEXT","defaultValue":"Details"},"Number#11:2083":{"type":"TEXT","defaultValue":"2"},"State":{"type":"VARIANT","defaultValue":"Done","variantOptions":["Done","Current","Upcoming","Error"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Stepper / Light" | 1024x950 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Stepper" | 124x39 | w=hug h=hug | color=text | "Stepper" | font=Inter Semi Bold 32
  - TEXT "Where you are in a flow with several steps." | 283x17 | w=hug h=hug | color=text-muted | "Where you are in a flow with several steps." | font=Inter Regular 14
  - FRAME "Step" | 928x209 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Step" | 39x21 | w=hug h=hug | color=text | "Step" | font=Inter Semi Bold 17
    - FRAME "matrix" | 686x120 | w=fixed h=fixed
      - COMPONENT_SET "Step" | 516x92 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Done" | 88x32 | row gap=10 justify=MIN align=CENTER | at 16,16
          - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
            - icon/check 16px color=accent
          - FRAME "text" | 46x17 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - TEXT "label" | 46x17 | w=hug h=hug | color=text | "Details" | font=Inter Medium 14
        - COMPONENT "State=Current" | 89x32 | row gap=10 justify=MIN align=CENTER | at 137,16
          - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - TEXT "number" | 9x16 | w=hug h=hug | color=on-accent | "2" | font=Inter Semi Bold 13
          - FRAME "text" | 47x17 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - TEXT "label" | 47x17 | w=hug h=hug | color=text | "Details" | font=Inter Semi Bold 14
        - COMPONENT "State=Upcoming" | 88x32 | row gap=10 justify=MIN align=CENTER | at 258,16
          - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - TEXT "number" | 9x16 | w=hug h=hug | color=text-muted | "2" | font=Inter Semi Bold 13
          - FRAME "text" | 46x17 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - TEXT "label" | 46x17 | w=hug h=hug | color=text-muted | "Details" | font=Inter Medium 14
        - COMPONENT "State=Error" | 88x32 | row gap=10 justify=MIN align=CENTER | at 379,16
          - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-soft
            - icon/x 16px color=danger
          - FRAME "text" | 46x17 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - TEXT "label" | 46x17 | w=hug h=hug | color=danger | "Details" | font=Inter Medium 14
  - FRAME "Examples" | 928x517 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - TEXT "Horizontal" | 64x16 | w=hug h=hug | color=text-muted | "Horizontal" | font=Inter Medium 13
    - FRAME "horizontal" | 880x80 | column gap=0 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
      - FRAME "steps" | 832x32 | row gap=16 justify=SPACE_BETWEEN align=CENTER | w=fixed h=hug
        - <Step {"Number": "2", "Label": "Account", "State": "Done"}> 98x32 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "connector" | 64x4 | w=fixed h=fixed | radius=999 | fill=accent
        - <Step {"Number": "2", "Label": "Workspace", "State": "Current"}> 119x32 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "connector" | 64x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
        - <Step {"Number": "3", "Label": "Invite team", "State": "Upcoming"}> 117x32 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - FRAME "connector" | 64x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
        - <Step {"Number": "4", "Label": "Done", "State": "Upcoming"}> 78x32 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
    - FRAME "more" | 672x292 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "vertical" | 320x292 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - TEXT "Vertical" | 48x16 | w=hug h=hug | color=text-muted | "Vertical" | font=Inter Medium 13
        - FRAME "vertical card" | 320x268 | column gap=4 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "step" | 159x34 | row gap=12 justify=MIN align=MIN | w=hug h=hug
            - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
              - icon/check 16px color=accent
            - FRAME "text" | 115x34 | column gap=2 justify=MIN align=MIN | w=hug h=hug
              - TEXT "label" | 87x17 | w=hug h=hug | color=text | "Order placed" | font=Inter Medium 14
              - TEXT "26 December, 14:02" | 115x15 | w=hug h=hug | color=text-muted | "26 December, 14:02" | font=Inter Regular 12
          - FRAME "gap" | 32x20 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
            - FRAME "connector" | 4x20 | w=fixed h=fixed | radius=999 | fill=accent
          - FRAME "step" | 115x34 | row gap=12 justify=MIN align=MIN | w=hug h=hug
            - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
              - icon/check 16px color=accent
            - FRAME "text" | 71x34 | column gap=2 justify=MIN align=MIN | w=hug h=hug
              - TEXT "label" | 59x17 | w=hug h=hug | color=text | "Payment" | font=Inter Medium 14
              - TEXT "Paid by card" | 71x15 | w=hug h=hug | color=text-muted | "Paid by card" | font=Inter Regular 12
          - FRAME "gap" | 32x20 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
            - FRAME "connector" | 4x20 | w=fixed h=fixed | radius=999 | fill=accent
          - FRAME "step" | 153x34 | row gap=12 justify=MIN align=MIN | w=hug h=hug
            - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
              - TEXT "number" | 9x16 | w=hug h=hug | color=on-accent | "3" | font=Inter Semi Bold 13
            - FRAME "text" | 109x34 | column gap=2 justify=MIN align=MIN | w=hug h=hug
              - TEXT "label" | 60x17 | w=hug h=hug | color=text | "Shipping" | font=Inter Semi Bold 14
              - TEXT "Arrives on Tuesday" | 109x15 | w=hug h=hug | color=text-muted | "Arrives on Tuesday" | font=Inter Regular 12
          - FRAME "gap" | 32x20 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
            - FRAME "connector" | 4x20 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "step" | 108x34 | row gap=12 justify=MIN align=MIN | w=hug h=hug
            - FRAME "marker" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
              - TEXT "number" | 9x16 | w=hug h=hug | color=text-muted | "4" | font=Inter Semi Bold 13
            - FRAME "text" | 64x34 | column gap=2 justify=MIN align=MIN | w=hug h=hug
              - TEXT "label" | 64x17 | w=hug h=hug | color=text-muted | "Delivered" | font=Inter Medium 14
              - TEXT "Not yet" | 42x15 | w=hug h=hug | color=text-muted | "Not yet" | font=Inter Regular 12
      - FRAME "compact" | 320x152 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - TEXT "Compact, for phones" | 131x16 | w=hug h=hug | color=text-muted | "Compact, for phones" | font=Inter Medium 13
        - FRAME "compact card" | 320x128 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "head" | 272x18 | row gap=8 justify=SPACE_BETWEEN align=CENTER | w=fixed h=hug
            - TEXT "Workspace" | 82x18 | w=hug h=hug | color=text | "Workspace" | font=Inter Semi Bold 15
            - TEXT "Step 2 of 4" | 69x16 | w=hug h=hug | color=text-muted | "Step 2 of 4" | font=Inter Regular 13
          - FRAME "bars" | 272x6 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "bar" | 65x6 | w=fixed h=fixed | radius=999 | fill=accent
            - FRAME "bar" | 65x6 | w=fixed h=fixed | radius=999 | fill=accent
            - FRAME "bar" | 65x6 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "bar" | 65x6 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "actions" | 272x32 | row gap=8 justify=SPACE_BETWEEN align=CENTER | w=fixed h=hug
            - <Button {"Right icon": false, "Left icon": false, "Label": "Back", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 55x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - <Button {"Left icon": false, "Right icon": false, "Label": "Continue", "Variant": "Primary", "Size": "SM", "State": "Default"}> 81x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
