# 51 Filters and bulk actions

## Component API

### Filter chip
```json
{"name":"Filter chip","type":"COMPONENT_SET","properties":{"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Open","Active"]}}}
```

### Bulk action bar
```json
{"name":"Bulk action bar","type":"COMPONENT_SET","properties":{"Style":{"type":"VARIANT","defaultValue":"Floating","variantOptions":["Floating","Inline"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Filters and bulk actions / Light" | 1442x1479 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Filters and bulk actions" | 359x39 | w=hug h=hug | color=text | "Filters and bulk actions" | font=Inter Semi Bold 32
  - TEXT "Narrow a list down, then act on many rows at once." | 339x17 | w=hug h=hug | color=text-muted | "Narrow a list down, then act on many rows at once." | font=Inter Regular 14
  - FRAME "Filter chip" | 1346x213 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Filter chip" | 82x21 | w=hug h=hug | color=text | "Filter chip" | font=Inter Semi Bold 17
    - FRAME "matrix" | 810x124 | w=fixed h=fixed
      - COMPONENT_SET "Filter chip" | 640x96 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 87x36 | row gap=6 pad=0 14 0 12 justify=MIN align=CENTER | at 16,16 | radius=999 | fill=surface-raised | shadow=soft/2
          - icon/plus 14px color=text-muted
          - TEXT "label" | 41x16 | w=hug h=hug | color=text | "Status" | font=Inter Medium 13
        - COMPONENT "State=Hover" | 87x36 | row gap=6 pad=0 14 0 12 justify=MIN align=CENTER | at 168,16 | radius=999 | fill=surface-hover
          - icon/plus 14px color=text-muted
          - TEXT "label" | 41x16 | w=hug h=hug | color=text | "Status" | font=Inter Medium 13
        - COMPONENT "State=Open" | 91x36 | row gap=6 pad=0 14 0 12 justify=MIN align=CENTER | at 320,16 | radius=999 | fill=surface-hover | stroke=accent 2 inside
          - icon/plus 14px color=text-muted
          - TEXT "label" | 41x16 | w=hug h=hug | color=text | "Status" | font=Inter Medium 13
        - COMPONENT "State=Active" | 120x36 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | at 472,16 | radius=999 | fill=accent-soft
          - TEXT "label" | 41x16 | w=hug h=hug | color=accent | "Status" | font=Inter Medium 13
          - TEXT "value" | 33x16 | w=hug h=hug | color=accent | "Done" | font=Inter Semi Bold 13
          - icon/x 14px color=accent
  - FRAME "Bulk action bar" | 1346x233 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Bulk action bar" | 123x21 | w=hug h=hug | color=text | "Bulk action bar" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1298x144 | w=fixed h=fixed
      - COMPONENT_SET "Bulk action bar" | 1128x116 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Floating" | 516x56 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 16,16 | radius=999 | fill=text | shadow=soft/6
          - FRAME "clear" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=bg
          - FRAME "count" | 87x40 | row gap=0 pad=0 16 0 0 justify=MIN align=CENTER | w=hug h=fixed
            - TEXT "count" | 71x17 | w=hug h=hug | color=bg | "3 selected" | font=Inter Semi Bold 14
          - FRAME "Label" | 82x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/tag 16px color=bg
            - TEXT "Label" | 34x16 | w=hug h=hug | color=bg | "Label" | font=Inter Medium 13
          - FRAME "Share" | 84x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/share-2 16px color=bg
            - TEXT "Share" | 36x16 | w=hug h=hug | color=bg | "Share" | font=Inter Medium 13
          - FRAME "Export" | 90x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/download 16px color=bg
            - TEXT "Export" | 42x16 | w=hug h=hug | color=bg | "Export" | font=Inter Medium 13
          - FRAME "delete" | 97x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=danger
            - icon/trash-2 16px color=on-danger
            - TEXT "Delete" | 41x16 | w=hug h=hug | color=on-danger | "Delete" | font=Inter Semi Bold 13
        - COMPONENT "Style=Inline" | 516x56 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 564,16 | radius=999 | fill=accent-soft
          - FRAME "clear" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=accent
          - FRAME "count" | 87x40 | row gap=0 pad=0 16 0 0 justify=MIN align=CENTER | w=hug h=fixed
            - TEXT "count" | 71x17 | w=hug h=hug | color=accent | "3 selected" | font=Inter Semi Bold 14
          - FRAME "Label" | 82x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/tag 16px color=accent
            - TEXT "Label" | 34x16 | w=hug h=hug | color=accent | "Label" | font=Inter Medium 13
          - FRAME "Share" | 84x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/share-2 16px color=accent
            - TEXT "Share" | 36x16 | w=hug h=hug | color=accent | "Share" | font=Inter Medium 13
          - FRAME "Export" | 90x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/download 16px color=accent
            - TEXT "Export" | 42x16 | w=hug h=hug | color=accent | "Export" | font=Inter Medium 13
          - FRAME "delete" | 97x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=danger
            - icon/trash-2 16px color=on-danger
            - TEXT "Delete" | 41x16 | w=hug h=hug | color=on-danger | "Delete" | font=Inter Semi Bold 13
  - FRAME "Examples" | 1346x785 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "table" | 880x444 | column gap=12 pad=20 20 20 20 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
      - FRAME "filters" | 840x36 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
        - FRAME "search" | 240x36 | row gap=10 pad=0 14 0 14 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=row
          - icon/search 16px color=text-muted
          - TEXT "Search tasks" | 80x16 | w=hug h=hug | color=text-muted | "Search tasks" | font=Inter Regular 13
        - FRAME "filter" | 158x36 | row gap=6 pad=0 8 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
          - TEXT "label" | 41x16 | w=hug h=hug | color=accent | "Status" | font=Inter Medium 13
          - TEXT "value" | 71x16 | w=hug h=hug | color=accent | "In progress" | font=Inter Semi Bold 13
          - icon/x 14px color=accent
        - FRAME "filter" | 104x36 | row gap=6 pad=0 14 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised | shadow=soft/2
          - icon/plus 14px color=text-muted
          - TEXT "label" | 58x16 | w=hug h=hug | color=text | "Assignee" | font=Inter Medium 13
        - FRAME "filter" | 80x36 | row gap=6 pad=0 14 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=surface-raised | shadow=soft/2
          - icon/plus 14px color=text-muted
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | font=Inter Medium 13
        - <Button {"Right icon": false, "Left icon": false, "Label": "Clear all", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 75x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
      - FRAME "rows" | 840x288 | column gap=2 justify=MIN align=MIN | w=hug h=hug
        - FRAME "row" | 840x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=16 16 6 6 | fill=accent-soft
          - <Checkbox {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Checkbox label", "Size": "MD", "Checked": "On", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - TEXT "Design the login screen" | 627x17 | w=fill h=hug | color=text | "Design the login screen" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "In progress", "Style": "Soft", "Tone": "Info"}> 85x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=info-soft
          - <Avatar color {"Initials": "AK", "Color": "Blue"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-blue-bg
        - FRAME "row" | 840x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=6 | fill=row
          - <Checkbox {"Show label": false, "Description": "Short description of what this changes.", "Show description": false, "Label": "Checkbox label", "Size": "MD", "Checked": "Off", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - TEXT "Write release notes" | 627x17 | w=fill h=hug | color=text | "Write release notes" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "In progress", "Style": "Soft", "Tone": "Info"}> 85x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=info-soft
          - <Avatar color {"Initials": "ON", "Color": "Violet"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-violet-bg
        - FRAME "row" | 840x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=6 | fill=accent-soft
          - <Checkbox {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Checkbox label", "Size": "MD", "Checked": "On", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - TEXT "Fix upload progress" | 627x17 | w=fill h=hug | color=text | "Fix upload progress" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "In progress", "Style": "Soft", "Tone": "Info"}> 85x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=info-soft
          - <Avatar color {"Initials": "PW", "Color": "Green"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-green-bg
        - FRAME "row" | 840x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=6 | fill=accent-soft
          - <Checkbox {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Checkbox label", "Size": "MD", "Checked": "On", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - TEXT "Review colour tokens" | 627x17 | w=fill h=hug | color=text | "Review colour tokens" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "In progress", "Style": "Soft", "Tone": "Info"}> 85x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=info-soft
          - <Avatar color {"Initials": "KZ", "Color": "Pink"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-pink-bg
        - FRAME "row" | 840x56 | row gap=12 pad=0 16 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius(tl tr br bl)=6 6 16 16 | fill=row
          - <Checkbox {"Show label": false, "Description": "Short description of what this changes.", "Show description": false, "Label": "Checkbox label", "Size": "MD", "Checked": "Off", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - TEXT "Plan the next sprint" | 627x17 | w=fill h=hug | color=text | "Plan the next sprint" | font=Inter Medium 14
          - <Badge {"Dot": false, "Label": "In progress", "Style": "Soft", "Tone": "Info"}> 85x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=info-soft
          - <Avatar color {"Initials": "AK", "Color": "Blue"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-blue-bg
      - FRAME "bulk" | 840x56 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
        - FRAME "bulk bar" | 516x56 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=text | shadow=soft/6
          - FRAME "clear" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - icon/x 16px color=bg
          - FRAME "count" | 87x40 | row gap=0 pad=0 16 0 0 justify=MIN align=CENTER | w=hug h=fixed
            - TEXT "count" | 71x17 | w=hug h=hug | color=bg | "3 selected" | font=Inter Semi Bold 14
          - FRAME "Label" | 82x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/tag 16px color=bg
            - TEXT "Label" | 34x16 | w=hug h=hug | color=bg | "Label" | font=Inter Medium 13
          - FRAME "Share" | 84x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/share-2 16px color=bg
            - TEXT "Share" | 36x16 | w=hug h=hug | color=bg | "Share" | font=Inter Medium 13
          - FRAME "Export" | 90x40 | row gap=8 pad=0 12 0 12 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - icon/download 16px color=bg
            - TEXT "Export" | 42x16 | w=hug h=hug | color=bg | "Export" | font=Inter Medium 13
          - FRAME "delete" | 97x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=danger
            - icon/trash-2 16px color=on-danger
            - TEXT "Delete" | 41x16 | w=hug h=hug | color=on-danger | "Delete" | font=Inter Semi Bold 13
    - FRAME "filter menu" | 280x232 | column gap=4 pad=12 12 12 12 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
      - TEXT "Status" | 41x16 | w=hug h=hug | color=text-muted | "Status" | font=Inter Semi Bold 13
      - FRAME "option" | 256x44 | row gap=12 pad=0 14 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - <Checkbox {"Show label": false, "Description": "Short description of what this changes.", "Show description": false, "Label": "Checkbox label", "Size": "MD", "Checked": "Off", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - TEXT "Backlog" | 172x17 | w=fill h=hug | color=text | "Backlog" | font=Inter Medium 14
        - TEXT "12" | 14x15 | w=hug h=hug | color=text-muted | "12" | font=Inter Medium 12
      - FRAME "option" | 256x44 | row gap=12 pad=0 14 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-hover
        - <Checkbox {"Show description": false, "Show label": false, "Description": "Short description of what this changes.", "Label": "Checkbox label", "Size": "MD", "Checked": "On", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - TEXT "In progress" | 178x17 | w=fill h=hug | color=text | "In progress" | font=Inter Medium 14
        - TEXT "5" | 8x15 | w=hug h=hug | color=text-muted | "5" | font=Inter Medium 12
      - FRAME "option" | 256x44 | row gap=12 pad=0 14 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - <Checkbox {"Show label": false, "Description": "Short description of what this changes.", "Show description": false, "Label": "Checkbox label", "Size": "MD", "Checked": "Off", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - TEXT "In review" | 178x17 | w=fill h=hug | color=text | "In review" | font=Inter Medium 14
        - TEXT "3" | 8x15 | w=hug h=hug | color=text-muted | "3" | font=Inter Medium 12
      - FRAME "option" | 256x44 | row gap=12 pad=0 14 0 12 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - <Checkbox {"Show label": false, "Description": "Short description of what this changes.", "Show description": false, "Label": "Checkbox label", "Size": "MD", "Checked": "Off", "State": "Default"}> 20x20 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
        - TEXT "Done" | 171x17 | w=fill h=hug | color=text | "Done" | font=Inter Medium 14
        - TEXT "28" | 15x15 | w=hug h=hug | color=text-muted | "28" | font=Inter Medium 12
