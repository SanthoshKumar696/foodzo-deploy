"use client"

import type React from "react"
import { createContext, useContext, useState, useCallback, useEffect } from "react"
import { useToast } from "../hooks/use-toast"

export interface NotificationItem {
  id: number
  message: string
  type: "info" | "warning" | "error" | "success" | "low-stock" | "expiry" | "order"
  timestamp: string
  read: boolean
  data?: {
    itemId?: number
    itemCode?: string
    itemName?: string
    currentStockLevel?: number
    reorderLevel?: number
    [key: string]: any
  }
}

interface NotificationContextType {
  notifications: NotificationItem[]
  unreadCount: number
  addNotification: (message: string, type: NotificationItem["type"], data?: NotificationItem["data"]) => void
  markAsRead: (id: number) => void
  markAsUnread: (id: number) => void
  deleteNotification: (id: number) => void
  clearAll: () => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationProvider")
  }
  return context
}

const validateNotification = (item: unknown): NotificationItem | null => {
  if (!item || typeof item !== "object") return null

  const n = item as Record<string, unknown>

  if (
    typeof n.id !== "number" ||
    typeof n.message !== "string" ||
    typeof n.timestamp !== "string" ||
    typeof n.read !== "boolean" ||
    n.message.trim() === ""
  ) {
    return null
  }

  const validTypes = ["info", "warning", "error", "success", "low-stock", "expiry", "order"]
  const type = validTypes.includes(n.type as string) ? (n.type as NotificationItem["type"]) : "info"

  return {
    id: n.id,
    message: n.message.trim(),
    type,
    timestamp: n.timestamp,
    read: typeof n.read === "boolean" ? n.read : false,
    // Validate optional data field
    ...(n.data && typeof n.data === "object" ? { data: n.data } : {}),
  }
}

const getNotificationToastConfig = (
  type: NotificationItem["type"],
  message: string,
): { title: string; description: string; variant?: "default" | "destructive" } => {
  switch (type) {
    case "error":
      return { title: "Error", description: message, variant: "destructive" }
    case "warning":
      return { title: "Warning", description: message, variant: "destructive" }
    case "low-stock":
      return { title: "Low Stock Alert", description: message }
    case "expiry":
      return { title: "Expiry Alert", description: message, variant: "destructive" }
    case "order":
      return { title: "New Order", description: message }
    case "success":
      return { title: "Success", description: message }
    default:
      return { title: "Notification", description: message }
  }
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const stored = localStorage.getItem("notifications")
      if (!stored) return []

      const parsed = JSON.parse(stored)
      if (!Array.isArray(parsed)) {
        localStorage.setItem("notifications", JSON.stringify([]))
        return []
      }

      const validNotifications = parsed.map(validateNotification).filter((n): n is NotificationItem => n !== null)

      // If data was corrupted, save the cleaned version back
      if (validNotifications.length !== parsed.length) {
        localStorage.setItem("notifications", JSON.stringify(validNotifications))
      }

      return validNotifications
    } catch (error) {
      console.error("[v0] Error loading notifications from localStorage:", error)
      try {
        localStorage.setItem("notifications", JSON.stringify([]))
      } catch {
        // Silently fail if localStorage is not available
      }
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem("notifications", JSON.stringify(notifications))
    } catch (error) {
      console.error("[v0] Error saving notifications to localStorage:", error)
    }
  }, [notifications])

  const save = useCallback((data: NotificationItem[]) => {
    const validData = data.filter((n) => validateNotification(n) !== null)
    setNotifications(validData)
  }, [])

  const addNotification = useCallback(
    (message: string, type: NotificationItem["type"] = "info", data?: NotificationItem["data"]) => {
      const newItem: NotificationItem = {
        id: Date.now(),
        message: String(message).trim(),
        type,
        timestamp: new Date().toISOString(),
        read: false,
        ...(data && { data }),
      }

      const isDuplicate =
        type === "low-stock" &&
        data?.itemId &&
        notifications.some((n) => n.type === "low-stock" && n.data?.itemId === data.itemId)

      if (!isDuplicate) {
        save([newItem, ...notifications])

        const toastConfig = getNotificationToastConfig(type, message)
        toast({
          title: toastConfig.title,
          description: toastConfig.description,
          variant: toastConfig.variant,
        })
      }
    },
    [notifications, save, toast],
  )

  const markAsRead = useCallback(
    (id: number) => {
      save(notifications.map((n) => (n.id === id ? { ...n, read: true } : n)))
    },
    [notifications, save],
  )

  const markAsUnread = useCallback(
    (id: number) => {
      save(notifications.map((n) => (n.id === id ? { ...n, read: false } : n)))
    },
    [notifications, save],
  )

  const deleteNotification = useCallback(
    (id: number) => {
      save(notifications.filter((n) => n.id !== id))
    },
    [notifications, save],
  )

  const clearAll = useCallback(() => {
    save([])
  }, [save])

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAsUnread,
        deleteNotification,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}
