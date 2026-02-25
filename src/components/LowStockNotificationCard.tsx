"use client"

import type { NotificationItem } from "../contexts/NotificationContext"
import { AlertTriangle, Package, Trash2, Eye } from "lucide-react"
import { Badge } from "lucide-react"

interface LowStockNotificationCardProps {
  notification: NotificationItem
  onMarkAsRead: () => void
  onDelete: () => void
  isRead: boolean
}

export const LowStockNotificationCard = ({
  notification,
  onMarkAsRead,
  onDelete,
  isRead,
}: LowStockNotificationCardProps) => {
  const data = notification.data

  // Determine severity based on stock level
  const getSeverity = () => {
    if (!data?.currentStockLevel || !data?.reorderLevel) return "low"
    if (data.currentStockLevel === 0) return "critical"
    if (data.currentStockLevel <= data.reorderLevel / 2) return "critical"
    return "low"
  }

  const severity = getSeverity()

  const getSeverityColor = () => {
    switch (severity) {
      case "critical":
        return "bg-red-50 border-red-300"
      case "low":
        return "bg-orange-50 border-orange-300"
      default:
        return "bg-orange-50 border-orange-300"
    }
  }

  const getSeverityBadgeColor = () => {
    switch (severity) {
      case "critical":
        return "bg-red-500 hover:bg-red-600"
      case "low":
        return "bg-orange-500 hover:bg-orange-600"
      default:
        return "bg-orange-500 hover:bg-orange-600"
    }
  }

  const getStockStatusLabel = () => {
    if (data?.currentStockLevel === 0) return "Out of Stock"
    if (severity === "critical") return "Critical Stock"
    return "Low Stock"
  }

  return (
    <div
      className={`p-4 rounded-lg shadow-sm border-l-4 flex justify-between items-start cursor-pointer transition hover:shadow-md ${
        isRead ? "bg-gray-100 border-gray-300 opacity-70" : `${getSeverityColor()} border-orange-400`
      }`}
      onClick={() => !isRead && onMarkAsRead()}
    >
      <div className="flex gap-3 flex-1">
        <div className="mt-1">
          {severity === "critical" ? (
            <AlertTriangle className="h-5 w-5 text-red-500 animate-pulse" />
          ) : (
            <Package className="h-5 w-5 text-orange-500" />
          )}
        </div>

        <div className="flex-1">
          {/* Item Name and Code */}
          <div className="flex items-center gap-2 mb-2">
            <p className="font-semibold text-sm">{data?.itemName || "Item"}</p>
            {data?.itemCode && <span className="text-xs text-gray-500">({data.itemCode})</span>}
          </div>

          {/* Stock Information */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-gray-600 mb-1">Current Stock Level</p>
                <p className="text-lg font-bold text-gray-900">
                  {data?.currentStockLevel ?? 0}
                  <span className="text-xs text-gray-500 ml-1">{data?.unitOfMeasure || "units"}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Reorder Level</p>
                <p className="text-sm font-semibold text-gray-700">{data?.reorderLevel || 0}</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  data?.currentStockLevel === 0
                    ? "bg-red-500"
                    : severity === "critical"
                      ? "bg-red-500"
                      : "bg-orange-500"
                }`}
                style={{
                  width: `${Math.min(((data?.currentStockLevel || 0) / (data?.reorderLevel || 1)) * 100, 100)}%`,
                }}
              ></div>
            </div>
          </div>

          {/* Status Badge and Timestamp */}
          <div className="flex items-center gap-2 mt-3">
            <Badge className={`text-white text-xs ${getSeverityBadgeColor()}`}>{getStockStatusLabel()}</Badge>
            <p className="text-xs text-gray-500">{new Date(notification.timestamp).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 ml-4">
        {isRead ? (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onMarkAsRead()
            }}
            className="bg-yellow-400 hover:bg-yellow-500 px-3 py-1 text-xs rounded font-medium flex items-center gap-1"
          >
            <Eye className="h-3 w-3" />
            Unread
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onMarkAsRead()
            }}
            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 text-xs rounded font-medium flex items-center gap-1"
          >
            <Eye className="h-3 w-3" />
            Read
          </button>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 text-xs rounded font-medium flex items-center gap-1"
        >
          <Trash2 className="h-3 w-3" />
          Delete
        </button>
      </div>
    </div>
  )
}
