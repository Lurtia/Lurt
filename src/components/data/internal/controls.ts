/** What a click or a key press belongs to itself, not to the row around it. */
export const controls = [
  'a, button, input, label, select, textarea, summary, [contenteditable="true"]',
  '[role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"]',
  '[role="combobox"], [role="slider"], [role="tab"], [role^="menuitem"]',
].join(', ');
