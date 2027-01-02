import type { ComponentProps, ReactNode } from 'react';

/** One set of values: a colour, a label in the legend and a column of the table. */
export interface ChartSeries {
  /** Finds the series' values in the data. */
  key: string;
  /** The name of the series, shown in the legend, the tooltip and the table. */
  label: string;
  /**
   * Any CSS colour. Without one the first three series take `chart-1` to
   * `chart-3` and any further one is grey: colours are never repeated. A series
   * keeps its colour when others come and go.
   */
  color?: string;
}

/** One category of a bar or line chart. */
export interface ChartDatum {
  /** Names the category on the axis: "Oct". */
  label: string;
  /** A longer name for the tooltip and the table: "October". @default label */
  title?: string;
  /** Follows the category when the data changes. @default label */
  key?: string;
  /** By series key. `null` or missing is no value, not zero. */
  values: Readonly<Record<string, number | null | undefined>>;
}

/** A dashed horizontal line across a chart, such as a target or a median. */
export interface ChartReference {
  /** Follows the line when the references change. @default label */
  key?: string;
  value: number;
  label: string;
}

export interface ChartBaseProps extends Omit<
  ComponentProps<'div'>,
  'children' | 'onSelect' | 'title'
> {
  /**
   * The height of the plot in px, the x axis included.
   *
   * With `'fill'` the chart, its legend included, takes the height of its
   * container and follows it at once. Put it in a flex column or in a box with a
   * height, such as a card stretched by a grid row. The plot is never lower than
   * 120px, and is 240px where the container has no height of its own;
   * horizontal bars are never lower than their rows need.
   * @default 240
   */
  height?: number | 'fill';
  /** Writes a value in the tooltip and the table. Defaults to English digits: "12,480". */
  formatValue?: (value: number) => string;
  /** Writes a value on the value axis. @default formatValue */
  formatTick?: (value: number) => string;
  /** Shown in place of the plot when there is nothing to draw. @default 'No data' */
  emptyMessage?: ReactNode;
  /** Names the list of series. @default 'Legend' */
  legendLabel?: string;
  /**
   * The point whose tooltip shows, or `null` for none, when you control it.
   * The pointer and the arrow keys ask to change it.
   */
  activeIndex?: number | null;
  /** The point shown at first, when `activeIndex` is not given. @default null */
  defaultActiveIndex?: number | null;
  /** The pointer or a key asks for another point, or for none. */
  onActiveIndexChange?: (index: number | null) => void;
}
