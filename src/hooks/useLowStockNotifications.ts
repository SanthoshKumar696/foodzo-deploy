"use client"

import { useEffect, useRef, useCallback } from "react"
import { useNotifications } from "../contexts/NotificationContext"
import { inventoryApi } from "../api/api"

interface LowStockItem {
  itemId: number
  itemCode: string
  name: string
  unitOfMeasure: string
  currentStockLevel: number
  reorderLevel: number
}

export const useLowStockNotifications = (enabled = true) => {
  const { addNotification } = useNotifications()
  const notifiedItemsRef = useRef<Set<number>>(new Set())

  const fetchAndNotifyLowStockItems = useCallback(async () => {
    if (!enabled) return

    try {
      console.log("[v0] Fetching low stock items for notifications...")
      const response = await inventoryApi.get("/items/low-stock")

      const items: LowStockItem[] = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.data)
          ? response.data.data
          : []

      items.forEach((item: LowStockItem) => {
        if (!notifiedItemsRef.current.has(item.itemId)) {
          const message = `${item.name} is low in stock`

          addNotification(message, "low-stock", {
            itemId: item.itemId,
            itemCode: item.itemCode,
            itemName: item.name,
            currentStockLevel: item.currentStockLevel,
            reorderLevel: item.reorderLevel,
            unitOfMeasure: item.unitOfMeasure,
          })

          notifiedItemsRef.current.add(item.itemId)
        }
      })

      console.log(`[v0] Low stock notifications created for ${items.length} items`)
    } catch (err) {
      console.error("[v0] Failed to fetch low stock items:", err)
    }
  }, [enabled, addNotification])

  useEffect(() => {
    fetchAndNotifyLowStockItems()
    const interval = setInterval(fetchAndNotifyLowStockItems, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchAndNotifyLowStockItems])

  return {
    reset: () => {
      notifiedItemsRef.current.clear()
    },
  }
}
