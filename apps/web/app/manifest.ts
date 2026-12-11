import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'threadreceipt',
    short_name: 'threadreceipt',
    description:
      'Turn an X post or thread into Markdown or JSON for an agent, with a status that says what is missing.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fffaea',
    theme_color: '#f2e54b',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
