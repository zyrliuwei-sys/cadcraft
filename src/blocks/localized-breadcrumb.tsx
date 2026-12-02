import { Link } from '@/core/i18n/navigation';
import { m } from '@/paraglide/messages.js';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

export function LocalizedBreadcrumb({ title }: { title: string }) {
  return (
    <Breadcrumb
      aria-label={m['cad.nav.breadcrumb']()}
      className="px-4 pt-3 sm:px-6"
    >
      <BreadcrumbList className="mx-auto max-w-[1552px]">
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/" />}>
            {m['common.systems.home']()}
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
