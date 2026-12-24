import { envConfigs } from '@/config';
import { m } from '@/paraglide/messages.js';
import { AdSenseUnit } from '@/components/analytics/adsense-unit';

/** Placed in each blog article by remark-article-ad.mjs. */
export function ArticleAd() {
  return (
    <AdSenseUnit
      placement="blog-article"
      slot={envConfigs.adsense_blog_article_slot}
      label={m['common.advertisement']()}
      className="my-10"
    />
  );
}
