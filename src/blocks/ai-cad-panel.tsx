import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Sparkles, X } from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { useRouter } from '@/core/i18n/navigation';
import {
  AI_CAD_FREE_DRAWINGS,
  AI_CAD_MIN_BALANCE,
  AI_CAD_PROMPT_MAX,
} from '@/config/ai-cad';
import {
  aiCadSpecSchema,
  specToDrawing,
  specToFile,
  type AiCadSpec,
} from '@/lib/ai-cad/spec';
import { ApiError, apiGet, apiPost } from '@/lib/api-client';
import { ctaPrimary } from '@/lib/cta';
import type { Drawing } from '@/lib/drawing-templates/geometry';
import { pageLanguagePath } from '@/lib/site-languages';
import { track } from '@/lib/track';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useCheckout } from '@/hooks/use-checkout';
import { AiCreditPacks } from '@/blocks/ai-credit-packs';
import { DrawingThumbnail } from '@/components/drawing-thumbnail';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

type Item = {
  id: string;
  status: 'pending' | 'success' | 'failed';
  prompt: string;
  question: string;
  drawing: AiCadSpec | null;
  credits: number;
  createdAt: number;
};
type State = {
  balance: number;
  freeLeft: number;
  /** False when today's free limits are reached. */
  freeNow: boolean;
  items: Item[];
};
/** Why the credit packs are shown. */
type Paywall = 'button' | 'free_used' | 'no_credits' | 'free_budget';
type Units = 'mm' | 'in';

/** Tiles in one full row. */
const ROW = 4;

const wall = (x: number, y: number, w: number, h: number) =>
  ({ type: 'rect', layer: 'Outline', x, y, w, h, corner_radius: 0 }) as const;
const hole = (x: number, y: number, r: number) =>
  ({
    type: 'circle',
    layer: 'Outline',
    x,
    y,
    r,
    show_diameter: false,
  }) as const;
const sketch = (...shapes: AiCadSpec['shapes']) =>
  specToDrawing({
    title: '',
    units: 'mm',
    assumptions: [],
    dimensions: [],
    shapes,
  });
// The example prompts below, drawn without dimensions for a small thumbnail.
const exampleDrawings = {
  plate: () =>
    sketch(
      { ...wall(0, 0, 160, 90), corner_radius: 5 },
      hole(12, 12, 4),
      hole(148, 12, 4),
      hole(12, 78, 4),
      hole(148, 78, 4)
    ),
  flange: () =>
    sketch(hole(0, 0, 100), hole(0, 0, 40), {
      type: 'hole_circle',
      x: 0,
      y: 0,
      pitch_radius: 80,
      count: 8,
      start_angle: 0,
      r: 7,
      show_diameter: false,
    }),
  studio: () =>
    sketch(
      wall(0, 0, 6000, 5000),
      wall(200, 200, 5600, 4600),
      wall(3800, 2800, 2000, 2000),
      { ...wall(900, 4800, 1400, 200), layer: 'Detail' },
      {
        type: 'arc',
        layer: 'Detail',
        x: 900,
        y: 200,
        r: 900,
        start: 0,
        end: 90,
      }
    ),
};

// What was typed, and the drawing being changed, across sign-in and checkout.
const DRAFT_KEY = 'cadcraft.ai_draft';
type Draft = {
  prompt: string;
  units: Units;
  parentId?: string;
  /** Set on the way to checkout: the balance then, and when. */
  balance?: number;
  at?: number;
};
/** How long after leaving for checkout the draft still starts by itself. */
const AUTO_START_WITHIN = 30 * 60_000;
/** How long to wait for bought credits to arrive back on the page. */
const AUTO_START_WAIT = 60_000;
const readDraft = (): Draft | null => {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null');
    return typeof draft?.prompt === 'string' ? draft : null;
  } catch {
    return null;
  }
};
const writeDraft = (draft: Draft | null) => {
  try {
    if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
};

const errorText = (code: string) =>
  ({
    sign_in: m['cad.ai.error_sign_in'](),
    no_credits: m['cad.ai.error_no_credits'](),
    busy: m['cad.ai.error_busy'](),
    daily_limit: m['cad.ai.error_daily_limit'](),
    free_budget: m['cad.ai.error_free_budget'](),
    not_found: m['cad.ai.error_not_found'](),
    connection: m['cad.ai.error_connection'](),
  })[code] ?? m['cad.ai.error_failed']();

/** Same-origin download, for when the editor can't show the drawing. */
function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Sits on top of the editor. Describe a drawing, get an editable DXF in a new
 * editor tab; then it folds into one row for changes, so the drawing shows.
 */
export function AiCadPanel({
  hidden,
  focusRequest,
  editorStarting,
  onClose,
  onAttention,
  onOpenFile,
}: {
  /** Hidden, not removed: a drawing in progress must still arrive. */
  hidden: boolean;
  /** Goes up each time the user asks for the panel; 0 = it opened by itself. */
  focusRequest: number;
  /** The editor grabs the focus once as it starts. */
  editorStarting: boolean;
  onClose: () => void;
  /** A question or an error needs the user while the panel is hidden. */
  onAttention: () => void;
  onOpenFile: (file: File) => Promise<boolean>;
}) {
  const { data: session, isPending: sessionPending } = useSession();
  const signedIn = !!session?.user;
  const router = useRouter();
  const queryClient = useQueryClient();
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState('');
  const [units, setUnits] = useState<Units>('mm');
  /** The drawing being changed; null starts a new one. */
  const [parent, setParent] = useState<Item | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [paywall, setPaywall] = useState<Paywall | null>(null);
  // Kept while the dialog fades out, so its title doesn't change.
  const [paywallReason, setPaywallReason] = useState<Paywall>('button');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const [openFailed, setOpenFailed] = useState(false);
  const returnPath = `${pageLanguagePath('/online', getLocale())}?ai=1`;
  const { checkout, modal, busy } = useCheckout({
    backTo: pageLanguagePath('/pricing', getLocale()),
    returnTo: returnPath,
    source: 'ai_cad',
  });

  useEffect(() => {
    const draft = readDraft();
    if (!draft) return;
    setPrompt(draft.prompt);
    setUnits(draft.units === 'in' ? 'in' : 'mm');
    resumeId.current = draft.parentId ?? '';
    // Back from checkout: draw as soon as the bought credits are there.
    if (
      draft.at &&
      Date.now() - draft.at < AUTO_START_WITHIN &&
      draft.prompt.trim().length >= 3
    )
      autoStart.current = {
        balance: draft.balance ?? 0,
        parentId: draft.parentId,
        until: Date.now() + AUTO_START_WAIT,
      };
    writeDraft(null);
  }, []);
  useEffect(() => {
    if (!focusRequest) return;
    input.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [focusRequest]);

  /** The drawing that was being changed before checkout. */
  const resumeId = useRef('');
  /** A drawing to start once credits bought at checkout arrive. */
  const autoStart = useRef<{
    balance: number;
    parentId?: string;
    until: number;
  } | null>(null);

  const queryKey = ['ai-cad', session?.user?.id];
  const state = useQuery({
    queryKey,
    queryFn: () => apiGet<State>('/api/ai/cad'),
    enabled: !sessionPending,
    // A drawing started before a reload or a lost connection still arrives.
    refetchInterval: (q) =>
      q.state.data?.items.some((i) => i.status === 'pending')
        ? 5_000
        : // Credits from a payment can reach the server a little later.
          autoStart.current && Date.now() < autoStart.current.until
          ? 3_000
          : false,
  });

  const openItem = async (item: Item) => {
    const spec = aiCadSpecSchema.safeParse(item.drawing);
    if (!spec.success) return;
    setParent({ ...item, drawing: spec.data });
    setShowAssumptions(false);
    setError('');
    setOpenFailed(false);
    if (!(await onOpenFile(specToFile(spec.data, item.id)))) {
      setOpenFailed(true);
      setError(m['cad.ai.error_open']());
      onAttention();
      return;
    }
    // Change row at the top, the new drawing right below it. Waits for the
    // "Opening" line above to go, which would shift the page mid-scroll.
    setTimeout(
      () =>
        panel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      150
    );
  };

  // Back from checkout: pick up the drawing that was being changed.
  const openRef = useRef(openItem);
  openRef.current = openItem;
  useEffect(() => {
    if (!state.data || !resumeId.current) return;
    const item = state.data.items.find((i) => i.id === resumeId.current);
    resumeId.current = '';
    if (item?.drawing) void openRef.current(item);
  }, [state.data]);

  const showPaywall = (reason: Paywall) => {
    track('ai_cad_paywall', { reason });
    // The dialog opens outside the editor, so full screen would hide it.
    if (document.fullscreenElement) void document.exitFullscreen();
    setPaywallReason(reason);
    setPaywall(reason);
  };

  const generate = useMutation({
    mutationFn: (vars: {
      id: string;
      prompt: string;
      units: Units;
      parentId?: string;
    }) => apiPost<Item>('/api/ai/cad', vars),
    onSuccess: (item, vars) => {
      if (item.question) {
        // Keep the request, so the answer only has to be added to it.
        setQuestion(item.question);
        setPrompt(`${vars.prompt}\n`);
        onAttention();
        input.current?.focus();
        track('ai_cad_question');
        return;
      }
      if (!item.drawing) return;
      track('ai_cad_success', {
        credits: item.credits,
        free: item.credits ? 0 : 1,
        guest: signedIn ? 0 : 1,
        shapes: item.drawing.shapes.length,
      });
      setPrompt('');
      writeDraft(null);
      // Not awaited: the drawing is done, even if the editor takes a while.
      void openItem(item);
    },
    onError: (e) => {
      const code = e instanceof ApiError ? e.message : 'connection';
      track('ai_cad_error', { code });
      setError(errorText(code));
      if (code === 'no_credits') showPaywall(emptyPaywall);
      if (code === 'free_budget') showPaywall('free_budget');
      onAttention();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['ai-cad'] }),
  });

  // One drawing without an account; the server has the last word.
  const guest = !signedIn && !sessionPending;
  const guestFree = !state.data || state.data.freeNow;
  const needsSignIn = guest && (!!parent || !guestFree);
  const signIn = () => {
    writeDraft({ prompt: prompt.trim(), units, parentId: parent?.id });
    track('ai_cad_sign_in', { drawn: drawn.length ? 1 : 0 });
    router.push(`/sign-in?callbackUrl=${encodeURIComponent(returnPath)}`);
  };
  const submit = () => {
    const text = prompt.trim();
    if (text.length < 3 || generate.isPending || sessionPending) return;
    if (needsSignIn) return signIn();
    setError('');
    setQuestion('');
    track('ai_cad_generate', {
      units,
      edit: parent ? 1 : 0,
      guest: guest ? 1 : 0,
    });
    generate.mutate({
      id: crypto.randomUUID(),
      prompt: text,
      units: parent?.drawing?.units ?? units,
      parentId: parent?.id,
    });
  };

  // Visitors have no balance to show.
  const balance = signedIn ? state.data?.balance : undefined;
  // Back from checkout with more credits than before: start the drawing that
  // was typed, without another click.
  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    const auto = autoStart.current;
    if (!auto || !signedIn || !state.data || generate.isPending) return;
    if (Date.now() > auto.until) {
      autoStart.current = null;
      return;
    }
    if (state.data.balance <= auto.balance) return;
    if (state.data.balance < AI_CAD_MIN_BALANCE) return;
    // When changing a drawing, wait until it is open again.
    if (auto.parentId && parent?.id !== auto.parentId) return;
    autoStart.current = null;
    track('ai_cad_auto_start');
    submitRef.current();
  }, [state.data, signedIn, parent, generate.isPending]);
  const items = state.data?.items.filter((i) => !i.question) ?? [];
  const drawn = items.filter((i) => i.drawing);
  const pending =
    generate.isPending || items.some((i) => i.status === 'pending');
  const freeLeft = state.data?.freeLeft ?? 0;
  const low = balance !== undefined && balance < AI_CAD_MIN_BALANCE;
  // Free drawings go first. When today's free limits are reached, credits
  // are used if there are any.
  const usingFree = freeLeft > 0 && (!!state.data?.freeNow || low);
  // Out of credits: after the free drawing, or before any when there is none.
  const emptyPaywall: Paywall = balance
    ? 'no_credits'
    : AI_CAD_FREE_DRAWINGS
      ? 'free_used'
      : 'button';
  const examples = [
    {
      name: m['cad.online.template_plate'](),
      size: '160 × 90 mm',
      prompt: m['cad.ai.example_1'](),
      drawing: exampleDrawings.plate,
    },
    {
      name: m['cad.online.template_flange'](),
      size: 'Ø 200 mm',
      prompt: m['cad.ai.example_2'](),
      drawing: exampleDrawings.flange,
    },
    {
      name: m['cad.ai.example_3_name'](),
      size: '6 × 5 m',
      prompt: m['cad.ai.example_3'](),
      drawing: exampleDrawings.studio,
    },
  ];
  // One full row: the user's drawings first, examples fill what is left.
  const shown = showAll ? drawn : drawn.slice(0, ROW);
  const fillers = examples.slice(
    0,
    drawn.length ? Math.max(0, ROW - drawn.length) : examples.length
  );
  const assumptions = parent?.drawing?.assumptions ?? [];
  const link =
    'phone:min-h-11 shrink-0 font-semibold underline underline-offset-4';
  // Give it back when the user was typing here, so the rest of the sentence
  // doesn't land in the CAD command line. A click into the editor hovers it.
  const keepFocus = (event: FocusEvent<HTMLTextAreaElement>) => {
    const field = event.currentTarget;
    if (!editorStarting) return;
    setTimeout(() => {
      const now = document.activeElement;
      if (now instanceof HTMLIFrameElement && !now.matches(':hover'))
        field.focus({ preventScroll: true });
    });
  };
  // The field for a new drawing only exists after this render.
  const focusInput = () => setTimeout(() => input.current?.focus());
  const close = (
    <button
      type="button"
      onClick={onClose}
      aria-label={m['cad.ai.close']()}
      className="text-muted-foreground hover:text-foreground hover:bg-muted phone:size-11 flex size-9 shrink-0 items-center justify-center"
    >
      <X className="size-[18px]" aria-hidden="true" />
    </button>
  );
  const buyLink = (
    <button
      type="button"
      className={link}
      onClick={() => showPaywall('button')}
    >
      {m['cad.ai.packs_open']()}
    </button>
  );
  const credits = balance !== undefined && (
    <>
      <span
        className={cn(
          'whitespace-nowrap tabular-nums',
          usingFree ? 'font-semibold' : 'text-muted-foreground'
        )}
      >
        {usingFree
          ? m['cad.ai.free_left']({ count: freeLeft })
          : m['cad.ai.balance']({ count: balance })}
      </span>
      {usingFree ? (
        <span className="text-muted-foreground max-lg:hidden">
          {m['cad.ai.free_note']()}
        </span>
      ) : (
        buyLink
      )}
    </>
  );
  const field = {
    id: 'ai-cad-prompt',
    ref: input,
    onBlur: keepFocus,
    value: prompt,
    maxLength: AI_CAD_PROMPT_MAX,
    'data-clarity-mask': 'true',
    onChange: (event: ChangeEvent<HTMLTextAreaElement>) =>
      setPrompt(event.target.value),
    onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit();
    },
  };
  const fieldClass =
    'resize-none rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent';
  const box =
    'bg-sheet border-foreground focus-within:border-signal-ink focus-within:ring-signal-ink border focus-within:ring-1';
  const go = (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        ctaPrimary,
        'phone:h-11 bg-signal-ink text-background hover:bg-signal-ink/90 h-10 shrink-0 px-4 text-sm disabled:cursor-wait disabled:opacity-60'
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Sparkles className="size-4" aria-hidden="true" />
      )}
      {pending
        ? m['cad.ai.drawing']()
        : needsSignIn
          ? parent
            ? m['cad.ai.sign_in_change']()
            : m['cad.ai.sign_in']()
          : parent
            ? m['cad.ai.apply']()
            : m['cad.ai.generate']()}
    </button>
  );
  const freeOffer = guest && (
    <span className="text-muted-foreground text-[13px]">
      {parent || drawn.length
        ? m['cad.ai.guest_used']()
        : guestFree
          ? m['cad.ai.guest_offer']()
          : AI_CAD_FREE_DRAWINGS
            ? m['cad.ai.free_offer']()
            : m['cad.ai.paid_offer']()}
    </span>
  );
  const notice = guest ? m['cad.ai.notice_guest']() : m['cad.ai.notice']();
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (needsSignIn && parent) signIn();
    else if (prompt.trim().length < 3) input.current?.focus();
    else if (low && !freeLeft) showPaywall(emptyPaywall);
    else submit();
  };

  return (
    <section
      ref={panel}
      hidden={hidden}
      aria-label={m['cad.ai.title']()}
      className="group-fullscreen/editor:max-w-none mx-auto w-full shrink-0 scroll-mt-[calc(4rem+1px)] border-x border-t text-sm md:max-w-(--editor-fit-width)"
    >
      {parent?.drawing ? (
        // One row while changing a drawing, so the drawing itself shows.
        <div className="phone:gap-y-3 flex flex-wrap items-center gap-x-3 p-2.5 md:flex-nowrap">
          <AiCadThumbnail
            spec={parent.drawing}
            className="h-12 w-[76px] max-md:hidden"
          />
          <div className="min-w-0 flex-1 md:w-56 md:flex-none">
            <p data-clarity-mask="true" className="truncate font-semibold">
              {parent.drawing.title}
            </p>
            <div className="flex flex-wrap gap-x-3.5 text-[13px]">
              {assumptions.length > 0 && (
                <button
                  type="button"
                  aria-expanded={showAssumptions}
                  className={link}
                  onClick={() => setShowAssumptions(!showAssumptions)}
                >
                  {m['cad.ai.assumptions_count']({ count: assumptions.length })}
                </button>
              )}
              <button
                type="button"
                className={link}
                onClick={() => {
                  setParent(null);
                  setQuestion('');
                  setError('');
                  focusInput();
                }}
              >
                {m['cad.ai.start_new']()}
              </button>
              {openFailed && (
                <button
                  type="button"
                  className={link}
                  onClick={() => void openItem(parent)}
                >
                  {m['cad.cloud.retry']()}
                </button>
              )}
              {(openFailed || editorStarting) && (
                <button
                  type="button"
                  className={link}
                  onClick={() => {
                    track('ai_cad_download');
                    download(specToFile(parent.drawing!, parent.id));
                  }}
                >
                  {m['cad.ai.download']()}
                </button>
              )}
              {balance !== undefined && (
                <button
                  type="button"
                  className={cn(link, 'md:hidden')}
                  onClick={() => showPaywall('button')}
                >
                  {usingFree
                    ? m['cad.ai.free_left']({ count: freeLeft })
                    : m['cad.ai.balance']({ count: balance })}
                </button>
              )}
            </div>
          </div>
          <form
            onSubmit={onSubmit}
            className={cn(
              box,
              'flex min-w-0 flex-1 items-center gap-1 p-[3px] max-md:order-last max-md:basis-full'
            )}
          >
            <label htmlFor="ai-cad-prompt" className="sr-only">
              {m['cad.ai.change_label']()}
            </label>
            <Textarea
              {...field}
              rows={1}
              placeholder={m['cad.ai.change_placeholder']()}
              className={cn(
                fieldClass,
                'max-h-24 min-h-10 min-w-0 flex-1 px-3 py-2'
              )}
            />
            {go}
          </form>
          {credits && (
            <div className="flex flex-col items-end text-[13px] leading-snug max-md:hidden">
              {credits}
            </div>
          )}
          {close}
        </div>
      ) : (
        <div className="flex min-h-11 items-center gap-2 pr-2 pl-4">
          <Sparkles
            className="text-signal-ink size-[18px]"
            aria-hidden="true"
          />
          <h2 className="font-display text-base font-semibold">
            {m['cad.ai.title']()}
          </h2>
          <div className="ml-auto flex items-center gap-3.5 text-[13px]">
            <span className="max-md:hidden">{freeOffer}</span>
            {credits}
            {close}
          </div>
        </div>
      )}

      <div className={cn('space-y-3 px-4 pb-4 empty:hidden', parent && 'pb-3')}>
        {!parent && (
          <form onSubmit={onSubmit} className={cn(box, 'flex flex-col')}>
            <label htmlFor="ai-cad-prompt" className="sr-only">
              {m['cad.ai.prompt_label']()}
            </label>
            <Textarea
              {...field}
              rows={2}
              placeholder={m['cad.ai.prompt_placeholder']()}
              className={cn(
                fieldClass,
                'group-fullscreen/editor:min-h-11 phone:min-h-24 max-h-40 min-h-[4.25rem] px-4 pt-3.5 pb-1 md:text-base'
              )}
            />
            <div className="flex items-center gap-3.5 p-2">
              <div
                className="flex shrink-0 border"
                role="group"
                aria-label={m['cad.ai.units']()}
              >
                {(['mm', 'in'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={units === u}
                    onClick={() => setUnits(u)}
                    className={cn(
                      'phone:h-[42px] h-[38px] min-w-11 px-2 text-[13px] font-semibold',
                      units === u
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground min-w-0 flex-1 text-[13px] leading-snug max-md:hidden">
                {notice}
              </p>
              <div className="flex max-md:flex-1 max-md:*:flex-1">{go}</div>
            </div>
          </form>
        )}

        {parent && freeOffer && <p>{freeOffer}</p>}
        {question && (
          <p role="status" className="bg-signal-soft px-3 py-2 font-medium">
            {question}
          </p>
        )}
        {pending && (
          <p role="status" className="text-muted-foreground text-[13px]">
            {m['cad.ai.wait']()}
          </p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {state.isError && (
          <p role="alert" className="text-destructive">
            {m['cad.ai.error_load']()}{' '}
            <button
              type="button"
              className="font-semibold underline underline-offset-4"
              onClick={() => void state.refetch()}
            >
              {m['cad.cloud.retry']()}
            </button>
          </p>
        )}
        {parent && showAssumptions && assumptions.length > 0 && (
          <div className="text-[13px] leading-relaxed">
            <p className="font-semibold">{m['cad.ai.assumptions']()}</p>
            <ul className="text-muted-foreground list-disc pl-4 md:columns-2 md:gap-8">
              {assumptions.map((text, i) => (
                <li key={i}>{text}</li>
              ))}
            </ul>
          </div>
        )}
        {!parent && (
          <div className="text-muted-foreground space-y-1 text-[13px] leading-snug md:hidden">
            <p>{notice}</p>
            {freeOffer && <p>{freeOffer}</p>}
          </div>
        )}

        {!parent && (
          <div className="group-fullscreen/editor:hidden space-y-2">
            <div className="flex items-baseline justify-between gap-4 text-[13px]">
              <h3 className="text-muted-foreground">
                {drawn.length
                  ? m['cad.ai.pick_any']()
                  : m['cad.ai.pick_example']()}
              </h3>
              {drawn.length > 2 && (
                <button
                  type="button"
                  aria-expanded={showAll}
                  className={cn(link, drawn.length <= ROW && 'sm:hidden')}
                  onClick={() => setShowAll(!showAll)}
                >
                  {showAll
                    ? m['cad.ai.show_fewer']()
                    : m['cad.ai.show_all']({ count: drawn.length })}
                </button>
              )}
            </div>
            <div
              className={cn(
                'grid gap-2.5',
                // Two on phones, so the editor stays close.
                !showAll && 'max-sm:[&>*:nth-child(n+3)]:hidden',
                drawn.length
                  ? 'sm:grid-cols-2 lg:grid-cols-4'
                  : 'sm:grid-cols-3'
              )}
            >
              {shown.map((item) => (
                <AiCadCard
                  key={item.id}
                  item={item}
                  onOpen={() => void openItem(item)}
                />
              ))}
              {fillers.map((example) => (
                <Tile
                  key={example.name}
                  drawing={example.drawing()}
                  name={example.name}
                  note={example.size}
                  title={example.prompt}
                  onClick={() => {
                    setPrompt(example.prompt);
                    focusInput();
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      <Dialog
        open={!!paywall}
        onOpenChange={(open) => {
          if (!open) setPaywall(null);
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {paywallReason === 'free_used'
                ? m['cad.ai.free_used']()
                : paywallReason === 'no_credits'
                  ? m['cad.ai.buy_title']()
                  : paywallReason === 'free_budget'
                    ? m['cad.ai.free_budget_title']()
                    : m['cad.ai.packs_title']()}
            </DialogTitle>
            <DialogDescription>
              {paywallReason === 'free_budget' &&
                `${m['cad.ai.error_free_budget']()} `}
              {m['cad.ai.buy_desc']()}
            </DialogDescription>
          </DialogHeader>
          <div className="pt-2">
            <AiCreditPacks
              compact
              busy={busy}
              onBuy={(pack) => {
                writeDraft({
                  prompt,
                  units,
                  parentId: parent?.id,
                  balance: balance ?? 0,
                  at: Date.now(),
                });
                // The choice of payment method is a dialog of its own.
                setPaywall(null);
                void checkout(pack);
              }}
            />
          </div>
          <p className="text-muted-foreground text-[13px]">
            {m['cad.ai.buy_keep']()}
          </p>
        </DialogContent>
      </Dialog>
      {modal}
    </section>
  );
}

const THUMBNAIL =
  'flex shrink-0 items-center justify-center overflow-hidden bg-[#172e44] p-1.5';

function Tile({
  drawing,
  name,
  note,
  title,
  onClick,
}: {
  drawing: Drawing;
  name: string;
  note: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="group bg-sheet hover:border-signal-ink flex min-w-0 items-stretch border text-left transition-colors"
    >
      <span className={cn(THUMBNAIL, 'h-15 w-23')}>
        <DrawingThumbnail drawing={drawing} />
      </span>
      <span className="flex min-w-0 flex-col justify-center gap-0.5 px-3">
        <span className="truncate text-[13px] font-semibold">{name}</span>
        <span className="text-muted-foreground truncate font-mono text-xs">
          {note}
        </span>
      </span>
    </button>
  );
}

function AiCadThumbnail({
  spec,
  className,
}: {
  spec: AiCadSpec;
  className: string;
}) {
  const drawing = useMemo(() => specToDrawing(spec), [spec]);
  return (
    <div className={cn(THUMBNAIL, className)}>
      <DrawingThumbnail drawing={drawing} />
    </div>
  );
}

function AiCadCard({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const spec = useMemo(() => {
    const parsed = aiCadSpecSchema.safeParse(item.drawing);
    return parsed.success ? parsed.data : null;
  }, [item.drawing]);
  const drawing = useMemo(() => (spec ? specToDrawing(spec) : null), [spec]);
  if (!spec || !drawing) return null;
  const date = new Date(item.createdAt).toLocaleDateString(getLocale(), {
    month: 'short',
    day: 'numeric',
  });
  return (
    <div data-clarity-mask="true" className="grid min-w-0">
      <Tile
        drawing={drawing}
        name={spec.title}
        note={`${date} · ${item.credits ? m['cad.ai.balance']({ count: item.credits }) : m['cad.ai.free']()}`}
        title={`${m['cad.ai.open']()}: ${spec.title}`}
        onClick={onOpen}
      />
    </div>
  );
}
