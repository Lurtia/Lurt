// The variables a project sets to make the theme its own (docs/theming.md).
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useLayoutEffect } from 'react';

import { Badge } from '../components/data/badge';
import { Card, CardActions, CardDescription, CardTitle } from '../components/data/card';
import { Button } from '../components/forms/button';
import { Checkbox } from '../components/forms/checkbox';
import { Switch } from '../components/forms/switch';
import { TextField } from '../components/forms/text-field';
import { Segment, SegmentedControl } from '../components/navigation/segmented-control';

interface ThemeArgs {
  primary?: string;
  primaryDark?: string;
  radius?: string;
  gap?: string;
  controlRadius?: string;
  markRadius?: string;
  spacing?: string;
}

const variables: Record<keyof ThemeArgs, string> = {
  primary: '--lurt-primary-color',
  primaryDark: '--lurt-primary-color-dark',
  radius: '--lurt-radius',
  gap: '--lurt-gap',
  controlRadius: '--lurt-radius-control',
  markRadius: '--lurt-radius-mark',
  spacing: '--lurt-spacing',
};

/** Sets them on `<html>`, as a stylesheet's `:root` would, while the story shows. */
function Themed(args: ThemeArgs) {
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    const set = Object.entries(variables).filter(([arg]) => args[arg as keyof ThemeArgs]);
    for (const [arg, name] of set) style.setProperty(name, args[arg as keyof ThemeArgs]!);
    return () => {
      for (const [, name] of set) style.removeProperty(name);
    };
  });
  return <Sample />;
}

function Sample() {
  return (
    <Card className="w-full max-w-md p-surface">
      <div className="flex flex-col gap-1 px-3 pt-2">
        <CardTitle>Project settings</CardTitle>
        <CardDescription>A card, the cards in it and the controls in those.</CardDescription>
      </div>
      <Card variant="flat">
        <TextField label="Name" defaultValue="Northwind" />
        <Switch label="Weekly summary" defaultChecked />
        <Checkbox label="Email me about mentions" defaultChecked />
        <SegmentedControl aria-label="View" defaultValue="board" size="sm">
          <Segment value="list">List</Segment>
          <Segment value="board">Board</Segment>
        </SegmentedControl>
        <CardActions>
          <Button>Save</Button>
          <Button variant="soft">Preview</Button>
          <Button variant="ghost">Cancel</Button>
        </CardActions>
      </Card>
      <Card variant="flat">
        <div className="flex flex-wrap gap-2">
          <Badge tone="accent">Accent</Badge>
          <Badge tone="success" dot>
            Active
          </Badge>
          <Badge tone="warning">Review</Badge>
          <Badge tone="danger">Blocked</Badge>
        </div>
      </Card>
    </Card>
  );
}

const meta = {
  title: 'Foundations/Theming',
  component: Themed,
  // A docs page would show every story at once, each setting the same variables.
  tags: ['!autodocs'],
  argTypes: {
    primary: { control: 'color', description: variables.primary },
    primaryDark: { control: 'color', description: variables.primaryDark },
    radius: { control: 'text', description: variables.radius },
    gap: { control: 'text', description: variables.gap },
    controlRadius: { control: 'text', description: variables.controlRadius },
    markRadius: { control: 'text', description: variables.markRadius },
    spacing: { control: 'text', description: variables.spacing },
  },
} satisfies Meta<typeof Themed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** One colour per theme; hover, pressed, soft fills and focus rings follow. */
export const Turquoise: Story = {
  args: { primary: '#0f766e', primaryDark: '#2dd4bf' },
};

export const Squarer: Story = {
  args: { radius: '14px', gap: '6px', controlRadius: '8px', markRadius: '3px' },
};

/** A project's own `dark:` utilities follow the same theme as the components. */
export const DarkUtility: Story = {
  render: () => (
    <div className="flex flex-col gap-2 text-body-sm">
      <p data-testid="page" className="dark:underline">
        Underlined on a dark page.
      </p>
      <div className="light rounded-md bg-bg p-2">
        <p data-testid="light-part" className="dark:underline">
          Never in a light part of it.
        </p>
      </div>
    </div>
  ),
};

export const Dense: Story = {
  args: { spacing: '0.21rem', radius: '20px' },
};
