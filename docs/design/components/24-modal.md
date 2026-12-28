# 24 Modal

## Component API

### Modal
```json
{"name":"Modal","type":"COMPONENT_SET","properties":{"Type":{"type":"VARIANT","defaultValue":"Info","variantOptions":["Info","Confirm","Danger","Form"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Modal / Light" | 2314x1127 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Modal" | 96x39 | w=hug h=hug | color=text | "Modal" | font=Inter Semi Bold 32
  - TEXT "Dialogs on top of the page: information, confirmation, destructive and form." | 498x17 | w=hug h=hug | color=text-muted | "Dialogs on top of the page: information, confirmation, destructive and form." | font=Inter Regular 14
  - FRAME "Modal" | 2218x454 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Modal" | 51x21 | w=hug h=hug | color=text | "Modal" | font=Inter Semi Bold 17
    - FRAME "matrix" | 2170x365 | w=fixed h=fixed
      - COMPONENT_SET "Modal" | 2000x337 | at 170,28 | radius=5
        - COMPONENT "Type=Info" | 420x159 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | at 16,55 | radius=24 | fill=surface-raised | shadow=elevation/6 | clip
          - FRAME "header" | 372x22 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "title" | 342x22 | w=fill h=hug | color=text | "What is new" | font=Inter Semi Bold 18
            - icon/x 18px color=text-muted
          - TEXT "description" | 372x17 | w=fill h=hug | color=text-muted | "We added dark mode and twelve new components." | font=Inter Regular 14
          - FRAME "actions" | 372x40 | row gap=8 justify=MAX align=CENTER | w=fill h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Got it", "Variant": "Primary", "Size": "MD", "State": "Default"}> 69x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - COMPONENT "Type=Confirm" | 420x159 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | at 508,55 | radius=24 | fill=surface-raised | shadow=elevation/6 | clip
          - FRAME "header" | 372x22 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "title" | 342x22 | w=fill h=hug | color=text | "Publish changes?" | font=Inter Semi Bold 18
            - icon/x 18px color=text-muted
          - TEXT "description" | 372x17 | w=fill h=hug | color=text-muted | "Everyone with access will see the new version." | font=Inter Regular 14
          - FRAME "actions" | 372x40 | row gap=8 justify=MAX align=CENTER | w=fill h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Cancel", "Variant": "Ghost", "Size": "MD", "State": "Default"}> 79x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - <Button {"Left icon": false, "Right icon": false, "Label": "Publish", "Variant": "Primary", "Size": "MD", "State": "Default"}> 81x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - COMPONENT "Type=Danger" | 420x194 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | at 1000,38 | radius=24 | fill=surface-raised | shadow=elevation/6 | clip
          - FRAME "header" | 372x40 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - FRAME "mark" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-soft
              - icon/trash-2 20px color=danger
            - TEXT "title" | 290x22 | w=fill h=hug | color=text | "Delete project?" | font=Inter Semi Bold 18
            - icon/x 18px color=text-muted
          - TEXT "description" | 372x34 | w=fill h=hug | color=text-muted | "This removes the project and all its files. You cannot undo it." | font=Inter Regular 14
          - FRAME "actions" | 372x40 | row gap=8 justify=MAX align=CENTER | w=fill h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Cancel", "Variant": "Ghost", "Size": "MD", "State": "Default"}> 79x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - <Button {"Right icon": false, "Left icon": false, "Label": "Delete", "Variant": "Danger", "Size": "MD", "State": "Default"}> 76x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=danger
        - COMPONENT "Type=Form" | 420x237 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | at 1492,16 | radius=24 | fill=surface-raised | shadow=elevation/6 | clip
          - FRAME "header" | 372x22 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "title" | 342x22 | w=fill h=hug | color=text | "New project" | font=Inter Semi Bold 18
            - icon/x 18px color=text-muted
          - TEXT "description" | 372x17 | w=fill h=hug | color=text-muted | "Give your project a name. You can change it later." | font=Inter Regular 14
          - <Text field {"Show helper": false, "Trailing icon": false, "Show label": true, "Leading icon": false, "Label": "Name", "Size": "MD", "State": "Default"}> 372x62 | column gap=6 justify=MIN align=MIN | w=fill h=hug
          - FRAME "actions" | 372x40 | row gap=8 justify=MAX align=CENTER | w=fill h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Cancel", "Variant": "Ghost", "Size": "MD", "State": "Default"}> 79x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
            - <Button {"Left icon": false, "Right icon": false, "Label": "Create", "Variant": "Primary", "Size": "MD", "State": "Default"}> 77x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
  - FRAME "Examples" | 2218x449 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "over the page" | 720x360 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=24 | fill=overlay
      - <Modal {"Type": "Danger"}> 420x194 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/6 | clip
