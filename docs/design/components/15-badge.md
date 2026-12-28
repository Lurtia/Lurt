# 15 Badge

## Component API

### Badge
```json
{"name":"Badge","type":"COMPONENT_SET","properties":{"Label#7:1276":{"type":"TEXT","defaultValue":"Badge"},"Dot#7:1295":{"type":"BOOLEAN","defaultValue":false},"Style":{"type":"VARIANT","defaultValue":"Soft","variantOptions":["Soft","Solid","Outline"]},"Tone":{"type":"VARIANT","defaultValue":"Neutral","variantOptions":["Neutral","Accent","Success","Warning","Danger","Info"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Badge / Light" | 1006x642 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Badge" | 99x39 | w=hug h=hug | color=text | "Badge" | font=Inter Semi Bold 32
  - TEXT "Six tones in three styles. Label and dot are properties." | 358x17 | w=hug h=hug | color=text-muted | "Six tones in three styles. Label and dot are properties." | font=Inter Regular 14
  - FRAME "Badge" | 910x305 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Badge" | 53x21 | w=hug h=hug | color=text | "Badge" | font=Inter Semi Bold 17
    - FRAME "matrix" | 862x216 | w=fixed h=fixed
      - COMPONENT_SET "Badge" | 692x188 | at 170,28 | radius=5 | clip
        - COMPONENT "Style=Soft, Tone=Neutral" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 16,16 | radius=999 | fill=neutral-soft
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=text
          - TEXT "label" | 37x15 | w=hug h=hug | color=text | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Soft, Tone=Accent" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 126,16 | radius=999 | fill=accent-soft
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=accent
          - TEXT "label" | 37x15 | w=hug h=hug | color=accent | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Soft, Tone=Success" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 236,16 | radius=999 | fill=success-soft
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=success
          - TEXT "label" | 37x15 | w=hug h=hug | color=success | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Soft, Tone=Warning" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 346,16 | radius=999 | fill=warning-soft
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=warning
          - TEXT "label" | 37x15 | w=hug h=hug | color=warning | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Soft, Tone=Danger" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 456,16 | radius=999 | fill=danger-soft
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=danger
          - TEXT "label" | 37x15 | w=hug h=hug | color=danger | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Soft, Tone=Info" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 566,16 | radius=999 | fill=info-soft
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=info
          - TEXT "label" | 37x15 | w=hug h=hug | color=info | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Solid, Tone=Neutral" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 16,68 | radius=999 | fill=text
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=surface
          - TEXT "label" | 37x15 | w=hug h=hug | color=surface | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Solid, Tone=Accent" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 126,68 | radius=999 | fill=accent
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=on-accent
          - TEXT "label" | 37x15 | w=hug h=hug | color=on-accent | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Solid, Tone=Success" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 236,68 | radius=999 | fill=success
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=on-success
          - TEXT "label" | 37x15 | w=hug h=hug | color=on-success | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Solid, Tone=Warning" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 346,68 | radius=999 | fill=warning
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=surface
          - TEXT "label" | 37x15 | w=hug h=hug | color=surface | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Solid, Tone=Danger" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 456,68 | radius=999 | fill=danger
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=on-danger
          - TEXT "label" | 37x15 | w=hug h=hug | color=on-danger | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Solid, Tone=Info" | 57x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 566,68 | radius=999 | fill=info
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=surface
          - TEXT "label" | 37x15 | w=hug h=hug | color=surface | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Outline, Tone=Neutral" | 59x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 16,120 | radius=999 | stroke=line-input 1 inside
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=text
          - TEXT "label" | 37x15 | w=hug h=hug | color=text | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Outline, Tone=Accent" | 59x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 126,120 | radius=999 | stroke=accent 1 inside
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=accent
          - TEXT "label" | 37x15 | w=hug h=hug | color=accent | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Outline, Tone=Success" | 59x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 236,120 | radius=999 | stroke=success 1 inside
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=success
          - TEXT "label" | 37x15 | w=hug h=hug | color=success | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Outline, Tone=Warning" | 59x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 346,120 | radius=999 | stroke=warning 1 inside
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=warning
          - TEXT "label" | 37x15 | w=hug h=hug | color=warning | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Outline, Tone=Danger" | 59x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 456,120 | radius=999 | stroke=danger 1 inside
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=danger
          - TEXT "label" | 37x15 | w=hug h=hug | color=danger | "Badge" | font=Inter Medium 12
        - COMPONENT "Style=Outline, Tone=Info" | 59x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | at 566,120 | radius=999 | stroke=info 1 inside
          - ELLIPSE "dot" | 6x6 | hidden | w=fixed h=fixed | fill=info
          - TEXT "label" | 37x15 | w=hug h=hug | color=info | "Badge" | font=Inter Medium 12
  - FRAME "Examples" | 910x113 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "statuses" | 491x24 | row gap=12 justify=MIN align=CENTER | w=hug h=hug
      - <Badge {"Dot": true, "Label": "Deployed", "Style": "Soft", "Tone": "Success"}> 87x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=success-soft
      - <Badge {"Dot": true, "Label": "Pending", "Style": "Soft", "Tone": "Warning"}> 79x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=warning-soft
      - <Badge {"Dot": true, "Label": "Failed", "Style": "Soft", "Tone": "Danger"}> 67x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=danger-soft
      - <Badge {"Dot": true, "Label": "Building", "Style": "Soft", "Tone": "Info"}> 79x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=info-soft
      - <Badge {"Dot": true, "Label": "Draft", "Style": "Soft", "Tone": "Neutral"}> 61x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=neutral-soft
      - <Badge {"Dot": true, "Label": "New", "Style": "Soft", "Tone": "Accent"}> 58x24 | row gap=6 pad=0 10 0 10 justify=MIN align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
