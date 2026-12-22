import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';

import { Link } from '@/core/i18n/navigation';
import { CADCRAFT_WEB_VERSION, cadcraftLinks } from '@/config/cadcraft';
import { MAX_DRAWING_BYTES } from '@/config/drawing-limits';
import { blockCopy, blockInsert } from '@/lib/cad-blocks';
import { ctaPrimary, ctaSecondary } from '@/lib/cta';
import { templateCopy, type TemplateId } from '@/lib/drawing-templates';
import { downloadSharedDrawing } from '@/lib/drawings-client';
import { MIB } from '@/lib/dwg-format';
import { takeEditorHandoff } from '@/lib/editor-handoff';
import { track } from '@/lib/track';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useEditorFiles } from '@/hooks/use-editor-files';
import { usePublicConfig } from '@/hooks/use-public-config';
import { CloudDrawingsDialog } from '@/blocks/cloud-drawings-dialog';
import { drawingSizeError } from '@/blocks/drawing-limits';
import { CloudActions, EditorFilesBar } from '@/blocks/editor-files-bar';
import { OnlineOnboarding } from '@/blocks/online-onboarding';
import { ProUpsellDialog } from '@/blocks/pro-upsell-dialog';
import { CodeBlock } from '@/components/code-block';

// Off for most visits, so its schema and geometry code load on first use.
const AiCadPanel = lazy(() =>
  import('@/blocks/ai-cad-panel').then((mod) => ({ default: mod.AiCadPanel }))
);

type Renderer = '' | '?webgl' | '?cpu';

const VIRTUAL_WIDTH = 1280;
const VIRTUAL_HEIGHT = (VIRTUAL_WIDTH * 1358) / 2182;
const PHONE_FULLSCREEN_MIN_HEIGHT = 480;
const BOTTOM_ANCHOR = 'ins.adsbygoogle[data-anchor-status]';
const ANCHOR_HANDLE_HEIGHT = 30;
const RECENT_FILES_CLEARANCE = 64;
// The old onboarding flag also meant "tried a sample" or "read a tutorial".
// Only an explicit close should suppress templates on future empty visits.
const TEMPLATES_DISMISSED_KEY = 'cadcraft.templates_dismissed';
// Set when the visitor closes AI drawing, which otherwise starts open.
const AI_DISMISSED_KEY = 'cadcraft.ai_dismissed';
// After checkout, re-check Pro every 3s for up to 30s.
const WELCOME_PRO_CHECKS = 10;

function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{
    width: number;
    height: number;
    scale: number;
    fullscreen: boolean;
  } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const { clientWidth, clientHeight } = el;
      if (!clientWidth || !clientHeight) return;
      const fullscreen = document.fullscreenElement?.contains(el) ?? false;
      const virtualWidth =
        Number(
          getComputedStyle(el).getPropertyValue('--editor-virtual-width')
        ) || VIRTUAL_WIDTH;
      const widthScale = clientWidth / virtualWidth;
      // Fullscreen must fit both axes so short or ultrawide screens still
      // have enough space for the editor's bottom controls.
      const scale = fullscreen
        ? Math.min(
            widthScale,
            clientHeight /
              (virtualWidth === VIRTUAL_WIDTH
                ? VIRTUAL_HEIGHT
                : PHONE_FULLSCREEN_MIN_HEIGHT)
          )
        : widthScale;
      setBox({
        width: clientWidth / scale,
        height: clientHeight / scale,
        scale,
        fullscreen,
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    let anchor: HTMLElement | null = null;
    const updateBottomInset = () => {
      const bounds = anchor?.getBoundingClientRect();
      const bottom = anchor?.style.bottom;
      // AdSense can keep the expanded padding even after the ad folds away.
      // Count the visible ad and its handle, with room for the recent files row.
      const inset =
        bottom && bottom !== 'auto' && bounds?.height
          ? `${Math.max(0, window.innerHeight - bounds.top) + ANCHOR_HANDLE_HEIGHT + RECENT_FILES_CLEARANCE}px`
          : getComputedStyle(document.body).paddingBottom;
      el.style.setProperty('--editor-bottom-inset', inset);
    };
    const anchorObserver = new MutationObserver(updateBottomInset);
    const findAnchor = () => {
      const next = document.querySelector<HTMLElement>(BOTTOM_ANCHOR);
      if (next !== anchor) {
        anchorObserver.disconnect();
        anchor = next;
        if (anchor)
          anchorObserver.observe(anchor, { attributeFilter: ['style'] });
      }
      updateBottomInset();
    };
    findAnchor();
    const adObserver = new MutationObserver(findAnchor);
    adObserver.observe(document.body, {
      attributeFilter: ['style'],
      childList: true,
    });
    adObserver.observe(document.documentElement, { childList: true });
    window.addEventListener('resize', updateBottomInset);
    document.addEventListener('fullscreenchange', update);
    return () => {
      observer.disconnect();
      anchorObserver.disconnect();
      adObserver.disconnect();
      window.removeEventListener('resize', updateBottomInset);
      document.removeEventListener('fullscreenchange', update);
    };
  }, []);

  return { ref, box };
}

export function CadOnlinePage() {
  const [renderer, setRenderer] = useState<Renderer>('');
  // Bumped by "Reload editor" to remount the iframe.
  const [frameRun, setFrameRun] = useState(0);
  const [uiZoom, setUiZoom] = useState(1);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [galleryMode, setGalleryMode] = useState<'auto' | 'open' | 'closed'>(
    'closed'
  );
  const collapseGallery = useCallback(() => setGalleryMode('closed'), []);
  const reloadEditor = useCallback(() => setFrameRun((n) => n + 1), []);
  const files = useEditorFiles(collapseGallery, reloadEditor);
  const cloudLimit = m['cad.online.import_cloud_limit']({
    limit: MAX_DRAWING_BYTES / MIB,
  });
  const [previewUrl, setPreviewUrl] = useState('');
  useEffect(() => {
    if (!files.thumbnail) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(files.thumbnail);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files.thumbnail]);
  const importInput = useRef<HTMLInputElement>(null);
  const editorShell = useRef<HTMLDivElement>(null);
  const editorViewport = useRef<HTMLDivElement>(null);
  const mobileExpandButton = useRef<HTMLButtonElement>(null);
  const mobileExitButton = useRef<HTMLButtonElement>(null);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const { data: publicConfig, isError: configFailed } = usePublicConfig();
  // This page can hydrate after the config request has finished, and the
  // server never renders the button, so wait for the mount.
  const [mounted, setMounted] = useState(false);
  const aiKnown = mounted && (!!publicConfig || configFailed);
  const aiEnabled = aiKnown && publicConfig?.ai_cad_enabled === 'true';
  const [aiOpen, setAiOpen] = useState(false);
  // Stays mounted once opened, so closing it doesn't lose a drawing.
  const [aiStarted, setAiStarted] = useState(false);
  // Bumped when the visitor asks for AI drawing; opening by itself must not
  // take the focus, which pops up the keyboard on phones.
  const [aiFocus, setAiFocus] = useState(0);
  const aiButton = useRef<HTMLButtonElement>(null);
  // Whether AI drawing starts open is settled; the gallery waits for it.
  const [aiDecided, setAiDecided] = useState(false);
  // 'no': the visitor came for, or went on to, a drawing of their own.
  const aiAuto = useRef<'pending' | 'open' | 'no'>('pending');
  // Back from sign-in or checkout, or a link straight to AI drawing.
  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    if (params.get('ai') === '1') {
      aiAuto.current = 'no';
      setAiFocus(1);
      setAiOpen(true);
      setAiStarted(true);
    } else if (params.get('share')) aiAuto.current = 'no';
  }, []);
  // Open for every visitor until they close it once.
  useEffect(() => {
    if (!aiKnown || aiDecided) return;
    setAiDecided(true);
    if (!aiEnabled || aiAuto.current !== 'pending') return;
    try {
      if (localStorage.getItem(AI_DISMISSED_KEY) === '1') return;
    } catch {}
    aiAuto.current = 'open';
    collapseGallery();
    setAiStarted(true);
    setAiOpen(true);
    track('ai_cad_auto_open');
  }, [aiKnown, aiEnabled, aiDecided, collapseGallery]);
  // Make room when someone opens their own drawing instead.
  const yieldAutoAi = useCallback(() => {
    if (aiAuto.current === 'open') setAiOpen(false);
    aiAuto.current = 'no';
  }, []);
  const showAi = aiEnabled && aiOpen;
  // AI drawing and the gallery share the space above the editor: one at a time.
  const openAi = () => {
    aiAuto.current = 'no';
    collapseGallery();
    setAiStarted(true);
    setAiOpen(true);
  };
  const [cloudPromptDismissed, setCloudPromptDismissed] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const { openFile, sizeIssue } = files;
  // A new issue object per attempt, so picking the same file again re-notifies.
  useEffect(() => {
    if (!sizeIssue) return;
    toast.error(m['cad.online.import_too_large'](), {
      id: 'drawing-too-large',
      description: (
        <>
          {drawingSizeError(sizeIssue)}{' '}
          <Link
            href="/download"
            className="font-semibold underline underline-offset-4"
          >
            {m['cad.online.import_desktop']()}
          </Link>
        </>
      ),
      duration: 10_000,
    });
  }, [sizeIssue]);
  // Toasts render outside the editor, so native full screen hides them.
  const tooLarge = files.importError === 'too_large';
  const showCloudLoadWarning = files.signedIn && files.cloudLoadFailed;
  const showCloudPrompt =
    files.hasDrawing &&
    !files.cloudTooLarge &&
    files.cloudReady &&
    !files.pro &&
    !cloudPromptDismissed;
  // Loader stages from public/cadcraft-app/index.html: init/runtime mean the
  // app itself couldn't start (usually graphics), the rest are network.
  const graphicsFailure =
    files.editorError === 'init' || files.editorError === 'runtime';
  const editorFailure = !files.editorError
    ? null
    : files.editorError === 'unsupported'
      ? m['cad.online.editor_failed_browser']()
      : graphicsFailure
        ? m['cad.online.editor_failed_graphics']()
        : m['cad.online.editor_failed_network']();
  const focusTemplate = useRef(false);
  const [openingTemplate, setOpeningTemplate] = useState<string | null>(null);
  // Blocks opened this session; the gallery stays open so several can be picked.
  const [openedBlocks, setOpenedBlocks] = useState<string[]>([]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('share')) return;
    try {
      if (localStorage.getItem(TEMPLATES_DISMISSED_KEY) === '1') return;
    } catch {}
    setGalleryMode('auto');
  }, []);
  const autoShowTemplates =
    galleryMode === 'auto' &&
    aiDecided &&
    files.recentLoaded &&
    !files.recent.length &&
    (files.cloudReady || files.cloudLoadFailed) &&
    !files.cloud.length &&
    !files.hasDrawing &&
    !files.importedDwg;
  const showOnboarding =
    (galleryMode === 'open' || autoShowTemplates || !!openingTemplate) &&
    !showAi &&
    (!files.importPhase || !!openingTemplate) &&
    !files.editorError;
  useEffect(() => {
    if (showOnboarding) {
      track('online_templates_view', {
        source: galleryMode === 'open' ? 'manual' : 'auto',
      });
      if (galleryMode === 'auto') track('online_onboarding_view');
    }
  }, [showOnboarding, galleryMode]);
  const trackGalleryAction = (action: string) => {
    if (autoShowTemplates) track('online_onboarding_action', { action });
  };
  const dismissTemplates = () => {
    trackGalleryAction('dismiss');
    collapseGallery();
    try {
      localStorage.setItem(TEMPLATES_DISMISSED_KEY, '1');
    } catch {}
  };
  // Templates and blocks (`block:<slug>`) both open as clean starter copies.
  const openTemplate = async (id: string) => {
    if (openingTemplate || files.importPhase) return;
    setOpeningTemplate(id);
    track('online_template_click', { template: id });
    try {
      if (id.startsWith('block:') && files.editorReady) {
        // Add it to the drawing the user is working on; if the editor
        // can't take it (no drawing open, …) fall back to its own tab.
        const block = await blockInsert(id.slice('block:'.length));
        if (await files.insertDxf(block.build)) {
          setOpenedBlocks((list) => (list.includes(id) ? list : [...list, id]));
          trackGalleryAction('block');
          track('online_block_insert', { template: id });
          // The gallery sits above the editor, which may be out of view.
          toast.success(m['cad.online.block_added']({ name: block.name }), {
            action: {
              label: m['cad.online.block_show'](),
              onClick: () =>
                frameBoxRef.current?.scrollIntoView({
                  block: 'start',
                  behavior: 'smooth',
                }),
            },
          });
          return;
        }
        track('online_block_insert_failed', { template: id });
      }
      const file = id.startsWith('block:')
        ? await blockCopy(id.slice('block:'.length))
        : await templateCopy(id as TemplateId);
      if (await openFile(file, id)) {
        // The gallery stays open so the user can pick several.
        setOpenedBlocks((list) => (list.includes(id) ? list : [...list, id]));
        trackGalleryAction(id.startsWith('block:') ? 'block' : 'template');
      }
    } catch {
      toast.error(m['cad.online.import_error_open']());
      track('online_template_failed', { template: id, reason: 'prepare' });
    } finally {
      setOpeningTemplate(null);
    }
  };
  const canShowTemplates =
    !files.editorError && !files.importPhase && !showOnboarding;
  const showEditorStatus =
    (files.pro && files.cloudTooLarge) ||
    showOnboarding ||
    !!editorFailure ||
    showCloudLoadWarning ||
    showCloudPrompt ||
    files.importPhase ||
    (files.importError && !tooLarge) ||
    files.importedDwg;
  const importErrors = {
    too_large: files.sizeIssue
      ? drawingSizeError(files.sizeIssue)
      : m['cad.online.import_error_open'](),
    invalid: m['cad.online.import_error_invalid'](),
    pdf: m['cad.online.import_error_pdf'](),
    unsupported: m['cad.online.import_error_unsupported'](),
    version: m['cad.online.import_error_version'](),
    conversion: m['cad.online.import_error_conversion'](),
    reader_failed: m['cad.online.import_error_reader'](),
    timeout: m['cad.online.import_error_timeout'](),
    cancelled: m['cad.online.import_cancelled'](),
    not_ready: m['cad.online.import_error_ready'](),
    open_failed: m['cad.online.import_error_open'](),
    busy: m['cad.online.import_error_busy'](),
  };
  const importProgress = {
    loading: m['cad.online.import_loading'](),
    converting: m['cad.online.import_converting'](),
    opening: m['cad.online.import_opening'](),
  };

  // "Edit in the online editor" on a viewer page. The timer lets Strict
  // Mode's extra mount/unmount pass before the file is taken.
  useEffect(() => {
    const timer = setTimeout(() => {
      const handoff = takeEditorHandoff();
      if (!handoff) return;
      yieldAutoAi();
      void openFile(handoff.file, handoff.template);
    });
    return () => clearTimeout(timer);
  }, [openFile, yieldAutoAi]);

  // /online?share=<token>: open a copy of someone's shared cloud drawing.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('pro') === 'welcome') {
      track('pro_welcome');
      setWelcome(true);
      // A refresh shouldn't replay the welcome.
      params.delete('pro');
      const qs = params.toString();
      window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
      );
    }
    const token = params.get('share');
    if (!token) return;
    track('cloud_share_open');
    downloadSharedDrawing(token)
      .then(openFile)
      .then((ok) => ok && toast.success(m['cad.cloud.shared_opened']()))
      .catch((e) => toast.error(e.message));
  }, [openFile]);

  // Back from checkout: the payment webhook may land a moment after the
  // redirect, so re-check entitlement for a while before giving up.
  const { pro, cloudReady, retryCloud, migration } = files;
  const [welcomeChecks, setWelcomeChecks] = useState(0);
  useEffect(() => {
    if (!welcome || !cloudReady || pro) return;
    if (welcomeChecks >= WELCOME_PRO_CHECKS) {
      toast.info(m['cad.cloud.welcome_pending']());
      setWelcome(false);
      return;
    }
    const timer = setTimeout(() => {
      setWelcomeChecks((n) => n + 1);
      void retryCloud();
    }, 3_000);
    return () => clearTimeout(timer);
  }, [welcome, cloudReady, pro, welcomeChecks, retryCloud]);

  // Pro is active and local drawings are uploaded: say what happened and
  // show where the drawings now live.
  useEffect(() => {
    if (!welcome || !pro || !migration) return;
    setWelcome(false);
    if (migration.uploaded)
      toast.success(
        m['cad.cloud.welcome_migrated']({ count: migration.uploaded })
      );
    else toast.success(m['cad.cloud.welcome']());
    if (migration.failed)
      toast.error(
        m['cad.cloud.welcome_migrate_failed']({ count: migration.failed })
      );
    if (migration.uploaded) setCloudOpen(true);
  }, [welcome, pro, migration]);

  const saveToCloud = async () => {
    if (!files.pro) {
      track('cloud_save_click', { pro: 0 });
      if (files.cloudTooLarge) {
        toast.error(cloudLimit);
        return;
      }
      setUpsellOpen(true);
      return;
    }
    const result = await files.saveToCloud();
    if (result.ok) toast.success(m['cad.cloud.saved']());
    else if (result.reason === 'too_large') toast.error(cloudLimit);
    else if (result.reason === 'empty')
      toast.error(m['cad.cloud.save_empty']());
    else if (result.reason === 'not_ready')
      toast.error(m['cad.cloud.save_not_ready']());
    else toast.error(m['cad.cloud.save_failed']({ error: result.message }));
  };
  // v= busts a cached index.html that still points at the previous build's files
  const src = `${cadcraftLinks.app}${renderer}${renderer ? '&' : '?'}ui=2&v=${CADCRAFT_WEB_VERSION}`;
  const { ref: frameBoxRef, box } = useFitScale();
  // Wait for React to remove the gallery before measuring the canvas position.
  useEffect(() => {
    if (showOnboarding || !focusTemplate.current) return;
    focusTemplate.current = false;
    const frame = frameBoxRef.current;
    frame?.scrollIntoView({ block: 'start' });
    frame
      ?.querySelector('iframe')
      ?.contentDocument?.getElementById('cadcraft_canvas')
      ?.focus({ preventScroll: true });
  }, [showOnboarding, frameBoxRef]);
  const displayScale = box ? box.scale * (box.fullscreen ? 1 : uiZoom) : 1;

  useEffect(() => {
    if (!mobileExpanded) return;
    editorViewport.current?.scrollIntoView({ block: 'start' });
    mobileExitButton.current?.focus({ preventScroll: true });
  }, [mobileExpanded]);

  const expandMobileEditor = async () => {
    const viewport = editorViewport.current;
    if (!viewport) return;
    if (viewport.requestFullscreen) {
      try {
        await viewport.requestFullscreen();
        mobileExitButton.current?.focus();
        return;
      } catch {
        // Some mobile browsers only allow fullscreen for media elements.
      }
    }
    setUiZoom(1);
    setMobileExpanded(true);
  };

  const closeMobileEditor = async () => {
    if (document.fullscreenElement === editorViewport.current) {
      await document.exitFullscreen();
    } else {
      setMobileExpanded(false);
    }
    mobileExpandButton.current?.focus();
  };

  const renderers: [Renderer, string][] = [
    ['', m['cad.online.render_auto']()],
    ['?webgl', m['cad.online.render_webgl']()],
    ['?cpu', m['cad.online.render_cpu']()],
  ];
  const rendererOptions = renderers.map(([value, label]) => (
    <button
      key={value || 'auto'}
      type="button"
      onClick={() => setRenderer(value)}
      aria-pressed={renderer === value}
      className={cn(
        'phone:min-h-11 rounded-[2px] px-3 py-1.5 text-xs font-semibold transition-colors',
        renderer === value
          ? 'bg-primary text-primary-foreground'
          : 'text-foreground/70 hover:text-foreground'
      )}
    >
      {label}
    </button>
  ));

  const tips = [
    ['line 0,0 @10,0 @0,5 c', m['cad.online.tip1']()],
    ['circle 5,2 1', m['cad.online.tip2']()],
    ['offset 0.25', m['cad.online.tip3']()],
    ['zoom e', m['cad.online.tip4']()],
  ];

  return (
    <>
      <div
        ref={editorShell}
        className="group/editor bg-background fullscreen:flex fullscreen:flex-col fullscreen:overflow-hidden"
        style={
          {
            '--editor-aspect': VIRTUAL_WIDTH / VIRTUAL_HEIGHT,
            // Keep the template switcher, sticky header and bottom ad
            // handle clear of the drawing after opening a copy. The title,
            // AI drawing, status panel and files bar share it, so all their
            // edges line up with the editor.
            '--editor-fit-width':
              'calc(max(20rem, 100dvh - 4rem - 1px - 3.3125rem - max(2rem, var(--editor-bottom-inset, 0px))) * var(--editor-aspect))',
          } as CSSProperties
        }
      >
        <section className="bg-sheet-grid shrink-0 border-b">
          <div
            google-side-rail-overlap="false"
            className="phone:py-3 group-fullscreen/editor:max-w-none mx-auto max-w-[1600px] px-4 py-5 sm:px-6"
          >
            <div className="phone:flex-row phone:flex-wrap phone:items-center phone:gap-2 group-fullscreen/editor:max-w-none mx-auto flex flex-col gap-4 md:max-w-(--editor-fit-width)">
              <div className="phone:w-full min-w-0">
                <h1 className="font-display text-2xl font-semibold sm:text-3xl">
                  {m['cad.online.h1']()}
                </h1>
                <p className="text-muted-foreground phone:hidden mt-1 text-sm sm:text-base">
                  {m['cad.online.lead']()}
                </p>
              </div>
              {/* Reaches the editor's left and right edges; on phones all the
 buttons wrap together. */}
              <div className="phone:contents flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <div className="phone:contents flex flex-wrap items-center gap-2">
                  <input
                    ref={importInput}
                    type="file"
                    accept=".dwg,.dxf"
                    aria-label={m['cad.online.import_button']()}
                    className="hidden"
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = '';
                      if (!file) return;
                      yieldAutoAi();
                      void openFile(file);
                    }}
                  />
                  {/* The main action. Holds its place until the config says
                      whether AI drawing is on. */}
                  {(aiEnabled || !aiKnown) && (
                    <button
                      ref={aiButton}
                      type="button"
                      aria-expanded={showAi}
                      onClick={() => {
                        if (!aiOpen) track('ai_cad_open');
                        openAi();
                        setAiFocus((n) => n + 1);
                        try {
                          localStorage.removeItem(AI_DISMISSED_KEY);
                        } catch {}
                      }}
                      className={cn(
                        ctaPrimary,
                        'phone:h-11 bg-signal-ink text-background hover:bg-signal-ink/90 h-10 px-5 text-sm',
                        !aiKnown && 'invisible'
                      )}
                    >
                      <Sparkles className="size-4" aria-hidden="true" />
                      {m['cad.ai.title']()}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => importInput.current?.click()}
                    disabled={!!files.importPhase || !!openingTemplate}
                    className={cn(
                      aiEnabled || !aiKnown ? ctaSecondary : ctaPrimary,
                      'phone:h-11 h-10 px-4 text-sm disabled:cursor-wait disabled:opacity-50',
                      aiKnown &&
                        !aiEnabled &&
                        'bg-signal-ink text-background hover:bg-signal-ink/90'
                    )}
                  >
                    <Upload className="size-4" />
                    {m['cad.online.import_button']()}
                  </button>
                  <button
                    ref={mobileExpandButton}
                    type="button"
                    aria-label={m['cad.online.fullscreen']()}
                    title={m['cad.online.fullscreen']()}
                    onClick={() => void expandMobileEditor()}
                    className={cn(
                      ctaSecondary,
                      'phone:inline-flex hidden size-11 px-0'
                    )}
                  >
                    <Maximize2 aria-hidden="true" className="size-4" />
                  </button>

                  <div
                    className="phone:flex group-fullscreen/editor:hidden hidden items-center border"
                    role="group"
                    aria-label={m['cad.online.ui_zoom']()}
                  >
                    <button
                      type="button"
                      className="phone:size-11 flex size-10 items-center justify-center disabled:opacity-40"
                      aria-label={m['cad.online.zoom_out']()}
                      disabled={uiZoom <= 1}
                      onClick={() =>
                        setUiZoom((zoom) => Math.max(1, zoom - 0.25))
                      }
                    >
                      <Minus className="size-4" />
                    </button>
                    <button
                      type="button"
                      className="phone:h-11 phone:min-w-11 h-10 min-w-14 px-2 text-xs font-semibold"
                      onClick={() => setUiZoom(1)}
                      aria-label={m['cad.online.zoom_fit']()}
                    >
                      {Math.round(uiZoom * 100)}%
                    </button>
                    <button
                      type="button"
                      className="phone:size-11 flex size-10 items-center justify-center disabled:opacity-40"
                      aria-label={m['cad.online.zoom_in']()}
                      disabled={uiZoom >= 3}
                      onClick={() =>
                        setUiZoom((zoom) => Math.min(3, zoom + 0.25))
                      }
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="phone:contents flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (document.fullscreenElement)
                        void document.exitFullscreen();
                      else
                        void editorShell.current
                          ?.requestFullscreen()
                          .catch(() => {});
                    }}
                    className={cn(
                      ctaSecondary,
                      'phone:hidden hidden h-10 px-4 text-sm md:inline-flex'
                    )}
                  >
                    <Maximize2 className="size-4" />
                    {m['cad.online.fullscreen']()}
                  </button>
                  <CloudActions
                    pro={files.pro}
                    hasCloud={files.cloud.length > 0}
                    saving={files.cloudSaving}
                    disabled={files.signedIn && !files.cloudReady}
                    onSave={saveToCloud}
                    onShowList={() => setCloudOpen(true)}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AdSense side rails must stay outside the editor, including its
            existing 24px desktop padding, rather than cover the tool panels.
            https://support.google.com/adsense/answer/16531757 */}
        <div
          google-side-rail-overlap="false"
          className="group-fullscreen/editor:flex group-fullscreen/editor:min-h-0 group-fullscreen/editor:w-full group-fullscreen/editor:max-w-none group-fullscreen/editor:flex-1 group-fullscreen/editor:flex-col group-fullscreen/editor:p-0 mx-auto max-w-[1600px] px-0 sm:px-6 sm:py-4"
        >
          <div
            className={cn(
              'group-fullscreen/editor:max-w-none mx-auto w-full shrink-0 space-y-2 border-x border-t px-4 py-3 text-sm md:max-w-(--editor-fit-width)',
              !showEditorStatus && 'hidden',
              !showEditorStatus && tooLarge && 'group-fullscreen/editor:block'
            )}
          >
            {showCloudLoadWarning && (
              <p
                role="alert"
                className="text-destructive flex flex-wrap gap-x-2"
              >
                <span>{m['cad.cloud.load_failed']()}</span>
                <button
                  type="button"
                  className="font-semibold underline underline-offset-4"
                  onClick={() => void files.retryCloud()}
                >
                  {m['cad.cloud.retry']()}
                </button>
              </p>
            )}
            {showCloudPrompt && (
              <div
                role="status"
                className="bg-muted/40 flex flex-wrap items-center gap-3 border px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {m['cad.cloud.prompt_title']()}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {m['cad.cloud.prompt_desc']()}
                  </p>
                </div>
                <Link
                  href="/pricing?upgrade_from=cloud_prompt"
                  onClick={() =>
                    track('pro_upsell_click', { from: 'cloud_prompt' })
                  }
                  className={cn(ctaPrimary, 'h-9 px-3 text-xs')}
                >
                  {m['cad.cloud.prompt_cta']()}
                </Link>
                <button
                  type="button"
                  className="text-muted-foreground text-xs underline underline-offset-4"
                  onClick={() => setCloudPromptDismissed(true)}
                >
                  {m['cad.cloud.prompt_dismiss']()}
                </button>
              </div>
            )}
            {files.pro && files.cloudTooLarge && (
              <p role="status">{cloudLimit}</p>
            )}
            {files.thumbnail && previewUrl && (
              <figure
                data-clarity-mask="true"
                className="flex items-center gap-3"
              >
                <img
                  src={previewUrl}
                  alt=""
                  className="max-h-24 max-w-40 object-contain"
                />
                <figcaption>{m['cad.online.import_thumbnail']()}</figcaption>
              </figure>
            )}
            {files.importPhase && (
              <div role="status" className="flex flex-wrap items-center gap-3">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>{importProgress[files.importPhase]}</span>
                {files.importPhase !== 'opening' && (
                  <button
                    type="button"
                    onClick={files.cancelImport}
                    className="font-semibold underline underline-offset-4"
                  >
                    {m['cad.online.import_cancel']()}
                  </button>
                )}
              </div>
            )}
            {editorFailure && (
              <p
                role="alert"
                className="text-destructive flex flex-wrap items-center gap-x-3 gap-y-1"
              >
                <span>{editorFailure}</span>
                <button
                  type="button"
                  className="font-semibold underline underline-offset-4"
                  onClick={() => {
                    track('online_editor_reload', {
                      reason: files.editorError ?? '',
                    });
                    reloadEditor();
                  }}
                >
                  {m['cad.online.editor_reload']()}
                </button>
                {graphicsFailure && renderer !== '?cpu' && (
                  <button
                    type="button"
                    className="font-semibold underline underline-offset-4"
                    onClick={() => {
                      track('online_editor_reload', {
                        reason: files.editorError ?? '',
                        renderer: 'cpu',
                      });
                      setRenderer('?cpu');
                    }}
                  >
                    {m['cad.online.render_cpu']()}
                  </button>
                )}
                <Link
                  href="/download"
                  className="font-semibold underline underline-offset-4"
                >
                  {m['cad.online.import_desktop']()}
                </Link>
              </p>
            )}
            {files.importError && (
              <p
                role="alert"
                className={cn(
                  'text-destructive',
                  tooLarge && 'group-fullscreen/editor:block hidden'
                )}
              >
                {importErrors[files.importError]}{' '}
                {files.importError === 'pdf' && (
                  <Link
                    href="/blog/pdf-to-dwg"
                    className="font-semibold underline underline-offset-4"
                  >
                    {m['cad.online.import_pdf_link']()}
                  </Link>
                )}
                {/* The desktop app doesn't read these files either. */}
                {![
                  'cancelled',
                  'busy',
                  'pdf',
                  'unsupported',
                  'invalid',
                ].includes(files.importError) && (
                  <Link
                    href="/download"
                    className="font-semibold underline underline-offset-4"
                  >
                    {m['cad.online.import_desktop']()}
                  </Link>
                )}
              </p>
            )}
            {showOnboarding && (
              <OnlineOnboarding
                requested={galleryMode === 'open'}
                opening={openingTemplate}
                opened={openedBlocks}
                onOpenTemplate={openTemplate}
                onTutorials={() => trackGalleryAction('tutorials')}
                onDismiss={dismissTemplates}
              />
            )}
            {files.importedDwg && (
              <p role="status" className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                {m['cad.online.import_success']({ name: files.importedDwg })}
              </p>
            )}
          </div>
          {aiEnabled && aiStarted && (
            <Suspense fallback={null}>
              <AiCadPanel
                hidden={!aiOpen}
                focusRequest={aiFocus}
                editorStarting={!files.editorReady}
                onClose={() => {
                  setAiOpen(false);
                  aiButton.current?.focus();
                  try {
                    localStorage.setItem(AI_DISMISSED_KEY, '1');
                  } catch {}
                }}
                onAttention={openAi}
                onOpenFile={openFile}
              />
            </Suspense>
          )}
          <EditorFilesBar
            onShowTemplates={
              canShowTemplates
                ? () => {
                    setAiOpen(false);
                    setGalleryMode('open');
                  }
                : undefined
            }
            recent={files.recent}
            savedAt={files.savedAt}
            onRestore={(drawing) => {
              yieldAutoAi();
              return files.restore(drawing);
            }}
            pro={files.pro}
            cloudSavedAt={files.cloudTooLarge ? null : files.cloudSavedAt}
            cloudSaving={files.cloudSaving}
            cloudFailed={files.cloudFailed}
          />
          <div
            ref={editorViewport}
            data-expanded={mobileExpanded ? 'true' : undefined}
            className="group/viewport phone:block phone:scroll-mt-16 phone:fullscreen:flex phone:fullscreen:flex-col phone:fullscreen:bg-background contents"
          >
            <div className="bg-background phone:group-fullscreen/viewport:flex phone:group-data-[expanded=true]/viewport:flex hidden shrink-0 justify-end border-b px-4">
              <button
                ref={mobileExitButton}
                type="button"
                onClick={() => void closeMobileEditor()}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
              >
                <Minimize2 aria-hidden="true" className="size-4" />
                {m['cad.online.exit_fullscreen']()}
              </button>
            </div>
            <div
              ref={frameBoxRef}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                for (const file of Array.from(event.dataTransfer.files))
                  void openFile(file);
              }}
              className="group-fullscreen/editor:aspect-auto group-fullscreen/editor:max-w-none group-fullscreen/editor:min-h-0 group-fullscreen/editor:flex-1 group-fullscreen/editor:overflow-hidden phone:h-[clamp(16rem,55svh,30rem)] phone:max-w-none phone:[--editor-virtual-width:900] phone:group-data-[expanded=true]/viewport:h-[calc(100dvh-7rem)] phone:group-fullscreen/viewport:h-auto phone:group-fullscreen/viewport:min-h-0 phone:group-fullscreen/viewport:flex-1 phone:scroll-mt-32 relative mx-auto aspect-(--editor-aspect) w-full scroll-mt-[calc(4rem+1px+3.3125rem)] overflow-auto border-y bg-[#22282f] sm:border md:max-w-(--editor-fit-width)"
            >
              {box && (
                <div
                  className="relative overflow-clip"
                  style={{
                    width: box.width * displayScale,
                    height: box.height * displayScale,
                  }}
                >
                  <iframe
                    key={`${src}#${frameRun}`}
                    src={src}
                    data-fit="1"
                    title="CADCraft"
                    onLoad={(e) => {
                      track('online_app_loaded');
                      files.onFrameLoad(e.currentTarget);
                    }}
                    className="absolute top-0 left-0 block h-full w-full"
                    style={{
                      width: box.width,
                      height: box.height,
                      transform: `scale(${displayScale})`,
                      transformOrigin: '0 0',
                    }}
                    allow="fullscreen; clipboard-read; clipboard-write"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          </div>
          <div className="text-muted-foreground phone:block hidden space-y-2 px-4 pt-3 text-sm">
            <p>{m['cad.online.lead']()}</p>
            <p className="flex items-center gap-2">
              <Smartphone aria-hidden="true" className="size-4 shrink-0" />
              {m['cad.online.mobile_note']()}
            </p>
            <details>
              <summary className="text-foreground min-h-11 cursor-pointer py-3 font-medium">
                {m['cad.online.render_title']()}
              </summary>
              <div className="flex flex-wrap gap-1" role="group">
                {rendererOptions}
              </div>
            </details>
          </div>
          <p className="text-muted-foreground group-fullscreen/editor:hidden px-4 pt-2 text-center text-xs sm:px-0">
            {m['cad.online.loading_note']()}{' '}
            {getLocale() === 'en'
              ? m['cad.online.license']()
              : m['cad.online.versioned_license']({
                  version: CADCRAFT_WEB_VERSION,
                })}
          </p>
        </div>
      </div>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div>
          <h2 className="font-display text-2xl font-semibold">
            {m['cad.online.tips_title']()}
          </h2>
          <div className="mt-6 space-y-4">
            {tips.map(([code, label]) => (
              <div key={code}>
                <p className="mb-1.5 text-sm font-semibold">{label}</p>
                <CodeBlock code={code} />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-sm border p-6">
            <h3 className="font-display flex items-center gap-2 font-semibold">
              <Info className="size-4" />
              {m['cad.online.render_title']()}
            </h3>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
              {m['cad.online.render_desc']()}
            </p>
            <ul className="mt-4 space-y-2 font-mono text-sm">
              {renderers.map(([value, label]) => (
                <li
                  key={value || 'auto'}
                  className="flex flex-wrap items-baseline gap-x-3"
                >
                  <button
                    type="button"
                    aria-pressed={renderer === value}
                    className={cn(
                      'text-signal-ink hover:underline',
                      renderer === value && 'font-semibold underline'
                    )}
                    onClick={() => setRenderer(value)}
                  >
                    /cadcraft-app/{value}
                  </button>
                  <span className="text-muted-foreground font-sans">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-sheet-grid border p-6">
            <h3 className="font-display flex items-center gap-2 font-semibold">
              <Lock className="size-4" />
              {m['cad.online.privacy_title']()}
            </h3>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
              {m['cad.online.privacy']()}
              {aiEnabled && ` ${m['cad.ai.privacy']()}`}
            </p>
          </div>
        </div>
      </section>

      <ProUpsellDialog open={upsellOpen} onOpenChange={setUpsellOpen} />
      {(files.pro || files.cloud.length > 0) && (
        <CloudDrawingsDialog
          open={cloudOpen}
          onOpenChange={setCloudOpen}
          drawings={files.cloud}
          onOpenDrawing={files.openCloud}
        />
      )}
    </>
  );
}
