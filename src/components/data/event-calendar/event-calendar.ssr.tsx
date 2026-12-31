// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { EventCalendar } from './event-calendar';

export const fixtures: Fixtures = {
  EventCalendar: () => (
    <EventCalendar
      defaultDate={new Date(2027, 2, 17)}
      events={[{ id: 'a', title: 'Standup', start: new Date(2027, 2, 17, 9) }]}
    />
  ),
};
