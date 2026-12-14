import type { Font } from 'opentype.js';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { CARD_SIZES, DEFAULT_CARD_SIZE_ID } from '../core/cardSizes';
import { loadFont } from '../core/fonts';
import { ANODIZED_ALUMINUM } from '../core/materials';
import type { Result } from '../core/result';
import type { FontId, FontWeight } from '../core/types';
import { documentToSvg } from '../exporters/svg';
import { buildSampleDocument, type SampleFonts } from '../templates/sample';

/** Loads one font; injectable for tests. */
export type FontLoader = (
  id: FontId,
  weight: FontWeight
) => Promise<Result<Font>>;

/** Props for `CardPreview`. */
interface CardPreviewProps {
  readonly fontLoader?: FontLoader;
}

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'ready'; readonly fonts: SampleFonts };

/** Live card preview with a material color picker. */
export function CardPreview({
  fontLoader = loadFont,
}: CardPreviewProps): ReactElement {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [colorId, setColorId] = useState(ANODIZED_ALUMINUM.colors[0].id);
  const size = CARD_SIZES[DEFAULT_CARD_SIZE_ID];
  const color =
    ANODIZED_ALUMINUM.colors.find((c) => c.id === colorId) ??
    ANODIZED_ALUMINUM.colors[0];

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fontLoader('arial', 'regular'),
      fontLoader('arial', 'bold'),
    ]).then(([regular, bold]) => {
      if (cancelled) return;
      if (!regular.ok || !bold.ok) {
        const message = !regular.ok
          ? regular.error
          : !bold.ok
            ? bold.error
            : '';
        setState({ status: 'error', message });
        return;
      }
      setState({
        status: 'ready',
        fonts: { regular: regular.value, bold: bold.value },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [fontLoader]);

  const svg = useMemo(() => {
    if (state.status !== 'ready') return null;
    const doc = buildSampleDocument(size, state.fonts);
    // Safe to inject: text is converted to path data (numbers only) and
    // the title is XML-escaped.
    return documentToSvg(doc, {
      mode: 'preview',
      color,
      title: `Sample business card on ${color.label.toLowerCase()} anodized aluminum`,
    });
  }, [state, size, color]);

  return (
    <div>
      <div
        className="mt-4 flex w-full items-center justify-center text-sm text-muted"
        style={{ aspectRatio: `${size.widthMm} / ${size.heightMm}` }}
      >
        {svg ? (
          <div
            className="w-full drop-shadow-md [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : state.status === 'error' ? (
          <p role="alert">Preview unavailable: {state.message}</p>
        ) : (
          <p>Loading preview…</p>
        )}
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium">
          Card color (preview only)
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ANODIZED_ALUMINUM.colors.map((option) => (
            <label
              key={option.id}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3 py-1 text-sm has-checked:border-brand-800 has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-700"
            >
              <input
                type="radio"
                name="card-color"
                value={option.id}
                checked={option.id === colorId}
                onChange={() => setColorId(option.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="size-4 rounded-full border border-black/20"
                style={{ backgroundColor: option.surface }}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
