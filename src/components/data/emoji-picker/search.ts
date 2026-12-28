import type { Emoji } from './emojis';

/** Whether the text is one emoji: a picture, a flag or a keycap, however it is put together. */
export function isEmoji(text: string): boolean {
  if (!/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(text)) return false;
  return [...new Intl.Segmenter().segment(text)].length === 1;
}

const wordsOf = (text: string) =>
  text
    .toLocaleLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);

/**
 * The emoji each word of the query finds, by the start of a word of their name
 * or keywords. An emoji typed or pasted in finds itself, offered or not.
 */
export function search(emojis: readonly Emoji[], query: string): readonly Emoji[] {
  const text = query.trim();
  if (!text) return emojis;
  if (isEmoji(text)) {
    return [emojis.find((entry) => entry.emoji === text) ?? { emoji: text, name: text }];
  }
  const asked = wordsOf(text);
  return emojis.filter(({ name, keywords = [] }) => {
    const known = [...wordsOf(name), ...keywords.flatMap(wordsOf)];
    return asked.every((word) => known.some((other) => other.startsWith(word)));
  });
}
