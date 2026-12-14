import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

// One page. No lastModified: a build time would change on every deploy, including ones that change nothing here, and
// a date that isn't a real content change is worse than none.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }]
}
