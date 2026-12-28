// How a mention and an uploaded file are written in Markdown, the same in both
// editors and in the renderer.

import type { EditorMention, EditorUploadResult } from './types';

const escapeLabel = (label: string) => label.replace(/[\\[\]]/g, '\\$&');

/** A space or a parenthesis would end the address. */
const escapeUrl = (url: string) =>
  url.replace(/[\s()<>]/g, (char) =>
    char === '(' ? '%28' : char === ')' ? '%29' : encodeURIComponent(char),
  );

export const mentionMarkdown = ({ id, label }: Pick<EditorMention, 'id' | 'label'>) =>
  `[@${escapeLabel(label)}](mention:${id})`;

/** The name and the address a finished upload goes in with. */
export function uploadedFile({ url, name }: EditorUploadResult, file: File) {
  const text = (name ?? file.name).replace(/\s+/g, ' ');
  const image = file.type.startsWith('image/');
  return { url: escapeUrl(url), name: text, image };
}

export function fileMarkdown(result: EditorUploadResult, file: File) {
  const { url, name, image } = uploadedFile(result, file);
  return `${image ? '!' : ''}[${escapeLabel(name)}](${url})`;
}
