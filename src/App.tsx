import { Analytics } from '@vercel/analytics/react';
import { lazy, Suspense, type ReactElement, type ReactNode } from 'react';
import { DonateCard } from './components/DonateCard';

/** US business card size, the only size in v1 (see docs/PLAN.md 3.5). */
const CARD_WIDTH_MM = 88.9;
const CARD_HEIGHT_MM = 50.8;

/** Loaded on demand: it pulls in opentype.js (~250 kB). */
const CardPreview = lazy(async () => {
  const module = await import('./components/CardPreview');
  return { default: module.CardPreview };
});

const REPOSITORY_URL =
  'https://github.com/RichardMcQuiston01/congenial-parakeet';

/** Props for one numbered step panel. */
interface StepPanelProps {
  readonly step: number;
  readonly title: string;
  readonly children: ReactNode;
}

/** A numbered, titled panel for one step of the card workflow. */
function StepPanel({ step, title, children }: StepPanelProps): ReactElement {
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
      <div className="mt-3 text-muted">{children}</div>
    </section>
  );
}

/** App shell: the four workflow steps, a card preview, and the footer. */
export function App(): ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-canvas font-sans text-ink">
      <header className="bg-brand-900 text-white">
        <div className="mx-auto max-w-6xl px-6 py-6">
          <h1 className="text-2xl font-bold">Laser Business Card Generator</h1>
          <p className="mt-1 text-brand-100">
            Pick a template, add your details, and download files ready for your
            laser.
          </p>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-6 py-8 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <StepPanel step={1} title="Choose a template">
            <p>Five business card templates are coming soon.</p>
          </StepPanel>
          <StepPanel step={2} title="Enter your details">
            <p>Name, title, contact details, font, and logo.</p>
          </StepPanel>
          <StepPanel step={3} title="Download">
            <p>
              SVG, DXF, xTool Studio (.xs), and LightBurn (.lbrn2), or all of
              them in one .zip.
            </p>
          </StepPanel>
        </div>

        <section
          aria-labelledby="preview-heading"
          className="rounded-lg border border-line bg-surface p-5"
        >
          <h2 id="preview-heading" className="text-lg font-semibold">
            Preview
          </h2>
          <p className="mt-1 text-sm text-muted">
            {CARD_WIDTH_MM} × {CARD_HEIGHT_MM} mm (3.5 × 2 in), 3/64″ anodized
            aluminum
          </p>
          <Suspense
            fallback={
              <p className="mt-4 text-sm text-muted">Loading preview…</p>
            }
          >
            <CardPreview />
          </Suspense>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-6 py-4 text-sm text-muted">
          <span>© 2026 Richard McQuiston · Apache 2.0</span>
          <a
            className="text-brand-800 underline hover:text-brand-900"
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Source on GitHub
          </a>
          <span>Files are made in your browser. Nothing is uploaded.</span>
        </div>
      </footer>

      <DonateCard />
      <Analytics />
    </div>
  );
}
