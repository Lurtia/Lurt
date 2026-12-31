'use client';

// The files an editor is sending, and the rows that show them.

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { matchesAccept } from '../../../lib/accept';
import { FileRow, FileRowList, formatFileSize, type FileRowStatus } from '../file-upload';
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
  editable,
  onUpload,
  accept,
  onUploaded,
  onUploadingChange,
}: {
  /** Neither `disabled` nor `readOnly`: the text may change. */
  editable: boolean;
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
  // Sent, and waiting for an editor that may be changed.
  const held = useRef(new Map<string, { result: EditorUploadResult; file: File }>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  // Read when an upload ends, which may be many renders later.
  const latest = useRef({ editable, onUpload, onUploaded, onUploadingChange });
  useLayoutEffect(() => {
    latest.current = { editable, onUpload, onUploaded, onUploadingChange };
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

  /** Puts a file that has been sent into the text, and lets its row go. */
  const land = useCallback(
    (id: string, result: EditorUploadResult, file: File) => {
      latest.current.onUploaded(result, file);
      update(id, { status: 'done' });
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        drop(id);
      }, DONE_MS);
      timers.current.add(timer);
    },
    [drop, update],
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
        if (latest.current.editable) land(id, result, file);
        else {
          held.current.set(id, { result, file });
          update(id, { progress: 100 });
        }
      } catch {
        if (!signal.aborted) update(id, { status: 'failed' });
      } finally {
        if (running.current.get(id) === controller) running.current.delete(id);
      }
    },
    [drop, land, update],
  );

  // What arrived while the editor could not be changed goes in once it can.
  useEffect(() => {
    if (!editable) return;
    // Not from inside React's commit: there a field is put back to its old value
    // after each edit, and the next file would write over the one before.
    queueMicrotask(() => {
      for (const [id, { result, file }] of held.current) {
        if (!latest.current.editable) return;
        held.current.delete(id);
        land(id, result, file);
      }
    });
  }, [editable, land]);

  const add = useCallback(
    (files: readonly File[]) => {
      if (!latest.current.editable || !latest.current.onUpload) return;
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
    held.current.delete(id);
    drop(id);
  };
  const retry = (one: Upload) => {
    if (!latest.current.onUpload) return;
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
    const waiting = held.current;
    return () => {
      waiting.clear();
      for (const controller of controllers.values()) controller.abort();
      for (const timer of pending) clearTimeout(timer);
      // Nothing is being sent any more: the parent hears the end of it too.
      if (!reported.current) return;
      reported.current = false;
      latest.current.onUploadingChange?.(false);
    };
  }, []);

  // Without both there is nothing a retry could do, and no button for it.
  return { uploads, uploading, add, remove, retry: editable && onUpload ? retry : undefined };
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
      addedMessage={labels.filesAdded}
      removedMessage={(names) => {
        const cancelled = names.filter((name) => !finished.current.delete(name));
        return cancelled.length ? labels.filesRemoved(cancelled) : '';
      }}
      uploadedMessage={labels.filesUploaded}
      failedMessage={labels.filesFailed}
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
          formatProgress={(percent, size) =>
            labels.uploadProgress(
              percent,
              formatFileSize((size! * percent) / 100),
              formatFileSize(size!),
            )
          }
          error={labels.uploadFailed}
          cancelLabel={labels.cancelUpload}
          removeLabel={labels.removeUpload}
          retryLabel={labels.retryUpload}
          doneLabel={labels.uploaded}
          disabled={disabled}
          onRemove={one.status === 'done' ? undefined : () => remove(one.id)}
          onRetry={retry && one.status === 'failed' ? () => retry(one) : undefined}
        />
      ))}
    </FileRowList>
  );
}
