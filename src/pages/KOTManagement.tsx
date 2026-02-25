"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useKotService } from "../services/kotService"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Search, RefreshCw, Clock, AlertCircle } from "lucide-react"

interface Order {
  id: number
  tableNumber: number
  items: Array<{
    id: number
    name: string
    quantity: number
  }>
  status: "pending" | "preparing" | "ready" | "served" | "cancelled" | "delayed"
  orderTime: string
  priority: "low" | "medium" | "high"
  specialInstructions?: string
  cancelReason?: string
  delayedReason?: string
}

const KOTManagement = () => {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [lastFetchTime, setLastFetchTime] = useState<number>(0)
  const kotService = useKotService()
  const refreshIntervalRef = useRef<number | null>(null)

  const fetchOrders = useCallback(
    async (isManualRefresh = false) => {
      const now = Date.now()
      if (!isManualRefresh && now - lastFetchTime < 2000) {
        return
      }

      try {
        setLoading(isManualRefresh)
        setError(null)
        setLastFetchTime(now)

        const kotItems = await kotService.getAllPendingKotItems()

        if (!Array.isArray(kotItems)) {
          throw new Error("Invalid response format")
        }

        const transformedOrders: Order[] = kotItems.reduce((acc, item) => {
          const existingOrder = acc.find((o) => o.id === item.orderId)
          if (existingOrder) {
            existingOrder.items.push({
              id: item.menuItemId,
              name: item.menuItemName || "Unknown Item",
              quantity: item.quantity,
            })
          } else {
            acc.push({
              id: item.orderId || 0,
              tableNumber: item.tableNumber || 0,
              items: [
                {
                  id: item.menuItemId,
                  name: item.menuItemName || "Unknown Item",
                  quantity: item.quantity,
                },
              ],
              status: _mapApiStatusToComponentStatus(item.status),
              orderTime: item.createdAt || new Date().toISOString(),
              priority: _getPriority(item.priority),
              specialInstructions: item.specialInstructions || undefined,
            })
          }
          return acc
        }, [] as Order[])

        setOrders(transformedOrders)
        setError(null)
      } catch (err: any) {
        console.error("Error fetching orders:", err)
        setError(err.message || "Failed to fetch orders")
      } finally {
        setLoading(false)
      }
    },
    [kotService, lastFetchTime],
  )

  const getStatusColor = (status: Order["status"]) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-300"
      case "preparing":
        return "bg-blue-100 text-blue-800 border-blue-300"
      case "ready":
        return "bg-green-100 text-green-800 border-green-300"
      case "served":
        return "bg-gray-100 text-gray-800 border-gray-300"
      case "delayed":
        return "bg-red-100 text-red-800 border-red-300"
      case "cancelled":
        return "bg-red-200 text-red-900 border-red-400"
      default:
        return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  const getPriorityColor = (priority: Order["priority"]) => {
    switch (priority) {
      case "high":
        return "bg-red-600 text-white"
      case "medium":
        return "bg-orange-500 text-white"
      case "low":
        return "bg-gray-600 text-white"
      default:
        return "bg-gray-600 text-white"
    }
  }

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.tableNumber.toString().includes(searchTerm) ||
      order.id.toString().includes(searchTerm) ||
      order.items.some((item) => item.name.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesStatus = selectedStatus === "all" || order.status === selectedStatus

    return matchesSearch && matchesStatus
  })

  const getStatusCounts = () => {
    return {
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      preparing: orders.filter((o) => o.status === "preparing").length,
      ready: orders.filter((o) => o.status === "ready").length,
      served: orders.filter((o) => o.status === "served").length,
      delayed: orders.filter((o) => o.status === "delayed").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
    }
  }

  const statusCounts = getStatusCounts()

  useEffect(() => {
    fetchOrders(true)

    refreshIntervalRef.current = setInterval(() => {
      fetchOrders(false)
    }, 30000) as unknown as number

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current)
      }
    }
  }, [])

  if (loading && orders.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white p-4">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading KOT data...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white p-4">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <a href="/" className="text-red-600 hover:text-red-700">
                Dashboard
              </a>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>KOT Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-800">Kitchen Order Tickets (KOT)</h1>
          <Button
            onClick={() => fetchOrders(true)}
            className="bg-red-500 hover:bg-red-600 text-white"
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            {loading ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        {[
          { key: "all", label: "All", count: statusCounts.all, color: "bg-purple-100 border-purple-300" },
          { key: "pending", label: "Pending", count: statusCounts.pending, color: "bg-yellow-100 border-yellow-300" },
          { key: "preparing", label: "Preparing", count: statusCounts.preparing, color: "bg-blue-100 border-blue-300" },
          { key: "ready", label: "Ready", count: statusCounts.ready, color: "bg-green-100 border-green-300" },
          { key: "served", label: "Served", count: statusCounts.served, color: "bg-gray-100 border-gray-300" },
          { key: "delayed", label: "Delayed", count: statusCounts.delayed, color: "bg-red-100 border-red-300" },
          { key: "cancelled", label: "Cancelled", count: statusCounts.cancelled, color: "bg-red-200 border-red-400" },
        ].map((status) => (
          <button
            key={status.key}
            onClick={() => setSelectedStatus(status.key)}
            className={`p-3 rounded-lg border-2 transition-all ${
              selectedStatus === status.key ? `${status.color} font-bold` : `${status.color} hover:opacity-80`
            }`}
          >
            <div className="text-xl font-bold">{status.count}</div>
            <div className="text-xs">{status.label}</div>
          </button>
        ))}
      </div>

      {/* Search and Filter */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by table, order ID, or item name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-red-200 focus:border-red-500"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No orders found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map((order) => (
            <Card key={order.id} className={`border-2 ${getStatusColor(order.status)}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">Table {order.tableNumber}</CardTitle>
                    <p className="text-sm text-gray-600">Order #{order.id}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getPriorityColor(order.priority)}>{order.priority}</Badge>
                    <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Items */}
                <div>
                  <h4 className="font-semibold text-sm mb-2">Items:</h4>
                  <div className="space-y-1">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="text-sm text-gray-700">
                        {item.quantity}x {item.name}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Special Instructions */}
                {order.specialInstructions && (
                  <div className="p-2 bg-yellow-50 border-l-4 border-yellow-500 rounded-r">
                    <p className="text-xs font-semibold text-yellow-800 mb-1">Special Instructions:</p>
                    <p className="text-xs text-yellow-700">{order.specialInstructions}</p>
                  </div>
                )}

                {/* Cancellation Reason */}
                {order.status === "cancelled" && order.cancelReason && (
                  <div className="p-2 bg-red-50 border-l-4 border-red-500 rounded-r">
                    <p className="text-xs font-semibold text-red-800 mb-1">Cancellation Reason:</p>
                    <p className="text-xs text-red-700">{order.cancelReason}</p>
                  </div>
                )}

                {/* Delay Reason */}
                {order.status === "delayed" && order.delayedReason && (
                  <div className="p-2 bg-orange-50 border-l-4 border-orange-500 rounded-r">
                    <p className="text-xs font-semibold text-orange-800 mb-1">Delay Reason:</p>
                    <p className="text-xs text-orange-700">{order.delayedReason}</p>
                  </div>
                )}

                {/* Order Time */}
                <div className="text-xs text-gray-500 pt-2 border-t">
                  <p>Order Time: {new Date(order.orderTime).toLocaleTimeString()}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

const _mapApiStatusToComponentStatus = (apiStatus: string): Order["status"] => {
  switch (apiStatus?.toLowerCase()) {
    case "pending":
      return "pending"
    case "preparing":
      return "preparing"
    case "ready":
      return "ready"
    case "served":
      return "served"
    case "cancelled":
      return "cancelled"
    default:
      return "pending"
  }
}

const _getPriority = (priority: string | undefined): Order["priority"] => {
  if (!priority) return "medium"
  const normalized = priority.toLowerCase()
  if (normalized === "high") return "high"
  if (normalized === "low") return "low"
  return "medium"
}

export default KOTManagement
