# 45 File upload

## Component API

### Dropzone
```json
{"name":"Dropzone","type":"COMPONENT_SET","properties":{"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Drag over","Error","Disabled"]}}}
```

### File row
```json
{"name":"File row","type":"COMPONENT_SET","properties":{"Status":{"type":"VARIANT","defaultValue":"Uploading","variantOptions":["Uploading","Done","Failed"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "File upload / Light" | 1914x1442 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "File upload" | 169x39 | w=hug h=hug | color=text | "File upload" | font=Inter Semi Bold 32
  - TEXT "Drop files or browse. Each file shows its own progress." | 361x17 | w=hug h=hug | color=text-muted | "Drop files or browse. Each file shows its own progress." | font=Inter Regular 14
  - FRAME "Dropzone" | 1818x368 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Dropzone" | 80x21 | w=hug h=hug | color=text | "Dropzone" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1770x279 | w=fixed h=fixed
      - COMPONENT_SET "Dropzone" | 1600x251 | at 170,28 | radius=5 | clip
        - COMPONENT "State=Default" | 360x191 | column gap=8 pad=24 24 24 24 justify=MIN align=CENTER | at 16,16 | radius=24 | fill=surface-raised | stroke=line-input 1 inside
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/upload 22px color=text-muted
          - TEXT "Drop files here" | 106x18 | w=hug h=hug | color=text | "Drop files here" | font=Inter Semi Bold 15
          - TEXT "PNG, PDF or MP4, up to 25 MB" | 176x15 | w=hug h=hug | color=text-muted | "PNG, PDF or MP4, up to 25 MB" | font=Inter Regular 12
          - FRAME "action" | 100x36 | row gap=0 pad=4 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Browse files", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 100x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
        - COMPONENT "State=Drag over" | 360x149 | column gap=8 pad=24 24 24 24 justify=MIN align=CENTER | at 408,37 | radius=24 | fill=accent-soft | stroke=accent 2 inside
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - icon/upload 22px color=on-accent
          - TEXT "Drop to upload" | 107x18 | w=hug h=hug | color=text | "Drop to upload" | font=Inter Semi Bold 15
          - TEXT "PNG, PDF or MP4, up to 25 MB" | 176x15 | w=hug h=hug | color=text-muted | "PNG, PDF or MP4, up to 25 MB" | font=Inter Regular 12
        - COMPONENT "State=Error" | 360x191 | column gap=8 pad=24 24 24 24 justify=MIN align=CENTER | at 800,16 | radius=24 | fill=danger-field | stroke=danger 1 inside
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/upload 22px color=danger
          - TEXT "This file is too large" | 141x18 | w=hug h=hug | color=danger | "This file is too large" | font=Inter Semi Bold 15
          - TEXT "PNG, PDF or MP4, up to 25 MB" | 176x15 | w=hug h=hug | color=text-muted | "PNG, PDF or MP4, up to 25 MB" | font=Inter Regular 12
          - FRAME "action" | 100x36 | row gap=0 pad=4 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Browse files", "Variant": "Secondary", "Size": "SM", "State": "Default"}> 100x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
        - COMPONENT "State=Disabled" | 360x191 | column gap=8 pad=24 24 24 24 justify=MIN align=CENTER | at 1192,16 | radius=24 | fill=disabled-bg | stroke=disabled-text 1 inside
          - FRAME "icon circle" | 48x48 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/upload 22px color=disabled-text
          - TEXT "Drop files here" | 106x18 | w=hug h=hug | color=disabled-text | "Drop files here" | font=Inter Semi Bold 15
          - TEXT "PNG, PDF or MP4, up to 25 MB" | 176x15 | w=hug h=hug | color=disabled-text | "PNG, PDF or MP4, up to 25 MB" | font=Inter Regular 12
          - FRAME "action" | 100x36 | row gap=0 pad=4 0 0 0 justify=MIN align=CENTER | w=hug h=hug
            - <Button {"Left icon": false, "Right icon": false, "Label": "Browse files", "Variant": "Secondary", "Size": "SM", "State": "Disabled"}> 100x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=disabled-bg
  - FRAME "File row" | 1818x246 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "File row" | 64x21 | w=hug h=hug | color=text | "File row" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1378x157 | w=fixed h=fixed
      - COMPONENT_SET "File row" | 1208x129 | at 170,28 | radius=5 | clip
        - COMPONENT "Status=Uploading" | 360x69 | row gap=12 pad=12 8 12 12 justify=MIN align=CENTER | at 16,16 | radius=20 | fill=row
          - FRAME "icon" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/video 18px color=accent
          - FRAME "info" | 244x45 | column gap=4 justify=MIN align=MIN | w=fill h=hug
            - TEXT "name" | 109x16 | w=hug h=hug | color=text | "brand-video.mp4" | font=Inter Medium 13
            - TEXT "meta" | 123x15 | w=hug h=hug | color=text-muted | "64% · 12 MB of 19 MB" | font=Inter Regular 12
            - FRAME "bar" | 232x6 | w=fixed h=fixed | radius=999 | fill=neutral-soft | clip
              - FRAME "fill" | 148x6 | at 0,0 | radius=999 | fill=accent
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - COMPONENT "Status=Done" | 360x64 | row gap=12 pad=12 8 12 12 justify=MIN align=CENTER | at 408,18 | radius=20 | fill=row
          - FRAME "icon" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/video 18px color=accent
          - FRAME "info" | 214x35 | column gap=4 justify=MIN align=MIN | w=fill h=hug
            - TEXT "name" | 109x16 | w=hug h=hug | color=text | "brand-video.mp4" | font=Inter Medium 13
            - TEXT "meta" | 35x15 | w=hug h=hug | color=text-muted | "19 MB" | font=Inter Regular 12
          - icon/circle-check 18px color=success
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
        - COMPONENT "Status=Failed" | 360x64 | row gap=12 pad=12 8 12 12 justify=MIN align=CENTER | at 800,18 | radius=20 | fill=alert-danger
          - FRAME "icon" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
            - icon/video 18px color=danger
          - FRAME "info" | 244x35 | column gap=4 justify=MIN align=MIN | w=fill h=hug
            - TEXT "name" | 109x16 | w=hug h=hug | color=text | "brand-video.mp4" | font=Inter Medium 13
            - TEXT "meta" | 138x15 | w=hug h=hug | color=danger | "Upload failed. Try again." | font=Inter Regular 12
          - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
  - FRAME "Examples" | 1818x580 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "uploads" | 760x491 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "attachments" | 408x491 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Attachments" | 100x19 | w=hug h=hug | color=text | "Attachments" | font=Inter Semi Bold 16
        - <Dropzone {"State": "Default"}> 360x191 | column gap=8 pad=24 24 24 24 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | stroke=line-input 1 inside
        - FRAME "files" | 360x209 | column gap=6 justify=MIN align=MIN | w=hug h=hug
          - FRAME "file" | 360x64 | row gap=12 pad=12 8 12 12 justify=MIN align=CENTER | w=fixed h=hug | radius(tl tr br bl)=20 20 8 8 | fill=row
            - FRAME "icon" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
              - icon/image 18px color=accent
            - FRAME "info" | 214x35 | column gap=4 justify=MIN align=MIN | w=fill h=hug
              - TEXT "name" | 62x16 | w=hug h=hug | color=text | "cover.png" | font=Inter Medium 13
              - TEXT "meta" | 41x15 | w=hug h=hug | color=text-muted | "2.4 MB" | font=Inter Regular 12
            - icon/circle-check 18px color=success
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - FRAME "file" | 360x69 | row gap=12 pad=12 8 12 12 justify=MIN align=CENTER | w=fixed h=hug | radius=8 | fill=row
            - FRAME "icon" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
              - icon/video 18px color=accent
            - FRAME "info" | 244x45 | column gap=4 justify=MIN align=MIN | w=fill h=hug
              - TEXT "name" | 109x16 | w=hug h=hug | color=text | "brand-video.mp4" | font=Inter Medium 13
              - TEXT "meta" | 123x15 | w=hug h=hug | color=text-muted | "64% · 12 MB of 19 MB" | font=Inter Regular 12
              - FRAME "bar" | 232x6 | w=fixed h=fixed | radius=999 | fill=neutral-soft | clip
                - FRAME "fill" | 148x6 | at 0,0 | radius=999 | fill=accent
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
          - FRAME "file" | 360x64 | row gap=12 pad=12 8 12 12 justify=MIN align=CENTER | w=fixed h=hug | radius(tl tr br bl)=8 8 20 20 | fill=alert-danger
            - FRAME "icon" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface-raised
              - icon/file-text 18px color=danger
            - FRAME "info" | 244x35 | column gap=4 justify=MIN align=MIN | w=fill h=hug
              - TEXT "name" | 77x16 | w=hug h=hug | color=text | "contract.pdf" | font=Inter Medium 13
              - TEXT "meta" | 138x15 | w=hug h=hug | color=danger | "Upload failed. Try again." | font=Inter Regular 12
            - <Icon button {"Variant": "Ghost", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
      - FRAME "avatar" | 320x159 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Profile photo" | 100x19 | w=hug h=hug | color=text | "Profile photo" | font=Inter Semi Bold 16
        - FRAME "photo" | 227x80 | row gap=16 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "placeholder" | 80x80 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=row
            - icon/user 32px color=text-muted
          - FRAME "actions" | 131x55 | column gap=8 justify=MIN align=MIN | w=hug h=hug
            - <Button {"Left icon": true, "Right icon": false, "Label": "Upload photo", "Variant": "Primary", "Size": "SM", "State": "Default"}> 130x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent
            - TEXT "Square, at least 256 px" | 131x15 | w=hug h=hug | color=text-muted | "Square, at least 256 px" | font=Inter Regular 12
