import { createFileRoute } from '@tanstack/react-router';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { pageHead } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { CadGuideContent } from '@/blocks/cad-guide-content';
import { CadOnlinePage } from '@/blocks/cad-online-page';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { AdSenseUnit } from '@/components/analytics/adsense-unit';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { guideFaqJsonLd } from '@/content/guide-copy';

export const Route = createFileRoute('/online')({
  loader: () => {
    const locale = getLocale();
    return {
      locale,
      title: m['cad.page.online.title']({}, { locale }),
      description: m['cad.page.online.description']({}, { locale }),
    };
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          path: '/online',
          ...loaderData,
          jsonLd: guideFaqJsonLd('online', loaderData.locale),
        })
      : {},
  component: Page,
});

function Page() {
  const { locale } = Route.useLoaderData();
  return (
    <>
      <Header />
      <main>
        {locale !== 'en' && (
          <Breadcrumb
            aria-label={m['cad.nav.breadcrumb']()}
            className="bg-sheet-grid px-4 pt-3 sm:px-6"
          >
            <BreadcrumbList className="mx-auto max-w-[1552px]">
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/" />}>
                  {m['common.systems.home']()}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{m['cad.online.h1']()}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        )}
        <CadOnlinePage />
        <AdSenseUnit
          placement="online"
          lazy
          slot={envConfigs.adsense_banner_slot}
          label={m['common.advertisement']()}
          className="mx-auto max-w-7xl px-4 sm:px-6"
        />
        <CadGuideContent page="online" />
      </main>
      <Footer />
    </>
  );
}
