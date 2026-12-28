import type { ReactNode } from 'react';

import { Card, CardDescription, CardTitle } from '../components/data/card/card';

/** The card of the Figma chart frames, for the stories. */
export function ChartCard({
  title,
  description,
  className = 'w-134',
  children,
}: {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card variant="soft" className={`max-w-full gap-4 p-6 shadow-soft-4 ${className}`}>
      <div className="flex flex-col gap-1">
        <CardTitle>{title}</CardTitle>
        {description ? (
          <CardDescription className="text-body-sm">{description}</CardDescription>
        ) : null}
      </div>
      {children}
    </Card>
  );
}
