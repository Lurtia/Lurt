// Options with something before the label, for the stories of Select and Combobox.
import { Circle, CircleCheck, CircleDashed, CircleDot, CircleX, UserRound } from 'lucide-react';

import { Avatar, type AvatarColor } from '../components/data/avatar';
import { ColorDot } from '../components/data/color-dot';
import type { SelectOption } from '../components/forms/select';

export const statuses: SelectOption[] = [
  { value: 'backlog', label: 'Backlog', leading: <CircleDashed className="text-text-subtle" /> },
  { value: 'todo', label: 'To do', leading: <Circle /> },
  { value: 'progress', label: 'In progress', leading: <CircleDot className="text-warning" /> },
  { value: 'done', label: 'Done', leading: <CircleCheck className="text-success" /> },
  { value: 'cancelled', label: 'Cancelled', leading: <CircleX />, disabled: true },
];

export const labels: SelectOption[] = [
  ['bug', 'Bug', 'var(--lurt-danger)'],
  ['design', 'Design', 'var(--lurt-accent)'],
  ['docs', 'Documentation', 'var(--lurt-success)'],
  ['research', 'Research', 'var(--lurt-warning)'],
].map(([value, label, color]) => ({
  value: value!,
  label: label!,
  leading: <ColorDot color={color} />,
}));

const person = (value: string, label: string, color: AvatarColor): SelectOption => ({
  value,
  label,
  leading: (
    <Avatar
      color={color}
      initials={label
        .split(' ')
        .map((word) => word[0])
        .join('')}
    />
  ),
});

export const assignees: SelectOption[] = [
  { value: 'none', label: 'Unassigned', leading: <UserRound /> },
  person('anna', 'Anna Kowalska', 'violet'),
  person('marek', 'Marek Nowak', 'green'),
  person('ola', 'Ola Wiśniewska', 'pink'),
  person('jan', 'Jan Lis', 'blue'),
];
