/**
 * Whether the element has the focus. It is asked of the root of the element: in a
 * shadow root the document knows only the host. It still has the focus on the
 * blur that another window causes.
 */
export const hasFocus = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement === element;
