import { useEffect, useState } from 'react';
import { loadFont, type FontLoader } from '../core/fonts';
import type { FontId } from '../core/types';
import type { TemplateFonts } from '../templates/types';

export type { FontLoader };

/** Font loading state for the current font choice. */
export type FontState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'ready'; readonly fonts: TemplateFonts };

interface Loaded {
  readonly fontId: FontId;
  readonly state: FontState;
}

/** Loads the regular and bold faces of `fontId`; reloads when it changes. */
export function useTemplateFonts(
  fontId: FontId,
  loader: FontLoader = loadFont
): FontState {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([loader(fontId, 'regular'), loader(fontId, 'bold')]).then(
      ([regular, bold]) => {
        if (cancelled) return;
        let state: FontState;
        if (!regular.ok) state = { status: 'error', message: regular.error };
        else if (!bold.ok) state = { status: 'error', message: bold.error };
        else {
          state = {
            status: 'ready',
            fonts: { regular: regular.value, bold: bold.value },
          };
        }
        setLoaded({ fontId, state });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [fontId, loader]);

  // Until the new font arrives, report loading rather than the old font.
  return loaded?.fontId === fontId ? loaded.state : { status: 'loading' };
}
