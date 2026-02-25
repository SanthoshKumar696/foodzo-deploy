"use client"

import { useCallback } from "react"
import * as signalR from "@microsoft/signalr"
import { getAuthToken, API_BASE_URLS } from "../api/api"
import { notificationApi } from "../api/api"// Declare the notificationApi variable

export interface LowStockNotificationData {
  itemId: number
  itemCode: string
  name: string
  unitOfMeasure: string
  currentStockLevel: number
  reorderLevel: number
}

export interface StockUpdateData {
  itemId: number
  qty: number
  itemName?: string
}

export interface ExpiryAlertData {
  itemId: number
  itemName: string
  expiryDate: string
}

export interface OrderStatusData {
  orderId: number
  status: string
  orderNumber?: string
}

export interface NotificationDTO {
  id: number
  title: string
  message: string
  type: string
  isRead: boolean
  isAcknowledged: boolean
  createdAt: string
  data?: any
}

// ============================================================================
// NOTIFICATION SERVICE CLASS
// ============================================================================
export class NotificationService {
  private connection: signalR.HubConnection | null = null
  private connectionPromise: Promise<void> | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 10
  private companyId: number
  private userId?: string

  private onConnectedCallback?: () => void
  private onDisconnectedCallback?: () => void
  private onReconnectingCallback?: () => void

  constructor(companyId: number, userId?: string) {
    this.companyId = companyId
    this.userId = userId
  }

  async start(): Promise<boolean> {
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      console.log("[v0] SignalR already connected")
      return true
    }

    if (this.connectionPromise) {
      try {
        await this.connectionPromise
        return true
      } catch {
        return false
      }
    }

    this.connectionPromise = this.initializeConnection()

    try {
      await this.connectionPromise
      return true
    } catch (err) {
      console.error("[v0] SignalR Connection Error:", err)
      return false
    }
  }

  private async initializeConnection(): Promise<void> {
    try {
      const token = getAuthToken()
      const headers: Record<string, string> = {}

      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }

      headers["X-Company-Id"] = this.companyId.toString()
      if (this.userId) {
        headers["X-User-Id"] = this.userId
      }

      let baseURL = API_BASE_URLS.notifications || ""

      // Remove trailing /api if it exists
      if (baseURL.endsWith("/api")) {
        baseURL = baseURL.slice(0, -4)
      }

      // Construct the SignalR hub URL
      const hubPath = `/hubs/generic-notifications`

      const notificationHubUrl = `${baseURL}${hubPath}`

      console.log("[v0] Attempting to connect to:", notificationHubUrl)

      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(notificationHubUrl, {
          headers,
          skipNegotiation: false,
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect([0, 1000, 3000, 5000, 10000, 15000, 30000])
        .withHubProtocol(new signalR.JsonHubProtocol())
        .configureLogging(signalR.LogLevel.Information)
        .build()

      this.connection.onreconnected(async () => {
        console.log("[v0] SignalR Reconnected")
        this.reconnectAttempts = 0
        if (this.onConnectedCallback) {
          this.onConnectedCallback()
        }
      })

      this.connection.onreconnecting(() => {
        console.warn("[v0] SignalR Reconnecting...")
        this.reconnectAttempts++
        if (this.onReconnectingCallback) {
          this.onReconnectingCallback()
        }
      })

      this.connection.onclose(async () => {
        console.warn("[v0] SignalR Connection Closed")
        if (this.onDisconnectedCallback) {
          this.onDisconnectedCallback()
        }
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          console.log(`[v0] Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
          await new Promise((resolve) => setTimeout(resolve, 5000))
          try {
            await this.connection?.start()
          } catch (err) {
            console.error("[v0] Reconnection attempt failed:", err)
          }
        }
      })

      await this.connection.start()
      console.log("[v0] SignalR Connected Successfully")
      this.reconnectAttempts = 0

      if (this.onConnectedCallback) {
        this.onConnectedCallback()
      }
    } catch (err) {
      console.error("[v0] Failed to initialize SignalR connection:", err)
      throw err
    }
  }

  onReceiveNotification(callback: (data: { message: string; type: string; timestamp: string }) => void) {
    if (this.connection) {
      this.connection.on("ReceiveNotification", callback)
    }
  }

  onLowStockAlert(callback: (data: LowStockNotificationData) => void) {
    if (this.connection) {
      this.connection.on("LowStockNotification", callback)
      this.connection.on("ReceiveNotification", (data: any) => {
        if (data?.type === "low-stock" && data?.itemData) {
          callback(data.itemData)
        }
      })
    }
  }

  onExpiryAlert(callback: (data: ExpiryAlertData) => void) {
    if (this.connection) {
      this.connection.on("ExpiringInventoryNotification", callback)
    }
  }

  onStockUpdated(callback: (data: StockUpdateData) => void) {
    if (this.connection) {
      this.connection.on("StockUpdated", callback)
    }
  }

  onOrderStatusUpdated(callback: (data: OrderStatusData) => void) {
    if (this.connection) {
      this.connection.on("OrderStatusUpdated", callback)
    }
  }

  async acknowledgeNotification(notificationId: number): Promise<void> {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      try {
        await this.connection.invoke("AcknowledgeNotification", notificationId)
        console.log("[v0] Notification acknowledged:", notificationId)
      } catch (err) {
        console.error("[v0] Error acknowledging notification:", err)
      }
    }
  }

  onConnectionChange(onConnected: () => void, onDisconnected: () => void, onReconnecting?: () => void) {
    this.onConnectedCallback = onConnected
    this.onDisconnectedCallback = onDisconnected
    this.onReconnectingCallback = onReconnecting
  }

  getConnectionState(): string {
    if (!this.connection) return "not-initialized"
    switch (this.connection.state) {
      case signalR.HubConnectionState.Connected:
        return "connected"
      case signalR.HubConnectionState.Connecting:
        return "connecting"
      case signalR.HubConnectionState.Disconnected:
        return "disconnected"
      case signalR.HubConnectionState.Reconnecting:
        return "reconnecting"
      default:
        return "unknown"
    }
  }

  async stop() {
    if (this.connection) {
      try {
        await this.connection.stop()
        console.log("[v0] SignalR Stopped")
      } catch (err) {
        console.error("[v0] Error stopping SignalR connection:", err)
      }
    }
  }
}

// ============================================================================
// FACTORY & HOOK WITH useCallback
// ============================================================================
let serviceInstance: NotificationService | null = null

export const getNotificationServiceInstance = (companyId: number, userId?: string): NotificationService => {
  if (!serviceInstance) {
    serviceInstance = new NotificationService(companyId, userId)
  }
  return serviceInstance
}

export const createNotificationService = () => {
  return {
    async getNotifications(companyId: number): Promise<NotificationDTO[]> {
      try {
        const res = await notificationApi.get(`/Notifications/company/${companyId}`)
        const data = res.data?.data ?? res.data
        return Array.isArray(data) ? data : []
      } catch (err) {
        console.error("[v0] Error fetching notifications:", err)
        return []
      }
    },

    async markAsRead(notificationId: number): Promise<void> {
      try {
        await notificationApi.put(`/Notifications/${notificationId}/read`, {})
        console.log("[v0] Notification marked as read:", notificationId)
      } catch (err) {
        console.error("[v0] Error marking notification as read:", err)
      }
    },

    async markAllAsRead(companyId: number): Promise<void> {
      try {
        await notificationApi.put(`/Notifications/company/${companyId}/read-all`, {})
        console.log("[v0] All notifications marked as read")
      } catch (err) {
        console.error("[v0] Error marking all notifications as read:", err)
      }
    },

    async acknowledgeNotification(notificationId: number): Promise<void> {
      try {
        await notificationApi.put(`/Notifications/${notificationId}/acknowledge`, {})
        console.log("[v0] Notification acknowledged:", notificationId)
      } catch (err) {
        console.error("[v0] Error acknowledging notification:", err)
      }
    },

    async deleteNotification(notificationId: number): Promise<void> {
      try {
        await notificationApi.delete(`/Notifications/${notificationId}`)
        console.log("[v0] Notification deleted:", notificationId)
      } catch (err) {
        console.error("[v0] Error deleting notification:", err)
      }
    },

    async clearAllNotifications(companyId: number): Promise<void> {
      try {
        await notificationApi.delete(`/Notifications/company/${companyId}`)
        console.log("[v0] All notifications cleared")
      } catch (err) {
        console.error("[v0] Error clearing notifications:", err)
      }
    },
  }
}

export const useNotificationService = () => {
  const service = createNotificationService()

  return {
    getNotifications: useCallback((companyId: number) => service.getNotifications(companyId), []),

    markAsRead: useCallback((notificationId: number) => service.markAsRead(notificationId), []),

    markAllAsRead: useCallback((companyId: number) => service.markAllAsRead(companyId), []),

    acknowledgeNotification: useCallback(
      (notificationId: number) => service.acknowledgeNotification(notificationId),
      [],
    ),

    deleteNotification: useCallback((notificationId: number) => service.deleteNotification(notificationId), []),

    clearAllNotifications: useCallback((companyId: number) => service.clearAllNotifications(companyId), []),
  }
}
