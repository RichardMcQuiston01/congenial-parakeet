import type { ReactElement, ReactNode } from 'react';

/** Props for one numbered step panel. */
interface StepPanelProps {
  readonly step: number;
  readonly title: string;
  readonly children: ReactNode;
}

/** A numbered, titled panel for one step of the card workflow. */
export function StepPanel({
  step,
  title,
  children,
}: StepPanelProps): ReactElement {
  const headingId = `step-${step}-heading`;
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border border-line bg-surface p-5"
    >
      <h2
        id={headingId}
        className="flex items-center gap-3 text-lg font-semibold"
      >
        <span
          aria-hidden="true"
          className="flex size-7 items-center justify-center rounded-full bg-brand-800 text-sm text-white"
        >
          {step}
        </span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
