import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

// Crawlers may read the page, /llms.txt and /index.md, but not the API or swapped post links (/<handle>/status/<id>,
// /i/...): those are X content, and each one can be a billed X API call. Fetchers that act for a person asking an
// assistant (they read robots.txt, and Claude-User honours it) may read swapped links, since that is what they are for.
// A crawler follows only its most specific group, so the fetchers' group repeats the API rule.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/*/status/', '/i/'] },
      { userAgent: ['Claude-User', 'ChatGPT-User', 'Perplexity-User'], allow: '/', disallow: '/api/' },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
