'use client'

import * as React from 'react'
import * as nextThemes from 'next-themes'

export function ThemeProvider({ children, ...props }: nextThemes.ThemeProviderProps) {
  return <nextThemes.ThemeProvider {...props}>{children}</nextThemes.ThemeProvider>
}
