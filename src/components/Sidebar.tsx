"use client"

import type React from "react"
import { useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "../contexts/AuthContext"
import {
  LayoutDashboard,
  ShoppingCart,
  Menu,
  UserCheck,
  BarChart3,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Tags,
  Settings,
  Users,
  Box,
  AlertTriangle,
  ChevronDown,
} from "lucide-react"

interface SidebarItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  permissions?: string[]
  implemented?: boolean
}

interface InventorySubItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
}

const sidebarItems: SidebarItem[] = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    implemented: true,
  },
  {
    title: "POS",
    href: "/pos",
    icon: ShoppingCart,
    permissions: ["pos.access", "all"],
    implemented: true,
  },
  {
    title: "Menu Management",
    href: "/menu",
    icon: Menu,
    permissions: ["menu.view", "menu.manage", "all"],
    implemented: true,
  },
  {
    title: "Orders",
    href: "/kitchen",
    icon: ChefHat,
    permissions: ["kitchen.view", "all"],
    implemented: true,
  },
  {
    title: "Tables",
    href: "/tables",
    icon: Tags,
    permissions: ["tables.view", "tables.manage", "all"],
    implemented: true,
  },
  {
    title: "CRM",
    href: "/crm",
    icon: Users,
    permissions: ["crm.view", "crm.manage", "all"],
    implemented: true,
  },
  {
    title: "User Management",
    href: "/user-management",
    icon: UserCheck,
    permissions: ["users.manage", "all"],
    implemented: true,
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
    permissions: ["reports.view", "all"],
    implemented: true,
  },
  {
    title: "Station Management",
    href: "/stations",
    icon: ChefHat,
    permissions: ["kitchen.manage", "all"],
    implemented: true,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    permissions: ["settings.manage", "all"],
    implemented: true,
  },
]

const inventorySubItems: InventorySubItem[] = [
  { label: "Dashboard", path: "/inventory/dashboard", icon: LayoutDashboard },
  { label: "Suppliers", path: "/inventory/suppliers", icon: Users },
  { label: "Ingredients", path: "/inventory/ingredients", icon: ChefHat },
  { label: "Recipe Management", path: "/inventory/recipe", icon: ChefHat },
  {
    label: "Purchase Orders",
    path: "/inventory/purchase-orders",
    icon: ShoppingCart,
  },
  {
    label: "Waste Records",
    path: "/inventory/waste-records",
    icon: AlertTriangle,
  },
]

interface SidebarProps {
  onNavigate?: () => void
}

const Sidebar: React.FC<SidebarProps> = ({ onNavigate }) => {
  const [collapsed, setCollapsed] = useState(false)
  const [inventoryOpen, setInventoryOpen] = useState(false)
  const location = useLocation()
  const { hasAnyPermission, user } = useAuth()

  // Define your custom colors here
  const ACTIVE_TEXT_COLOR = "#1e40af" // Blue-800 for selected items
  const DEFAULT_TEXT_COLOR = "#4b5563" // Gray-600 for all other items
  const HOVER_TEXT_COLOR = "#1f2937" // Gray-800 for hover state
  const NOT_IMPLEMENTED_COLOR = "#f97316" // Orange-500 for not implemented

  const filteredItems = sidebarItems.filter((item) => {
    if (!item.permissions) return true

    if (user?.roles?.some((role) => role.toLowerCase() === "admin") || user?.permissions?.includes("all")) {
      return true
    }

    return hasAnyPermission(item.permissions)
  })

  return (
    <div
      className={cn(
        "bg-background border-r border-border flex flex-col transition-all duration-300 h-screen overflow-hidden",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <div className="p-5 border-b border-border flex-shrink-0">
        <div className="flex items-center justify-between">
          {collapsed ? (
           <img src="/restaurant-logo.png" alt="Restaurant Logo" className="h-8 w-8 object-contain flex-shrink-0" />
          ) : (
            <div className="flex items-center space-x-2">
              <ChefHat className="h-8 w-8 text-primary" />
              <img src="/Foodzo%20Logo.png" alt="Foodzo Logo" />
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={() => setCollapsed(!collapsed)} className="p-2">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto overflow-x-hidden min-h-0">
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.href
          const Icon = item.icon
          const isImplemented = item.implemented

          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center space-x-3 px-2 py-2 rounded-lg transition-colors relative",
                isActive
                  ? isImplemented
                    ? "bg-blue-50 border border-blue-100" // Light blue background for active
                    : "bg-orange-50 border border-orange-100" // Light orange for not implemented active
                  : isImplemented
                    ? "hover:bg-gray-50" // Light gray on hover for implemented
                    : "hover:bg-gray-50/50", // Semi-transparent for not implemented
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 flex-shrink-0",
                  isActive
                    ? isImplemented
                      ? "text-blue-800" // Blue for active implemented
                      : "text-orange-500" // Orange for active not implemented
                    : isImplemented
                      ? "text-gray-600 hover:text-gray-800" // Gray with hover effect
                      : "text-gray-400 hover:text-gray-600", // Lighter gray for not implemented
                )}
              />
              {!collapsed && (
                <div className="flex items-center justify-between w-full">
                  <span
                    className={cn(
                      "font-medium transition-colors",
                      isActive
                        ? isImplemented
                          ? "text-blue-800" // Blue for active implemented
                          : "text-orange-500" // Orange for active not implemented
                        : isImplemented
                          ? "text-gray-600 hover:text-gray-800" // Gray with hover effect
                          : "text-gray-400 hover:text-gray-600", // Lighter gray for not implemented
                    )}
                  >
                    {item.title}
                  </span>
                  {!isImplemented && (
                    <div className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0" title="Not implemented" />
                  )}
                </div>
              )}
            </Link>
          )
        })}

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setInventoryOpen((prev) => !prev)}
            className={cn(
              "w-full flex items-center space-x-3 px-2 py-2 rounded-lg transition-colors",
              location.pathname.startsWith("/inventory") ||
              location.pathname.startsWith("/recipe")
                ? "bg-blue-50 border border-blue-100" // Active state
                : "hover:bg-gray-50" // Default hover
            )}
          >
            <Box
              className={cn(
                "h-5 w-5 flex-shrink-0",
                location.pathname.startsWith("/inventory") ||
                location.pathname.startsWith("/recipe")
                  ? "text-blue-800" // Active icon
                  : "text-gray-600 hover:text-gray-800" // Default icon with hover
              )}
            />
            {!collapsed && (
              <div className="flex items-center justify-between w-full">
                <span
                  className={cn(
                    "font-medium",
                    location.pathname.startsWith("/inventory") ||
                    location.pathname.startsWith("/recipe")
                      ? "text-blue-800" // Active text
                      : "text-gray-600 hover:text-gray-800" // Default text with hover
                  )}
                >
                  Inventory
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    inventoryOpen ? "rotate-0" : "-rotate-90",
                    location.pathname.startsWith("/inventory") ||
                    location.pathname.startsWith("/recipe")
                      ? "text-blue-800" // Active chevron
                      : "text-gray-600" // Default chevron
                  )}
                />
              </div>
            )}
          </button>

          {inventoryOpen && !collapsed && (
            <div className="ml-6 space-y-1">
              {inventorySubItems.map((subitem) => {
                const SubIcon = subitem.icon
                const isActive = location.pathname === subitem.path
                
                return (
                  <Link
                    key={subitem.path}
                    to={subitem.path}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center space-x-3 px-2 py-2 rounded-lg transition-colors text-sm",
                      isActive
                        ? "bg-blue-50 border border-blue-100" // Active state
                        : "hover:bg-gray-50" // Default hover
                    )}
                  >
                    <SubIcon
                      className={cn(
                        "h-4 w-4",
                        isActive
                          ? "text-blue-800" // Active icon
                          : "text-gray-600 hover:text-gray-800" // Default icon with hover
                      )}
                    />
                    <span
                      className={cn(
                        "font-medium",
                        isActive
                          ? "text-blue-800" // Active text
                          : "text-gray-600 hover:text-gray-800" // Default text with hover
                      )}
                    >
                      {subitem.label}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </nav>
    </div>
  )
}

export default Sidebar
