# 14 Avatar

## Component API

### Avatar
```json
{"name":"Avatar","type":"COMPONENT_SET","properties":{"Initials#7:1238":{"type":"TEXT","defaultValue":"AK"},"Status#7:1257":{"type":"BOOLEAN","defaultValue":false},"Type":{"type":"VARIANT","defaultValue":"Initials","variantOptions":["Initials","Icon","Image"]},"Size":{"type":"VARIANT","defaultValue":"XS","variantOptions":["XS","SM","MD","LG","XL","2XL"]}}}
```

### Avatar color
```json
{"name":"Avatar color","type":"COMPONENT_SET","properties":{"Initials#11:1686":{"type":"TEXT","defaultValue":"AK"},"Color":{"type":"VARIANT","defaultValue":"Blue","variantOptions":["Blue","Violet","Pink","Green","Amber","Cyan"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Avatar / Light" | 1006x1003 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Avatar" | 101x39 | w=hug h=hug | color=text | "Avatar" | font=Inter Semi Bold 32
  - TEXT "Initials, icon or image, in six sizes, with an optional status dot." | 406x17 | w=hug h=hug | color=text-muted | "Initials, icon or image, in six sizes, with an optional status dot." | font=Inter Regular 14
  - FRAME "Avatar" | 910x449 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Avatar" | 54x21 | w=hug h=hug | color=text | "Avatar" | font=Inter Semi Bold 17
    - FRAME "matrix" | 862x360 | w=fixed h=fixed
      - COMPONENT_SET "Avatar" | 692x332 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Initials, Size=XS" | 20x20 | row gap=0 justify=CENTER align=CENTER | at 16,42 | radius=999 | fill=accent-soft
          - TEXT "initials" | 12x10 | w=hug h=hug | color=accent | "AK" | font=Inter Semi Bold 8
          - ELLIPSE "status" | 6x6 | hidden | w=fixed h=fixed | at 14,14 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Initials, Size=SM" | 24x24 | row gap=0 justify=CENTER align=CENTER | at 126,40 | radius=999 | fill=accent-soft
          - TEXT "initials" | 13x11 | w=hug h=hug | color=accent | "AK" | font=Inter Semi Bold 9
          - ELLIPSE "status" | 7x7 | hidden | w=fixed h=fixed | at 17,17 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Initials, Size=MD" | 32x32 | row gap=0 justify=CENTER align=CENTER | at 236,36 | radius=999 | fill=accent-soft
          - TEXT "initials" | 17x15 | w=hug h=hug | color=accent | "AK" | font=Inter Semi Bold 12
          - ELLIPSE "status" | 9x9 | hidden | w=fixed h=fixed | at 23,23 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Initials, Size=LG" | 40x40 | row gap=0 justify=CENTER align=CENTER | at 346,32 | radius=999 | fill=accent-soft
          - TEXT "initials" | 20x17 | w=hug h=hug | color=accent | "AK" | font=Inter Semi Bold 14
          - ELLIPSE "status" | 11x11 | hidden | w=fixed h=fixed | at 29,29 absolute | fill=success | stroke=surface 2 inside
        - COMPONENT "Type=Initials, Size=XL" | 56x56 | row gap=0 justify=CENTER align=CENTER | at 456,24 | radius=999 | fill=accent-soft
          - TEXT "initials" | 29x24 | w=hug h=hug | color=accent | "AK" | font=Inter Semi Bold 20
          - ELLIPSE "status" | 16x16 | hidden | w=fixed h=fixed | at 40,40 absolute | fill=success | stroke=surface 2 inside
        - COMPONENT "Type=Initials, Size=2XL" | 72x72 | row gap=0 justify=CENTER align=CENTER | at 566,16 | radius=999 | fill=accent-soft
          - TEXT "initials" | 37x31 | w=hug h=hug | color=accent | "AK" | font=Inter Semi Bold 26
          - ELLIPSE "status" | 20x20 | hidden | w=fixed h=fixed | at 52,52 absolute | fill=success | stroke=surface 3 inside
        - COMPONENT "Type=Icon, Size=XS" | 20x20 | row gap=0 justify=CENTER align=CENTER | at 16,142 | radius=999 | fill=surface-hover
          - icon/user 11px color=text-muted
          - ELLIPSE "status" | 6x6 | hidden | w=fixed h=fixed | at 14,14 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Icon, Size=SM" | 24x24 | row gap=0 justify=CENTER align=CENTER | at 126,140 | radius=999 | fill=surface-hover
          - icon/user 13px color=text-muted
          - ELLIPSE "status" | 7x7 | hidden | w=fixed h=fixed | at 17,17 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Icon, Size=MD" | 32x32 | row gap=0 justify=CENTER align=CENTER | at 236,136 | radius=999 | fill=surface-hover
          - icon/user 18px color=text-muted
          - ELLIPSE "status" | 9x9 | hidden | w=fixed h=fixed | at 23,23 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Icon, Size=LG" | 40x40 | row gap=0 justify=CENTER align=CENTER | at 346,132 | radius=999 | fill=surface-hover
          - icon/user 22px color=text-muted
          - ELLIPSE "status" | 11x11 | hidden | w=fixed h=fixed | at 29,29 absolute | fill=success | stroke=surface 2 inside
        - COMPONENT "Type=Icon, Size=XL" | 56x56 | row gap=0 justify=CENTER align=CENTER | at 456,124 | radius=999 | fill=surface-hover
          - icon/user 31px color=text-muted
          - ELLIPSE "status" | 16x16 | hidden | w=fixed h=fixed | at 40,40 absolute | fill=success | stroke=surface 2 inside
        - COMPONENT "Type=Icon, Size=2XL" | 72x72 | row gap=0 justify=CENTER align=CENTER | at 566,116 | radius=999 | fill=surface-hover
          - icon/user 40px color=text-muted
          - ELLIPSE "status" | 20x20 | hidden | w=fixed h=fixed | at 52,52 absolute | fill=success | stroke=surface 3 inside
        - COMPONENT "Type=Image, Size=XS" | 20x20 | row gap=0 justify=CENTER align=CENTER | at 16,242 | radius=999 | fill=surface-pressed
          - icon/image 11px color=text-muted
          - ELLIPSE "status" | 6x6 | hidden | w=fixed h=fixed | at 14,14 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Image, Size=SM" | 24x24 | row gap=0 justify=CENTER align=CENTER | at 126,240 | radius=999 | fill=surface-pressed
          - icon/image 13px color=text-muted
          - ELLIPSE "status" | 7x7 | hidden | w=fixed h=fixed | at 17,17 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Image, Size=MD" | 32x32 | row gap=0 justify=CENTER align=CENTER | at 236,236 | radius=999 | fill=surface-pressed
          - icon/image 18px color=text-muted
          - ELLIPSE "status" | 9x9 | hidden | w=fixed h=fixed | at 23,23 absolute | fill=success | stroke=surface 1 inside
        - COMPONENT "Type=Image, Size=LG" | 40x40 | row gap=0 justify=CENTER align=CENTER | at 346,232 | radius=999 | fill=surface-pressed
          - icon/image 22px color=text-muted
          - ELLIPSE "status" | 11x11 | hidden | w=fixed h=fixed | at 29,29 absolute | fill=success | stroke=surface 2 inside
        - COMPONENT "Type=Image, Size=XL" | 56x56 | row gap=0 justify=CENTER align=CENTER | at 456,224 | radius=999 | fill=surface-pressed
          - icon/image 31px color=text-muted
          - ELLIPSE "status" | 16x16 | hidden | w=fixed h=fixed | at 40,40 absolute | fill=success | stroke=surface 2 inside
        - COMPONENT "Type=Image, Size=2XL" | 72x72 | row gap=0 justify=CENTER align=CENTER | at 566,216 | radius=999 | fill=surface-pressed
          - icon/image 40px color=text-muted
          - ELLIPSE "status" | 20x20 | hidden | w=fixed h=fixed | at 52,52 absolute | fill=success | stroke=surface 3 inside
  - FRAME "Examples" | 910x181 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "status" | 152x40 | row gap=16 justify=MIN align=CENTER | w=hug h=hug
      - <Avatar {"Status": true, "Initials": "AK", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-blue-bg
      - <Avatar {"Status": true, "Initials": "MN", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-violet-bg
      - <Avatar {"Status": true, "Initials": "JS", "Type": "Initials", "Size": "LG"}> 40x40 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-pink-bg
    - FRAME "group" | 128x32 | row gap=-8 justify=MIN align=CENTER | w=hug h=hug
      - <Avatar {"Status": false, "Initials": "AK", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-blue-bg | stroke=surface 2 inside
      - <Avatar {"Status": false, "Initials": "MN", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-violet-bg | stroke=surface 2 inside
      - <Avatar {"Status": false, "Initials": "JS", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-pink-bg | stroke=surface 2 inside
      - <Avatar {"Status": false, "Initials": "PW", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-green-bg | stroke=surface 2 inside
      - <Avatar {"Status": false, "Initials": "+5", "Type": "Initials", "Size": "MD"}> 32x32 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-amber-bg | stroke=surface 2 inside
  - FRAME "Avatar colors" | 910x125 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Avatar colors" | 109x21 | w=hug h=hug | color=text | "Avatar colors" | font=Inter Semi Bold 17
    - COMPONENT_SET "Avatar color" | 320x40 | row gap=16 justify=MIN align=MIN | w=hug h=fixed | radius=5 | clip
      - COMPONENT "Color=Blue" | 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-blue-bg
        - TEXT "initials" | 20x17 | w=hug h=hug | color=avatar-blue-fg | "AK" | font=Inter Semi Bold 14
      - COMPONENT "Color=Violet" | 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-violet-bg
        - TEXT "initials" | 20x17 | w=hug h=hug | color=avatar-violet-fg | "AK" | font=Inter Semi Bold 14
      - COMPONENT "Color=Pink" | 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-pink-bg
        - TEXT "initials" | 20x17 | w=hug h=hug | color=avatar-pink-fg | "AK" | font=Inter Semi Bold 14
      - COMPONENT "Color=Green" | 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-green-bg
        - TEXT "initials" | 20x17 | w=hug h=hug | color=avatar-green-fg | "AK" | font=Inter Semi Bold 14
      - COMPONENT "Color=Amber" | 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-amber-bg
        - TEXT "initials" | 20x17 | w=hug h=hug | color=avatar-amber-fg | "AK" | font=Inter Semi Bold 14
      - COMPONENT "Color=Cyan" | 40x40 | column gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=avatar-cyan-bg
        - TEXT "initials" | 20x17 | w=hug h=hug | color=avatar-cyan-fg | "AK" | font=Inter Semi Bold 14
