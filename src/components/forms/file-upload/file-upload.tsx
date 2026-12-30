'use client';

import {
  useCallback,
  useContext,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { InField } from '../field/in-field';
import { useFormReset } from '../select/use-form-reset';
import { Dropzone, type DropzoneProps } from './dropzone';
import { FileRow, type FileRowProps } from './file-row';
import { FileRowList, type FileMessages } from './file-row-list';

/**
 * What a `FileUpload` is told about one of its files: the props of its row,
 * above all `status`, `progress` and `error`.
 */
export type FileRowState = Partial<Omit<FileRowProps, 'name' | 'onRemove' | 'onRetry' | 'ref'>>;

/**
 * The props of a `Dropzone`, which get all but `className`, `style` and `ref`:
 * those go on the element around the dropzone and the list.
 */
export interface FileUploadProps extends Omit<DropzoneProps, 'ref'>, FileMessages {
  /** The name of the list of files. @default 'Files' */
  listLabel?: string;
  /**
   * The state of the row of each file. Without it a file is shown as `done`.
   * @example (file) => uploads.get(file) // { status: 'uploading', progress: 40 }
   */
  getFileState?: (file: File) => FileRowState | undefined;
  /** Called when a row asks for its file to be removed, or its upload cancelled. */
  onFileRemove?: (file: File) => void;
  /** Gives failed rows a retry button. */
  onFileRetry?: (file: File) => void;
  /** The element around the dropzone and the list. */
  ref?: Ref<HTMLDivElement>;
}

const none: readonly File[] = [];

/**
 * A file has nothing to tell two of one name apart, so each object gets a
 * number. The numbers are this upload's own and follow the order of its files:
 * the rows carry them in the markup, which the server and the browser have to
 * write the same.
 */
function fileNumbers() {
  const numbers = new WeakMap<File, number>();
  let last = 0;
  return (file: File) => {
    let number = numbers.get(file);
    if (number === undefined) numbers.set(file, (number = ++last));
    return number;
  };
}

/**
 * A `Dropzone` with a `FileRow` for each file it holds. It keeps the files, in a
 * native file input that a form submits, and leaves the uploading to you: start
 * it in `onFilesAdded`, and report it in `getFileState`.
 */
export function FileUpload({
  value: valueProp,
  defaultValue,
  onValueChange,
  listLabel,
  getFileState,
  onFileRemove,
  onFileRetry,
  addedMessage,
  removedMessage,
  uploadedMessage,
  failedMessage,
  inputRef,
  buttonRef,
  disabled,
  className,
  style,
  ref,
  ...props
}: FileUploadProps) {
  const [own, setOwn] = useState<readonly File[]>(defaultValue ?? none);
  const files = valueProp ?? own;
  const [numberOf] = useState(fileNumbers);
  // A disabled Field turns the rows off too; a <fieldset> does that by itself.
  const off = Boolean(useContext(InField)?.disabled) || disabled;

  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  const button = useRef<HTMLButtonElement | null>(null);
  const setButton = useCallback(
    (element: HTMLButtonElement | null) => {
      button.current = element;
      if (typeof buttonRef === 'function') buttonRef(element);
      else if (buttonRef) buttonRef.current = element;
    },
    [buttonRef],
  );
  const setInput = useFormReset(inputRef, () => setOwn(defaultValue ?? none));

  const change = (next: File[]) => {
    setOwn(next);
    onValueChange?.(next);
  };

  const repeats = new Map<File, number>();

  return (
    <div
      ref={root}
      className={cn('flex w-full flex-col', className)}
      style={style as CSSProperties}
    >
      <Dropzone
        {...props}
        value={files}
        onValueChange={change}
        disabled={disabled}
        inputRef={setInput}
        buttonRef={setButton}
      />
      <FileRowList
        aria-label={listLabel}
        finalFocus={button}
        addedMessage={addedMessage}
        removedMessage={removedMessage}
        uploadedMessage={uploadedMessage}
        failedMessage={failedMessage}
        className="pt-3 motion-file-list data-empty:pt-0"
      >
        {files.map((file, index) => {
          const repeat = repeats.get(file) ?? 0;
          repeats.set(file, repeat + 1);
          const state = getFileState?.(file);
          return (
            <FileRow
              key={`${numberOf(file)}-${repeat}`}
              name={file.name}
              size={file.size}
              type={file.type}
              status="done"
              {...state}
              disabled={off || state?.disabled}
              onRemove={() => {
                change(files.filter((_, other) => other !== index));
                onFileRemove?.(file);
              }}
              onRetry={onFileRetry && (() => onFileRetry(file))}
            />
          );
        })}
      </FileRowList>
    </div>
  );
}
