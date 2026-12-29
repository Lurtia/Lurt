/** What a `SortableList` says, for translation. `position` counts from 1. */
export interface SortableListLabels {
  /** Read with every handle: how to reorder. */
  instructions: string;
  /** The name of a handle, before the item's own name. */
  handle: string;
  pickedUp: (item: string, position: number, total: number) => string;
  moved: (item: string, position: number, total: number) => string;
  dropped: (item: string, position: number, total: number) => string;
  cancelled: (item: string, position: number, total: number) => string;
}

const at = (position: number, total: number) => `position ${position} of ${total}`;

export const defaultLabels: SortableListLabels = {
  instructions:
    'To reorder, press Space or Enter, move with the arrow keys, then press Space or Enter to drop, or Escape to cancel.',
  handle: 'Reorder',
  pickedUp: (item, position, total) => `Picked up ${item}, ${at(position, total)}.`,
  moved: (item, position, total) => `${item} moved to ${at(position, total)}.`,
  dropped: (item, position, total) => `${item} dropped at ${at(position, total)}.`,
  cancelled: (item, position, total) =>
    `Reordering cancelled. ${item} is back at ${at(position, total)}.`,
};
