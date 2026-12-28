'use client';

/**
 * For apps with a Content Security Policy. A few components (`Select`,
 * `ScrollArea`, `PasswordInput`) add a `<style>` element of their own. Wrap the
 * app in this to give those elements your `nonce`, or to leave them out with
 * `disableStyleElements`: Lurt's stylesheet has the same rules.
 *
 * It is Base UI's provider, so that it reaches the Base UI inside Lurt.
 */
export { CSPProvider, type CSPProviderProps } from '@base-ui/react/csp-provider';
