import type { ReactNode } from 'react';
import { Calendar } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';

export type BlogCardProps = {
  href: string;
  title: string;
  titleLang?: string;
  titleSuffix?: ReactNode;
  description?: string;
  image?: string;
  date?: string;
  authorName?: string;
  authorImage?: string;
};

export function BlogCard({
  href,
  title,
  titleLang,
  titleSuffix,
  description,
  image,
  date,
  authorName,
  authorImage,
}: BlogCardProps) {
  return (
    <Link
      href={href}
      className="group border-border bg-card hover:border-foreground/20 relative flex flex-col overflow-hidden rounded-2xl border transition-all hover:shadow-sm"
    >
      {image && (
        <img
          src={image}
          alt={title}
          lang={titleLang}
          width={640}
          height={360}
          loading="lazy"
          className={cn(
            'aspect-video w-full object-center',
            // Diagrams carry text edge to edge: letterbox instead of cropping
            image.endsWith('.svg') ? 'bg-white object-contain' : 'object-cover'
          )}
        />
      )}
      <div className="flex flex-1 flex-col gap-3 p-6">
        <h3
          lang={titleLang}
          className="leading-snug font-medium group-hover:underline group-hover:underline-offset-4"
        >
          {title}
          {titleSuffix}
        </h3>
        {description && (
          <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">
            {description}
          </p>
        )}
        <div className="text-muted-foreground mt-auto flex items-center gap-2 pt-2 text-xs">
          {date && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5" />
              {date}
            </span>
          )}
          <span className="flex-1" />
          {(authorName || authorImage) && (
            <span className="inline-flex items-center gap-2">
              {authorImage && (
                <img
                  src={authorImage}
                  alt={authorName || ''}
                  width={20}
                  height={20}
                  loading="lazy"
                  className="size-5 rounded-full object-cover"
                />
              )}
              {authorName}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
