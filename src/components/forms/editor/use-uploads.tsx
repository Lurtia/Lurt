'use client';

// The files an editor is sending, and the rows that show them.

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { matchesAccept } from '../../../lib/accept';
import { FileRow, FileRowList, type FileRowStatus } from '../file-upload';
import type { EditorLabels } from './labels';
import type { EditorUpload, EditorUploadResult } from './types';

/** How long a finished upload shows its check before the row leaves. */
const DONE_MS = 1000;

interface Upload {
  id: string;
  file: File;
  status: FileRowStatus;
  /** Missing while nothing has reported how far it is. */
  progress: number | undefined;
}

export function useUploads({
  onUpload,
  accept,
  onUploaded,
  onUploadingChange,
}: {
  onUpload: EditorUpload | undefined;
  accept: string | undefined;
  /** Puts the file into the text. */
  onUploaded: (result: EditorUploadResult, file: File) => void;
  onUploadingChange: ((uploading: boolean) => void) | undefined;
}) {
  const prefix = useId();
  const count = useRef(0);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const running = useRef(new Map<string, AbortController>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  // Read when an upload ends, which may be many renders later.
  const latest = useRef({ onUpload, onUploaded, onUploadingChange });
  useLayoutEffect(() => {
    latest.current = { onUpload, onUploaded, onUploadingChange };
  });

  const update = useCallback(
    (id: string, change: Partial<Upload>) =>
      setUploads((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one))),
    [],
  );
  const drop = useCallback(
    (id: string) => setUploads((all) => all.filter((one) => one.id !== id)),
    [],
  );

  const send = useCallback(
    async (id: string, file: File) => {
      const upload = latest.current.onUpload;
      if (!upload) return;
      const controller = new AbortController();
      running.current.set(id, controller);
      const { signal } = controller;
      try {
        const result = await upload(file, {
          signal,
          onProgress: (progress) => {
            if (!signal.aborted) update(id, { progress });
          },
        });
        if (signal.aborted) return;
        if (!result) return drop(id);
        latest.current.onUploaded(result, file);
        update(id, { status: 'done' });
        const timer = setTimeout(() => {
          timers.current.delete(timer);
          drop(id);
        }, DONE_MS);
        timers.current.add(timer);
      } catch {
        if (!signal.aborted) update(id, { status: 'failed' });
      } finally {
        if (running.current.get(id) === controller) running.current.delete(id);
      }
    },
    [drop, update],
  );

  const add = useCallback(
    (files: readonly File[]) => {
      if (!latest.current.onUpload) return;
      const taken = files
        .filter((file) => matchesAccept(file, accept))
        .map((file) => ({
          id: `${prefix}${count.current++}`,
          file,
          status: 'uploading' as const,
          progress: undefined,
        }));
      if (taken.length === 0) return;
      setUploads((all) => [...all, ...taken]);
      for (const { id, file } of taken) void send(id, file);
    },
    [accept, prefix, send],
  );

  const remove = (id: string) => {
    running.current.get(id)?.abort();
    running.current.delete(id);
    drop(id);
  };
  const retry = (one: Upload) => {
    update(one.id, { status: 'uploading', progress: undefined });
    void send(one.id, one.file);
  };

  const uploading = uploads.some((one) => one.status === 'uploading');
  const reported = useRef(false);
  useEffect(() => {
    if (reported.current === uploading) return;
    reported.current = uploading;
    latest.current.onUploadingChange?.(uploading);
  }, [uploading]);

  useEffect(() => {
    const controllers = running.current;
    const pending = timers.current;
    return () => {
      for (const controller of controllers.values()) controller.abort();
      for (const timer of pending) clearTimeout(timer);
    };
  }, []);

  return { uploads, uploading, add, remove, retry };
}

export function UploadList({
  uploads,
  remove,
  retry,
  labels,
  disabled,
  finalFocus,
}: {
  uploads: ReturnType<typeof useUploads>['uploads'];
  remove: ReturnType<typeof useUploads>['remove'];
  retry: ReturnType<typeof useUploads>['retry'];
  labels: EditorLabels;
  disabled: boolean;
  finalFocus: React.RefObject<HTMLElement | null>;
}) {
  // A finished row leaves on its own: that is not a removal to announce.
  const finished = useRef(new Set<string>());
  useLayoutEffect(() => {
    for (const one of uploads) {
      if (one.status === 'done') finished.current.add(one.file.name);
    }
  }, [uploads]);

  return (
    <FileRowList
      aria-label={labels.uploads}
      finalFocus={finalFocus}
      removedMessage={(names) => {
        const cancelled = names.filter((name) => !finished.current.delete(name));
        return cancelled.length ? `${cancelled.join(', ')} removed` : '';
      }}
    >
      {uploads.map((one) => (
        <FileRow
          key={one.id}
          name={one.file.name}
          size={one.file.size}
          type={one.file.type}
          status={one.status}
          progress={one.progress}
          meta={
            one.status === 'uploading' && one.progress === undefined ? labels.uploading : undefined
          }
          error={labels.uploadFailed}
          disabled={disabled}
          onRemove={one.status === 'done' ? undefined : () => remove(one.id)}
          onRetry={one.status === 'failed' ? () => retry(one) : undefined}
        />
      ))}
    </FileRowList>
  );
}
