import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import { CARD_SIZES, DEFAULT_CARD_SIZE_ID } from '../core/cardSizes';
import { ANODIZED_ALUMINUM, type MaterialColor } from '../core/materials';
import type { Result } from '../core/result';
import type { CardDocument, PathCommand } from '../core/types';
import { documentToSvg } from '../exporters/svg';
import { importSvgLogo } from '../features/svgImport';
import { useTemplateFonts, type FontLoader } from '../hooks/useTemplateFonts';
import { DEFAULT_FIELDS } from '../templates/fields';
import { TEMPLATES, getTemplate } from '../templates';
import type { CardFields, TemplateId } from '../templates/types';
import {
  DEFAULT_WORKSPACE,
  LOGO_STORAGE_KEY,
  WORKSPACE_STORAGE_KEY,
  parseSavedLogo,
  parseSavedWorkspace,
  readStorage,
  writeStorage,
  type SavedWorkspace,
} from '../ui/savedWorkspace';
import { CardForm } from './CardForm';
import { CardPreview } from './CardPreview';
import { DownloadPanel } from './DownloadPanel';
import type { LogoState } from './LogoInput';
import { StepPanel } from './StepPanel';
import { TemplateGallery } from './TemplateGallery';

/** Props for `Workspace`. */
interface WorkspaceProps {
  readonly fontLoader?: FontLoader;
}

/** The logo file the user picked, before import. */
interface LogoFile {
  readonly fileName: string;
  readonly content: { text: string } | { error: string };
}

function colorById(id: string): MaterialColor {
  return (
    ANODIZED_ALUMINUM.colors.find((color) => color.id === id) ??
    ANODIZED_ALUMINUM.colors[0]
  );
}

function readSavedLogoFile(): LogoFile | null {
  const saved = parseSavedLogo(readStorage(LOGO_STORAGE_KEY));
  return saved
    ? { fileName: saved.fileName, content: { text: saved.text } }
    : null;
}

/** The card workflow: template, details, download, and the live preview. */
export function Workspace({ fontLoader }: WorkspaceProps): ReactElement {
  // Read once on mount; this client-only app can touch storage while rendering.
  const [initial] = useState(() =>
    parseSavedWorkspace(readStorage(WORKSPACE_STORAGE_KEY))
  );
  const [templateId, setTemplateId] = useState<TemplateId>(initial.templateId);
  const [fields, setFields] = useState<CardFields>(initial.fields);
  const [includeCutOutline, setIncludeCutOutline] = useState(
    initial.includeCutOutline
  );
  const [logoFile, setLogoFile] = useState<LogoFile | null>(readSavedLogoFile);
  const [color, setColor] = useState<MaterialColor>(() =>
    colorById(initial.colorId)
  );

  useEffect(() => {
    const saved: SavedWorkspace = {
      templateId,
      fields,
      includeCutOutline,
      colorId: color.id,
    };
    writeStorage(WORKSPACE_STORAGE_KEY, JSON.stringify(saved));
  }, [templateId, fields, includeCutOutline, color]);

  useEffect(() => {
    const text =
      logoFile && 'text' in logoFile.content ? logoFile.content.text : null;
    writeStorage(
      LOGO_STORAGE_KEY,
      text === null
        ? null
        : JSON.stringify({ fileName: logoFile?.fileName, text })
    );
  }, [logoFile]);

  const startOver = (): void => {
    setTemplateId(DEFAULT_WORKSPACE.templateId);
    setFields(DEFAULT_WORKSPACE.fields);
    setIncludeCutOutline(DEFAULT_WORKSPACE.includeCutOutline);
    setColor(colorById(DEFAULT_WORKSPACE.colorId));
    setLogoFile(null);
  };

  const template = getTemplate(templateId);
  const size = CARD_SIZES[DEFAULT_CARD_SIZE_ID];
  const fontState = useTemplateFonts(fields.fontId, fontLoader);

  const logoImport = useMemo(() => {
    if (!logoFile) return null;
    if ('error' in logoFile.content) {
      return { error: logoFile.content.error, warnings: [], commands: null };
    }
    const result = importSvgLogo(logoFile.content.text);
    return result.ok
      ? { error: null, ...result.value }
      : { error: result.error, warnings: [], commands: null };
  }, [logoFile]);
  const logo: LogoState | null =
    logoFile && logoImport
      ? {
          fileName: logoFile.fileName,
          error: logoImport.error,
          warnings: logoImport.warnings,
        }
      : null;
  const logoCommands: readonly PathCommand[] | null =
    logoImport?.commands ?? null;

  const built = useMemo((): Result<CardDocument> | null => {
    if (fontState.status !== 'ready') return null;
    return template.build(fields, size, {
      fonts: fontState.fonts,
      includeCutOutline,
      logo: logoCommands,
    });
  }, [template, fields, size, fontState, includeCutOutline, logoCommands]);

  // Thumbnails trail typing slightly so the main preview stays responsive.
  const thumbnailFields = useDeferredValue(fields);
  const thumbnails = useMemo(() => {
    const result: Partial<Record<TemplateId, string>> = {};
    if (fontState.status !== 'ready') return result;
    const options = {
      fonts: fontState.fonts,
      includeCutOutline: false,
      logo: logoCommands,
    };
    for (const option of TEMPLATES) {
      let preview = option.build(thumbnailFields, size, options);
      if (!preview.ok) preview = option.build(DEFAULT_FIELDS, size, options);
      if (preview.ok) {
        result[option.id] = documentToSvg(preview.value, {
          mode: 'preview',
          color,
        });
      }
    }
    return result;
  }, [thumbnailFields, size, fontState, logoCommands, color]);

  const doc = built?.ok ? built.value : null;
  let placeholder = 'Loading fonts…';
  let isError = false;
  if (fontState.status === 'error') {
    placeholder = `Preview unavailable: ${fontState.message}`;
    isError = true;
  } else if (built && !built.ok) {
    placeholder = built.error;
    isError = true;
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-6 py-8 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <StepPanel step={1} title="Choose a template">
          <TemplateGallery
            templates={TEMPLATES}
            selectedId={templateId}
            onSelect={setTemplateId}
            thumbnails={thumbnails}
          />
        </StepPanel>
        <StepPanel step={2} title="Enter your details">
          <CardForm
            template={template}
            fields={fields}
            includeCutOutline={includeCutOutline}
            onFieldsChange={setFields}
            onIncludeCutOutlineChange={setIncludeCutOutline}
            logo={logo}
            onLogoSelect={(fileName, content) =>
              setLogoFile({ fileName, content })
            }
            onLogoClear={() => setLogoFile(null)}
          />
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-4 text-sm text-muted">
            Your details are saved in this browser only.
            <button
              type="button"
              onClick={startOver}
              className="rounded-md border border-line px-3 py-1.5 text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700"
            >
              Start over
            </button>
          </p>
        </StepPanel>
        <StepPanel step={3} title="Download">
          <DownloadPanel
            doc={doc}
            fonts={fontState.status === 'ready' ? fontState.fonts : null}
            templateId={templateId}
            fullName={fields.fullName}
          />
        </StepPanel>
      </div>

      <section
        aria-labelledby="preview-heading"
        className="self-start rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-6"
      >
        <h2 id="preview-heading" className="text-lg font-semibold">
          Preview
        </h2>
        <p className="mt-1 text-sm text-muted">
          {size.label}, {ANODIZED_ALUMINUM.label}
        </p>
        <CardPreview
          size={size}
          doc={doc}
          placeholder={placeholder}
          isError={isError}
          color={color}
          onColorChange={setColor}
        />
      </section>
    </main>
  );
}
