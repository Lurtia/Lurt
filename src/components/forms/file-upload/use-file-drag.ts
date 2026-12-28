'use client';

import { useCallback, useEffect, useRef, useState, type DragEvent, type RefObject } from 'react';

const holdsFiles = (data: DataTransfer | null) => Array.from(data?.types ?? []).includes('Files');

/** The dropped files, without the folders, which a browser lists as empty files. */
function filesOf(data: DataTransfer) {
  const folders = new Set(
    Array.from(data.items ?? [])
      .filter((item) => item.kind === 'file')
      .flatMap((item, index) => (item.webkitGetAsEntry?.()?.isDirectory ? [index] : [])),
  );
  return Array.from(data.files).filter((_, index) => !folders.has(index));
}

/**
 * Follows files dragged over `target`. A drag of anything else, such as text, is
 * left alone. While files are over it the element keeps its height, so that
 * what shrinks inside cannot slip out from under the pointer and start a loop of
 * leaving and coming back.
 */
export function useFileDrag(
  target: RefObject<HTMLElement | null>,
  { disabled, onDrop }: { disabled: boolean; onDrop: (files: File[]) => void },
) {
  const [over, setOver] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const end = useCallback(() => {
    clearTimeout(timer.current);
    setOver(false);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // A leave can go unreported: the pointer is then over another element, or the
  // drag has ended somewhere else.
  useEffect(() => {
    const element = target.current;
    if (!over || !element) return;
    const doc = element.ownerDocument;
    const elsewhere = (event: Event) => {
      // The path, not the target: in a shadow root that is only the host.
      if (!event.composedPath().includes(element)) end();
    };
    doc.addEventListener('dragover', elsewhere, true);
    doc.addEventListener('drop', end, true);
    doc.addEventListener('dragend', end, true);
    return () => {
      doc.removeEventListener('dragover', elsewhere, true);
      doc.removeEventListener('drop', end, true);
      doc.removeEventListener('dragend', end, true);
    };
  }, [target, over, end]);

  // The height is let go once what is inside has grown back into it.
  useEffect(() => {
    const element = target.current;
    if (over || !element?.style.minHeight) return;
    let cancelled = false;
    const running = (element.getAnimations?.({ subtree: true }) ?? []).filter(
      (animation) => animation.effect?.getComputedTiming().endTime !== Infinity,
    );
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (!cancelled) element.style.minHeight = '';
    });
    return () => {
      cancelled = true;
    };
  }, [target, over]);

  const enter = (event: DragEvent<HTMLElement>) => {
    if (!holdsFiles(event.dataTransfer)) return;
    // Taken even when disabled, or the browser would open the file.
    event.preventDefault();
    event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    clearTimeout(timer.current);
    if (disabled || over) return;
    const element = event.currentTarget;
    if (element.offsetHeight) element.style.minHeight = `${element.offsetHeight}px`;
    setOver(true);
  };

  return {
    over: over && !disabled,
    handlers: {
      onDragEnter: enter,
      onDragOver: enter,
      onDragLeave(event: DragEvent<HTMLElement>) {
        const element = event.currentTarget;
        const next = event.relatedTarget as Node | null;
        // Onto one of its own parts.
        if (next && element.contains(next)) return;
        if (!next) {
          const box = element.getBoundingClientRect();
          const inside =
            event.clientX > box.left &&
            event.clientX < box.right &&
            event.clientY > box.top &&
            event.clientY < box.bottom;
          // Not every browser says where the pointer went. While it stays, the
          // next dragover comes within this time.
          if (inside) {
            clearTimeout(timer.current);
            timer.current = setTimeout(end, 700);
            return;
          }
        }
        end();
      },
      onDrop(event: DragEvent<HTMLElement>) {
        if (!holdsFiles(event.dataTransfer)) return;
        event.preventDefault();
        end();
        if (!disabled) onDrop(filesOf(event.dataTransfer));
      },
    },
  };
}

/**
 * Stops the browser from opening a file that is dropped beside a drop target,
 * which would leave the page and lose what is in it. Other drop targets and file
 * inputs, which take the drop themselves, are left alone.
 */
export function usePageDropGuard(target: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const doc = target.current?.ownerDocument;
    if (!enabled || !doc) return;
    const guard = (event: globalThis.DragEvent) => {
      if (event.defaultPrevented || !holdsFiles(event.dataTransfer)) return;
      const [on] = event.composedPath();
      if (on instanceof HTMLInputElement && on.type === 'file') return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
    };
    doc.addEventListener('dragover', guard);
    doc.addEventListener('drop', guard);
    return () => {
      doc.removeEventListener('dragover', guard);
      doc.removeEventListener('drop', guard);
    };
  }, [target, enabled]);
}
