'use client';

import { useContext, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { TablePerson } from './table-cell';
import { StackedRowContext, TableContext } from './table-context';
import { TableRow, type TableRowProps } from './table-row';
import { RowCheckbox } from './table-selection';

export interface TableStackedRowProps extends Omit<TableRowProps, 'check'> {
  /** An `<Avatar size="lg" />`. */
  avatar?: ReactNode;
  /** As text, it also names the row's checkbox; otherwise give `label`. */
  name: ReactNode;
  /** The line under the name. */
  description?: ReactNode;
  /** Buttons at the end of the first line. */
  actions?: ReactNode;
  /** A second line: status, role. */
  children?: ReactNode;
}

/** A person row for narrow screens. Use it in a `TableBody` without a header. */
export function TableStackedRow({
  avatar,
  name,
  description,
  actions,
  children,
  value,
  label = typeof name === 'string' ? name : undefined,
  disabled = false,
  ...props
}: TableStackedRowProps) {
  const { selection } = useContext(TableContext);
  const selectable = value !== undefined && Boolean(selection?.renderCheckbox);

  return (
    <StackedRowContext.Provider value>
      <TableRow {...props} {...(value === undefined ? {} : { value })} disabled={disabled}>
        <div role="cell" className="flex min-w-0 flex-col gap-2 p-3">
          <div className="flex items-center gap-3">
            {selectable ? (
              <RowCheckbox value={value!} label={label ?? value!} disabled={disabled} />
            ) : null}
            <TablePerson
              avatar={avatar}
              name={name}
              description={description}
              className="flex-1"
            />
            {actions}
          </div>
          {children ? (
            <div
              className={cn(
                'flex flex-wrap items-center gap-2 text-body-sm wrap-anywhere text-text-muted',
                // Under the avatar: past the checkbox and its gap.
                selectable && 'ps-8',
              )}
            >
              {children}
            </div>
          ) : null}
        </div>
      </TableRow>
    </StackedRowContext.Provider>
  );
}
