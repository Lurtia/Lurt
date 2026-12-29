// Where a character of a textarea is, measured on an invisible copy of it.

/** The styles that decide where a character falls. */
const mirrored = [
  'boxSizing',
  'width',
  'direction',
  'textAlign',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontVariant',
  'fontWeight',
  'fontStretch',
  'lineHeight',
  'letterSpacing',
  'wordSpacing',
  'textIndent',
  'textTransform',
  'tabSize',
  'whiteSpace',
  'wordBreak',
  'overflowWrap',
] as const;

/** The box of the character at `offset`, in the viewport. */
export function caretRect(field: HTMLTextAreaElement, offset: number): DOMRect {
  const style = getComputedStyle(field);
  const mirror = document.createElement('div');
  mirror.setAttribute('aria-hidden', 'true');
  for (const name of mirrored) mirror.style[name] = style[name];
  Object.assign(mirror.style, {
    position: 'fixed',
    visibility: 'hidden',
    top: '0',
    left: '0',
    height: 'auto',
    overflow: 'hidden',
    pointerEvents: 'none',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
  });
  mirror.textContent = field.value.slice(0, offset);
  const marker = document.createElement('span');
  // A character to measure; without one an empty line has no height.
  marker.textContent = field.value.slice(offset, offset + 1).trim() || '.';
  mirror.append(marker);
  document.body.append(mirror);
  const box = field.getBoundingClientRect();
  const edge = (width: string) => Number.parseFloat(width) || 0;
  const top = box.top + edge(style.borderTopWidth) + marker.offsetTop - field.scrollTop;
  const left = box.left + edge(style.borderLeftWidth) + marker.offsetLeft - field.scrollLeft;
  const rect = new DOMRect(left, top, marker.offsetWidth, marker.offsetHeight);
  mirror.remove();
  return rect;
}
