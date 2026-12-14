'use client'

import { Moon, Sun } from 'lucide-react'
import { type CSSProperties, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

// Arc's colour-and-opacity timing (foundation.css), so the icon swap matches every other hover on the page.
const SWAP = 'var(--duration-fast) var(--ease-standard)'

/** An icon-only theme button. Reads the theme the head script already applied, so the first render matches the server. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('light')
  // Animate only after the stored theme has been read, so a dark page never plays a swap on load.
  const [animate, setAnimate] = useState(false)
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const frame = requestAnimationFrame(() => setAnimate(!reduced))
    return () => cancelAnimationFrame(frame)
  }, [])
  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  // The icon for the current theme fades out as the other turns in; opacity and transform only.
  const icon = (shown: boolean): CSSProperties => ({
    gridArea: '1 / 1',
    opacity: shown ? 1 : 0,
    transform: shown ? 'rotate(0deg) scale(1)' : 'rotate(-60deg) scale(0.85)',
    transition: animate ? `opacity ${SWAP}, transform ${SWAP}` : 'none',
  })
  return (
    <button
      type="button"
      className={className}
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        setTheme(next)
        const apply = () => {
          document.documentElement.dataset.theme = next
        }
        // The whole page crossfades to the new theme instead of snapping (globals.css sets the timing). Browsers without
        // view transitions, and reduced motion, switch at once.
        if (animate && typeof document.startViewTransition === 'function') document.startViewTransition(apply)
        else apply()
        try {
          localStorage.setItem('theme', next)
        } catch {}
      }}
    >
      <Moon size={18} strokeWidth={1.8} aria-hidden="true" style={icon(theme === 'light')} />
      <Sun
        size={18}
        strokeWidth={1.8}
        aria-hidden="true"
        style={{
          ...icon(theme === 'dark'),
          transform: theme === 'dark' ? 'rotate(0deg) scale(1)' : 'rotate(60deg) scale(0.85)',
        }}
      />
    </button>
  )
}
