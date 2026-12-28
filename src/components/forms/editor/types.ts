import type { ReactNode } from 'react';

/** A person, or anything else, that `@` offers. */
export interface EditorMention {
  /** Goes into the text, `[@Name](mention:id)`: no spaces or parentheses. */
  id: string;
  /** The name, shown in the list and in the text. */
  label: string;
  /** Said after the name in the list, such as an e-mail address. */
  description?: string;
  /** Before the name in the list. @default an avatar with the initials */
  icon?: ReactNode;
}

/** A command of your own in the `/` menu. */
export interface EditorCommand {
  /** Tells the command from the others; one of a built-in command replaces it. */
  id: string;
  /** Shown in the list, and what typing after `/` searches. */
  label: string;
  /** Other words that find it. */
  keywords?: string;
  /** Said quietly after the label, such as a shortcut. */
  hint?: string;
  icon?: ReactNode;
  /** Markdown put where the `/` and what followed it were. */
  insert?: string;
  /** Called when the command is picked, after the `/` is taken out. */
  onSelect?: () => void;
}

/** What an upload ends with. */
export interface EditorUploadResult {
  /** Where the file is now. It goes into the text. */
  url: string;
  /** The text of the link, or of the image. @default the name of the file */
  name?: string;
}

/**
 * Sends one file wherever it is kept. The editor shows it while it goes, and
 * puts a link to the result into the text, or the image itself for an image.
 * Resolve with `null` to put nothing in; reject to offer a retry.
 */
export type EditorUpload = (
  file: File,
  options: {
    /** Aborted when the upload is cancelled or the editor goes away. */
    signal: AbortSignal;
    /** How much is sent, from 0 to 100. */
    onProgress: (percent: number) => void;
  },
) => Promise<EditorUploadResult | null | undefined>;
