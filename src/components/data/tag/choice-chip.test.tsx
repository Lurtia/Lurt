import { ToggleGroup } from '@base-ui/react/toggle-group';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { ToggleGroup as LurtToggleGroup } from '../../forms/toggle';
import { ChoiceChip } from './choice-chip';
import * as stories from './choice-chip.stories';
import { TagGroup } from './tag-group';

const chip = (name: string) => screen.getByRole('button', { name });

describe('ChoiceChip', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a toggle button, on and off with the keyboard', async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<ChoiceChip onPressedChange={onPressedChange}>Design</ChoiceChip>);
    expect(chip('Design')).toHaveAttribute('aria-pressed', 'false');
    await user.tab();
    await user.keyboard(' ');
    expect(chip('Design')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Design')).toHaveAttribute('data-pressed');
    await user.keyboard('{Enter}');
    expect(chip('Design')).toHaveAttribute('aria-pressed', 'false');
    expect(onPressedChange.mock.calls.map(([pressed]) => pressed)).toEqual([true, false]);
  });

  it('stays put when controlled and the parent refuses', async () => {
    const user = userEvent.setup();
    render(<ChoiceChip pressed={false}>Design</ChoiceChip>);
    await user.click(chip('Design'));
    expect(chip('Design')).toHaveAttribute('aria-pressed', 'false');
  });

  it('can be controlled', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [pressed, setPressed] = useState(true);
      return (
        <ChoiceChip pressed={pressed} onPressedChange={setPressed}>
          Design
        </ChoiceChip>
      );
    }
    render(<Controlled />);
    expect(chip('Design')).toHaveAttribute('aria-pressed', 'true');
    await user.click(chip('Design'));
    expect(chip('Design')).toHaveAttribute('aria-pressed', 'false');
  });

  it('does nothing when disabled', async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(
      <ChoiceChip disabled onPressedChange={onPressedChange}>
        Design
      </ChoiceChip>,
    );
    expect(chip('Design')).toBeDisabled();
    await user.click(chip('Design'));
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('forwards the ref and the other props', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(
      <ChoiceChip ref={ref} id="c" className="mt-1" data-testid="chip" onClick={onClick}>
        Design
      </ChoiceChip>,
    );
    expect(ref.current).toBe(screen.getByTestId('chip'));
    expect(ref.current).toHaveClass('mt-1');
    await user.click(ref.current!);
    expect(onClick).toHaveBeenCalledOnce();
    expect(ref.current).toHaveAttribute('aria-pressed', 'true');
  });

  it('works in a ToggleGroup drawn as a TagGroup', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ToggleGroup multiple aria-label="Teams" onValueChange={onValueChange} render={<TagGroup />}>
        <ChoiceChip key="design" value="design">
          Design
        </ChoiceChip>
        <ChoiceChip key="sales" value="sales">
          Sales
        </ChoiceChip>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group', { name: 'Teams' })).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    await user.tab();
    expect(chip('Design')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(chip('Sales')).toHaveFocus();
    await user.keyboard(' ');
    expect(onValueChange.mock.lastCall![0]).toEqual(['sales']);
    await expectNoA11yViolations();
  });

  it('leaves a ToggleGroup only after folding away, and hands focus on', async () => {
    const user = userEvent.setup();
    const list = (teams: string[]) => (
      <LurtToggleGroup variant="separate" aria-label="Teams">
        {teams.map((team) => (
          <ChoiceChip key={team} value={team}>
            {team}
          </ChoiceChip>
        ))}
      </LurtToggleGroup>
    );
    const { rerender } = render(list(['Design', 'Sales']));
    await user.tab();
    expect(chip('Design')).toHaveFocus();
    rerender(list(['Sales']));
    expect(chip('Sales')).toHaveFocus();
    await waitFor(() => expect(screen.queryByText('Design')).not.toBeInTheDocument());
  });
});
