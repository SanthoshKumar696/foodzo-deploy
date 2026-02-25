"use client"

import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { DropdownMenuContent } from "@/components/ui/dropdown-menu"
import { useTheme } from "./theme-provider"// Assuming useTheme hook is used to manage theme state

const ThemeToggle = () => {
  const { setTheme } = useTheme() // Declare setTheme using useTheme hook

  return (
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={() => setTheme("light")}>Light</DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("dark")}>Dark</DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("misty-blue")}>Misty Blue</DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("grey")}>Grey</DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("green")}>Green</DropdownMenuItem>
    </DropdownMenuContent>
  )
}

export default ThemeToggle
