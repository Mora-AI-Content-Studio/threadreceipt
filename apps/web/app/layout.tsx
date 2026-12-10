import type { Metadata } from 'next'
import { Geist, Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import '@/components/arc/foundation.css'
import './theme.css'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'X post to Markdown, with an honest status',
  description:
    'Turn an X post or thread into Markdown or JSON for an agent, and see whether it is the whole source or what is missing.',
}

// Applies the saved or system theme before first paint. Static string, no user input.
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-accent="blue" className={`${geist.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: constant theme script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
