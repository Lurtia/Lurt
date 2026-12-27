# 36 Empty state

## Component API

### Empty state
```json
{"name":"Empty state","type":"COMPONENT_SET","properties":{"Size":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Compact"]},"Type":{"type":"VARIANT","defaultValue":"No data","variantOptions":["No data","No results","Error"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Empty state / Light" | 1522x1354 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Empty state" | 186x39 | w=hug h=hug | color=text | "Empty state" | font=Inter Semi Bold 32
  - TEXT "What to show when there is nothing yet, and what to do next." | 407x17 | w=hug h=hug | color=text-muted | "What to show when there is nothing yet, and what to do next." | font=Inter Regular 14
  - FRAME "Empty state" | 1426x715 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Empty state" | 99x21 | w=hug h=hug | color=text | "Empty state" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1378x626 | w=fixed h=fixed
      - COMPONENT_SET "Empty state" | 1208x598 | at 170,28 | radius=5 | clip
        - COMPONENT "Size=Default, Type=No data" | 360x255 | column gap=12 pad=32 32 32 32 justify=MIN align=CENTER | at 16,16
          - FRAME "icon circle" | 72x72 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/folder 32px color=text-muted
          - TEXT "title" | 133x22 | w=hug h=hug | color=text | "No projects yet" | font=Inter Semi Bold 18
          - TEXT "description" | 296x17 | w=fill h=hug | color=text-muted | "Create your first project to see it here." | font=Inter Regular 14
          - FRAME "action" | 137x44 | row gap=0 pad=4 0 0 0 justify=CENTER align=CENTER | w=hug h=hug
            - <Button {"Left icon": true, "Right icon": false, "Label": "New project", "Variant": "Primary", "Size": "MD", "State": "Default"}> 137x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - COMPONENT "Size=Default, Type=No results" | 360x255 | column gap=12 pad=32 32 32 32 justify=MIN align=CENTER | at 408,16
          - FRAME "icon circle" | 72x72 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/search 32px color=text-muted
          - TEXT "title" | 125x22 | w=hug h=hug | color=text | "Nothing found" | font=Inter Semi Bold 18
          - TEXT "description" | 296x17 | w=fill h=hug | color=text-muted | "Try another word or clear the filters." | font=Inter Regular 14
          - FRAME "action" | 134x44 | row gap=0 pad=4 0 0 0 justify=CENTER align=CENTER | w=hug h=hug
            - <Button {"Right icon": false, "Left icon": true, "Label": "Clear filters", "Variant": "Secondary", "Size": "MD", "State": "Default"}> 134x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=? | clip
        - COMPONENT "Size=Default, Type=Error" | 360x255 | column gap=12 pad=32 32 32 32 justify=MIN align=CENTER | at 800,16
          - FRAME "icon circle" | 72x72 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-soft
            - icon/triangle-alert 32px color=danger
          - TEXT "title" | 202x22 | w=hug h=hug | color=text | "Something went wrong" | font=Inter Semi Bold 18
          - TEXT "description" | 296x17 | w=fill h=hug | color=text-muted | "We could not load this list. Try again." | font=Inter Regular 14
          - FRAME "action" | 119x44 | row gap=0 pad=4 0 0 0 justify=CENTER align=CENTER | w=hug h=hug
            - <Button {"Right icon": false, "Left icon": true, "Label": "Try again", "Variant": "Secondary", "Size": "MD", "State": "Default"}> 119x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=? | clip
        - COMPONENT "Size=Compact, Type=No data" | 280x180 | column gap=8 pad=20 20 20 20 justify=MIN align=CENTER | at 16,299
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/folder 22px color=text-muted
          - TEXT "title" | 103x17 | w=hug h=hug | color=text | "No projects yet" | font=Inter Semi Bold 14
          - TEXT "description" | 240x15 | w=fill h=hug | color=text-muted | "Create your first project to see it here." | font=Inter Regular 12
          - FRAME "action" | 122x36 | row gap=0 pad=4 0 0 0 justify=CENTER align=CENTER | w=hug h=hug
            - <Button {"Left icon": true, "Right icon": false, "Label": "New project", "Variant": "Primary", "Size": "SM", "State": "Default"}> 122x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
        - COMPONENT "Size=Compact, Type=No results" | 280x180 | column gap=8 pad=20 20 20 20 justify=MIN align=CENTER | at 408,299
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/search 22px color=text-muted
          - TEXT "title" | 97x17 | w=hug h=hug | color=text | "Nothing found" | font=Inter Semi Bold 14
          - TEXT "description" | 240x15 | w=fill h=hug | color=text-muted | "Try another word or clear the filters." | font=Inter Regular 12
          - FRAME "action" | 118x36 | row gap=0 pad=4 0 0 0 justify=CENTER align=CENTER | w=hug h=hug
            - <Button {"Left icon": true, "Right icon": false, "Label": "Clear filters", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 118x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=? | clip
        - COMPONENT "Size=Compact, Type=Error" | 280x180 | column gap=8 pad=20 20 20 20 justify=MIN align=CENTER | at 800,299
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-soft
            - icon/triangle-alert 22px color=danger
          - TEXT "title" | 157x17 | w=hug h=hug | color=text | "Something went wrong" | font=Inter Semi Bold 14
          - TEXT "description" | 240x15 | w=fill h=hug | color=text-muted | "We could not load this list. Try again." | font=Inter Regular 12
          - FRAME "action" | 104x36 | row gap=0 pad=4 0 0 0 justify=CENTER align=CENTER | w=hug h=hug
            - <Button {"Left icon": true, "Right icon": false, "Label": "Try again", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 104x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=? | clip
  - FRAME "Examples" | 1426x415 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "empties" | 1128x326 | row gap=24 justify=MIN align=MIN | w=hug h=hug
      - FRAME "Projects" | 400x326 | column gap=12 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Projects" | 64x19 | w=hug h=hug | color=text | "Projects" | font=Inter Semi Bold 16
        - FRAME "body" | 360x255 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
          - <Empty state {"Size": "Default", "Type": "No data"}> 360x255 | column gap=12 pad=32 32 32 32 justify=MIN align=CENTER | w=fixed h=hug
      - FRAME "Search" | 400x326 | column gap=12 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Search" | 55x19 | w=hug h=hug | color=text | "Search" | font=Inter Semi Bold 16
        - FRAME "body" | 360x255 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
          - <Empty state {"Size": "Default", "Type": "No results"}> 360x255 | column gap=12 pad=32 32 32 32 justify=MIN align=CENTER | w=fixed h=hug
      - FRAME "widget" | 280x180 | column gap=0 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - <Empty state {"Size": "Compact", "Type": "Error"}> 280x180 | column gap=8 pad=20 20 20 20 justify=MIN align=CENTER | w=fixed h=hug
