# 33 Progress

## Component API

### Progress bar
```json
{"name":"Progress bar","type":"COMPONENT_SET","properties":{"Tone":{"type":"VARIANT","defaultValue":"Accent","variantOptions":["Accent","Success","Warning","Danger"]},"Value":{"type":"VARIANT","defaultValue":"0","variantOptions":["0","25","50","75","100"]}}}
```

### Progress circle
```json
{"name":"Progress circle","type":"COMPONENT_SET","properties":{"Value":{"type":"VARIANT","defaultValue":"0","variantOptions":["0","25","50","75","100"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Progress / Light" | 1506x1114 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Progress" | 139x39 | w=hug h=hug | color=text | "Progress" | font=Inter Semi Bold 32
  - TEXT "Bar and circle for work with a known length." | 290x17 | w=hug h=hug | color=text-muted | "Bar and circle for work with a known length." | font=Inter Regular 14
  - FRAME "Progress bar" | 1410x293 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Progress bar" | 105x21 | w=hug h=hug | color=text | "Progress bar" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1362x204 | w=fixed h=fixed
      - COMPONENT_SET "Progress bar" | 1192x176 | at 170,28 | radius=5 | clip
        - COMPONENT "Tone=Accent, Value=0" | 200x8 | at 16,16 | radius=999 | fill=neutral-soft | clip
        - COMPONENT "Tone=Accent, Value=25" | 200x8 | at 248,16 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 50x8 | at 0,0 | radius=999 | fill=accent
        - COMPONENT "Tone=Accent, Value=50" | 200x8 | at 480,16 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 100x8 | at 0,0 | radius=999 | fill=accent
        - COMPONENT "Tone=Accent, Value=75" | 200x8 | at 712,16 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 150x8 | at 0,0 | radius=999 | fill=accent
        - COMPONENT "Tone=Accent, Value=100" | 200x8 | at 944,16 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 200x8 | at 0,0 | radius=999 | fill=accent
        - COMPONENT "Tone=Success, Value=0" | 200x8 | at 16,52 | radius=999 | fill=neutral-soft | clip
        - COMPONENT "Tone=Success, Value=25" | 200x8 | at 248,52 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 50x8 | at 0,0 | radius=999 | fill=success/500
        - COMPONENT "Tone=Success, Value=50" | 200x8 | at 480,52 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 100x8 | at 0,0 | radius=999 | fill=success/500
        - COMPONENT "Tone=Success, Value=75" | 200x8 | at 712,52 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 150x8 | at 0,0 | radius=999 | fill=success/500
        - COMPONENT "Tone=Success, Value=100" | 200x8 | at 944,52 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 200x8 | at 0,0 | radius=999 | fill=success/500
        - COMPONENT "Tone=Warning, Value=0" | 200x8 | at 16,88 | radius=999 | fill=neutral-soft | clip
        - COMPONENT "Tone=Warning, Value=25" | 200x8 | at 248,88 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 50x8 | at 0,0 | radius=999 | fill=warning/500
        - COMPONENT "Tone=Warning, Value=50" | 200x8 | at 480,88 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 100x8 | at 0,0 | radius=999 | fill=warning/500
        - COMPONENT "Tone=Warning, Value=75" | 200x8 | at 712,88 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 150x8 | at 0,0 | radius=999 | fill=warning/500
        - COMPONENT "Tone=Warning, Value=100" | 200x8 | at 944,88 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 200x8 | at 0,0 | radius=999 | fill=warning/500
        - COMPONENT "Tone=Danger, Value=0" | 200x8 | at 16,124 | radius=999 | fill=neutral-soft | clip
        - COMPONENT "Tone=Danger, Value=25" | 200x8 | at 248,124 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 50x8 | at 0,0 | radius=999 | fill=danger/500
        - COMPONENT "Tone=Danger, Value=50" | 200x8 | at 480,124 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 100x8 | at 0,0 | radius=999 | fill=danger/500
        - COMPONENT "Tone=Danger, Value=75" | 200x8 | at 712,124 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 150x8 | at 0,0 | radius=999 | fill=danger/500
        - COMPONENT "Tone=Danger, Value=100" | 200x8 | at 944,124 | radius=999 | fill=neutral-soft | clip
          - FRAME "fill" | 200x8 | at 0,0 | radius=999 | fill=danger/500
  - FRAME "Progress circle" | 1410x241 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Progress circle" | 123x21 | w=hug h=hug | color=text | "Progress circle" | font=Inter Semi Bold 17
    - FRAME "matrix" | 752x152 | w=fixed h=fixed
      - COMPONENT_SET "Progress circle" | 582x124 | at 170,28 | radius=5 | clip
        - COMPONENT "Value=0" | 64x64 | at 16,16
          - ELLIPSE "track" | 64x64 | at 0,0 | fill=neutral-soft
          - FRAME "center" | 64x64 | row gap=0 justify=CENTER align=CENTER | at 0,0 | clip
            - TEXT "percent" | 20x16 | w=hug h=hug | color=text | "0%" | font=Inter Semi Bold 13
        - COMPONENT "Value=25" | 64x64 | at 126,16
          - ELLIPSE "track" | 64x64 | at 0,0 | fill=neutral-soft
          - VECTOR "value" | 29x29 | at 32,3 | stroke=accent 6 center
          - FRAME "center" | 64x64 | row gap=0 justify=CENTER align=CENTER | at 0,0 | clip
            - TEXT "percent" | 28x16 | w=hug h=hug | color=text | "25%" | font=Inter Semi Bold 13
        - COMPONENT "Value=50" | 64x64 | at 236,16
          - ELLIPSE "track" | 64x64 | at 0,0 | fill=neutral-soft
          - VECTOR "value" | 29x58 | at 32,3 | stroke=accent 6 center
          - FRAME "center" | 64x64 | row gap=0 justify=CENTER align=CENTER | at 0,0 | clip
            - TEXT "percent" | 28x16 | w=hug h=hug | color=text | "50%" | font=Inter Semi Bold 13
        - COMPONENT "Value=75" | 64x64 | at 346,16
          - ELLIPSE "track" | 64x64 | at 0,0 | fill=neutral-soft
          - VECTOR "value" | 58x58 | at 3,3 | stroke=accent 6 center
          - FRAME "center" | 64x64 | row gap=0 justify=CENTER align=CENTER | at 0,0 | clip
            - TEXT "percent" | 27x16 | w=hug h=hug | color=text | "75%" | font=Inter Semi Bold 13
        - COMPONENT "Value=100" | 64x64 | at 456,16
          - ELLIPSE "track" | 64x64 | at 0,0 | fill=neutral-soft
          - VECTOR "value" | 58x58 | at 3,3 | stroke=accent 6 center
          - FRAME "center" | 64x64 | row gap=0 justify=CENTER align=CENTER | at 0,0 | clip
            - TEXT "percent" | 35x16 | w=hug h=hug | color=text | "100%" | font=Inter Semi Bold 13
  - FRAME "Examples" | 1410x332 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "progress" | 664x243 | row gap=24 justify=MIN align=MIN | w=hug h=hug
      - FRAME "upload" | 360x211 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Uploading 3 files" | 130x19 | w=hug h=hug | color=text | "Uploading 3 files" | font=Inter Semi Bold 16
        - FRAME "file" | 312x32 | column gap=8 justify=MIN align=MIN | w=hug h=hug
          - FRAME "info" | 312x16 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - icon/file 16px color=text-muted
            - TEXT "design-system.fig" | 250x16 | w=fill h=hug | color=text | "design-system.fig" | font=Inter Medium 13
            - TEXT "Done" | 30x15 | w=hug h=hug | color=success | "Done" | font=Inter Regular 12
          - FRAME "bar" | 312x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft | clip
            - FRAME "fill" | 312x8 | at 0,0 | radius=999 | fill=success/500
        - FRAME "file" | 312x32 | column gap=8 justify=MIN align=MIN | w=hug h=hug
          - FRAME "info" | 312x16 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - icon/file 16px color=text-muted
            - TEXT "brand-video.mp4" | 255x16 | w=fill h=hug | color=text | "brand-video.mp4" | font=Inter Medium 13
            - TEXT "64%" | 25x15 | w=hug h=hug | color=text-muted | "64%" | font=Inter Regular 12
          - FRAME "bar" | 312x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft | clip
            - FRAME "fill" | 200x8 | at 0,0 | radius=999 | fill=accent
        - FRAME "file" | 312x32 | column gap=8 justify=MIN align=MIN | w=hug h=hug
          - FRAME "info" | 312x16 | row gap=8 justify=MIN align=CENTER | w=fixed h=hug
            - icon/file 16px color=text-muted
            - TEXT "archive.zip" | 246x16 | w=fill h=hug | color=text | "archive.zip" | font=Inter Medium 13
            - TEXT "Failed" | 34x15 | w=hug h=hug | color=danger | "Failed" | font=Inter Regular 12
          - FRAME "bar" | 312x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft | clip
            - FRAME "fill" | 119x8 | at 0,0 | radius=999 | fill=danger/500
      - FRAME "storage" | 280x243 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Storage" | 61x19 | w=hug h=hug | color=text | "Storage" | font=Inter Semi Bold 16
        - FRAME "ring" | 232x128 | row gap=0 justify=CENTER align=CENTER | w=fixed h=hug
          - FRAME "circle" | 128x128 | w=fixed h=fixed
            - ELLIPSE "track" | 128x128 | at 0,0 | fill=neutral-soft
            - VECTOR "value" | 118.01x118.0 | at 5.0,5 | stroke=warning/500 10 center
            - FRAME "center" | 128x128 | column gap=2 justify=CENTER align=CENTER | at 0,0 | clip
              - TEXT "82%" | 51x29 | w=hug h=hug | color=text | "82%" | font=Inter Semi Bold 24
              - TEXT "used" | 28x15 | w=hug h=hug | color=text-muted | "used" | font=Inter Regular 12
        - TEXT "41 GB of 50 GB used" | 128x16 | w=hug h=hug | color=text-muted | "41 GB of 50 GB used" | font=Inter Regular 13
