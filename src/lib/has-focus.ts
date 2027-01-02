/**
 * Whether the element has the focus. It is asked of the root of the element: in a
 * shadow root the document knows only the host. It still has the focus on the
 * blur that another window causes.
 */
export const hasFocus = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement === element;

/** The element that has the focus, followed into the shadow roots that hold it. */
export const focusedElement = (document: Document) => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
};

/**
 * What has the focus in the root of the element, the document or a shadow root,
 * to ask whether it is in a part of that element.
 */
export const activeElementOf = (element: Node) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement ?? null;
