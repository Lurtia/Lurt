import type { Fixtures } from '../../../test/ssr-fixtures';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './hover-card';
import { HoverCardLinkPreview, HoverCardProfile, HoverCardProject } from './hover-card-layouts';

const card = () => (
  <HoverCard defaultOpen>
    <HoverCardTrigger href="#anna">Anna</HoverCardTrigger>
    <HoverCardContent>
      <HoverCardProfile name="Anna" stats={[{ value: '2', label: 'projects' }]} />
    </HoverCardContent>
  </HoverCard>
);

export const fixtures: Fixtures = {
  HoverCard: card,
  HoverCardContent: card,
  HoverCardTrigger: card,
  HoverCardLinkPreview: () => <HoverCardLinkPreview title="Docs" domain="lurt.dev" />,
  HoverCardProfile: () => <HoverCardProfile name="Anna" handle="@anna" />,
  HoverCardProject: () => <HoverCardProject title="Website" progress={75} meta="Due 14 May" />,
};
