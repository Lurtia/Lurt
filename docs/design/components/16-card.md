# 16 Card

## Component API

### Card
```json
{"name":"Card","type":"COMPONENT_SET","properties":{"Title#7:1314":{"type":"TEXT","defaultValue":"Card title"},"Description#7:1323":{"type":"TEXT","defaultValue":"A short description of what is inside this card."},"Show actions#7:1332":{"type":"BOOLEAN","defaultValue":true},"Type":{"type":"VARIANT","defaultValue":"Elevated","variantOptions":["Elevated","Soft","Outlined","Flat"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Card / Light" | 1024x1279 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Card" | 75x39 | w=hug h=hug | color=text | "Card" | font=Inter Semi Bold 32
  - TEXT "Four surfaces, default and hover, with an optional action row." | 403x17 | w=hug h=hug | color=text-muted | "Four surfaces, default and hover, with an optional action row." | font=Inter Regular 14
  - FRAME "Card" | 928x865 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Card" | 40x21 | w=hug h=hug | color=text | "Card" | font=Inter Semi Bold 17
    - FRAME "matrix" | 826x776 | w=fixed h=fixed
      - COMPONENT_SET "Card" | 656x748 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Elevated, State=Default" | 280x149 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 16,16 | radius=24 | fill=surface-raised | shadow=elevation/1 | clip
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 240x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Elevated, State=Hover" | 280x149 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 328,16 | radius=24 | fill=surface-raised | shadow=elevation/4 | clip
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 240x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Soft, State=Default" | 280x149 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 16,195 | radius=24 | fill=surface-raised | shadow=soft/3 | clip
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 240x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Soft, State=Hover" | 280x149 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 328,195 | radius=24 | fill=surface-raised | shadow=soft/5 | clip
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 240x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Outlined, State=Default" | 280x151 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 16,374 | radius=24 | fill=surface-raised | stroke=line 1 inside
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 238x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Outlined, State=Hover" | 280x151 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 328,374 | radius=24 | fill=surface-raised | stroke=line-input 1 inside
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 238x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Flat, State=Default" | 280x149 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 16,553 | radius=24 | fill=surface-hover
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 240x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
        - COMPONENT "Type=Flat, State=Hover" | 280x149 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | at 328,553 | radius=24 | fill=surface-hover
          - TEXT "title" | 72x19 | w=hug h=hug | color=text | "Card title" | font=Inter Semi Bold 16
          - TEXT "description" | 240x34 | w=fill h=hug | color=text-muted | "A short description of what is inside this card." | font=Inter Regular 14
          - FRAME "actions" | 139x40 | row gap=8 pad=8 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Open", "Variant": "Primary", "Size": "SM", "State": "Default"}> 58x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - <Button {"Right icon": false, "Left icon": false, "Label": "Dismiss", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 73x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
  - FRAME "Examples" | 928x190 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "grid" | 880x101 | row gap=20 justify=MIN align=MIN | w=hug h=hug
      - <Card {"Show actions": false, "Description": "1,284 this week, up 12% from last week.", "Title": "Active users", "Type": "Elevated", "State": "Default"}> 280x101 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/1 | clip
      - <Card {"Show actions": false, "Description": "18 successful, 1 failed.", "Title": "Deployments", "Type": "Elevated", "State": "Default"}> 280x84 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/1 | clip
      - <Card {"Show actions": false, "Description": "6.2 GB of 10 GB used.", "Title": "Storage", "Type": "Elevated", "State": "Default"}> 280x84 | column gap=8 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/1 | clip
