# 59 Carousel

## Component API

### Indicator
```json
{"name":"Indicator","type":"COMPONENT_SET","properties":{"Style":{"type":"VARIANT","defaultValue":"Dots","variantOptions":["Dots","Bars","Counter"]}}}
```

### Carousel
```json
{"name":"Carousel","type":"COMPONENT_SET","properties":{"Type":{"type":"VARIANT","defaultValue":"Single","variantOptions":["Single","Peek","Gallery"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Carousel / Light" | 1522x1647 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Carousel" | 138x39 | w=hug h=hug | color=text | "Carousel" | font=Inter Semi Bold 32
  - TEXT "Slides you can swipe through: one, a peek or a gallery." | 360x17 | w=hug h=hug | color=text-muted | "Slides you can swipe through: one, a peek or a gallery." | font=Inter Regular 14
  - FRAME "Indicator" | 1426x205 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Indicator" | 74x21 | w=hug h=hug | color=text | "Indicator" | font=Inter Semi Bold 17
    - FRAME "matrix" | 850x116 | w=fixed h=fixed
      - COMPONENT_SET "Indicator" | 680x88 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Dots" | 80x8 | row gap=6 justify=MIN align=CENTER | at 16,26
          - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "dot" | 24x8 | w=fixed h=fixed | radius=999 | fill=accent
          - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Style=Bars" | 184x4 | row gap=6 justify=MIN align=CENTER | at 232,28
          - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=accent
          - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
          - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Style=Counter" | 50x28 | row gap=0 pad=0 12 0 12 justify=MIN align=CENTER | at 448,16 | radius=999 | fill=row
          - TEXT "2 / 5" | 26x15 | w=hug h=hug | color=text | "2 / 5" | font=Inter Semi Bold 12
  - FRAME "Carousel" | 1426x465 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Carousel" | 74x21 | w=hug h=hug | color=text | "Carousel" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1378x376 | w=fixed h=fixed
      - COMPONENT_SET "Carousel" | 1208x348 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Single" | 360x264 | column gap=12 justify=MIN align=CENTER | at 16,28
          - FRAME "slide" | 360x220 | w=fixed h=fixed | radius=24 | fill=accent-soft | clip
            - icon/image 32px color=text-muted
            - FRAME "caption" | 100x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,172 | radius=999 | fill=surface-raised
              - TEXT "New in Lurt" | 72x16 | w=hug h=hug | color=text | "New in Lurt" | font=Inter Semi Bold 13
          - FRAME "controls" | 360x32 | row gap=0 justify=SPACE_BETWEEN align=CENTER | w=fixed h=hug
            - FRAME "indicator" | 80x8 | row gap=6 justify=MIN align=CENTER | w=hug h=hug
              - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
              - FRAME "dot" | 24x8 | w=fixed h=fixed | radius=999 | fill=accent
              - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
              - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
              - FRAME "dot" | 8x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "arrows" | 72x32 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
              - <Icon button {"Variant": "Secondary", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
              - <Icon button {"Variant": "Secondary", "Size": "SM", "State": "Default"}> 32x32 | row gap=6 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=button-secondary | shadow=elevation/1 | clip
        - COMPONENT "Type=Peek" | 360x216 | column gap=12 justify=MIN align=CENTER | at 408,52
          - FRAME "viewport" | 360x200 | w=fixed h=fixed | clip
            - FRAME "slide" | 288x200 | at -264,0 | radius=24 | fill=success-soft | clip
              - icon/image 32px color=text-muted
              - FRAME "caption" | 69x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,152 | radius=999 | fill=surface-raised
                - TEXT "Slide 1" | 41x16 | w=hug h=hug | color=text | "Slide 1" | font=Inter Semi Bold 13
            - FRAME "slide" | 288x200 | at 36,0 | radius=24 | fill=warning-soft | clip
              - icon/image 32px color=text-muted
              - FRAME "caption" | 71x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,152 | radius=999 | fill=surface-raised
                - TEXT "Slide 2" | 43x16 | w=hug h=hug | color=text | "Slide 2" | font=Inter Semi Bold 13
            - FRAME "slide" | 288x200 | at 336,0 | radius=24 | fill=danger-soft | clip
              - icon/image 32px color=text-muted
              - FRAME "caption" | 71x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,152 | radius=999 | fill=surface-raised
                - TEXT "Slide 3" | 43x16 | w=hug h=hug | color=text | "Slide 3" | font=Inter Semi Bold 13
          - FRAME "indicator" | 184x4 | row gap=6 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=accent
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
        - COMPONENT "Type=Gallery" | 360x288 | column gap=12 justify=MIN align=CENTER | at 800,16
          - FRAME "main" | 360x220 | w=fixed h=fixed
            - FRAME "slide" | 360x220 | at 0,0 | radius=24 | fill=info-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "indicator" | 50x28 | row gap=0 pad=0 12 0 12 justify=MIN align=CENTER | at 292,12 | radius=999 | fill=row
              - TEXT "2 / 5" | 26x15 | w=hug h=hug | color=text | "2 / 5" | font=Inter Semi Bold 12
          - FRAME "thumbnails" | 357x56 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=accent-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=success-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=warning-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=danger-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=info-soft | stroke=accent 2 outside | clip
              - icon/image 32px color=text-muted
  - FRAME "Examples" | 1426x729 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 784x640 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "phone" | 360x640 | w=fixed h=fixed | radius=40 | fill=bg | shadow=soft/4 | clip
        - FRAME "title" | 140x22 | at 24,32 | radius=999 | fill=row-hover
        - FRAME "carousel" | 360x216 | column gap=12 justify=MIN align=CENTER | at 0,76
          - FRAME "viewport" | 360x200 | w=fixed h=fixed | clip
            - FRAME "slide" | 288x200 | at -264,0 | radius=24 | fill=success-soft | clip
              - icon/image 32px color=text-muted
              - FRAME "caption" | 69x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,152 | radius=999 | fill=surface-raised
                - TEXT "Slide 1" | 41x16 | w=hug h=hug | color=text | "Slide 1" | font=Inter Semi Bold 13
            - FRAME "slide" | 288x200 | at 36,0 | radius=24 | fill=warning-soft | clip
              - icon/image 32px color=text-muted
              - FRAME "caption" | 71x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,152 | radius=999 | fill=surface-raised
                - TEXT "Slide 2" | 43x16 | w=hug h=hug | color=text | "Slide 2" | font=Inter Semi Bold 13
            - FRAME "slide" | 288x200 | at 336,0 | radius=24 | fill=danger-soft | clip
              - icon/image 32px color=text-muted
              - FRAME "caption" | 71x32 | row gap=0 pad=0 14 0 14 justify=MIN align=CENTER | at 16,152 | radius=999 | fill=surface-raised
                - TEXT "Slide 3" | 43x16 | w=hug h=hug | color=text | "Slide 3" | font=Inter Semi Bold 13
          - FRAME "indicator" | 184x4 | row gap=6 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=accent
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "dot" | 32x4 | w=fixed h=fixed | radius=999 | fill=neutral-soft
        - FRAME "card" | 312x132 | at 24,324 | radius=24 | fill=surface-raised
        - FRAME "card" | 312x132 | at 24,472 | radius=24 | fill=surface-raised
      - FRAME "product" | 392x434 | column gap=12 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "carousel" | 360x288 | column gap=12 justify=MIN align=CENTER | w=fixed h=hug
          - FRAME "main" | 360x220 | w=fixed h=fixed
            - FRAME "slide" | 360x220 | at 0,0 | radius=24 | fill=info-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "indicator" | 50x28 | row gap=0 pad=0 12 0 12 justify=MIN align=CENTER | at 292,12 | radius=999 | fill=row
              - TEXT "2 / 5" | 26x15 | w=hug h=hug | color=text | "2 / 5" | font=Inter Semi Bold 12
          - FRAME "thumbnails" | 357x56 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=accent-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=success-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=warning-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=danger-soft | clip
              - icon/image 32px color=text-muted
            - FRAME "slide" | 65x56 | w=fixed h=fixed | radius=12 | fill=info-soft | stroke=accent 2 outside | clip
              - icon/image 32px color=text-muted
        - TEXT "Desk lamp" | 91x22 | w=hug h=hug | color=text | "Desk lamp" | font=Inter Semi Bold 18
        - TEXT "Aluminium, warm light" | 135x16 | w=hug h=hug | color=text-muted | "Aluminium, warm light" | font=Inter Regular 13
        - <Button {"Left icon": false, "Right icon": false, "Label": "Add to cart", "Variant": "Primary", "Size": "MD", "State": "Default"}> 360x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=accent
