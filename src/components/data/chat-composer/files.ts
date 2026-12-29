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
