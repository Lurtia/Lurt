# 22 Alert

## Component API

### Alert
```json
{"name":"Alert","type":"COMPONENT_SET","properties":{"Title#8:1570":{"type":"TEXT","defaultValue":"Alert title"},"Message#8:1579":{"type":"TEXT","defaultValue":"A short explanation of what happened and what to do."},"Action#8:1588":{"type":"BOOLEAN","defaultValue":true},"Dismiss#8:1597":{"type":"BOOLEAN","defaultValue":true},"Style":{"type":"VARIANT","defaultValue":"Tinted","variantOptions":["Tinted","Card"]},"Tone":{"type":"VARIANT","defaultValue":"Info","variantOptions":["Info","Success","Warning","Danger"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Alert / Light" | 2234x986 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Alert" | 77x39 | w=hug h=hug | color=text | "Alert" | font=Inter Semi Bold 32
  - TEXT "Messages that stay on the page. Four tones, tinted or as a floating card." | 477x17 | w=hug h=hug | color=text-muted | "Messages that stay on the page. Four tones, tinted or as a floating card." | font=Inter Regular 14
  - FRAME "Alert" | 2138x467 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Alert" | 41x21 | w=hug h=hug | color=text | "Alert" | font=Inter Semi Bold 17
    - FRAME "matrix" | 2090x378 | w=fixed h=fixed
      - COMPONENT_SET "Alert" | 1920x350 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Tinted, Tone=Info" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 16,16 | radius=28 | fill=alert-info
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/info 18px color=info
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Left icon": false, "Right icon": false, "Label": "Learn more", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Tinted, Tone=Success" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 488,16 | radius=28 | fill=alert-success
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/circle-check 18px color=success
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Left icon": false, "Right icon": false, "Label": "Learn more", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Tinted, Tone=Warning" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 960,16 | radius=28 | fill=alert-warning
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/triangle-alert 18px color=warning
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Left icon": false, "Right icon": false, "Label": "Learn more", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Tinted, Tone=Danger" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 1432,16 | radius=28 | fill=alert-danger
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/circle-x 18px color=danger
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Left icon": false, "Right icon": false, "Label": "Learn more", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Card, Tone=Info" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 16,175 | radius=28 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=info-soft
            - icon/info 18px color=info
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Right icon": false, "Left icon": false, "Label": "Learn more", "Variant": "Soft", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Card, Tone=Success" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 488,175 | radius=28 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=success-soft
            - icon/circle-check 18px color=success
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Right icon": false, "Left icon": false, "Label": "Learn more", "Variant": "Soft", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Card, Tone=Warning" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 960,175 | radius=28 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=warning-soft
            - icon/triangle-alert 18px color=warning
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Right icon": false, "Left icon": false, "Label": "Learn more", "Variant": "Soft", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
        - COMPONENT "Style=Card, Tone=Danger" | 440x131 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | at 1432,175 | radius=28 | fill=surface-raised | shadow=soft/4 | clip
          - FRAME "mark" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-soft
            - icon/circle-x 18px color=danger
          - FRAME "content" | 328x107 | column gap=4 pad=6 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 64x17 | w=hug h=hug | color=text | "Alert title" | font=Inter Semi Bold 14
            - TEXT "message" | 328x32 | w=fill h=hug | color=text-muted | "A short explanation of what happened and what to do." | font=Inter Regular 13
            - FRAME "actions" | 95x40 | row gap=4 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
              - <Button {"Right icon": false, "Left icon": false, "Label": "Learn more", "Variant": "Soft", "Size": "SM", "State": "Default"}> 95x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
          - FRAME "dismiss" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=text-muted
  - FRAME "Examples" | 2138x295 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - <Alert {"Dismiss": true, "Action": true, "Message": "Add a payment method to keep your projects.", "Title": "Trial ends in 3 days", "Style": "Tinted", "Tone": "Warning"}> 440x115 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=alert-warning
    - <Alert {"Dismiss": true, "Action": false, "Message": "Your profile is up to date.", "Title": "Changes saved", "Style": "Card", "Tone": "Success"}> 440x71 | row gap=12 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=surface-raised | shadow=soft/4 | clip
