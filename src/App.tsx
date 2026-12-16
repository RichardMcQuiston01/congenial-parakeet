import { Analytics } from '@vercel/analytics/react';
import { lazy, Suspense, type ReactElement } from 'react';
import { DonateCard } from './components/DonateCard';

/** Loaded on demand: it pulls in opentype.js (~250 kB). */
const Workspace = lazy(async () => {
  const module = await import('./components/Workspace');
  return { default: module.Workspace };
});

const REPOSITORY_URL =
  'https://github.com/RichardMcQuiston01/congenial-parakeet';

/** App shell: header, the card workspace, and the footer. */
export function App(): ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-canvas font-sans text-ink">
      <header className="bg-brand-900 text-white">
        <div className="mx-auto max-w-6xl px-6 py-4">
          <h1 className="text-2xl font-bold">Laser Business Card Generator</h1>
          <p className="mt-1 text-brand-100">
            Pick a template, add your details, and download files ready for your
            laser.
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <p className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 text-muted">
            Loading…
          </p>
        }
      >
        <Workspace />
      </Suspense>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-6 pt-4 pb-20 text-sm text-muted">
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
