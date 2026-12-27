// Story helper: lays components out like the matrix on a Figma page, one row per
// variant and one column per state, so a story can be compared with its
// screenshot. Not part of the package.
import { Fragment, type ReactNode } from 'react';

export type MatrixState = 'default' | 'hover' | 'pressed' | 'focus' | 'disabled' | 'loading';

/** Spread into `parameters`: forces :hover, :active and focus in their columns. */
export const pseudoStates = {
  pseudo: {
    hover: ["[data-matrix='hover'] > *"],
    active: ["[data-matrix='pressed'] > *"],
    focusVisible: ["[data-matrix='focus'] > *"],
  },
};

export function StateMatrix<Row extends string>({
  title,
  rows,
  states,
  render,
}: {
  title: string;
  rows: readonly Row[];
  states: readonly MatrixState[];
  render: (row: Row, state: MatrixState) => ReactNode;
}) {
  return (
    <section className="w-max rounded-xl bg-surface p-6">
      <h2 className="text-body-lg-semibold mb-5">{title}</h2>
      <div
        className="grid items-center gap-x-6 gap-y-4"
        style={{ gridTemplateColumns: `100px repeat(${states.length}, 104px)` }}
      >
        <span />
        {states.map((state) => (
          <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
            {state}
          </span>
        ))}
        {rows.map((row) => (
          <Fragment key={row}>
            <span className="text-body-2xs text-text-muted">{row}</span>
            {states.map((state) => (
              <div key={state} data-matrix={state} className="flex">
                {render(row, state)}
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
