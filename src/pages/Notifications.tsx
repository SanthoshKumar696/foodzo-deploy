"use client"

import { useEffect, useState, useRef } from "react"
import { useNotifications, type NotificationItem } from "../contexts/NotificationContext"
import { NotificationService, type LowStockNotificationData } from "../services/notificationService"
import { soundNotificationService } from "../services/soundNotificationService"
import {
  AlertCircle,
  Info,
  CheckCircle,
  Clock,
  Package,
  AlertTriangle,
  Bell,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react"
import { LowStockNotificationCard } from "../components/LowStockNotificationCard"

const getNotificationIcon = (type: NotificationItem["type"]) => {
  switch (type) {
    case "low-stock":
      return <AlertTriangle className="h-5 w-5 text-orange-500" />
    case "expiry":
      return <Clock className="h-5 w-5 text-red-500" />
    case "order":
      return <Package className="h-5 w-5 text-blue-500" />
    case "error":
      return <AlertCircle className="h-5 w-5 text-red-500" />
    case "success":
      return <CheckCircle className="h-5 w-5 text-green-500" />
    default:
      return <Info className="h-5 w-5 text-gray-500" />
  }
}

const getNotificationBorderColor = (type: NotificationItem["type"]) => {
  switch (type) {
    case "low-stock":
      return "border-orange-500"
    case "expiry":
      return "border-red-500"
    case "order":
      return "border-blue-500"
    case "error":
      return "border-red-500"
    case "success":
      return "border-green-500"
    default:
      return "border-gray-500"
  }
}

const getNotificationTypeBadge = (type: NotificationItem["type"]) => {
  const badgeConfig: Record<NotificationItem["type"], { bg: string; text: string; label: string }> = {
    "low-stock": { bg: "bg-orange-500", text: "text-white", label: "LOW STOCK" },
    expiry: { bg: "bg-red-500", text: "text-white", label: "EXPIRY" },
    order: { bg: "bg-blue-500", text: "text-white", label: "ORDER" },
    error: { bg: "bg-red-500", text: "text-white", label: "ERROR" },
    success: { bg: "bg-green-500", text: "text-white", label: "SUCCESS" },
    info: { bg: "bg-gray-500", text: "text-white", label: "INFO" },
    warning: { bg: "bg-yellow-500", text: "text-black", label: "WARNING" },
  }
  const config = badgeConfig[type] || badgeConfig.info
  return { ...config }
}

const formatTimeAgo = (timestamp: string): string => {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

const Notifications = () => {
  const { notifications, unreadCount, markAsRead, markAsUnread, deleteNotification, clearAll, addNotification } =
    useNotifications()
  const [connected, setConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<
    "connected" | "connecting" | "disconnected" | "reconnecting"
  >("disconnected")
  const [soundEnabled, setSoundEnabled] = useState(true)
  const serviceRef = useRef<NotificationService | null>(null)

  useEffect(() => {
    soundNotificationService.initialize()
  }, [])

  useEffect(() => {
    const companyId = 2
    const service = new NotificationService(companyId)
    serviceRef.current = service

    service.start().then((ok) => {
      setConnected(ok)
      if (ok) {
        setConnectionStatus("connected")
      } else {
        setConnectionStatus("disconnected")
      }
    })

    service.onConnectionChange(
      () => {
        setConnected(true)
        setConnectionStatus("connected")
        console.log("[v0] Connected to notifications")
      },
      () => {
        setConnected(false)
        setConnectionStatus("disconnected")
        console.log("[v0] Disconnected from notifications")
      },
      () => {
        setConnectionStatus("reconnecting")
        console.log("[v0] Attempting to reconnect")
      },
    )

    service.onLowStockAlert((data: LowStockNotificationData) => {
      const message = `${data.name} (${data.itemCode}) is low in stock: ${data.currentStockLevel} ${data.unitOfMeasure}`
      addNotification(message, "low-stock", {
        itemId: data.itemId,
        itemCode: data.itemCode,
        itemName: data.name,
        currentStockLevel: data.currentStockLevel,
        reorderLevel: data.reorderLevel,
        unitOfMeasure: data.unitOfMeasure,
      })
      if (soundEnabled) {
        soundNotificationService.playLowStockAlert()
      }
      console.log("[v0] Low stock alert received:", data)
    })

    service.onReceiveNotification((msg) => {
      console.log("[v0] Generic notification received:", msg)
      if (typeof msg === "string") {
        addNotification(msg, "info")
      } else if (typeof msg === "object" && msg?.message) {
        addNotification(msg.message, (msg as any)?.type || "info")
      }
      if (soundEnabled) {
        soundNotificationService.playSuccessAlert()
      }
    })

    service.onExpiryAlert((msg) => {
      console.log("[v0] Expiry alert received:", msg)
      const message = typeof msg === "string" ? msg : `Item expiring: ${(msg as any)?.itemName || "Unknown"}`
      addNotification(message, "expiry")
      if (soundEnabled) {
        soundNotificationService.playLowStockAlert()
      }
    })

    service.onStockUpdated((data) => {
      console.log("[v0] Stock updated:", data)
      const itemName = typeof data === "object" ? (data as any)?.itemName || "Item" : "Item"
      const qty = typeof data === "object" ? (data as any)?.qty || data : data
      addNotification(`Stock updated: ${itemName} quantity is now ${qty}`, "info")
      if (soundEnabled) {
        soundNotificationService.playSuccessAlert()
      }
    })

    service.onOrderStatusUpdated((data) => {
      console.log("[v0] Order status updated:", data)
      const orderNum = typeof data === "object" ? (data as any)?.orderNumber || "#" + (data as any)?.orderId : "Order"
      const status = typeof data === "object" ? (data as any)?.status || "Updated" : "Updated"
      addNotification(`${orderNum} status changed to: ${status}`, "order")
      if (soundEnabled) {
        soundNotificationService.playSuccessAlert()
      }
    })

    return () => {
      if (serviceRef.current) {
        serviceRef.current.stop()
      }
    }
  }, [addNotification, soundEnabled])

  const handleMarkAllAsRead = () => {
    notifications.forEach((n) => {
      if (!n.read) markAsRead(n.id)
    })
  }

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear all notifications?")) {
      clearAll()
    }
  }

  const toggleSound = () => {
    setSoundEnabled((prev) => !prev)
  }


  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Connection Status Banner */}
      <div
        className={`mb-6 p-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition ${
          connected
            ? "bg-emerald-100 text-emerald-700 border border-emerald-300"
            : connectionStatus === "reconnecting"
              ? "bg-yellow-100 text-yellow-700 border border-yellow-300"
              : "bg-red-100 text-red-700 border border-red-300"
        }`}
      >
        <div
          className={`w-3 h-3 rounded-full ${
            connected
              ? "bg-emerald-500"
              : connectionStatus === "reconnecting"
                ? "bg-yellow-500 animate-pulse"
                : "bg-red-500"
          }`}
        ></div>
        {connected
          ? "Connected to Real-Time Server"
          : connectionStatus === "reconnecting"
            ? "Reconnecting..."
            : "Disconnected - Attempting to reconnect..."}
      </div>

      {/* Header Section */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Bell className="h-8 w-8 text-blue-600" />
            Notifications
          </h1>
          <p className="text-gray-600 mt-1">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
              : "No unread notifications"}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={toggleSound}
            className={`${
              soundEnabled ? "bg-blue-500 hover:bg-blue-600" : "bg-gray-400 hover:bg-gray-500"
            } text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2`}
            title={soundEnabled ? "Sound Enabled" : "Sound Disabled"}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            Sound
          </button>

          <button
            onClick={() => window.location.reload()}
            className="bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Refresh
          </button>

          {notifications.length > 0 && (
            <>
              <button
                onClick={handleMarkAllAsRead}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                disabled={unreadCount === 0}
              >
                Mark All as Read
              </button>

              <button
                onClick={handleClearAll}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                Clear All
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <div className="text-center bg-white border border-gray-200 py-16 rounded-lg shadow-sm">
          <Bell className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg font-medium">No notifications yet</p>
          <p className="text-gray-400 text-sm mt-2">Notifications will appear here in real-time</p>
        </div>
      ) : (
        <div className="space-y-4 max-w-6xl">
          {notifications.map((n) => {
            if (n.type === "low-stock") {
              return (
                <LowStockNotificationCard
                  key={n.id}
                  notification={n}
                  isRead={n.read}
                  onMarkAsRead={() => (n.read ? markAsUnread(n.id) : markAsRead(n.id))}
                  onDelete={() => deleteNotification(n.id)}
                />
              )
            }

            const badgeConfig = getNotificationTypeBadge(n.type)
            const borderColor = getNotificationBorderColor(n.type)

            return (
              <div
                key={n.id}
                className={`bg-white border-l-4 rounded-lg shadow-sm hover:shadow-md transition p-5 flex flex-col sm:flex-row justify-between items-start gap-4 ${borderColor} ${
                  n.read ? "opacity-70" : ""
                }`}
              >
                {/* Main Content Section */}
                <div className="flex-1 min-w-0">
                  {/* Title with Type Badge */}
                  <div className="flex items-start gap-3 mb-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {getNotificationIcon(n.type)}
                      <h3 className="font-semibold text-gray-900 text-base break-words">{n.message}</h3>
                    </div>
                    <span
                      className={`${badgeConfig.bg} ${badgeConfig.text} px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap`}
                    >
                      {badgeConfig.label}
                    </span>
                  </div>

                  {/* Description/Details */}
                  {n.data && (
                    <div className="text-sm text-gray-600 mb-2 space-y-1">
                      {n.data.itemName && (
                        <p>
                          📦 <span className="font-medium">{n.data.itemName}</span>
                          {n.data.itemCode && ` (${n.data.itemCode})`}
                        </p>
                      )}
                      {n.data.currentStockLevel !== undefined && (
                        <p>
                          📊 Stock Level: <span className="font-medium">{n.data.currentStockLevel}</span>{" "}
                          {n.data.unitOfMeasure}
                        </p>
                      )}
                      {n.data.reorderLevel !== undefined && (
                        <p>
                          🔔 Reorder Level: <span className="font-medium">{n.data.reorderLevel}</span>
                        </p>
                      )}
                      {n.data.totalAmount !== undefined && (
                        <p>
                          💰 Total Amount: <span className="font-medium">₹ {n.data.totalAmount.toLocaleString()}</span>
                        </p>
                      )}
                      {n.data.totalOrders !== undefined && (
                        <p>
                          📋 Total Orders: <span className="font-medium">{n.data.totalOrders}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Timestamp and Read Status */}
                  <p className="text-xs text-gray-500 flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    {formatTimeAgo(n.timestamp)}
                    {n.read && <span className="text-green-600 font-medium">• Read</span>}
                  </p>
                </div>

                {/* Action Buttons Section */}
                <div className="flex gap-2 flex-shrink-0 flex-wrap sm:flex-col">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      n.read ? markAsUnread(n.id) : markAsRead(n.id)
                    }}
                    className={`px-3 py-1.5 text-xs rounded-lg font-medium transition whitespace-nowrap ${
                      n.read
                        ? "bg-gray-200 hover:bg-gray-300 text-gray-700"
                        : "bg-blue-500 hover:bg-blue-600 text-white"
                    }`}
                  >
                    {n.read ? "Mark Unread" : "Mark Read"}
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNotification(n.id)
                    }}
                    className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 text-xs rounded-lg font-medium transition whitespace-nowrap"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Notifications
