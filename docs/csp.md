# Content Security Policy

Lurt works under a policy without `'unsafe-inline'` for scripts and `<style>` elements. It adds no scripts, loads nothing from other hosts, and its styles are one stylesheet (with `fonts.css`, the fonts are files of your own app: `font-src 'self'`).

## Style elements

`Select`, `ScrollArea` and `PasswordInput`, and so `InputAddonSelect` and `VirtualList`, add a small `<style>` element of their own, through [Base UI](https://base-ui.com/react/utils/csp-provider). A policy such as `style-src 'self'` refuses it. Wrap the app in `CSPProvider` and either leave them out, since Lurt's stylesheet has the same rules:

```tsx
import { CSPProvider } from '@lurtia/lurt';

<CSPProvider disableStyleElements>
  <App />
</CSPProvider>;
```

or give them the nonce of the request, with `style-src 'self' 'nonce-…'`:

```tsx
<CSPProvider nonce={nonce}>
  <App />
</CSPProvider>
```

`RichTextEditor` needs neither: the rules of its editor are in the stylesheet, and it adds no element. A table inside it writes `style` attributes for its column widths, which `style-src-attr 'unsafe-inline'` allows.

Use the `CSPProvider` of Lurt: one from another copy of Base UI does not reach the components.

## Server rendering

- **Style attributes.** Server HTML carries `style="…"` attributes (positions, sizes, custom properties), and a nonce cannot cover an attribute. Add `style-src-attr 'unsafe-inline'`. What renders in the browser sets styles through the CSSOM, which the policy allows.
- **A nonce while streaming.** React puts a server-rendered `<style>` element in its own group, and needs the same nonce as a render option: `renderToPipeableStream(app, { nonce: { script: nonce, style: nonce } })`. A string there covers scripts only, and the elements arrive without a nonce. With `disableStyleElements` there is nothing to set up.

## A policy that works

```
default-src 'self';
script-src 'self' 'nonce-{nonce}';
style-src 'self';
style-src-attr 'unsafe-inline';
```

With `disableStyleElements`. Your framework's own inline scripts decide what `script-src` needs.
