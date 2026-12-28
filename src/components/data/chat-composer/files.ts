/** Whether `file` is one of those the `accept` of a file input asks for. */
export function accepts(file: File, accept: string | undefined) {
  const rules = (accept ?? '')
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/**
 * The files of a paste that is meant as files. An application may put a picture
 * of the copied text next to the text itself: that is a paste of text. A copied
 * file comes with nothing but its name.
 */
export function pastedFiles(data: DataTransfer) {
  const files = Array.from(data.files);
  const text = data.getData('text/plain').trim();
  const names = files.map((file) => file.name);
  return text && !text.split(/[\r\n]+/).every((line) => names.includes(line)) ? [] : files;
}
