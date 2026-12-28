# 58 Rating

## Component API

### Stars
```json
{"name":"Stars","type":"COMPONENT_SET","properties":{"Value":{"type":"VARIANT","defaultValue":"0","variantOptions":["0","1","2","3","4","5"]}}}
```

### Score
```json
{"name":"Score","type":"COMPONENT_SET","properties":{"Value":{"type":"VARIANT","defaultValue":"2","variantOptions":["2","4"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Rating / Light" | 1234x1045 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Rating" | 100x39 | w=hug h=hug | color=text | "Rating" | font=Inter Semi Bold 32
  - TEXT "Stars for reviews, numbers for quick scores." | 291x17 | w=hug h=hug | color=text-muted | "Stars for reviews, numbers for quick scores." | font=Inter Regular 14
  - FRAME "Stars" | 1138x197 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Stars" | 44x21 | w=hug h=hug | color=text | "Stars" | font=Inter Semi Bold 17
    - FRAME "matrix" | 1090x108 | w=fixed h=fixed
      - COMPONENT_SET "Stars" | 920x80 | at 170,28 | radius=5 | clip
        - COMPONENT "Value=0" | 116x20 | row gap=4 justify=MIN align=CENTER | at 16,16
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
        - COMPONENT "Value=1" | 116x20 | row gap=4 justify=MIN align=CENTER | at 164,16
          - icon/star 20px color=rating
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
        - COMPONENT "Value=2" | 116x20 | row gap=4 justify=MIN align=CENTER | at 312,16
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
        - COMPONENT "Value=3" | 116x20 | row gap=4 justify=MIN align=CENTER | at 460,16
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=text-subtle
          - icon/star 20px color=text-subtle
        - COMPONENT "Value=4" | 116x20 | row gap=4 justify=MIN align=CENTER | at 608,16
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=text-subtle
        - COMPONENT "Value=5" | 116x20 | row gap=4 justify=MIN align=CENTER | at 756,16
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
  - FRAME "Score" | 1138x225 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Score" | 48x21 | w=hug h=hug | color=text | "Score" | font=Inter Semi Bold 17
    - FRAME "matrix" | 714x136 | w=fixed h=fixed
      - COMPONENT_SET "Score" | 544x108 | at 170,28 | radius=5 | clip
        - COMPONENT "Value=2" | 224x48 | row gap=4 pad=4 4 4 4 justify=MIN align=CENTER | at 16,16 | radius=999 | fill=row
          - FRAME "1" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "1" | 7x17 | w=hug h=hug | color=text-muted | "1" | font=Inter Semi Bold 14
          - FRAME "2" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - TEXT "2" | 9x17 | w=hug h=hug | color=on-accent | "2" | font=Inter Semi Bold 14
          - FRAME "3" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "3" | 10x17 | w=hug h=hug | color=text-muted | "3" | font=Inter Semi Bold 14
          - FRAME "4" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "4" | 10x17 | w=hug h=hug | color=text-muted | "4" | font=Inter Semi Bold 14
          - FRAME "5" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "5" | 9x17 | w=hug h=hug | color=text-muted | "5" | font=Inter Semi Bold 14
        - COMPONENT "Value=4" | 224x48 | row gap=4 pad=4 4 4 4 justify=MIN align=CENTER | at 272,16 | radius=999 | fill=row
          - FRAME "1" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "1" | 7x17 | w=hug h=hug | color=text-muted | "1" | font=Inter Semi Bold 14
          - FRAME "2" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "2" | 9x17 | w=hug h=hug | color=text-muted | "2" | font=Inter Semi Bold 14
          - FRAME "3" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "3" | 10x17 | w=hug h=hug | color=text-muted | "3" | font=Inter Semi Bold 14
          - FRAME "4" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - TEXT "4" | 10x17 | w=hug h=hug | color=on-accent | "4" | font=Inter Semi Bold 14
          - FRAME "5" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "5" | 9x17 | w=hug h=hug | color=text-muted | "5" | font=Inter Semi Bold 14
  - FRAME "Examples" | 1138x375 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 1016x286 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "summary" | 320x286 | column gap=10 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "4.6" | 75x58 | w=hug h=hug | color=text | "4.6" | font=Inter Semi Bold 48
        - FRAME "stars" | 116x20 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
          - icon/star 20px color=rating
        - TEXT "Based on 128 reviews" | 124x15 | w=hug h=hug | color=text-muted | "Based on 128 reviews" | font=Inter Regular 12
        - FRAME "bar" | 272x15 | row gap=10 justify=MIN align=CENTER | w=fixed h=hug
          - TEXT "5" | 8x15 | w=hug h=hug | color=text-muted | "5" | font=Inter Medium 12
          - FRAME "track" | 230x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "fill" | 170x8 | at 0,0 | radius=999 | fill=accent
        - FRAME "bar" | 272x15 | row gap=10 justify=MIN align=CENTER | w=fixed h=hug
          - TEXT "4" | 8x15 | w=hug h=hug | color=text-muted | "4" | font=Inter Medium 12
          - FRAME "track" | 230x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "fill" | 37x8 | at 0,0 | radius=999 | fill=accent
        - FRAME "bar" | 272x15 | row gap=10 justify=MIN align=CENTER | w=fixed h=hug
          - TEXT "3" | 8x15 | w=hug h=hug | color=text-muted | "3" | font=Inter Medium 12
          - FRAME "track" | 230x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "fill" | 14x8 | at 0,0 | radius=999 | fill=accent
        - FRAME "bar" | 272x15 | row gap=10 justify=MIN align=CENTER | w=fixed h=hug
          - TEXT "2" | 8x15 | w=hug h=hug | color=text-muted | "2" | font=Inter Medium 12
          - FRAME "track" | 230x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "fill" | 8x8 | at 0,0 | radius=999 | fill=accent
        - FRAME "bar" | 272x15 | row gap=10 justify=MIN align=CENTER | w=fixed h=hug
          - TEXT "1" | 6x15 | w=hug h=hug | color=text-muted | "1" | font=Inter Medium 12
          - FRAME "track" | 230x8 | w=fixed h=fixed | radius=999 | fill=neutral-soft
            - FRAME "fill" | 8x8 | at 0,0 | radius=999 | fill=accent
      - FRAME "review" | 360x164 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "who" | 123x40 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - <Avatar color {"Initials": "ON", "Color": "Violet"}> 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-violet-bg
          - FRAME "text" | 73x34 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - TEXT "Ola Nowak" | 73x17 | w=hug h=hug | color=text | "Ola Nowak" | font=Inter Semi Bold 14
            - TEXT "2 days ago" | 63x15 | w=hug h=hug | color=text-muted | "2 days ago" | font=Inter Regular 12
        - FRAME "stars" | 106x18 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
          - icon/star 18px color=rating
          - icon/star 18px color=rating
          - icon/star 18px color=rating
          - icon/star 18px color=rating
          - icon/star 18px color=text-subtle
        - TEXT "Clean, quick to set up and looks great in dark mode." | 312x34 | w=fill h=hug | color=text | "Clean, quick to set up and looks great in dark mode." | font=Inter Regular 14
      - FRAME "feedback" | 272x235 | column gap=16 pad=24 24 24 24 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "How was the call?" | 140x19 | w=hug h=hug | color=text | "How was the call?" | font=Inter Semi Bold 16
        - FRAME "score" | 224x48 | row gap=4 pad=4 4 4 4 justify=MIN align=CENTER | w=hug h=hug | radius=999 | fill=row
          - FRAME "1" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "1" | 7x17 | w=hug h=hug | color=text-muted | "1" | font=Inter Semi Bold 14
          - FRAME "2" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "2" | 9x17 | w=hug h=hug | color=text-muted | "2" | font=Inter Semi Bold 14
          - FRAME "3" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "3" | 10x17 | w=hug h=hug | color=text-muted | "3" | font=Inter Semi Bold 14
          - FRAME "4" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
            - TEXT "4" | 10x17 | w=hug h=hug | color=on-accent | "4" | font=Inter Semi Bold 14
          - FRAME "5" | 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999
            - TEXT "5" | 9x17 | w=hug h=hug | color=text-muted | "5" | font=Inter Semi Bold 14
        - FRAME "stars" | 176x32 | row gap=4 justify=MIN align=CENTER | w=hug h=hug
          - icon/star 32px color=rating
          - icon/star 32px color=rating
          - icon/star 32px color=rating
          - icon/star 32px color=text-subtle
          - icon/star 32px color=text-subtle
        - <Button {"Left icon": false, "Right icon": false, "Label": "Send", "Variant": "Primary", "Size": "MD", "State": "Default"}> 224x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=accent
