# 35 Skeleton

## Component API

### Skeleton
```json
{"name":"Skeleton","type":"COMPONENT_SET","properties":{"Shape":{"type":"VARIANT","defaultValue":"Text","variantOptions":["Text","Title","Circle","Button","Block"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Skeleton / Light" | 1506x938 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Skeleton" | 136x39 | w=hug h=hug | color=text | "Skeleton" | font=Inter Semi Bold 32
  - TEXT "A grey outline of content that is still loading. Pulses gently." | 387x17 | w=hug h=hug | color=text-muted | "A grey outline of content that is still loading. Pulses gently." | font=Inter Regular 14
  - FRAME "Skeleton" | 1410x289 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Skeleton" | 72x21 | w=hug h=hug | color=text | "Skeleton" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1362x200 | w=fixed h=fixed
      - COMPONENT_SET "Skeleton" | 1192x172 | at 170,28 | radius=5 | clip
        - COMPONENT "Shape=Text" | 200x12 | at 16,66 | radius=999 | fill=row-hover
        - COMPONENT "Shape=Title" | 160x20 | at 248,62 | radius=999 | fill=row-hover
        - COMPONENT "Shape=Circle" | 48x48 | at 480,48 | radius=999 | fill=row-hover
        - COMPONENT "Shape=Button" | 96x40 | at 712,52 | radius=999 | fill=row-hover
        - COMPONENT "Shape=Block" | 200x112 | at 944,16 | radius=24 | fill=row-hover
  - FRAME "Examples" | 1410x425 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "skeletons" | 928x336 | row gap=24 justify=MIN align=MIN | w=hug h=hug
      - FRAME "card" | 280x332 | column gap=16 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - <Skeleton {"Shape": "Block"}> 248x140 | w=fixed h=fixed | radius=24 | fill=row-hover
        - <Skeleton {"Shape": "Title"}> 160x20 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "text" | 248x52 | column gap=8 justify=MIN align=MIN | w=hug h=hug
          - <Skeleton {"Shape": "Text"}> 248x12 | w=fixed h=fixed | radius=999 | fill=row-hover
          - <Skeleton {"Shape": "Text"}> 216x12 | w=fixed h=fixed | radius=999 | fill=row-hover
          - <Skeleton {"Shape": "Text"}> 132x12 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "actions" | 200x40 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
          - <Skeleton {"Shape": "Button"}> 96x40 | w=fixed h=fixed | radius=999 | fill=row-hover
          - <Skeleton {"Shape": "Button"}> 96x40 | w=fixed h=fixed | radius=999 | fill=row-hover
      - FRAME "list" | 320x328 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "person" | 248x40 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - <Skeleton {"Shape": "Circle"}> 40x40 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "lines" | 196x30 | column gap=8 justify=MIN align=MIN | w=hug h=hug
            - <Skeleton {"Shape": "Text"}> 132x12 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Text"}> 196x10 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "person" | 220x40 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - <Skeleton {"Shape": "Circle"}> 40x40 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "lines" | 168x30 | column gap=8 justify=MIN align=MIN | w=hug h=hug
            - <Skeleton {"Shape": "Text"}> 104x12 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Text"}> 168x10 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "person" | 260x40 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - <Skeleton {"Shape": "Circle"}> 40x40 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "lines" | 208x30 | column gap=8 justify=MIN align=MIN | w=hug h=hug
            - <Skeleton {"Shape": "Text"}> 148x12 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Text"}> 208x10 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "person" | 232x40 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - <Skeleton {"Shape": "Circle"}> 40x40 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "lines" | 180x30 | column gap=8 justify=MIN align=MIN | w=hug h=hug
            - <Skeleton {"Shape": "Text"}> 116x12 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Text"}> 180x10 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "person" | 240x40 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - <Skeleton {"Shape": "Circle"}> 40x40 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "lines" | 188x30 | column gap=8 justify=MIN align=MIN | w=hug h=hug
            - <Skeleton {"Shape": "Text"}> 140x12 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Text"}> 188x10 | w=fixed h=fixed | radius=999 | fill=row-hover
      - FRAME "column" | 280x336 | column gap=24 justify=MIN align=MIN | w=hug h=hug
        - FRAME "profile" | 280x236 | column gap=12 pad=24 24 24 24 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - <Skeleton {"Shape": "Circle"}> 80x80 | w=fixed h=fixed | radius=999 | fill=row-hover
          - <Skeleton {"Shape": "Title"}> 144x20 | w=fixed h=fixed | radius=999 | fill=row-hover
          - <Skeleton {"Shape": "Text"}> 180x12 | w=fixed h=fixed | radius=999 | fill=row-hover
          - <Skeleton {"Shape": "Button"}> 160x40 | w=fixed h=fixed | radius=999 | fill=row-hover
        - FRAME "stats" | 280x76 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "stat" | 134x76 | column gap=10 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
            - <Skeleton {"Shape": "Text"}> 64x10 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Title"}> 96x24 | w=fixed h=fixed | radius=999 | fill=row-hover
          - FRAME "stat" | 134x76 | column gap=10 pad=16 16 16 16 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
            - <Skeleton {"Shape": "Text"}> 64x10 | w=fixed h=fixed | radius=999 | fill=row-hover
            - <Skeleton {"Shape": "Title"}> 96x24 | w=fixed h=fixed | radius=999 | fill=row-hover
