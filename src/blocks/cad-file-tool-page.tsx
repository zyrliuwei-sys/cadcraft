import { Link } from '@/core/i18n/navigation';
import { SITE_URL } from '@/config/site-url';
import { pageLanguagePath } from '@/lib/site-languages';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useEditOnline } from '@/hooks/use-edit-online';
import { DocSection } from '@/blocks/cad-doc';
import { drawingSizeError } from '@/blocks/drawing-limits';
import { LocalizedBreadcrumb } from '@/blocks/localized-breadcrumb';
import { sampleDxf, viewerToolLabels } from '@/blocks/viewer-tool-labels';
import { DwgViewer } from '@/components/dwg-viewer';
import { LocalFileTool } from '@/components/local-file-tool';
import { MarkdownContent } from '@/components/markdown-content';
import { PostFaq } from '@/components/post-faq';
import { dxfTroubleshooting } from '@/content/dxf-troubleshooting';
import {
  dwgLimit,
  dxfLimit,
  dxfVersions,
  fileToolCopy,
  fileToolFaq,
  fileToolFaqSchema,
  toolErrors,
  type FileToolKind,
} from '@/content/file-tools';
import { localizedDwgToPdf } from '@/content/localized-dwg-to-pdf';
import { getDxfViewerTranslation } from '@/content/localized-dxf-viewer';

const linkStyle = 'text-signal-ink underline underline-offset-4';
const serialize = (value: unknown) =>
  JSON.stringify(value).replace(/</g, '\\u003c');

export function CadFileToolPage({ kind }: { kind: FileToolKind }) {
  const locale = getLocale();
  const editOnline = useEditOnline(
    kind === 'dxf' ? 'dxf-viewer' : 'dwg-to-pdf'
  );
  const dxf = kind === 'dxf' ? getDxfViewerTranslation(locale) : undefined;
  const pdf = kind === 'pdf' ? localizedDwgToPdf(locale) : undefined;
  const translated = dxf ?? pdf;
  const original = fileToolCopy[kind];
  const copy = { ...original, ...translated?.copy };
  const faq = translated?.faq ?? fileToolFaq[kind];
  const app = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: copy.h1,
    url: `${SITE_URL}${pageLanguagePath(copy.path, locale)}`,
    inLanguage: locale,
    description: copy.description,
    applicationCategory: 'DesignApplication',
    operatingSystem: pdf?.schema.operatingSystem ?? 'Web browser',
    browserRequirements:
      pdf?.schema.browserRequirements ?? 'WebAssembly and WebGL2 support',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  return (
    <>
      <script
        id={`${kind}-tool-application`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serialize(app) }}
      />
      <script
        id={`${kind}-tool-faq`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serialize({
            ...fileToolFaqSchema(kind, faq),
            ...(pdf ? { url: app.url, inLanguage: locale } : {}),
          }),
        }}
      />
      {pdf && <LocalizedBreadcrumb title={copy.h1} />}
      <section className="bg-sheet-grid border-b">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {copy.h1}
          </h1>
          <p className="text-muted-foreground mt-2 mb-5 leading-7">
            {copy.lead}
          </p>
          {kind === 'dxf' ? (
            <DxfToolViewer
              copy={copy}
              onEdit={editOnline}
              labels={translated?.labels}
            />
          ) : (
            <LocalFileTool
              tool="dwg-to-pdf"
              output="pdf"
              labels={{
                ...copy,
                errors: toolErrors,
                cancel: 'Cancel',
                fit: 'Fit drawing',
                zoomIn: 'Zoom in',
                zoomOut: 'Zoom out',
                download: 'Download PDF',
                stepOne: 'Choose a drawing',
                stepTwo: 'Download PDF',
                ready: 'Your PDF is ready',
                preview: 'DWG to PDF conversion',
                hint: 'Drag to pan · Scroll, pinch or use the buttons to zoom',
                fidelity:
                  'Beta model-space export. Check text, lineweights and unsupported objects before sharing; keep your original.',
                desktop: 'Try the desktop app',
                ...translated?.labels,
                edit: m['cad.tools.edit_online'](),
              }}
              onEdit={editOnline}
            />
          )}
          {kind === 'pdf' && (
            <p className="text-muted-foreground mt-3 text-sm">
              {pdf
                ? pdf.desktop[0]
                : `For DWG files larger than ${dwgLimit} MB, batch jobs or layout control, use the `}
              <Link href="/download" className={linkStyle}>
                {pdf?.desktop[1] ?? 'desktop download'}
              </Link>
              .
            </p>
          )}
        </div>
      </section>
      <div className="mx-auto max-w-3xl space-y-12 px-6 py-10 sm:py-14">
        <p className="text-muted-foreground leading-7">
          {translated
            ? translated.intro[0]
            : kind === 'dxf'
              ? 'Use this page just to view a DXF. To edit geometry or save a drawing, use the '
              : 'Use this page to turn a drawing into a PDF. To change the drawing first, use the '}
          <Link href="/online" className={linkStyle}>
            {translated?.intro[1] ?? 'online editor'}
          </Link>
          .
        </p>
        {kind === 'dxf' ? (
          <DxfContent copy={dxf} locale={locale} />
        ) : pdf ? (
          <>
            <DocSection id="conversion-content" title={pdf.sections.printing}>
              <MarkdownContent content={pdf.printing} />
            </DocSection>
            <DocSection id="browser-vs-desktop" title={pdf.sections.workflow}>
              <MarkdownContent content={pdf.workflow} />
            </DocSection>
          </>
        ) : (
          <PdfContent />
        )}
        <DocSection
          id="faq"
          title={
            translated?.faqTitle ??
            (kind === 'dxf' ? 'DXF viewer FAQ' : 'DWG to PDF FAQ')
          }
        >
          <PostFaq items={faq} locale={locale} />
        </DocSection>
        {pdf ? (
          <DocSection id="related" title={pdf.related.title}>
            <p>
              {pdf.related.check}
              <Link href="/dwg-viewer" className={linkStyle}>
                {pdf.related.dwgViewer}
              </Link>
              {pdf.related.or}
              <Link href="/dxf-viewer" className={linkStyle}>
                {pdf.related.dxfViewer}
              </Link>
              .{pdf.related.edit}
              <Link href="/online" className={linkStyle}>
                {pdf.related.editor}
              </Link>
              .
            </p>
            <p>
              <Link href="/tutorials/plot-to-pdf" className={linkStyle}>
                {pdf.related.tutorial}
              </Link>
            </p>
          </DocSection>
        ) : (
          kind === 'pdf' && (
            <DocSection id="related" title="Related">
              <p>
                <Link
                  href="/dwg-to-pdf#conversion-content"
                  className={linkStyle}
                >
                  DWG to PDF Without Losing Lineweights
                </Link>{' '}
                — the detailed guide to pen weights, plot styles, fonts, layouts
                and CLI batch conversion.
              </p>
              <p>
                <Link href="/tutorials/plot-to-pdf" className={linkStyle}>
                  Plot a CADCraft drawing to PDF
                </Link>{' '}
                — a step-by-step lesson on plot area, paper size, scale and
                lineweights.
              </p>
            </DocSection>
          )
        )}
      </div>
    </>
  );
}

function DxfContent({
  copy,
  locale,
}: {
  copy: ReturnType<typeof getDxfViewerTranslation>;
  locale: string;
}) {
  return (
    <>
      <DocSection
        id="ascii-or-binary"
        title={copy?.asciiTitle ?? 'ASCII or binary?'}
      >
        {copy ? (
          <MarkdownContent content={copy.ascii} />
        ) : (
          <>
            <p>
              Before opening a DXF, inspect its first line in a text editor. A
              readable group code such as <code>0</code> followed by{' '}
              <code>SECTION</code> identifies ASCII DXF; a <code>999</code>{' '}
              comment may come first. If the bytes begin with{' '}
              <code>AutoCAD Binary DXF</code> followed by control characters, it
              is binary. Changing the filename does not change the encoding.
            </p>
            <p>
              The header’s <code>$ACADVER</code> value identifies the saved
              format. ASCII R12–2018 is readable here; binary requires R13 or
              newer, through 2018. Binary R12 cannot be read. A headerless ASCII
              file can also open if its ENTITIES section is valid.
            </p>
          </>
        )}
      </DocSection>
      <DocSection
        id="dxf-versions"
        title={copy?.versionsTitle ?? 'Which DXF versions open here'}
      >
        {copy ? (
          <p>{copy.versionsNote}</p>
        ) : (
          <p>
            These are file-format revisions, not the year the file was received.
            Supported format does not guarantee every custom object or layout
            will look identical. The input limit is {dxfLimit} MB, using the
            same limit as the online editor.
          </p>
        )}
        <div className="overflow-x-auto border">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-muted">
              <tr>
                {(
                  copy?.columns ?? [
                    'Code',
                    'DXF version',
                    'ASCII in browser',
                    'Binary in browser',
                  ]
                ).map((x) => (
                  <th
                    key={x}
                    scope="col"
                    className="border-b px-3 py-3 font-semibold"
                  >
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dxfVersions.map(([code, version, ascii, binary]) => (
                <tr key={code} className="border-b last:border-0">
                  <th scope="row" className="px-3 py-2 font-mono text-xs">
                    {code}
                  </th>
                  <td className="px-3 py-2">{version}</td>
                  <td className="px-3 py-2">{copy?.yes ?? ascii}</td>
                  <td className="px-3 py-2">
                    {copy
                      ? binary === 'Yes'
                        ? copy.yes
                        : copy.noBinaryR12
                      : binary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection
        id="font-differences"
        title={copy?.fontsTitle ?? 'Why text looks different'}
      >
        {copy ? (
          <MarkdownContent
            content={copy.fonts.replace(
              '](/online)',
              `](${pageLanguagePath('/online', locale)})`
            )}
          />
        ) : (
          <>
            <p>
              When the original SHX font is unavailable, CADCraft substitutes
              its single-line stroke font. Different character widths can shift
              labels and change wrapping. The preview does not upload or locate
              the sender’s font files, and it is not an exact typography check.
            </p>
            <p>
              You can set a TrueType substitute with <code>SETVAR FONTALT</code>{' '}
              in the{' '}
              <Link href="/online" className={linkStyle}>
                online editor
              </Link>{' '}
              or desktop app, choosing a font with the characters you need.
              Inspect alignment and line breaks after substituting; this
              read-only page does not change the original drawing or its text
              styles.
            </p>
          </>
        )}
      </DocSection>
      {locale === 'en' && (
        <DocSection
          id="dxf-troubleshooting"
          title="8 reasons a DXF won't open and the commands to try"
        >
          <MarkdownContent content={dxfTroubleshooting} />
        </DocSection>
      )}
    </>
  );
}

function PdfContent() {
  return (
    <>
      <DocSection id="conversion-content" title="What survives the conversion">
        <p>
          The same CADCraft plotter used by the online editor produces vector
          PDF output: supported lines and curves remain vector paths rather than
          a screenshot. This tool fits model-space extents onto one page; it
          does not reproduce every paper-space layout or an AutoCAD CTB/STB
          automatically.
        </p>
        <p>
          TrueType/OpenType text remains searchable when a usable font can be
          embedded. SHX text is plotted as strokes or outlines and is not
          searchable; missing fonts or fallback outlining can change the result.
          Drawing layers are written as PDF optional-content layers, though the
          PDF reader must support them to show layer controls.
        </p>
        <p>
          DXF to PDF uses the same reader and plotter, with a {dxfLimit} MB DXF
          input limit. DWG import is beta and uses the existing local DWG-to-DXF
          step first. Unsupported custom objects, lineweight settings and font
          substitution can affect the output, so review the PDF before sending
          it.
        </p>
      </DocSection>
      <DocSection id="browser-vs-desktop" title="Browser limit vs. desktop">
        <div className="overflow-x-auto border">
          <table className="w-full table-fixed border-collapse text-left text-sm">
            <thead className="bg-muted">
              <tr>
                <th scope="col" className="border-r border-b px-4 py-3">
                  Browser converter
                </th>
                <th scope="col" className="border-b px-4 py-3">
                  <Link href="/download" className={linkStyle}>
                    Desktop download
                  </Link>
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                [
                  `Up to ${dwgLimit} MB per DWG; beta local import.`,
                  `No ${dwgLimit} MB browser cap; practical limits depend on memory and drawing complexity.`,
                ],
                [
                  'One drawing at a time; download the PDF here.',
                  'CLI batch conversion for folders of DWG or DXF files.',
                ],
                [
                  'Model-space extents, fitted to a single PDF page.',
                  'Plot settings, layout selection and CLI options for more control.',
                ],
                [
                  'No installation or account; processing on this device.',
                  'Install the free application; local work does not require an account.',
                ],
              ].map(([a, b]) => (
                <tr key={a} className="border-b last:border-0">
                  <td className="border-r px-4 py-3 align-top">{a}</td>
                  <td className="px-4 py-3 align-top">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
}

type DxfCopy = {
  limits: string;
  choose: string;
  drop: string;
  change: string;
  phases: Record<'loading' | 'converting' | 'opening' | 'exporting', string>;
};

function DxfToolViewer({
  copy,
  labels,
  onEdit,
}: {
  copy: DxfCopy;
  labels?: {
    preview: string;
    hint: string;
    fidelity: string;
    cancel: string;
    fit: string;
    zoomIn: string;
    zoomOut: string;
    errors: Record<string, string>;
  };
  onEdit: (file: File) => void;
}) {
  const errors = { ...toolErrors, ...labels?.errors };
  const hint =
    labels?.hint ?? 'Drag to pan · Scroll, pinch or use the buttons to zoom';
  return (
    <DwgViewer
      tool="dxf-viewer"
      sampleUrl={sampleDxf}
      accept=".dxf"
      labels={{
        uploadTitle: copy.drop,
        choose: copy.choose,
        change: copy.change,
        limits: copy.limits,
        edit: m['cad.tools.edit_online'](),
        empty: m['cad.viewer.no_file'](),
        ready: m['cad.viewer.ready'](),
        readOnly: m['cad.viewer.read_only'](),
        canvas: `${labels?.preview ?? 'DXF drawing preview'}. ${hint}`,
        fit: labels?.fit ?? 'Fit drawing',
        zoomIn: labels?.zoomIn ?? 'Zoom in',
        zoomOut: labels?.zoomOut ?? 'Zoom out',
        cancel: labels?.cancel ?? 'Cancel',
        cancelled: errors.cancelled,
        hint,
        fidelity:
          labels?.fidelity ??
          'Read-only 2D model-space preview. Missing fonts and unsupported objects may differ from the original.',
        phases: {
          loading: copy.phases.loading,
          converting: copy.phases.converting,
          rendering: copy.phases.exporting,
        },
        errors: {
          ...errors,
          graphics: errors.engine,
          reader_failed: errors.engine,
          preview: errors.export,
          conversion: errors.invalid,
        },
        ...viewerToolLabels(),
      }}
      sizeError={drawingSizeError}
      onEdit={onEdit}
    />
  );
}
