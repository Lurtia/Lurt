// Not a client module: a Server Component may call these.

import { matchesAccept } from '../../../lib/accept';

/** Why a file was not taken: its type, its size, or there was no room for it. */
export type FileRejectionReason = 'type' | 'size' | 'count';

/** A file that was turned down. */
export interface FileRejection {
  file: File;
  /** The first of type, size and count that it did not pass. */
  reason: FileRejectionReason;
}

/** What a `Dropzone` takes. */
export interface FileLimits {
  /** As the `accept` of a file input: extensions, MIME types and `image/*`. */
  accept?: string | undefined;
  /** In bytes. */
  maxSize?: number | undefined;
  /** How many files may be held at once, with `multiple`. */
  maxFiles?: number | undefined;
  /** Several files, or one that each choice replaces. */
  multiple: boolean;
}

/**
 * Splits `incoming` into what can join the `held` files and what cannot, and
 * why. A single file replaces the one held, so it has room.
 */
export function sortFiles(
  incoming: readonly File[],
  held: number,
  { accept, maxSize, maxFiles, multiple }: FileLimits,
) {
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  const room = multiple ? (maxFiles ?? Infinity) - held : Math.min(maxFiles ?? 1, 1);
  for (const file of incoming) {
    const reason = !matchesAccept(file, accept)
      ? 'type'
      : maxSize !== undefined && file.size > maxSize
        ? 'size'
        : accepted.length >= room
          ? 'count'
          : undefined;
    if (reason) rejected.push({ file, reason });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

/** The English error a `Dropzone` shows for files it did not take. */
export function defaultRejectionMessage(
  rejections: readonly FileRejection[],
  { maxFiles, multiple }: FileLimits,
) {
  const [first, ...rest] = rejections;
  if (!first) return '';
  if (rest.some(({ reason }) => reason !== first.reason)) return 'Some files could not be added';
  const several = rest.length > 0;
  if (first.reason === 'size')
    return several ? 'These files are too large' : 'This file is too large';
  if (first.reason === 'type') {
    return several ? 'These file types are not supported' : 'This file type is not supported';
  }
  if (!multiple || maxFiles === 1) return 'Choose only one file';
  return maxFiles === undefined ? 'Too many files' : `You can add up to ${maxFiles} files`;
}

const units = ['kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/**
 * A size in bytes as text, such as `2.4 MB`, in steps of 1024. The locale is
 * fixed unless given, so that the server and the browser write the same.
 */
export function formatFileSize(bytes: number, locales: Intl.LocalesArgument = 'en-US') {
  let value = Number.isFinite(bytes) ? Math.max(bytes, 0) : 0;
  let step = 0;
  // 1023.6 KB is written as 1 MB, not as 1,024 KB.
  while (Math.round(value) >= 1024 && step < units.length) {
    value /= 1024;
    step += 1;
  }
  if (step === 0) return `${new Intl.NumberFormat(locales).format(Math.round(value))} B`;
  return new Intl.NumberFormat(locales, {
    style: 'unit',
    unit: units[step - 1]!,
    unitDisplay: 'short',
    maximumFractionDigits: value < 9.95 ? 1 : 0,
  }).format(value);
}
