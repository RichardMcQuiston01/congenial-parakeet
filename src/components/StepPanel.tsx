import type { ReactElement, ReactNode, Ref } from 'react';

/** Props for one numbered, collapsible step panel. */
interface StepPanelProps {
  readonly step: number;
  readonly title: string;
  /** Shown beside the title while the step is collapsed. */
  readonly summary?: string;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
  /** The header button, so the workspace can move focus to it. */
  readonly buttonRef?: Ref<HTMLButtonElement>;
  readonly children: ReactNode;
}

/**
 * One accordion step: a heading whose button shows or hides the panel.
 * Closed panels stay mounted (hidden), so file inputs and other local state
 * survive collapsing.
 */
export function StepPanel({
  step,
  title,
  summary,
  isOpen,
  onToggle,
  buttonRef,
  children,
}: StepPanelProps): ReactElement {
  const buttonId = `step-${step}-button`;
  const panelId = `step-${step}-panel`;
  return (
    <section className="rounded-lg border border-line bg-surface">
      <h2 className="text-lg font-semibold">
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-lg px-5 py-4 text-left hover:bg-brand-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        >
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-800 text-sm text-white"
          >
            {step}
          </span>
          <span className="shrink-0">{title}</span>
          {!isOpen && summary && (
            <span className="min-w-0 flex-1 truncate text-right text-sm font-normal text-muted">
              {summary}
            </span>
          )}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={`ml-auto size-5 shrink-0 text-muted transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
          >
            <path
              d="M5 7.5 10 12.5 15 7.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!isOpen}
        className="px-5 pb-5"
      >
        {children}
      </div>
    </section>
  );
}
