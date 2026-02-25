'use client';

import type React from "react"
import { useState } from "react"
import { Outlet } from "react-router-dom"
import Header from "../components/Header"
import Sidebar from "../components/Sidebar"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"

const Layout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen flex-col md:flex-row bg-background overflow-hidden">
      {/* Desktop Sidebar - Hidden on Mobile */}
      <div className="hidden md:flex md:flex-col flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen min-h-0 overflow-hidden">
        {/* Mobile Header with Menu */}
        <div className="flex items-center justify-between md:hidden px-4 py-3 border-b border-border bg-background flex-shrink-0 z-30">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="lg" className="md:hidden h-10 w-10 p-0">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 bg-background">
              <Sidebar onNavigate={() => setSidebarOpen(false)} />
            </SheetContent>
          </Sheet>
          <h1 className="text-sm font-semibold text-foreground flex-1 ml-2">POS System</h1>
        </div>

        {/* Desktop Header */}
        <div className="hidden md:block flex-shrink-0">
          <Header />
        </div>

        {/* Mobile Header */}
        <div className="md:hidden border-b border-border flex-shrink-0">
          <Header mobile={true} />
        </div>

        {/* Content - Only this scrolls */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  )
}

export default Layout
