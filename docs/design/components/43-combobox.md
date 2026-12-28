# 43 Combobox

## Component API

### Chip
```json
{"name":"Chip","type":"COMPONENT_SET","properties":{"Label#11:2027":{"type":"TEXT","defaultValue":"Design"},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Focus","Disabled"]}}}
```

### Combobox
```json
{"name":"Combobox","type":"COMPONENT_SET","properties":{"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Focus","Filled","Error","Disabled","Loading"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Combobox / Light" | 2458x1026 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Combobox" | 169x39 | w=hug h=hug | color=text | "Combobox" | font=Inter Semi Bold 32
  - TEXT "A text field that searches a list. Picked items become chips." | 393x17 | w=hug h=hug | color=text-muted | "A text field that searches a list. Picked items become chips." | font=Inter Regular 14
  - FRAME "Chip" | 2362x205 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Chip" | 39x21 | w=hug h=hug | color=text | "Chip" | font=Inter Semi Bold 17
    - FRAME "matrix" | 682x116 | w=fixed h=fixed
      - COMPONENT_SET "Chip" | 512x88 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 84x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | at 16,16 | radius=999 | fill=accent-soft
          - TEXT "label" | 44x16 | w=hug h=hug | color=accent | "Design" | font=Inter Medium 13
          - icon/x 14px color=accent
        - COMPONENT "State=Hover" | 84x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | at 136,16 | radius=999 | fill=accent
          - TEXT "label" | 44x16 | w=hug h=hug | color=on-accent | "Design" | font=Inter Medium 13
          - icon/x 14px color=on-accent
        - COMPONENT "State=Focus" | 88x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | at 256,16 | radius=999 | fill=accent-soft | stroke=accent 2 inside
          - TEXT "label" | 44x16 | w=hug h=hug | color=accent | "Design" | font=Inter Medium 13
          - icon/x 14px color=accent
        - COMPONENT "State=Disabled" | 84x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | at 376,16 | radius=999 | fill=disabled-bg
          - TEXT "label" | 44x16 | w=hug h=hug | color=disabled-text | "Design" | font=Inter Medium 13
          - icon/x 14px color=disabled-text
  - FRAME "Combobox" | 2362x264 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Combobox" | 90x21 | w=hug h=hug | color=text | "Combobox" | font=Inter Semi Bold 17
    - FRAME "matrix" | 2314x175 | w=fixed h=fixed
      - COMPONENT_SET "Combobox" | 2144x147 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 320x66 | column gap=6 justify=MIN align=MIN | at 16,26
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x44 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=surface-raised | stroke=line-input 1 inside
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=text-muted | "Search people…" | font=Inter Regular 14
        - COMPONENT "State=Focus" | 320x68 | column gap=6 justify=MIN align=MIN | at 368,26
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x46 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=surface-raised | stroke=accent 2 inside
            - FRAME "chip" | 73x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 33x16 | w=hug h=hug | color=accent | "Anna" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 79x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 39x16 | w=hug h=hug | color=accent | "Marek" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=text-muted | "Search people…" | font=Inter Regular 14
        - COMPONENT "State=Filled" | 320x66 | column gap=6 justify=MIN align=MIN | at 720,26
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x44 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=surface-raised | stroke=line-input 1 inside
            - FRAME "chip" | 73x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 33x16 | w=hug h=hug | color=accent | "Anna" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 79x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 39x16 | w=hug h=hug | color=accent | "Marek" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=text-muted | "Search people…" | font=Inter Regular 14
        - COMPONENT "State=Error" | 320x87 | column gap=6 justify=MIN align=MIN | at 1072,16
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x44 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=danger-field | stroke=danger 1 inside
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=text-muted | "Search people…" | font=Inter Regular 14
          - TEXT "Pick at least one person." | 140x15 | w=hug h=hug | color=danger | "Pick at least one person." | font=Inter Regular 12
        - COMPONENT "State=Disabled" | 320x64 | column gap=6 justify=MIN align=MIN | at 1424,28
          - TEXT "label" | 96x16 | w=hug h=hug | color=disabled-text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x42 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=disabled-bg
            - FRAME "chip" | 73x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=disabled-bg
              - TEXT "label" | 33x16 | w=hug h=hug | color=disabled-text | "Anna" | font=Inter Medium 13
              - icon/x 14px color=disabled-text
            - FRAME "chip" | 79x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=disabled-bg
              - TEXT "label" | 39x16 | w=hug h=hug | color=disabled-text | "Marek" | font=Inter Medium 13
              - icon/x 14px color=disabled-text
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=disabled-text | "Search people…" | font=Inter Regular 14
        - COMPONENT "State=Loading" | 320x66 | column gap=6 justify=MIN align=MIN | at 1776,26
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x44 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=surface-raised | stroke=line-input 1 inside
            - FRAME "chip" | 73x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 33x16 | w=hug h=hug | color=accent | "Anna" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 79x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 39x16 | w=hug h=hug | color=accent | "Marek" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=text-muted | "Search people…" | font=Inter Regular 14
              - <Field loading line> 107x2 | w=fixed h=fixed | at 6,29 absolute | clip
  - FRAME "Examples" | 2362x309 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "combos" | 1024x220 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "search" | 320x220 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - FRAME "field" | 320x68 | column gap=6 justify=MIN align=MIN | w=fixed h=hug
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x46 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=surface-raised | stroke=accent 2 inside
            - FRAME "chip" | 73x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 33x16 | w=hug h=hug | color=accent | "Anna" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 79x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 39x16 | w=hug h=hug | color=accent | "Marek" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "query" | 23x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 17x17 | w=hug h=hug | color=text | "ol|" | font=Inter Regular 14
        - FRAME "menu" | 320x144 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=surface-raised | shadow=soft/5 | clip
          - FRAME "option" | 304x40 | row gap=10 pad=0 14 0 14 justify=MIN align=CENTER | w=fill h=fixed | radius=20 | fill=surface-hover
            - TEXT "Ola Nowak" | 276x17 | w=fill h=hug | color=text | "Ola Nowak" | font=Inter Regular 14
          - FRAME "option" | 304x40 | row gap=10 pad=0 14 0 14 justify=MIN align=CENTER | w=fill h=fixed | radius=20
            - TEXT "Olek Wiśniewski" | 276x17 | w=fill h=hug | color=text | "Olek Wiśniewski" | font=Inter Regular 14
          - FRAME "option" | 304x40 | row gap=10 pad=0 14 0 14 justify=MIN align=CENTER | w=fill h=fixed | radius=20
            - TEXT "Jola Zielińska" | 250x17 | w=fill h=hug | color=text | "Jola Zielińska" | font=Inter Regular 14
            - icon/check 16px color=accent
      - FRAME "create" | 320x176 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - FRAME "field" | 320x68 | column gap=6 justify=MIN align=MIN | w=fixed h=hug
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x46 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=999 | fill=surface-raised | stroke=accent 2 inside
            - FRAME "query" | 43x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 37x17 | w=hug h=hug | color=text | "Zuza|" | font=Inter Regular 14
        - FRAME "menu" | 320x100 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | w=fixed h=hug | radius=28 | fill=surface-raised | shadow=soft/5 | clip
          - FRAME "empty" | 138x40 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | w=hug h=fixed
            - TEXT "No people found" | 110x17 | w=hug h=hug | color=text-muted | "No people found" | font=Inter Regular 14
          - FRAME "option" | 304x40 | row gap=10 pad=0 14 0 14 justify=MIN align=CENTER | w=fill h=fixed | radius=20 | fill=surface-hover
            - icon/user-plus 16px color=accent
            - TEXT "Invite “Zuza”" | 250x17 | w=fill h=hug | color=accent | "Invite “Zuza”" | font=Inter Regular 14
      - FRAME "many" | 320x134 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - FRAME "field" | 320x134 | column gap=6 justify=MIN align=MIN | w=fixed h=hug
          - TEXT "label" | 96x16 | w=hug h=hug | color=text | "Team members" | font=Inter Medium 13
          - FRAME "input" | 320x112 | row gap=6 pad=7 12 7 8 justify=MIN align=CENTER wrap | w=fixed h=hug | radius=24 | fill=surface-raised | stroke=line-input 1 inside
            - FRAME "chip" | 84x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 44x16 | w=hug h=hug | color=accent | "Design" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 97x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 57x16 | w=hug h=hug | color=accent | "Frontend" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 94x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 54x16 | w=hug h=hug | color=accent | "Backend" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 103x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 63x16 | w=hug h=hug | color=accent | "Marketing" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 82x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 42x16 | w=hug h=hug | color=accent | "Mobile" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "chip" | 98x28 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
              - TEXT "label" | 58x16 | w=hug h=hug | color=accent | "Research" | font=Inter Medium 13
              - icon/x 14px color=accent
            - FRAME "query" | 113x28 | row gap=4 pad=0 0 0 6 justify=MIN align=CENTER | w=hug h=fixed
              - TEXT "query" | 107x17 | w=hug h=hug | color=text-muted | "Search people…" | font=Inter Regular 14
