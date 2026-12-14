import { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';

/** Header menu. <details> keeps the links in the server-rendered HTML. */
export function NavDropdown({
  label,
  links,
  isActive,
}: {
  label: string;
  links: { href: string; label: string }[];
  isActive: (href: string) => boolean;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => ref.current?.removeAttribute('open');

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !ref.current?.open) return;
      close();
      ref.current.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const active = links.some((link) => isActive(link.href));
  return (
    <details ref={ref} className="group relative text-sm">
      <summary
        className={cn(
          'hover:text-foreground relative flex cursor-pointer list-none items-center gap-1 font-medium transition-colors [&::-webkit-details-marker]:hidden',
          active
            ? 'text-foreground after:bg-signal after:absolute after:inset-x-0 after:-bottom-[22px] after:h-[2px]'
            : 'text-foreground/80'
        )}
      >
        {label}
        <ChevronDown
          className="size-3.5 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="bg-background absolute left-0 z-50 mt-3 min-w-44 border p-1 shadow-lg">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={close}
            aria-current={isActive(link.href) ? 'page' : undefined}
            className="hover:bg-muted block px-3 py-2 whitespace-nowrap"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </details>
  );
}
