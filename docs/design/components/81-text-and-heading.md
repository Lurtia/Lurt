# 81 Text and Heading

## Component API

### Heading
```json
{"name":"Heading","type":"COMPONENT_SET","properties":{"Text#25:69":{"type":"TEXT","defaultValue":"Calm interfaces"},"Level":{"type":"VARIANT","defaultValue":"Display 2XL","variantOptions":["Display 2XL","Display XL","Display LG","Display MD","Display SM","Display XS","H1","H2","H3","H4","H5","H6"]}}}
```

### Text
```json
{"name":"Text","type":"COMPONENT_SET","properties":{"Text#25:82":{"type":"TEXT","defaultValue":"Few borders, depth from shadows."},"Size":{"type":"VARIANT","defaultValue":"XL","variantOptions":["XL","LG","MD","SM","XS","2XS"]},"Weight":{"type":"VARIANT","defaultValue":"Regular","variantOptions":["Regular","Medium","Semibold"]}}}
```

### Text tone
```json
{"name":"Text tone","type":"COMPONENT_SET","properties":{"Text#25:101":{"type":"TEXT","defaultValue":"Saved two minutes ago"},"Tone":{"type":"VARIANT","defaultValue":"Default","variantOptions":["Default","Muted","Subtle","Accent","Success","Warning","Danger","Disabled"]}}}
```

## Layout tree (light; dark swaps tokens only)

- FRAME "Text and Heading / Light" | 1640x2312 | column gap=24 pad=48 48 48 48 justify=MIN align=MIN | at 0,0 | fill=bg
  - TEXT "Text and Heading" | 261x40 | w=hug h=hug | color=text | "Text and Heading" | text=display/xs
  - TEXT "Text and Heading put the type scale on real elements. The le" | 667x20 | w=hug h=hug | color=text-muted | "Text and Heading put the type scale on real elements. The level sets the look; the tag stays a choice." | text=body/md/regular
  - FRAME "Heading" | 1544x856 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Heading" | 65x24 | w=hug h=hug | color=text | "Heading" | text=heading/h5
    - FRAME "stage" | 1496x764 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "matrix" | 639x764 | w=fixed h=fixed
        - COMPONENT_SET "Heading" | 511x732 | at 128,32 | radius=4
          - COMPONENT "Level=Display 2XL" | 471x72 | row gap=0 justify=MIN align=MIN | at 20,10
            - TEXT "text" | 471x72 | w=hug h=hug | color=text | "Calm interfaces" | text=display/2xl
          - COMPONENT "Level=Display XL" | 413x64 | row gap=0 justify=MIN align=MIN | at 49,102
            - TEXT "text" | 413x64 | w=hug h=hug | color=text | "Calm interfaces" | text=display/xl
          - COMPONENT "Level=Display LG" | 354x56 | row gap=0 justify=MIN align=MIN | at 78,186
            - TEXT "text" | 354x56 | w=hug h=hug | color=text | "Calm interfaces" | text=display/lg
          - COMPONENT "Level=Display MD" | 295x48 | row gap=0 justify=MIN align=MIN | at 108,262
            - TEXT "text" | 295x48 | w=hug h=hug | color=text | "Calm interfaces" | text=display/md
          - COMPONENT "Level=Display SM" | 265x44 | row gap=0 justify=MIN align=MIN | at 123,330
            - TEXT "text" | 265x44 | w=hug h=hug | color=text | "Calm interfaces" | text=display/sm
          - COMPONENT "Level=Display XS" | 236x40 | row gap=0 justify=MIN align=MIN | at 138,394
            - TEXT "text" | 236x40 | w=hug h=hug | color=text | "Calm interfaces" | text=display/xs
          - COMPONENT "Level=H1" | 221x38 | row gap=0 justify=MIN align=MIN | at 145,454
            - TEXT "text" | 221x38 | w=hug h=hug | color=text | "Calm interfaces" | text=heading/h1
          - COMPONENT "Level=H2" | 184x32 | row gap=0 justify=MIN align=MIN | at 164,512
            - TEXT "text" | 184x32 | w=hug h=hug | color=text | "Calm interfaces" | text=heading/h2
          - COMPONENT "Level=H3" | 153x28 | row gap=0 justify=MIN align=MIN | at 179,564
            - TEXT "text" | 153x28 | w=hug h=hug | color=text | "Calm interfaces" | text=heading/h3
          - COMPONENT "Level=H4" | 138x26 | row gap=0 justify=MIN align=MIN | at 186,612
            - TEXT "text" | 138x26 | w=hug h=hug | color=text | "Calm interfaces" | text=heading/h4
          - COMPONENT "Level=H5" | 123x24 | row gap=0 justify=MIN align=MIN | at 194,658
            - TEXT "text" | 123x24 | w=hug h=hug | color=text | "Calm interfaces" | text=heading/h5
          - COMPONENT "Level=H6" | 107x20 | row gap=0 justify=MIN align=MIN | at 202,702
            - TEXT "text" | 107x20 | w=hug h=hug | color=text | "Calm interfaces" | text=heading/h6
  - FRAME "Text" | 1544x344 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Text" | 34x24 | w=hug h=hug | color=text | "Text" | text=heading/h5
    - FRAME "stage" | 1496x252 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "matrix" | 1199x252 | w=fixed h=fixed
        - COMPONENT_SET "Text" | 1119x220 | at 80,32 | radius=4
          - COMPONENT "Size=XL, Weight=Regular" | 330x30 | row gap=0 justify=MIN align=MIN | at 20,8
            - TEXT "text" | 330x30 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/xl/regular
          - COMPONENT "Size=XL, Weight=Medium" | 333x30 | row gap=0 justify=MIN align=MIN | at 390,8
            - TEXT "text" | 333x30 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/xl/medium
          - COMPONENT "Size=XL, Weight=Semibold" | 336x30 | row gap=0 justify=MIN align=MIN | at 763,8
            - TEXT "text" | 336x30 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/xl/semibold
          - COMPONENT "Size=LG, Weight=Regular" | 264x24 | row gap=0 justify=MIN align=MIN | at 53,54
            - TEXT "text" | 264x24 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/lg/regular
          - COMPONENT "Size=LG, Weight=Medium" | 266x24 | row gap=0 justify=MIN align=MIN | at 424,54
            - TEXT "text" | 266x24 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/lg/medium
          - COMPONENT "Size=LG, Weight=Semibold" | 269x24 | row gap=0 justify=MIN align=MIN | at 796,54
            - TEXT "text" | 269x24 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/lg/semibold
          - COMPONENT "Size=MD, Weight=Regular" | 231x20 | row gap=0 justify=MIN align=MIN | at 70,94
            - TEXT "text" | 231x20 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/md/regular
          - COMPONENT "Size=MD, Weight=Medium" | 233x20 | row gap=0 justify=MIN align=MIN | at 440,94
            - TEXT "text" | 233x20 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/md/medium
          - COMPONENT "Size=MD, Weight=Semibold" | 235x20 | row gap=0 justify=MIN align=MIN | at 814,94
            - TEXT "text" | 235x20 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/md/semibold
          - COMPONENT "Size=SM, Weight=Regular" | 215x18 | row gap=0 justify=MIN align=MIN | at 78,130
            - TEXT "text" | 215x18 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/sm/regular
          - COMPONENT "Size=SM, Weight=Medium" | 217x18 | row gap=0 justify=MIN align=MIN | at 448,130
            - TEXT "text" | 217x18 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/sm/medium
          - COMPONENT "Size=SM, Weight=Semibold" | 218x18 | row gap=0 justify=MIN align=MIN | at 822,130
            - TEXT "text" | 218x18 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/sm/semibold
          - COMPONENT "Size=XS, Weight=Regular" | 198x16 | row gap=0 justify=MIN align=MIN | at 86,164
            - TEXT "text" | 198x16 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/xs/regular
          - COMPONENT "Size=XS, Weight=Medium" | 200x16 | row gap=0 justify=MIN align=MIN | at 456,164
            - TEXT "text" | 200x16 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/xs/medium
          - COMPONENT "Size=XS, Weight=Semibold" | 202x16 | row gap=0 justify=MIN align=MIN | at 830,164
            - TEXT "text" | 202x16 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/xs/semibold
          - COMPONENT "Size=2XS, Weight=Regular" | 182x14 | row gap=0 justify=MIN align=MIN | at 94,197
            - TEXT "text" | 182x14 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/2xs/regular
          - COMPONENT "Size=2XS, Weight=Medium" | 183x14 | row gap=0 justify=MIN align=MIN | at 465,197
            - TEXT "text" | 183x14 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/2xs/medium
          - COMPONENT "Size=2XS, Weight=Semibold" | 185x14 | row gap=0 justify=MIN align=MIN | at 838,197
            - TEXT "text" | 185x14 | w=hug h=hug | color=text | "Few borders, depth from shadows." | text=body/2xs/semibold
  - FRAME "Text tone" | 1544x168 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Text tone" | 73x24 | w=hug h=hug | color=text | "Text tone" | text=heading/h5
    - FRAME "stage" | 1496x76 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "matrix" | 1496x76 | w=fixed h=fixed
        - COMPONENT_SET "Text tone" | 1432x44 | at 64,32 | radius=4
          - COMPONENT "Tone=Default" | 155x20 | row gap=0 justify=MIN align=MIN | at 12,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=text | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Muted" | 155x20 | row gap=0 justify=MIN align=MIN | at 191,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=text-muted | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Subtle" | 155x20 | row gap=0 justify=MIN align=MIN | at 370,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=text-subtle | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Accent" | 155x20 | row gap=0 justify=MIN align=MIN | at 549,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=accent | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Success" | 155x20 | row gap=0 justify=MIN align=MIN | at 728,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=success | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Warning" | 155x20 | row gap=0 justify=MIN align=MIN | at 907,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=warning | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Danger" | 155x20 | row gap=0 justify=MIN align=MIN | at 1086,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=danger | "Saved two minutes ago" | text=body/md/regular
          - COMPONENT "Tone=Disabled" | 155x20 | row gap=0 justify=MIN align=MIN | at 1265,12
            - TEXT "text" | 155x20 | w=hug h=hug | color=disabled-text | "Saved two minutes ago" | text=body/md/regular
  - FRAME "Examples" | 1544x668 | column gap=20 pad=24 24 24 24 justify=MIN align=MIN | w=fill h=hug | radius=24 | fill=surface
    - TEXT "Examples" | 75x24 | w=hug h=hug | color=text | "Examples" | text=heading/h5
    - FRAME "stage" | 1496x576 | column gap=32 justify=MIN align=CENTER | w=fill h=hug
      - FRAME "cards" | 912x576 | row gap=32 justify=MIN align=MIN | w=hug h=hug
        - FRAME "article" | 520x452 | column gap=12 pad=32 32 32 32 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/1
          - TEXT "Guide · 6 min read" | 117x16 | w=hug h=hug | color=accent | "Guide · 6 min read" | text=overline/md
          - TEXT "Designing with fewer borders" | 456x40 | w=fill h=hug | color=text | "Designing with fewer borders" | text=display/xs
          - TEXT "A surface, a shadow and some space separ" | 456x48 | w=fill h=hug | color=text-muted | "A surface, a shadow and some space separate things better than a line around every box." | text=body/lg/regular
          - TEXT "Start with depth" | 456x28 | w=fill h=hug | color=text | "Start with depth" | text=heading/h3
          - TEXT "Give the page one background and lift th" | 456x60 | w=fill h=hug | color=text | "Give the page one background and lift the things people act on. Two steps of shadow are usually enough, and both should follow the same light." | text=body/md/regular
          - TEXT "Then group by space" | 456x28 | w=fill h=hug | color=text | "Then group by space" | text=heading/h3
          - TEXT "Related things sit close together. Unrel" | 456x40 | w=fill h=hug | color=text | "Related things sit close together. Unrelated things get room. When the gap already says it, a divider only adds noise." | text=body/md/regular
          - FRAME "code block" | 456x44 | row gap=0 pad=12 16 12 16 justify=MIN align=MIN | w=fill h=hug | radius=8 | fill=row
            - TEXT "box-shadow: var(--elevation-2);" | 261x20 | w=hug h=hug | color=text | "box-shadow: var(--elevation-2);" | text=code/md
        - FRAME "column" | 360x576 | column gap=32 justify=MIN align=MIN | w=hug h=hug
          - FRAME "settings header" | 360x300 | column gap=16 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/1
            - TEXT "Workspace" | 66x14 | w=hug h=hug | color=text-muted | "Workspace" | text=overline/sm
            - TEXT "Billing" | 71x32 | w=hug h=hug | color=text | "Billing" | text=heading/h2
            - TEXT "Invoices go to the owner on the first da" | 312x36 | w=fill h=hug | color=text-muted | "Invoices go to the owner on the first day of each month." | text=body/sm/regular
            - FRAME "amount" | 155x66 | column gap=4 justify=MIN align=MIN | w=hug h=hug
              - TEXT "€ 240.00" | 155x44 | w=hug h=hug | color=text | "€ 240.00" | text=display/sm
              - TEXT "Due 1 June 2027" | 104x18 | w=hug h=hug | color=success | "Due 1 June 2027" | text=body/sm/medium
            - <Button {"Right icon": false, "Left icon": true, "Label": "Download invoice", "Variant": "Soft", "Size": "MD", "State": "Default"}> 174x40 | row gap=8 pad=0 16 0 16 justify=CENTER align=CENTER | w=hug h=fixed | radius=999 | fill=accent-soft
          - FRAME "truncation" | 360x244 | column gap=8 pad=24 24 24 24 justify=MIN align=MIN | w=fixed h=hug | radius=24 | fill=surface-raised | shadow=elevation/1
            - TEXT "Truncated lines" | 120x24 | w=hug h=hug | color=text | "Truncated lines" | text=heading/h5
            - FRAME "row" | 312x58 | column gap=0 pad=10 16 10 16 justify=MIN align=MIN | w=fill h=hug | radius=16 | fill=row
              - TEXT "Quarterly report, final version with a…" | 253x20 | w=hug h=hug | color=text | "Quarterly report, final version with a…" | text=body/md/medium
              - TEXT "Shared with the whole design team and tw" | 281x18 | w=hug h=hug | color=text-muted | "Shared with the whole design team and two…" | text=body/sm/regular
            - FRAME "row" | 312x58 | column gap=0 pad=10 16 10 16 justify=MIN align=MIN | w=fill h=hug | radius=16 | fill=row
              - TEXT "Notes from the onboarding interviews…" | 265x20 | w=hug h=hug | color=text | "Notes from the onboarding interviews…" | text=body/md/medium
              - TEXT "Edited yesterday by Marek Nowak and Juli" | 279x18 | w=hug h=hug | color=text-muted | "Edited yesterday by Marek Nowak and Julia…" | text=body/sm/regular
            - TEXT "One line keeps a list even. The full tex" | 312x32 | w=fill h=hug | color=text-muted | "One line keeps a list even. The full text stays one hover away." | text=body/xs/regular
