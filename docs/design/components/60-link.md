# 60 Link

## Component API

### Link
```json
{"name":"Link","type":"COMPONENT_SET","properties":{"Label#14:2187":{"type":"TEXT","defaultValue":"Read the docs"},"Type":{"type":"VARIANT","defaultValue":"Inline","variantOptions":["Inline","Quiet","External","Arrow"]},"State":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Hover","Focus","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Link / Light" | 1016x845 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Link" | 65x39 | w=hug h=hug | color=text | "Link" | font=Inter Semi Bold 32
  - TEXT "Text that takes you somewhere. Hover gets a soft pill instead of an underline." | 511x17 | w=hug h=hug | color=text-muted | "Text that takes you somewhere. Hover gets a soft pill instead of an underline." | font=Inter Regular 14
  - FRAME "Link" | 920x373 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Link" | 35x21 | w=hug h=hug | color=text | "Link" | font=Inter Semi Bold 17
    - FRAME "matrix" | 866x284 | w=fixed h=fixed
      - COMPONENT_SET "Link" | 696x256 | at 170,28 | radius=5 | clip
        - COMPONENT "Type=Inline, State=Default" | 112x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 16,16 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Inline, State=Hover" | 112x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 182,16 | radius=999 | fill=accent-soft
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Inline, State=Focus" | 116x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 348,16 | radius=999 | fill=accent-soft | stroke=accent 2 inside
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Inline, State=Disabled" | 112x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 514,16 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=disabled-text | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Quiet, State=Default" | 112x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 16,72 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=text | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Quiet, State=Hover" | 112x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 182,72 | radius=999 | fill=accent-soft
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Quiet, State=Focus" | 116x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 348,72 | radius=999 | fill=accent-soft | stroke=accent 2 inside
          - TEXT "label" | 96x17 | w=hug h=hug | color=text | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=Quiet, State=Disabled" | 112x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 514,72 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=disabled-text | "Read the docs" | font=Inter Medium 14
        - COMPONENT "Type=External, State=Default" | 130x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 16,128 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
          - icon/external-link 14px color=accent
        - COMPONENT "Type=External, State=Hover" | 130x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 182,128 | radius=999 | fill=accent-soft
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
          - icon/external-link 14px color=accent
        - COMPONENT "Type=External, State=Focus" | 134x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 348,128 | radius=999 | fill=accent-soft | stroke=accent 2 inside
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
          - icon/external-link 14px color=accent
        - COMPONENT "Type=External, State=Disabled" | 130x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 514,128 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=disabled-text | "Read the docs" | font=Inter Medium 14
          - icon/external-link 14px color=disabled-text
        - COMPONENT "Type=Arrow, State=Default" | 130x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 16,184 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
          - icon/arrow-right 14px color=accent
        - COMPONENT "Type=Arrow, State=Hover" | 130x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 182,184 | radius=999 | fill=accent-soft
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
          - icon/arrow-right 14px color=accent
        - COMPONENT "Type=Arrow, State=Focus" | 134x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 348,184 | radius=999 | fill=accent-soft | stroke=accent 2 inside
          - TEXT "label" | 96x17 | w=hug h=hug | color=accent | "Read the docs" | font=Inter Medium 14
          - icon/arrow-right 14px color=accent
        - COMPONENT "Type=Arrow, State=Disabled" | 130x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | at 514,184 | radius=999
          - TEXT "label" | 96x17 | w=hug h=hug | color=disabled-text | "Read the docs" | font=Inter Medium 14
          - icon/arrow-right 14px color=disabled-text
  - FRAME "Examples" | 920x248 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 80x21 | w=hug h=hug | color=text | "Examples" | font=Inter Semi Bold 17
    - FRAME "examples" | 872x159 | row gap=32 justify=MIN align=MIN | w=hug h=hug
      - FRAME "text" | 360x127 | column gap=8 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - TEXT "Invite your team" | 125x19 | w=hug h=hug | color=text | "Invite your team" | font=Inter Semi Bold 16
        - TEXT "Everyone you invite can see shared projects." | 274x16 | w=hug h=hug | color=text-muted | "Everyone you invite can see shared projects." | font=Inter Regular 13
        - FRAME "links" | 228x28 | row gap=8 justify=MIN align=CENTER | w=hug h=hug
          - FRAME "link" | 120x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 86x17 | w=hug h=hug | color=accent | "Invite people" | font=Inter Medium 14
            - icon/arrow-right 14px color=accent
          - FRAME "link" | 100x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
            - TEXT "label" | 84x17 | w=hug h=hug | color=text | "Skip for now" | font=Inter Medium 14
      - FRAME "footer" | 480x159 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=soft/4 | clip
        - FRAME "columns" | 352x111 | row gap=48 justify=MIN align=MIN | w=hug h=hug
          - FRAME "Product" | 102x111 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - FRAME "title" | 62x21 | row gap=0 pad=0 8 6 8 justify=MIN align=CENTER | w=hug h=hug
              - TEXT "Product" | 46x15 | w=hug h=hug | color=text-subtle | "Product" | font=Inter Semi Bold 12
            - FRAME "link" | 102x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 86x17 | w=hug h=hug | color=text | "Components" | font=Inter Medium 14
            - FRAME "link" | 65x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 49x17 | w=hug h=hug | color=text | "Tokens" | font=Inter Medium 14
            - FRAME "link" | 89x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 73x17 | w=hug h=hug | color=text | "Changelog" | font=Inter Medium 14
          - FRAME "Resources" | 82x111 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - FRAME "title" | 78x21 | row gap=0 pad=0 8 6 8 justify=MIN align=CENTER | w=hug h=hug
              - TEXT "Resources" | 62x15 | w=hug h=hug | color=text-subtle | "Resources" | font=Inter Semi Bold 12
            - FRAME "link" | 50x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 34x17 | w=hug h=hug | color=text | "Docs" | font=Inter Medium 14
            - FRAME "link" | 63x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 47x17 | w=hug h=hug | color=text | "Guides" | font=Inter Medium 14
            - FRAME "link" | 82x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 48x17 | w=hug h=hug | color=accent | "GitHub" | font=Inter Medium 14
              - icon/external-link 14px color=accent
          - FRAME "Company" | 72x111 | column gap=2 justify=MIN align=MIN | w=hug h=hug
            - FRAME "title" | 72x21 | row gap=0 pad=0 8 6 8 justify=MIN align=CENTER | w=hug h=hug
              - TEXT "Company" | 56x15 | w=hug h=hug | color=text-subtle | "Company" | font=Inter Semi Bold 12
            - FRAME "link" | 57x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 41x17 | w=hug h=hug | color=text | "About" | font=Inter Medium 14
            - FRAME "link" | 66x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 50x17 | w=hug h=hug | color=text | "Privacy" | font=Inter Medium 14
            - FRAME "link" | 58x28 | row gap=4 pad=0 8 0 8 justify=MIN align=CENTER | w=hug h=fixed | radius=999
              - TEXT "label" | 42x17 | w=hug h=hug | color=text | "Terms" | font=Inter Medium 14
