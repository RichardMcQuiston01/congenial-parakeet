/**
 * React / Next.js variant of the floating donate card.
 *
 * Pair with donate-widget.css (import it, or port the rules into your styling
 * system). Props exist so a project can point at a different Ko-fi link or
 * QR path without editing the component.
 */
import { useCallback, useRef, useState, type ReactElement } from 'react';

const STORAGE_KEY = 'donate-card-dismissed';

/** Screens at least this wide have room for the full card beside the app. */
export const EXPANDED_MEDIA_QUERY = '(min-width: 112rem)';

type DonateView = 'expanded' | 'collapsed' | 'dismissed';

/** Dismissed if the visitor said so; else expanded only on wide screens. */
function readInitialView(): DonateView {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === '1') return 'dismissed';
  } catch {
    /* Storage unavailable: treat as not dismissed. */
  }
  const wide =
    typeof window.matchMedia === 'function' &&
    window.matchMedia(EXPANDED_MEDIA_QUERY).matches;
  return wide ? 'expanded' : 'collapsed';
}

export interface DonateCardProps {
  /** Ko-fi donation link the card sends people to. */
  readonly donateUrl?: string;
  /** Path to the QR image (PNG), relative to the served root. */
  readonly qrSrc?: string;
  /** Set false to make the card non-dismissible (not recommended). */
  readonly dismissible?: boolean;
}

export function DonateCard({
  donateUrl = 'https://ko-fi.com/P1V529Z7ZP',
  qrSrc = '/donate.png',
  dismissible = true,
}: DonateCardProps): ReactElement | null {
  // This is a client-only Vite app, so localStorage can be read during the
  // first render; no effect (and no one-frame flash) is needed.
  const [view, setView] = useState<DonateView>(readInitialView);
  const openButtonRef = useRef<HTMLButtonElement>(null);

  const handleDismiss = useCallback((): void => {
    setView('dismissed');
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* Non-fatal. */
    }
  }, []);

  const handleCollapse = useCallback((): void => {
    setView('collapsed');
    // Keep keyboard focus in the same place once the card closes.
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }, []);

  if (view === 'dismissed') {
    return null;
  }

  if (view === 'collapsed') {
    return (
      <aside className="donate-pill" aria-label="Support this project">
        <button
          ref={openButtonRef}
          className="donate-pill__open"
          type="button"
          aria-expanded="false"
          onClick={() => setView('expanded')}
        >
          <span className="donate-card__heart" aria-hidden="true">
            &#9829;
          </span>
          Support this project
        </button>
        {dismissible ? (
          <button
            className="donate-pill__dismiss"
            type="button"
            aria-label="Hide support message"
            onClick={handleDismiss}
          >
            &times;
          </button>
        ) : null}
      </aside>
    );
  }

  return (
    <aside
      className="donate-card"
      id="donateCard"
      aria-labelledby="donateCardTitle"
    >
      <button
        className="donate-card__dismiss"
        type="button"
        aria-label="Minimize support message"
        aria-expanded="true"
        onClick={handleCollapse}
      >
        &times;
      </button>

      <h2 className="donate-card__title" id="donateCardTitle">
        <span className="donate-card__heart" aria-hidden="true">
          &#9829;
        </span>
        Support this project
      </h2>

      <p className="donate-card__body">
        If this app, code, or repository has helped you or someone you know,
        please consider donating. I appreciate any help to offset the costs of
        development and/or AI Credits.
      </p>

      <div className="donate-card__qr">
        <img
          src={qrSrc}
          alt="QR code linking to the Ko-fi donation page"
          width={180}
          height={180}
        />
      </div>

      <a
        className="donate-card__link"
        href={donateUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Support on Ko-fi, opens in a new tab"
      >
        Support on Ko-fi <span aria-hidden="true">&rarr;</span>
      </a>
    </aside>
  );
}
