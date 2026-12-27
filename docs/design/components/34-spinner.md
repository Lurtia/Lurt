# 34 Spinner

## Component API

### Spinner
```json
{"name":"Spinner","type":"COMPONENT_SET","properties":{"Tone":{"type":"VARIANT","defaultValue":"Accent","variantOptions":["Accent","Neutral"]},"Size":{"type":"VARIANT","defaultValue":"SM","variantOptions":["SM","MD","LG","XL"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Spinner / Light" | 992x759 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Spinner" | 120x39 | w=hug h=hug | color=text | "Spinner" | font=Inter Semi Bold 32
  - TEXT "For waits with no known length. Rotates once per second." | 383x17 | w=hug h=hug | color=text-muted | "For waits with no known length. Rotates once per second." | font=Inter Regular 14
  - FRAME "Spinner" | 896x301 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Spinner" | 64x21 | w=hug h=hug | color=text | "Spinner" | font=Inter Semi Bold 17
    - FRAME "matrix" | 642x212 | w=fixed h=fixed
      - COMPONENT_SET "Spinner" | 472x184 | at 170,28 | radius=5 | clip
        - COMPONENT "Tone=Accent, Size=SM" | 16x16 | at 16,32
          - ELLIPSE "track" | 16x16 | at 0,0 | fill=accent | opacity=0.22
          - VECTOR "arc" | 7.0x8.22 | at 8,1 | stroke=accent 2 center
        - COMPONENT "Tone=Accent, Size=MD" | 24x24 | at 126,28
          - ELLIPSE "track" | 24x24 | at 0,0 | fill=accent | opacity=0.22
          - VECTOR "arc" | 10.5x12.32 | at 12,1.5 | stroke=accent 3 center
        - COMPONENT "Tone=Accent, Size=LG" | 32x32 | at 236,24
          - ELLIPSE "track" | 32x32 | at 0,0 | fill=accent | opacity=0.22
          - VECTOR "arc" | 14.0x16.43 | at 16,2 | stroke=accent 4 center
        - COMPONENT "Tone=Accent, Size=XL" | 48x48 | at 346,16
          - ELLIPSE "track" | 48x48 | at 0,0 | fill=accent | opacity=0.22
          - VECTOR "arc" | 21.5x25.23 | at 24,2.5 | stroke=accent 5 center
        - COMPONENT "Tone=Neutral, Size=SM" | 16x16 | at 16,108
          - ELLIPSE "track" | 16x16 | at 0,0 | fill=text-muted | opacity=0.22
          - VECTOR "arc" | 7.0x8.22 | at 8,1 | stroke=text-muted 2 center
        - COMPONENT "Tone=Neutral, Size=MD" | 24x24 | at 126,104
          - ELLIPSE "track" | 24x24 | at 0,0 | fill=text-muted | opacity=0.22
          - VECTOR "arc" | 10.5x12.32 | at 12,1.5 | stroke=text-muted 3 center
        - COMPONENT "Tone=Neutral, Size=LG" | 32x32 | at 236,100
          - ELLIPSE "track" | 32x32 | at 0,0 | fill=text-muted | opacity=0.22
          - VECTOR "arc" | 14.0x16.43 | at 16,2 | stroke=text-muted 4 center
        - COMPONENT "Tone=Neutral, Size=XL" | 48x48 | at 346,92
          - ELLIPSE "track" | 48x48 | at 0,0 | fill=text-muted | opacity=0.22
          - VECTOR "arc" | 21.5x25.23 | at 24,2.5 | stroke=text-muted 5 center
  - FRAME "Examples" | 896x234 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "spinners" | 848x145 | row gap=24 justify=MIN align=MIN | w=hug h=hug
      - FRAME "page loading" | 280x145 | column gap=16 pad=32 32 32 32 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - <Spinner {"Tone": "Accent", "Size": "XL"}> 48x48 | w=fixed h=fixed
        - TEXT "Loading your projects" | 146x17 | w=hug h=hug | color=text | "Loading your projects" | font=Inter Medium 14
      - FRAME "inline" | 280x94 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "line" | 142x17 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - <Spinner {"Tone": "Neutral", "Size": "SM"}> 16x16 | w=fixed h=fixed
          - TEXT "Saving changes…" | 116x17 | w=hug h=hug | color=text-muted | "Saving changes…" | font=Inter Regular 14
        - FRAME "line" | 151x17 | row gap=10 justify=MIN align=CENTER | w=hug h=hug
          - <Spinner {"Tone": "Neutral", "Size": "SM"}> 16x16 | w=fixed h=fixed
          - TEXT "Syncing calendar…" | 125x17 | w=hug h=hug | color=text-muted | "Syncing calendar…" | font=Inter Regular 14
      - FRAME "button" | 240x88 | column gap=12 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "loading button" | 192x40 | row gap=8 justify=CENTER align=CENTER | w=fixed h=fixed | radius=999 | fill=accent
          - <Spinner {"Tone": "Accent", "Size": "SM"}> 16x16 | w=fixed h=fixed
          - TEXT "Publishing" | 70x17 | w=hug h=hug | color=on-accent | "Publishing" | font=Inter Medium 14
