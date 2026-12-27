# 10 Select

## Component API

### Select
```json
{"name":"Select","type":"COMPONENT_SET","properties":{"Label#7:1181":{"type":"TEXT","defaultValue":"Label"},"Show label#7:1200":{"type":"BOOLEAN","defaultValue":true},"Show helper#7:1219":{"type":"BOOLEAN","defaultValue":true},"Size":{"type":"VARIANT","defaultValue":"SM","variantOptions":["SM","MD","LG"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Open","Filled","Error","Disabled"]}}}
```

### Select menu
```json
{"name":"Select menu","type":"COMPONENT_SET","properties":{"Type":{"type":"VARIANT","defaultValue":"Simple","variantOptions":["Simple","Grouped","Search","Multiple"]}}}
```

### Option
```json
{"name":"Option","type":"COMPONENT_SET","properties":{"Label#7:1176":{"type":"TEXT","defaultValue":"Option"},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Selected","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Select / Light" | 2146x1748 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Select" | 98x39 | w=hug h=hug | color=text | "Select" | font=Inter Semi Bold 32
  - TEXT "Trigger, option and menu. The menu comes in four types." | 378x17 | w=hug h=hug | color=text-muted | "Trigger, option and menu. The menu comes in four types." | font=Inter Regular 14
  - FRAME "Trigger" | 2050x479 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Trigger" | 60x21 | w=hug h=hug | color=text | "Trigger" | font=Inter Semi Bold 17
    - FRAME "matrix" | 2002x390 | w=fixed h=fixed
      - COMPONENT_SET "Select" | 1832x362 | at 170,28 | radius=5 | clip
        - COMPONENT "Size=SM, State=Default" | 280x76 | column gap=6 justify=MIN align=MIN | at 16,16
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x32 | row gap=6 pad=0 12 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
            - TEXT "value" | 232x18 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/sm/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=SM, State=Hover" | 280x76 | column gap=6 justify=MIN align=MIN | at 316,16
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x32 | row gap=6 pad=0 12 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=text-muted 1 inside
            - TEXT "value" | 232x18 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/sm/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=SM, State=Open" | 280x76 | column gap=6 justify=MIN align=MIN | at 616,16
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x32 | row gap=6 pad=0 12 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=accent 2 inside
            - TEXT "value" | 230x18 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/sm/regular
            - icon/chevron-up 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=SM, State=Filled" | 280x76 | column gap=6 justify=MIN align=MIN | at 916,16
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x32 | row gap=6 pad=0 12 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
            - TEXT "value" | 232x18 | w=fill h=hug | color=text | "Lurt" | text=body/sm/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=SM, State=Error" | 280x76 | column gap=6 justify=MIN align=MIN | at 1216,16
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x32 | row gap=6 pad=0 12 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
            - TEXT "value" | 230x18 | w=fill h=hug | color=text | "Wrong value" | text=body/sm/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 118x16 | w=hug h=hug | color=danger | "This field is required." | text=body/xs/regular
        - COMPONENT "Size=SM, State=Disabled" | 280x76 | column gap=6 justify=MIN align=MIN | at 1516,16
          - TEXT "label" | 34x16 | w=hug h=hug | color=disabled-text | "Label" | text=label/sm
          - FRAME "control" | 280x32 | row gap=6 pad=0 12 0 12 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=disabled-bg | stroke=line 1 inside
            - TEXT "value" | 232x18 | w=fill h=hug | color=disabled-text | "Choose an option" | text=body/sm/regular
            - icon/chevron-down 16px color=disabled-text
          - TEXT "helper" | 63x16 | w=hug h=hug | color=disabled-text | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=MD, State=Default" | 280x84 | column gap=6 justify=MIN align=MIN | at 16,126
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
            - TEXT "value" | 222x20 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/md/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=MD, State=Hover" | 280x84 | column gap=6 justify=MIN align=MIN | at 316,126
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=text-muted 1 inside
            - TEXT "value" | 222x20 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/md/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=MD, State=Open" | 280x84 | column gap=6 justify=MIN align=MIN | at 616,126
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=accent 2 inside
            - TEXT "value" | 220x20 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/md/regular
            - icon/chevron-up 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=MD, State=Filled" | 280x84 | column gap=6 justify=MIN align=MIN | at 916,126
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
            - TEXT "value" | 222x20 | w=fill h=hug | color=text | "Lurt" | text=body/md/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=MD, State=Error" | 280x84 | column gap=6 justify=MIN align=MIN | at 1216,126
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
            - TEXT "value" | 220x20 | w=fill h=hug | color=text | "Wrong value" | text=body/md/regular
            - icon/chevron-down 16px color=text-muted
          - TEXT "helper" | 118x16 | w=hug h=hug | color=danger | "This field is required." | text=body/xs/regular
        - COMPONENT "Size=MD, State=Disabled" | 280x84 | column gap=6 justify=MIN align=MIN | at 1516,126
          - TEXT "label" | 34x16 | w=hug h=hug | color=disabled-text | "Label" | text=label/sm
          - FRAME "control" | 280x40 | row gap=8 pad=0 16 0 16 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=disabled-bg | stroke=line 1 inside
            - TEXT "value" | 222x20 | w=fill h=hug | color=disabled-text | "Choose an option" | text=body/md/regular
            - icon/chevron-down 16px color=disabled-text
          - TEXT "helper" | 63x16 | w=hug h=hug | color=disabled-text | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=LG, State=Default" | 280x92 | column gap=6 justify=MIN align=MIN | at 16,236
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x48 | row gap=8 pad=0 20 0 20 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
            - TEXT "value" | 210x24 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/lg/regular
            - icon/chevron-down 20px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=LG, State=Hover" | 280x92 | column gap=6 justify=MIN align=MIN | at 316,236
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x48 | row gap=8 pad=0 20 0 20 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=text-muted 1 inside
            - TEXT "value" | 210x24 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/lg/regular
            - icon/chevron-down 20px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=LG, State=Open" | 280x92 | column gap=6 justify=MIN align=MIN | at 616,236
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x48 | row gap=8 pad=0 20 0 20 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=accent 2 inside
            - TEXT "value" | 208x24 | w=fill h=hug | color=text-muted | "Choose an option" | text=body/lg/regular
            - icon/chevron-up 20px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=LG, State=Filled" | 280x92 | column gap=6 justify=MIN align=MIN | at 916,236
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x48 | row gap=8 pad=0 20 0 20 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
            - TEXT "value" | 210x24 | w=fill h=hug | color=text | "Lurt" | text=body/lg/regular
            - icon/chevron-down 20px color=text-muted
          - TEXT "helper" | 63x16 | w=hug h=hug | color=text-muted | "Helper text" | text=body/xs/regular
        - COMPONENT "Size=LG, State=Error" | 280x92 | column gap=6 justify=MIN align=MIN | at 1216,236
          - TEXT "label" | 34x16 | w=hug h=hug | color=text | "Label" | text=label/sm
          - FRAME "control" | 280x48 | row gap=8 pad=0 20 0 20 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
            - TEXT "value" | 208x24 | w=fill h=hug | color=text | "Wrong value" | text=body/lg/regular
            - icon/chevron-down 20px color=text-muted
          - TEXT "helper" | 118x16 | w=hug h=hug | color=danger | "This field is required." | text=body/xs/regular
        - COMPONENT "Size=LG, State=Disabled" | 280x92 | column gap=6 justify=MIN align=MIN | at 1516,236
          - TEXT "label" | 34x16 | w=hug h=hug | color=disabled-text | "Label" | text=label/sm
          - FRAME "control" | 280x48 | row gap=8 pad=0 20 0 20 justify=MIN align=CENTER | w=fill h=fixed | radius=999 | fill=disabled-bg | stroke=line 1 inside
            - TEXT "value" | 210x24 | w=fill h=hug | color=disabled-text | "Choose an option" | text=body/lg/regular
            - icon/chevron-down 20px color=disabled-text
          - TEXT "helper" | 63x16 | w=hug h=hug | color=disabled-text | "Helper text" | text=body/xs/regular
  - FRAME "Menu" | 2050x489 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Menu" | 47x21 | w=hug h=hug | color=text | "Menu" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1290x400 | w=fixed h=fixed
      - COMPONENT_SET "Select menu" | 1120x340 | at 170,28 | radius=5
        - COMPONENT "Type=Simple" | 240x188 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 16,16 | radius=28 | fill=surface-raised | shadow=elevation/4 | clip
          - <Option {"Label": "Newest first", "State": "Selected"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
          - <Option {"Label": "Oldest first", "State": "Hover"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-hover
          - <Option {"Label": "Alphabetical", "State": "Default"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Option {"Label": "Archived", "State": "Disabled"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - COMPONENT "Type=Grouped" | 240x260 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 288,16 | radius=28 | fill=surface-raised | shadow=elevation/4 | clip
          - FRAME "group label" | 224x32 | row gap=0 pad=12 16 6 16 justify=MIN align=MIN | w=fixed h=fixed
            - TEXT "FRUIT" | 32x13 | w=hug h=hug | color=text-muted | "FRUIT" | font=Inter Semi Bold 11
          - <Option {"Label": "Apple", "State": "Default"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Option {"Label": "Pear", "State": "Selected"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=accent-soft
          - FRAME "group label" | 224x32 | row gap=0 pad=12 16 6 16 justify=MIN align=MIN | w=fixed h=fixed
            - TEXT "VEGETABLES" | 72x13 | w=hug h=hug | color=text-muted | "VEGETABLES" | font=Inter Semi Bold 11
          - <Option {"Label": "Carrot", "State": "Default"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Option {"Label": "Potato", "State": "Default"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - COMPONENT "Type=Search" | 240x188 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 560,16 | radius=28 | fill=surface-raised | shadow=elevation/4 | clip
          - FRAME "search" | 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-inset
            - icon/search 16px color=text-muted
            - TEXT "Search…" | 58x17 | w=hug h=hug | color=text-muted | "Search…" | font=Inter Regular 14
          - <Option {"Label": "Berlin", "State": "Hover"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-hover
          - <Option {"Label": "Lisbon", "State": "Default"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
          - <Option {"Label": "Warsaw", "State": "Default"}> 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed | radius=999
        - COMPONENT "Type=Multiple" | 240x188 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | at 832,16 | radius=28 | fill=surface-raised | shadow=elevation/4 | clip
          - FRAME "row" | 224x40 | row gap=0 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed
            - <Checkbox {"Show label": true, "Description": "Short description of what this changes.", "Show description": false, "Label": "Design", "Size": "SM", "Checked": "On", "State": "Default"}> 73x17 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "row" | 224x40 | row gap=0 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed
            - <Checkbox {"Show label": true, "Description": "Short description of what this changes.", "Show description": false, "Label": "Frontend", "Size": "SM", "Checked": "On", "State": "Default"}> 87x17 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "row" | 224x40 | row gap=0 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed
            - <Checkbox {"Show description": false, "Show label": true, "Description": "Short description of what this changes.", "Label": "Backend", "Size": "SM", "Checked": "Off", "State": "Default"}> 84x17 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "row" | 224x40 | row gap=0 pad=0 14 0 16 justify=MIN align=CENTER | w=fixed h=fixed
            - <Checkbox {"Show description": false, "Show label": true, "Description": "Short description of what this changes.", "Label": "Mobile", "Size": "SM", "Checked": "Off", "State": "Default"}> 71x17 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
  - FRAME "Examples" | 2050x347 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "example" | 2002x258 | row gap=24 justify=MIN align=MIN wrap | w=fill h=hug
      - FRAME "dropdown" | 280x258 | column gap=8 justify=MIN align=MIN | w=hug h=hug
        - <Select {"Show helper": false, "Show label": true, "Label": "Sort by", "Size": "MD", "State": "Open"}> 280x62 | column gap=6 justify=MIN align=MIN | w=fixed h=hug
        - <Select menu {"Type": "Simple"}> 240x188 | column gap=4 pad=8 8 8 8 justify=MIN align=MIN | w=hug h=hug | radius=28 | fill=surface-raised | shadow=elevation/4 | clip
  - FRAME "Option" | 2050x161 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Option" | 56x21 | w=hug h=hug | color=text | "Option" | font=Inter Semi Bold 17
    - COMPONENT_SET "Option" | 1024x72 | w=fixed h=fixed | radius=5 | clip
      - COMPONENT "State=Default" | 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | at 16,16 | radius=999
        - TEXT "label" | 194x17 | w=fill h=hug | color=text | "Option" | font=Inter Regular 14
      - COMPONENT "State=Hover" | 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | at 264,16 | radius=999 | fill=surface-hover
        - TEXT "label" | 194x17 | w=fill h=hug | color=text | "Option" | font=Inter Regular 14
      - COMPONENT "State=Selected" | 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | at 512,16 | radius=999 | fill=accent-soft
        - TEXT "label" | 170x17 | w=fill h=hug | color=accent | "Option" | font=Inter Medium 14
        - icon/check 16px color=accent
      - COMPONENT "State=Disabled" | 224x40 | row gap=8 pad=0 14 0 16 justify=MIN align=CENTER | at 760,16 | radius=999
        - TEXT "label" | 194x17 | w=fill h=hug | color=disabled-text | "Option" | font=Inter Regular 14
