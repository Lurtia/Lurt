import type { ReactNode } from 'react';

export interface ChartTableProps {
  'aria-label'?: string | undefined;
  'aria-labelledby'?: string | undefined;
  /** Said after the name, such as the reference lines. */
  note?: string | undefined;
  columns: ReactNode[];
  rows: { key: string; cells: ReactNode[] }[];
}

/** Every value of a chart, for screen readers. */
export function ChartTable({
  'aria-label': label,
  'aria-labelledby': labelledBy,
  note,
  columns,
  rows,
}: ChartTableProps) {
  return (
    // A table is not held to the 1px of `sr-only` itself, so a box around it is.
    <div className="sr-only">
      <table aria-labelledby={labelledBy}>
        {label || note ? (
          <caption>{[labelledBy ? undefined : label, note].filter(Boolean).join('. ')}</caption>
        ) : null}
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={index} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key}>
              {cells.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={index}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
