import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { pageLanguageVariants } from '@/lib/site-languages';
import { track } from '@/lib/track';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

const DISMISSED_KEY = 'cadcraft.language_hint_dismissed';
const hint = { locale: 'ko-KR' } as const;

/**
 * One line above the header of an English page that also exists in Korean, for
 * browsers set to Korean. Most Korean visitors arrive on the English page from
 * search; the page never switches language by itself. Decided in the browser,
 * so the HTML that crawlers and everyone else get is unchanged.
 */
export function LanguageHint({ path }: { path: string }) {
  const [show, setShow] = useState(false);
  const target =
    getLocale() === 'en'
      ? pageLanguageVariants(path).find((v) => v.locale === hint.locale)?.path
      : undefined;

  useEffect(() => {
    if (!target || !/^ko\b/i.test(navigator.language)) {
      setShow(false);
      return;
    }
    try {
      if (localStorage.getItem(DISMISSED_KEY)) return;
    } catch {}
    setShow(true);
    track('language_hint_view', { language: 'ko' });
  }, [target]);

  if (!show || !target) return null;

  return (
    <div
      lang="ko"
      data-language-hint
      className="bg-accent text-accent-foreground flex items-center justify-center gap-x-3 border-b px-3 py-1 text-sm"
    >
      <p className="min-w-0">
        {m['common.language_hint.message']({}, hint)}{' '}
        <a
          href={target}
          hrefLang="ko"
          className="inline-block py-1.5 font-semibold whitespace-nowrap underline underline-offset-4"
          onClick={(e) => {
            track('language_hint_click', { language: 'ko' });
            // Keep what the address carries, such as a shared drawing.
            e.currentTarget.href =
              target + window.location.search + window.location.hash;
          }}
        >
          {m['common.language_hint.link']({}, hint)}
        </a>
      </p>
      <button
        type="button"
        aria-label={m['common.language_hint.close']({}, hint)}
        className="hover:bg-foreground/10 -mr-1 shrink-0 p-2"
        onClick={() => {
          setShow(false);
          track('language_hint_dismiss', { language: 'ko' });
          try {
            localStorage.setItem(DISMISSED_KEY, '1');
          } catch {}
        }}
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
