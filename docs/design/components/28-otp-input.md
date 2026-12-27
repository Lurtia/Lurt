# 28 OTP input

## Component API

### Code box
```json
{"name":"Code box","type":"COMPONENT_SET","properties":{"Size":{"type":"VARIANT","defaultValue":"MD","variantOptions":["MD","LG"]},"State":{"type":"VARIANT","defaultValue":"Empty","variantOptions":["Empty","Filled","Focus","Error","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "OTP input / Light" | 976x920 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "OTP input" | 153x39 | w=hug h=hug | color=text | "OTP input" | font=Inter Semi Bold 32
  - TEXT "One circle per digit, for verification codes." | 277x17 | w=hug h=hug | color=text-muted | "One circle per digit, for verification codes." | font=Inter Regular 14
  - FRAME "Code box" | 880x309 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Code box" | 79x21 | w=hug h=hug | color=text | "Code box" | font=Inter Semi Bold 17
    - FRAME "matrix" | 752x220 | w=fixed h=fixed
      - COMPONENT_SET "Code box" | 582x192 | at 170,28 | radius=5 | clip
        - COMPONENT "Size=MD, State=Empty" | 44x44 | row gap=0 justify=CENTER align=CENTER | at 16,16 | radius=999 | fill=surface | stroke=line-input 1 inside
          - TEXT "digit" | 0x22 | w=hug h=hug | color=text | " " | font=Inter Semi Bold 18
        - COMPONENT "Size=MD, State=Filled" | 44x44 | row gap=0 justify=CENTER align=CENTER | at 126,16 | radius=999 | fill=surface | stroke=line-input 1 inside
          - TEXT "digit" | 12x22 | w=hug h=hug | color=text | "4" | font=Inter Semi Bold 18
        - COMPONENT "Size=MD, State=Focus" | 44x44 | row gap=0 justify=CENTER align=CENTER | at 236,16 | radius=999 | fill=surface | stroke=accent 2 inside | clip
          - TEXT "digit" | 7x22 | w=hug h=hug | color=accent | "|" | font=Inter Semi Bold 18
        - COMPONENT "Size=MD, State=Error" | 44x44 | row gap=0 justify=CENTER align=CENTER | at 346,16 | radius=999 | fill=danger-field | stroke=danger 2 inside
          - TEXT "digit" | 12x22 | w=hug h=hug | color=text | "4" | font=Inter Semi Bold 18
        - COMPONENT "Size=MD, State=Disabled" | 44x44 | row gap=0 justify=CENTER align=CENTER | at 456,16 | radius=999 | fill=disabled-bg
          - TEXT "digit" | 0x22 | w=hug h=hug | color=text | " " | font=Inter Semi Bold 18
        - COMPONENT "Size=LG, State=Empty" | 52x52 | row gap=0 justify=CENTER align=CENTER | at 16,96 | radius=999 | fill=surface | stroke=line-input 1 inside
          - TEXT "digit" | 0x27 | w=hug h=hug | color=text | " " | font=Inter Semi Bold 22
        - COMPONENT "Size=LG, State=Filled" | 52x52 | row gap=0 justify=CENTER align=CENTER | at 126,96 | radius=999 | fill=surface | stroke=line-input 1 inside
          - TEXT "digit" | 15x27 | w=hug h=hug | color=text | "4" | font=Inter Semi Bold 22
        - COMPONENT "Size=LG, State=Focus" | 52x52 | row gap=0 justify=CENTER align=CENTER | at 236,96 | radius=999 | fill=surface | stroke=accent 2 inside | clip
          - TEXT "digit" | 8x27 | w=hug h=hug | color=accent | "|" | font=Inter Semi Bold 22
        - COMPONENT "Size=LG, State=Error" | 52x52 | row gap=0 justify=CENTER align=CENTER | at 346,96 | radius=999 | fill=danger-field | stroke=danger 2 inside
          - TEXT "digit" | 15x27 | w=hug h=hug | color=text | "4" | font=Inter Semi Bold 22
        - COMPONENT "Size=LG, State=Disabled" | 52x52 | row gap=0 justify=CENTER align=CENTER | at 456,96 | radius=999 | fill=disabled-bg
          - TEXT "digit" | 0x27 | w=hug h=hug | color=text | " " | font=Inter Semi Bold 22
  - FRAME "Examples" | 880x387 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 832x298 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "card" | 400x266 | column gap=16 pad=24 24 24 24 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Check your email" | 151x22 | w=hug h=hug | color=text | "Check your email" | font=Inter Semi Bold 18
        - TEXT "Enter the 6-digit code we sent to anna@lurt.dev." | 299x16 | w=hug h=hug | color=text-muted | "Enter the 6-digit code we sent to anna@lurt.dev." | font=Inter Regular 13
        - FRAME "code" | 322x44 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
          - <Code box {"Size": "MD", "State": "Filled"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
          - <Code box {"Size": "MD", "State": "Filled"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
          - <Code box {"Size": "MD", "State": "Filled"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
          - RECTANGLE "line" | 10x2 | w=fixed h=fixed | fill=line-input
          - <Code box {"Size": "MD", "State": "Focus"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface | stroke=accent 2 inside | clip
          - <Code box {"Size": "MD", "State": "Empty"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
          - <Code box {"Size": "MD", "State": "Empty"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=surface | stroke=line-input 1 inside
        - <Button {"Right icon": false, "Left icon": false, "Label": "Verify", "Variant": "Primary", "Size": "MD", "State": "Disabled"}> 352x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=disabled-bg
        - <Button {"Right icon": false, "Left icon": false, "Label": "Resend code", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 105x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
      - FRAME "card" | 400x298 | column gap=16 pad=24 24 24 24 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Check your email" | 151x22 | w=hug h=hug | color=text | "Check your email" | font=Inter Semi Bold 18
        - TEXT "Enter the 6-digit code we sent to anna@lurt.dev." | 299x16 | w=hug h=hug | color=text-muted | "Enter the 6-digit code we sent to anna@lurt.dev." | font=Inter Regular 13
        - FRAME "code" | 322x44 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
          - <Code box {"Size": "MD", "State": "Error"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
          - <Code box {"Size": "MD", "State": "Error"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
          - <Code box {"Size": "MD", "State": "Error"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
          - RECTANGLE "line" | 10x2 | w=fixed h=fixed | fill=line-input
          - <Code box {"Size": "MD", "State": "Error"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
          - <Code box {"Size": "MD", "State": "Error"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
          - <Code box {"Size": "MD", "State": "Error"}> 44x44 | row gap=0 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=danger-field | stroke=danger 2 inside
        - TEXT "That code is wrong or has expired." | 213x16 | w=hug h=hug | color=danger | "That code is wrong or has expired." | font=Inter Regular 13
        - <Button {"Left icon": false, "Right icon": false, "Label": "Try again", "Variant": "Primary", "Size": "MD", "State": "Default"}> 352x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=fill h=fixed | radius=999 | fill=accent
        - <Button {"Right icon": false, "Left icon": false, "Label": "Resend code", "Variant": "Ghost", "Size": "SM", "State": "Default"}> 105x32 | row gap=6 pad=0 12 0 12 justify=CENTER align=CENTER | w=hug h=fixed | radius=999
