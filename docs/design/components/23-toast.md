# 23 Toast

## Component API

### Toast
```json
{"name":"Toast","type":"COMPONENT_SET","properties":{"Title#7:1448":{"type":"TEXT","defaultValue":"Toast title"},"Message#7:1455":{"type":"TEXT","defaultValue":"One line of detail."},"Close#7:1462":{"type":"BOOLEAN","defaultValue":true},"Tone":{"type":"VARIANT","defaultValue":"Neutral","variantOptions":["Neutral","Success","Warning","Danger","Info","Loading"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Toast / Light" | 2578x750 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Toast" | 87x39 | w=hug h=hug | color=text | "Toast" | font=Inter Semi Bold 32
  - TEXT "Short, floating feedback. Six tones." | 233x17 | w=hug h=hug | color=text-muted | "Short, floating feedback. Six tones." | font=Inter Regular 14
  - FRAME "Toast" | 2482x236 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Toast" | 46x21 | w=hug h=hug | color=text | "Toast" | font=Inter Semi Bold 17
    - FRAME "matrix" | 2434x147 | w=fixed h=fixed
      - COMPONENT_SET "Toast" | 2264x119 | at 170,28 | radius=5 | clip
        - COMPONENT "Tone=Neutral" | 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | at 16,16 | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - icon/bell 20px color=text-muted
          - FRAME "content" | 250x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 68x17 | w=hug h=hug | color=text | "Toast title" | font=Inter Semi Bold 14
            - TEXT "message" | 250x16 | w=fill h=hug | color=text-muted | "One line of detail." | font=Inter Regular 13
          - icon/x 16px color=text-muted
        - COMPONENT "Tone=Success" | 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | at 388,16 | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - icon/circle-check 20px color=success
          - FRAME "content" | 250x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 68x17 | w=hug h=hug | color=text | "Toast title" | font=Inter Semi Bold 14
            - TEXT "message" | 250x16 | w=fill h=hug | color=text-muted | "One line of detail." | font=Inter Regular 13
          - icon/x 16px color=text-muted
        - COMPONENT "Tone=Warning" | 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | at 760,16 | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - icon/triangle-alert 20px color=warning
          - FRAME "content" | 250x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 68x17 | w=hug h=hug | color=text | "Toast title" | font=Inter Semi Bold 14
            - TEXT "message" | 250x16 | w=fill h=hug | color=text-muted | "One line of detail." | font=Inter Regular 13
          - icon/x 16px color=text-muted
        - COMPONENT "Tone=Danger" | 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | at 1132,16 | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - icon/circle-x 20px color=danger
          - FRAME "content" | 250x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 68x17 | w=hug h=hug | color=text | "Toast title" | font=Inter Semi Bold 14
            - TEXT "message" | 250x16 | w=fill h=hug | color=text-muted | "One line of detail." | font=Inter Regular 13
          - icon/x 16px color=text-muted
        - COMPONENT "Tone=Info" | 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | at 1504,16 | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - icon/info 20px color=info
          - FRAME "content" | 250x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 68x17 | w=hug h=hug | color=text | "Toast title" | font=Inter Semi Bold 14
            - TEXT "message" | 250x16 | w=fill h=hug | color=text-muted | "One line of detail." | font=Inter Regular 13
          - icon/x 16px color=text-muted
        - COMPONENT "Tone=Loading" | 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | at 1876,16 | radius=24 | fill=surface-raised | shadow=soft/4 | clip
          - icon/loader-circle 20px color=accent
          - FRAME "content" | 250x35 | column gap=2 justify=MIN align=MIN | w=fill h=hug
            - TEXT "title" | 68x17 | w=hug h=hug | color=text | "Toast title" | font=Inter Semi Bold 14
            - TEXT "message" | 250x16 | w=fill h=hug | color=text-muted | "One line of detail." | font=Inter Regular 13
          - icon/x 16px color=text-muted
  - FRAME "Examples" | 2482x290 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "stack" | 340x201 | column gap=12 justify=MIN align=MIN | w=hug h=hug
      - <Toast {"Close": true, "Message": "Lurt is ready.", "Title": "Project created", "Tone": "Success"}> 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
      - <Toast {"Close": false, "Message": "3 of 8 files.", "Title": "Uploading", "Tone": "Loading"}> 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
      - <Toast {"Message": "Check your connection.", "Close": true, "Title": "Could not save", "Tone": "Danger"}> 340x59 | row gap=12 pad=12 14 12 16 justify=MIN align=CENTER | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
