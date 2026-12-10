'use client'

import { useEffect, useState } from 'react'
import { type Theme, ThemeSwitch } from '@/components/arc/theme-switch/theme-switch'

/** Reads the theme the head script already applied, so the first render matches the server. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light')
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  }, [])
  return (
    <ThemeSwitch
      theme={theme}
      iconOnly
      label="Switch theme"
      onThemeChange={(next) => {
        setTheme(next)
        document.documentElement.dataset.theme = next
        try {
          localStorage.setItem('theme', next)
        } catch {}
      }}
    />
  )
}
