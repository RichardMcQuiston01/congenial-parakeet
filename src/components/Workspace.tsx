import { useMemo, useState, type ReactElement } from 'react';
import { CARD_SIZES, DEFAULT_CARD_SIZE_ID } from '../core/cardSizes';
import { ANODIZED_ALUMINUM, type MaterialColor } from '../core/materials';
import type { Result } from '../core/result';
import type { CardDocument } from '../core/types';
import { importSvgLogo } from '../features/svgImport';
import { useTemplateFonts, type FontLoader } from '../hooks/useTemplateFonts';
import { DEFAULT_FIELDS } from '../templates/fields';
import { DEFAULT_TEMPLATE_ID, TEMPLATES, getTemplate } from '../templates';
import type { CardFields, TemplateId } from '../templates/types';
import { CardForm } from './CardForm';
import { CardPreview } from './CardPreview';
import { DownloadPanel } from './DownloadPanel';
import type { LogoState } from './LogoInput';
import { StepPanel } from './StepPanel';

/** Props for `Workspace`. */
interface WorkspaceProps {
  readonly fontLoader?: FontLoader;
}

/** The card workflow: template, details, download, and the live preview. */
export function Workspace({ fontLoader }: WorkspaceProps): ReactElement {
  const [templateId, setTemplateId] = useState<TemplateId>(DEFAULT_TEMPLATE_ID);
  const [fields, setFields] = useState<CardFields>(DEFAULT_FIELDS);
  const [includeCutOutline, setIncludeCutOutline] = useState(false);
  const [logoFile, setLogoFile] = useState<{
    fileName: string;
    content: { text: string } | { error: string };
  } | null>(null);
  const [color, setColor] = useState<MaterialColor>(
    ANODIZED_ALUMINUM.colors[0]
  );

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
  const logoCommands = logoImport?.commands ?? null;

  const built = useMemo((): Result<CardDocument> | null => {
    if (fontState.status !== 'ready') return null;
    return template.build(fields, size, {
      fonts: fontState.fonts,
      includeCutOutline,
      logo: logoCommands,
    });
  }, [template, fields, size, fontState, includeCutOutline, logoCommands]);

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
          <fieldset>
            <legend className="sr-only">Template</legend>
            <div className="grid gap-2">
              {TEMPLATES.map((option) => (
                <label
                  key={option.id}
                  className="flex cursor-pointer gap-3 rounded-md border border-line p-3 has-checked:border-brand-800 has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-700"
                >
                  <input
                    type="radio"
                    name="template"
                    value={option.id}
                    checked={option.id === templateId}
                    onChange={() => setTemplateId(option.id)}
                    className="mt-1 accent-brand-800"
                  />
                  <span>
                    <span className="block font-medium">{option.name}</span>
                    <span className="block text-sm text-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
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
