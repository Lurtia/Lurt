import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from './collapsible';

const composed = () => (
  <Collapsible defaultOpen>
    <CollapsibleTrigger>Show details</CollapsibleTrigger>
    <CollapsiblePanel>Europe</CollapsiblePanel>
  </Collapsible>
);

export const fixtures = {
  Collapsible: () => (
    <Collapsible title="Billing details" variant="card" defaultOpen>
      Europe
    </Collapsible>
  ),
  CollapsiblePanel: composed,
  CollapsibleTrigger: composed,
};
