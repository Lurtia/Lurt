// What the stories of the two editors share. Not part of the library.

import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { EditorCommand, EditorMention, EditorUpload } from './types';

export const people: EditorMention[] = [
  { id: 'ada', label: 'Ada Lovelace', description: 'ada@example.com' },
  { id: 'alan', label: 'Alan Turing', description: 'alan@example.com' },
  { id: 'grace', label: 'Grace Hopper', description: 'grace@example.com' },
  { id: 'katherine', label: 'Katherine Johnson', description: 'katherine@example.com' },
  { id: 'margaret', label: 'Margaret Hamilton', description: 'margaret@example.com' },
];

export const commands: EditorCommand[] = [
  {
    id: 'signature',
    label: 'Signature',
    keywords: 'sign off regards',
    insert: 'Best regards,\nThe team',
    icon: <Sparkles />,
  },
];

/** An upload that takes a second and reports it. A file named `fail…` fails once. */
export function createUpload(duration = 1200): EditorUpload {
  const failed = new Set<string>();
  return (file, { signal, onProgress }) =>
    new Promise((resolve, reject) => {
      let step = 0;
      const timer = setInterval(() => {
        step++;
        onProgress(step * 10);
        if (step < 10) return;
        clearInterval(timer);
        if (file.name.startsWith('fail') && !failed.has(file.name)) {
          failed.add(file.name);
          reject(new Error('The upload failed.'));
        } else {
          resolve({ url: `https://files.example.com/${encodeURIComponent(file.name)}` });
        }
      }, duration / 10);
      signal.addEventListener('abort', () => clearInterval(timer));
    });
}

/** Mentions that arrive a moment after they are asked for, as from a server. */
export function useSearch(delay = 600) {
  const [mentions, setMentions] = useState<EditorMention[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const search = (query: string | null) => {
    clearTimeout(timer.current);
    if (query === null) return setLoading(false);
    setLoading(true);
    timer.current = setTimeout(() => {
      const needle = query.toLowerCase();
      setMentions(people.filter((person) => person.label.toLowerCase().includes(needle)));
      setLoading(false);
    }, delay);
  };
  return { mentions, loading, search };
}
