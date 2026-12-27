# 62 Banner

## Component API

### Banner
```json
{"name":"Banner","type":"COMPONENT_SET","properties":{"Tone":{"type":"VARIANT","defaultValue":"Info","variantOptions":["Info","Success","Warning","Danger","Accent"]},"Width":{"type":"VARIANT","defaultValue":"Wide","variantOptions":["Wide"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Banner / Light" | 1440x1482 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Banner" | 111x39 | w=hug h=hug | color=text | "Banner" | font=Inter Semi Bold 32
  - TEXT "A message for the whole app, above the content." | 326x17 | w=hug h=hug | color=text-muted | "A message for the whole app, above the content." | font=Inter Regular 14
  - FRAME "Banner" | 1344x529 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Banner" | 59x21 | w=hug h=hug | color=text | "Banner" | font=Inter Semi Bold 17
    - FRAME "matrix" | 954x440 | w=fixed h=fixed
      - COMPONENT_SET "Banner" | 784x412 | at 170,28 | radius=5 | clip
        - COMPONENT "Tone=Info, Width=Wide" | 720x48 | row gap=10 pad=8 8 8 14 justify=MIN align=CENTER | at 16,16 | radius=999 | fill=info-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/info 18px color=info
          - FRAME "body" | 626x32 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "message" | 261x16 | w=hug h=hug | color=text | "Maintenance tonight from 23:00 to 23:30." | font=Inter Medium 13
            - FRAME "action" | 72x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 44x16 | w=hug h=hug | color=info | "Details" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
        - COMPONENT "Tone=Success, Width=Wide" | 720x48 | row gap=10 pad=8 8 8 14 justify=MIN align=CENTER | at 16,92 | radius=999 | fill=success-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/circle-check 18px color=success
          - FRAME "body" | 626x32 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "message" | 228x16 | w=hug h=hug | color=text | "Your workspace has been upgraded." | font=Inter Medium 13
            - FRAME "action" | 126x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 98x16 | w=hug h=hug | color=success | "See what's new" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
        - COMPONENT "Tone=Warning, Width=Wide" | 720x48 | row gap=10 pad=8 8 8 14 justify=MIN align=CENTER | at 16,168 | radius=999 | fill=warning-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/triangle-alert 18px color=warning
          - FRAME "body" | 626x32 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "message" | 153x16 | w=hug h=hug | color=text | "Your trial ends in 3 days." | font=Inter Medium 13
            - FRAME "action" | 83x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 55x16 | w=hug h=hug | color=warning | "Upgrade" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
        - COMPONENT "Tone=Danger, Width=Wide" | 720x48 | row gap=10 pad=8 8 8 14 justify=MIN align=CENTER | at 16,244 | radius=999 | fill=danger-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/circle-x 18px color=danger
          - FRAME "body" | 626x32 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "message" | 211x16 | w=hug h=hug | color=text | "Payment failed. Update your card." | font=Inter Medium 13
            - FRAME "action" | 106x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 78x16 | w=hug h=hug | color=danger | "Update card" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
        - COMPONENT "Tone=Accent, Width=Wide" | 720x48 | row gap=10 pad=8 8 8 14 justify=MIN align=CENTER | at 16,320 | radius=999 | fill=accent-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/zap 18px color=accent
          - FRAME "body" | 626x32 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "message" | 246x16 | w=hug h=hug | color=text | "Lurt 1.3 is out with 12 new components." | font=Inter Medium 13
            - FRAME "action" | 96x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 68x16 | w=hug h=hug | color=accent | "Read more" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
  - FRAME "Examples" | 1344x729 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 1296x640 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "window" | 904x280 | column gap=12 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=32 | fill=bg | shadow=soft/4
        - FRAME "banner" | 880x48 | row gap=10 pad=8 8 8 14 justify=MIN align=CENTER | w=fixed h=hug | radius=999 | fill=warning-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/triangle-alert 18px color=warning
          - FRAME "body" | 786x32 | row gap=12 justify=MIN align=CENTER | w=fill h=hug
            - TEXT "message" | 153x16 | w=hug h=hug | color=text | "Your trial ends in 3 days." | font=Inter Medium 13
            - FRAME "action" | 83x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 55x16 | w=hug h=hug | color=warning | "Upgrade" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
        - FRAME "navbar" | 880x64 | row gap=0 pad=0 12 0 20 justify=SPACE_BETWEEN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
          - TEXT "Lurt" | 34x21 | w=hug h=hug | color=text | "Lurt" | font=Inter Semi Bold 17
          - <Avatar color {"Initials": "AK", "Color": "Blue"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-blue-bg
        - FRAME "cards" | 879x120 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "card" | 285x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
          - FRAME "card" | 285x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
          - FRAME "card" | 285x120 | w=fixed h=fixed | radius=24 | fill=surface-raised
      - FRAME "phone" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
        - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
        - FRAME "banner" | 336x99 | row gap=10 pad=8 8 8 14 justify=MIN align=MIN | at 12,72 | radius=20 | fill=accent-soft
          - FRAME "icon" | 20x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed
            - icon/zap 18px color=accent
          - FRAME "body" | 242x83 | column gap=8 pad=7 0 4 0 justify=MIN align=MIN | w=fill h=hug
            - TEXT "message" | 242x32 | w=fill h=hug | color=text | "Lurt 1.3 is out with 12 new components." | font=Inter Medium 13
            - FRAME "action" | 96x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised
              - TEXT "action label" | 68x16 | w=hug h=hug | color=accent | "Read more" | font=Inter Semi Bold 13
          - FRAME "close" | 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 14px color=text-muted
        - FRAME "card" | 312x108 | at 24,196 | radius=24 | fill=surface-raised
        - FRAME "card" | 312x108 | at 24,320 | radius=24 | fill=surface-raised
        - FRAME "card" | 312x108 | at 24,444 | radius=24 | fill=surface-raised
