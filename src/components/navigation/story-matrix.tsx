// Story helper for this group: the matrix of a Figma page, with its own column
// names (Active, Current) that the shared StateMatrix does not have. Cells carry
// data-matrix="<column>" for the pseudo-states addon. Not part of the package.
import { Fragment, type ReactNode } from 'react';

export function FigmaMatrix<Column extends string, Row extends string>({
  title,
  columns,
  rows,
  columnWidth = 110,
  render,
}: {
  title: string;
  columns: readonly Column[];
  rows: readonly Row[];
  columnWidth?: number;
  render: (row: Row, column: Column) => ReactNode;
}) {
  return (
    <section className="w-max rounded-xl bg-surface p-6">
      <h2 className="mb-5 text-body-lg-semibold">{title}</h2>
      <div
        className="grid items-center gap-x-6 gap-y-7"
        style={{ gridTemplateColumns: `100px repeat(${columns.length}, ${columnWidth}px)` }}
      >
        <span />
        {columns.map((column) => (
          <span key={column} className="text-body-xs-semibold text-text-muted">
            {column}
          </span>
        ))}
        {rows.map((row) => (
          <Fragment key={row}>
            <span className="text-body-2xs text-text-muted">{row}</span>
            {columns.map((column) => (
              <div key={column} data-matrix={column.toLowerCase()} className="flex">
                {render(row, column)}
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
