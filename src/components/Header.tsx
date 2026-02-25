"use client"

import type React from "react"
import { useAuth } from "../contexts/AuthContext"
import { useNotifications } from "../contexts/NotificationContext"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Bell, User, Settings, LogOut } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { ThemeToggle } from "./theme-toggle"

const Header: React.FC<{ mobile?: boolean }> = ({ mobile = false }) => {
  const { user, logout } = useAuth()
  const { unreadCount } = useNotifications()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  const handleProfile = () => {
    navigate("/profile")
  }

  const handleSettings = () => {
    navigate("/settings")
  }

  const handleNotifications = () => {
    navigate("/notifications")
  }

  return (
    <header className={`bg-background border-b border-border ${mobile ? "px-4 py-3" : "px-6 py-4"}`}>
      <div className="flex items-center justify-between">
        {/* Spacer to keep right side aligned - Hidden on mobile */}
        {!mobile && <div className="flex-1" />}

        {/* Right side */}
        <div className={`flex items-center ${mobile ? "space-x-2" : "space-x-4"}`}>
          <ThemeToggle />

          <Button
            variant="ghost"
            size={mobile ? "icon" : "sm"}
            className="relative p-2"
            onClick={handleNotifications}
            title="View notifications"
          >
            <Bell className={`${mobile ? "h-4 w-4" : "h-5 w-5"}`} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-semibold">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className={`relative rounded-full p-0 ${mobile ? "h-9 w-9" : "h-10 w-10"}`}>
                <Avatar className={`${mobile ? "h-9 w-9" : "h-10 w-10"}`}>
                  <AvatarFallback className="bg-red-500 text-white">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                  <p className="text-xs leading-none text-muted-foreground capitalize">Role: {user?.role}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleProfile}>
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSettings}>
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

export default Header
