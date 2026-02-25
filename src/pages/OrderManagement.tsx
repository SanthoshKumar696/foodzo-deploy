"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs"
import { useLanguage } from "../contexts/LanguageContext"
import { Clock, CheckCircle, Package, AlertCircle, Eye, RefreshCw, X, Pause } from "lucide-react"
import { useToast } from "../hooks/use-toast"
import { Skeleton } from "../components/ui/Skeleton"
import { orderService } from "../services/OrderService"

interface Order {
  id: string
  status:
    | "pending"
    | "preparing"
    | "ready"
    | "served"
    | "cancelled"
    | "delayed"
    | "Confirmed"
    | "Delivered"
    | "Out for Delivery"
  type: string
  tableNumber?: string
  customerInfo?: {
    name: string
    phone?: string
    email?: string
  }
  items: {
    menuItem: {
      id: string
      name: string
      description?: string
    }
    quantity: number
    modifiers: {
      id: string
      name: string
      price: number
    }[]
    subtotal: number
    specialRequests?: string
  }[]
  finalAmount: number
  subtotal: number
  taxAmount?: number
  discountAmount?: number
  deliveryCharge?: number
  createdAt: string
  updatedAt?: string
  paymentStatus?: string
  paymentMethod?: string
  specialInstructions?: string | null
  estimatedDeliveryTime?: string | null
  assignedStaff?: {
    id: string
    name: string
  }
  cancellationReason?: string
  delayReason?: string
  priority?: "Low" | "Normal" | "High"
}

const getStatusIcon = (status: Order["status"]) => {
  switch (status) {
    case "pending":
      return <AlertCircle className="h-4 w-4" />
    case "preparing":
      return <Clock className="h-4 w-4" />
    case "ready":
      return <Package className="h-4 w-4" />
    case "served":
      return <CheckCircle className="h-4 w-4" />
    case "cancelled":
      return <X className="h-4 w-4" />
    case "delayed":
      return <Pause className="h-4 w-4" />
    default:
      return <AlertCircle className="h-4 w-4" />
  }
}

const getStatusColor = (status: Order["status"]) => {
  switch (status) {
    case "pending":
      return "bg-warning/10 text-warning border-warning/20"
    case "preparing":
      return "bg-primary/10 text-primary border-primary/20"
    case "ready":
      return "bg-success/10 text-success border-success/20"
    case "served":
      return "bg-muted text-muted-foreground border-border"
    case "cancelled":
      return "bg-destructive/10 text-destructive border-destructive/20"
    case "delayed":
      return "bg-orange-500/10 text-orange-500 border-orange-500/20"
    default:
      return "bg-muted text-muted-foreground border-border"
  }
}

const OrderCard: React.FC<{
  order: Order
  onStatusUpdate: (orderId: string, newStatus: Order["status"]) => Promise<void>
  onViewDetails: (orderId: string) => Promise<void>
  onCancelOrder: (orderId: string, reason: string) => Promise<void>
  onDelayOrder: (orderId: string, reason: string) => Promise<void>
  onResumeOrder: (orderId: string) => Promise<void>
}> = ({ order, onStatusUpdate, onViewDetails, onCancelOrder, onDelayOrder }) => {
  const [isUpdating, setIsUpdating] = useState(false)
  const [isViewing, setIsViewing] = useState(false)
  const [cancelReason, setCancelReason] = useState("")
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [delayReason, setDelayReason] = useState("")
  const [showDelayDialog, setShowDelayDialog] = useState(false)

  const handleStatusUpdate = async (newStatus: Order["status"]) => {
    setIsUpdating(true)
    try {
      await onStatusUpdate(order.id, newStatus)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleViewDetails = async () => {
    setIsViewing(true)
    try {
      await onViewDetails(order.id)
    } finally {
      setIsViewing(false)
    }
  }

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      return
    }
    setIsUpdating(true)
    try {
      await onCancelOrder(order.id, cancelReason)
      setShowCancelDialog(false)
      setCancelReason("")
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelay = async () => {
    if (!delayReason.trim()) {
      return
    }
    setIsUpdating(true)
    try {
      await onDelayOrder(order.id, delayReason)
      setShowDelayDialog(false)
      setDelayReason("")
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <>
      <Card className="bg-card border-border hover:border-primary/50 transition-colors duration-200">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-medium text-foreground">Order #{order.id}</CardTitle>
            <div className="flex items-center gap-2">
              {order.type && (
                <Badge variant="secondary" className="font-normal">
                  {order.type}
                </Badge>
              )}
              {order.priority && (
                <Badge
                  className={`font-normal ${
                    order.priority === "High"
                      ? "bg-destructive text-destructive-foreground border-0"
                      : "bg-muted text-muted-foreground border-0"
                  }`}
                >
                  {order.priority}
                </Badge>
              )}
              <Badge variant="outline" className={`${getStatusColor(order.status)} font-medium`}>
                <div className="flex items-center space-x-1">
                  {getStatusIcon(order.status)}
                  <span className="capitalize text-xs">{order.status}</span>
                </div>
              </Badge>
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            {order.type} • {order.tableNumber ? `Table ${order.tableNumber}` : "No table"}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {order.items.map((item, index) => (
              <div key={`${item.menuItem.id}-${index}`} className="flex justify-between items-center text-sm">
                <span className="text-foreground">
                  {item.quantity}x {item.menuItem.name}
                </span>
                <span className="font-medium">₹{item.subtotal}</span>
              </div>
            ))}
          </div>

          {order.specialInstructions && (
            <div className="p-3 bg-muted/50 border border-border rounded-md">
              <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Special Instructions</p>
              <p className="text-sm text-foreground">{order.specialInstructions}</p>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-foreground">Total</span>
              <span className="font-bold text-lg text-foreground">₹{order.finalAmount}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {order.status === "pending" && (
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => handleStatusUpdate("preparing")}
                disabled={isUpdating}
              >
                Preparing
              </Button>
            )}
            {order.status === "preparing" && (
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => handleStatusUpdate("ready")}
                disabled={isUpdating}
              >
                Mark Ready
              </Button>
            )}
            {order.status === "ready" && (
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => handleStatusUpdate("served")}
                disabled={isUpdating}
              >
                Mark Served
              </Button>
            )}
            {["pending", "preparing", "ready"].includes(order.status) && (
              <>
                <Button
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={() => setShowDelayDialog(true)}
                  disabled={isUpdating}
                >
                  Delay
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setShowCancelDialog(true)} disabled={isUpdating}>
                  Cancel
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={handleViewDetails}
              disabled={isViewing}
              className="border-border bg-transparent"
            >
              <Eye className="h-4 w-4 mr-1" />
              View Details
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Order #{order.id}</DialogTitle>
            <DialogDescription>Are you sure you want to cancel this order? Please provide a reason.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <textarea
              className="w-full p-3 border rounded-lg resize-none focus:ring-2 focus:ring-destructive focus:border-destructive"
              placeholder="Please provide a reason for cancellation..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={4}
              required
            />
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
                Back
              </Button>
              <Button variant="destructive" onClick={handleCancel} disabled={isUpdating || !cancelReason.trim()}>
                {isUpdating ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Confirm Cancellation"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showDelayDialog} onOpenChange={setShowDelayDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delay Order #{order.id}</DialogTitle>
            <DialogDescription>Please provide a reason for delaying this order.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <textarea
              className="w-full p-3 border rounded-lg resize-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              placeholder="Please provide a reason for delay..."
              value={delayReason}
              onChange={(e) => setDelayReason(e.target.value)}
              rows={4}
              required
            />
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowDelayDialog(false)}>
                Back
              </Button>
              <Button variant="secondary" onClick={handleDelay} disabled={isUpdating || !delayReason.trim()}>
                {isUpdating ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Confirm Delay"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

const OrderManagement: React.FC = () => {
  const { toast } = useToast()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [_activeTab, setActiveTab] = useState("all")

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await orderService.fetchAllOrders({})

      console.log("Fetched orders data:", data) // Debug log

      const transformedOrders = data.map((order: any) => {
        const transformedOrder = {
          id: order.orderId.toString(),
          status: mapStatus(order.orderStatus),
          type: order.orderType,
          tableNumber: order.tableNumber?.toString(),
          customerInfo: order.customerId
            ? {
                name: `Customer ${order.customerId}`,
                phone: order.customerPhone,
                email: order.customerEmail,
              }
            : undefined,
          items: (order.orderItems || []).map((item: any) => ({
            menuItem: {
              id: item.menuItemId.toString(),
              name: item.name || `Item ${item.menuItemId}`,
              description: item.menuItemDescription,
            },
            quantity: item.quantity,
            modifiers: item.modifiers || [],
            subtotal: item.totalPrice,
            specialRequests: item.specialRequests,
          })),
          finalAmount: order.totalAmount,
          subtotal: order.subtotal,
          taxAmount: order.taxAmount,
          discountAmount: order.discount,
          deliveryCharge: order.deliveryCharge,
          createdAt: order.orderDate || order.createdAt,
          updatedAt: order.updatedAt,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          specialInstructions: order.specialInstructions,
          estimatedDeliveryTime: order.estimatedDeliveryTime,
          assignedStaff: order.assignedStaffId
            ? {
                id: order.assignedStaffId.toString(),
                name: order.assignedStaffName || `Staff ${order.assignedStaffId}`,
              }
            : undefined,
          // Map cancellation reason and delay reason from API
          cancellationReason: order.cancellationReason || order.cancelReason,
          delayReason: order.delayedReason ?? undefined,
          priority: order?.kotUpdate?.priority || (Array.isArray(order?.kot) && order?.kot?.[0]?.priority) || "Normal",
        }

        console.log(`Order ${order.orderId} cancellation reason:`, order.cancellationReason) // Debug log
        console.log(`Order ${order.orderId} delay reason:`, order.delayedReason) // Debug log
        return transformedOrder
      })

      setOrders(transformedOrders)
    } catch (err) {
      console.error("Failed to fetch orders:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch orders")
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to fetch orders",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  const handleViewDetails = useCallback(
    async (orderId: string) => {
      try {
        setDetailLoading(true)
        const order = await orderService.fetchOrderById(Number(orderId))

        console.log("Order details fetched:", order) // Debug log

        setSelectedOrder({
          id: order.orderId.toString(),
          status: mapStatus(order.orderStatus),
          type: order.orderType,
          tableNumber: order.tableNumber?.toString(),
          customerInfo: order.customerId
            ? {
                name: `Customer ${order.customerId}`,
                phone: order.customerPhone,
                email: order.customerEmail,
              }
            : undefined,
          items: (order.orderItems || []).map((item: any) => ({
            menuItem: {
              id: item.menuItemId.toString(),
              name: item.name || `Item ${item.menuItemId}`,
              description: item.menuItemDescription,
            },
            quantity: item.quantity,
            modifiers: item.modifiers || [],
            subtotal: item.totalPrice,
            specialRequests: item.specialRequests,
          })),
          finalAmount: order.totalAmount,
          subtotal: order.subtotal,
          taxAmount: order.taxAmount,
          discountAmount: order.discount,
          deliveryCharge: order.deliveryCharge,
          createdAt: order.orderDate || order.createdAt,
          updatedAt: order.updatedAt,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          specialInstructions: order.specialInstructions,
          estimatedDeliveryTime: order.estimatedDeliveryTime,
          assignedStaff: order.assignedStaffId
            ? {
                id: order.assignedStaffId.toString(),
                name: order.assignedStaffName || `Staff ${order.assignedStaffId}`,
              }
            : undefined,
          // Map cancellation reason and delay reason from API
          cancellationReason: order.cancellationReason || order.cancelReason,
          delayReason: order.delayedReason ?? undefined,
          priority: order?.kotUpdate?.priority || (Array.isArray(order?.kot) && order?.kot?.[0]?.priority) || "Normal",
        })
      } catch (err) {
        console.error("Failed to fetch order details:", err)
        toast({
          title: "Error",
          description: err instanceof Error ? err.message : "Failed to fetch order details",
          variant: "destructive",
        })
      } finally {
        setDetailLoading(false)
      }
    },
    [toast],
  )

  const refreshOrders = useCallback(async () => {
    try {
      setRefreshing(true)
      await fetchOrders()
      toast({
        title: "Orders refreshed",
        description: "Order list has been updated",
      })
    } catch (err) {
      console.error("Failed to refresh orders:", err)
    } finally {
      setRefreshing(false)
    }
  }, [fetchOrders, toast])

  const mapStatus = (status: string): Order["status"] => {
    const statusMap: Record<string, Order["status"]> = {
      Pending: "pending",
      pending: "pending",
      Confirmed: "pending",
      confirmed: "pending",
      InProgress: "preparing",
      Preparing: "preparing",
      preparing: "preparing",
      Ready: "ready",
      ready: "ready",
      Served: "served",
      served: "served",
      Completed: "served",
      completed: "served",
      Cancelled: "cancelled",
      cancelled: "cancelled",
      Delayed: "delayed",
      delayed: "delayed",
      "Out for Delivery": "preparing",
      Delivered: "served",
    }
    return statusMap[status] || "pending"
  }

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const handleStatusUpdate = useCallback(
    async (orderId: string, newStatus: Order["status"]) => {
      try {
        const parsedOrderId = Number(orderId)

        if (isNaN(parsedOrderId)) {
          throw new Error(`Invalid order ID: ${orderId}`)
        }

        // Make the API call using orderService
        switch (newStatus) {
          case "preparing":
            await orderService.markOrderAsPreparing(parsedOrderId)
            break
          case "ready":
            await orderService.markOrderAsReady(parsedOrderId)
            break
          case "served":
            await orderService.markOrderAsServed(parsedOrderId)
            break
          default:
            throw new Error(`Unsupported status: ${newStatus}`)
        }

        // Update local state
        setOrders((prev) =>
          prev.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: newStatus,
                }
              : order,
          ),
        )

        toast({
          title: "Order updated",
          description: `Order #${orderId} marked as ${newStatus}`,
        })
      } catch (err) {
        console.error("Failed to update order status:", err)
        const errorMessage = err instanceof Error ? err.message : "Failed to update order status"
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      }
    },
    [toast],
  )

  const handleDelayOrder = useCallback(
    async (orderId: string, reason: string) => {
      try {
        const parsedOrderId = Number(orderId)

        if (isNaN(parsedOrderId)) {
          throw new Error(`Invalid order ID: ${orderId}`)
        }

        // Make the API call using orderService
        await orderService.delayOrder(parsedOrderId, reason)

        // Update local state after successful API call
        setOrders((prev) =>
          prev.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: "delayed",
                  delayReason: reason, // Store the delay reason
                }
              : order,
          ),
        )

        toast({
          title: "Order delayed",
          description: `Order #${orderId} has been delayed`,
        })
      } catch (err) {
        console.error("Failed to delay order:", err)
        const errorMessage = err instanceof Error ? err.message : "Failed to delay order"
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      }
    },
    [toast],
  )

  const handleCancelOrder = useCallback(
    async (orderId: string, reason: string) => {
      try {
        const parsedOrderId = Number(orderId)

        if (isNaN(parsedOrderId)) {
          throw new Error(`Invalid order ID: ${orderId}`)
        }

        await orderService.cancelOrder(parsedOrderId, reason)

        // Update local state
        setOrders((prev) =>
          prev.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: "cancelled",
                  cancellationReason: reason, // Store the cancellation reason
                }
              : order,
          ),
        )

        toast({
          title: "Order cancelled",
          description: `Order #${orderId} has been cancelled`,
        })
      } catch (err) {
        console.error("Failed to cancel order:", err)
        const errorMessage = err instanceof Error ? err.message : "Failed to cancel order"
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      }
    },
    [toast],
  )

  const handleResumeOrder = useCallback(
    async (orderId: string) => {
      try {
        const parsedOrderId = Number(orderId)

        if (isNaN(parsedOrderId)) {
          throw new Error(`Invalid order ID: ${orderId}`)
        }

        // Resume order by marking it as preparing
        await orderService.markOrderAsPreparing(parsedOrderId)

        // Update local state after successful API call
        setOrders((prev) =>
          prev.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: "preparing",
                  delayReason: undefined, // Clear delay reason when resuming
                }
              : order,
          ),
        )

        toast({
          title: "Order resumed",
          description: `Order #${orderId} has been resumed to preparing`,
        })
      } catch (err) {
        console.error("Failed to resume order:", err)
        const errorMessage = err instanceof Error ? err.message : "Failed to resume order"
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      }
    },
    [toast],
  )

  const filterOrdersByStatus = useCallback(
    (status: Order["status"] | "all") => {
      if (status === "all") return orders
      return orders.filter((order) => order.status === status)
    },
    [orders],
  )

  const renderSkeletonLoader = useCallback(() => {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="border-2 border-red-100 bg-gradient-to-br from-white to-red-50">
            <CardHeader>
              <Skeleton className="h-6 w-1/2 bg-red-200" />
            </CardHeader>
            <CardContent className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full bg-red-200" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }, [])

  const renderOrderTabContent = useCallback(
    (status: Order["status"] | "all") => {
      if (loading) return renderSkeletonLoader()
      if (error)
        return (
          <div className="col-span-full text-center py-8">
            <div className="text-red-500 mb-4">{error}</div>
            <Button onClick={fetchOrders} variant="outline">
              Try Again
            </Button>
          </div>
        )

      const filteredOrders = filterOrdersByStatus(status)

      return (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order) => {
              return (
                <OrderCard
                  key={order.id}
                  order={order}
                  onStatusUpdate={handleStatusUpdate}
                  onViewDetails={handleViewDetails}
                  onCancelOrder={handleCancelOrder}
                  onDelayOrder={handleDelayOrder}
                  onResumeOrder={handleResumeOrder}
                />
              )
            })
          ) : (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">No orders found</p>
            </div>
          )}
        </div>
      )
    },
    [
      loading,
      error,
      filterOrdersByStatus,
      handleStatusUpdate,
      handleCancelOrder,
      handleDelayOrder,
      handleResumeOrder,
      renderSkeletonLoader,
      t,
      fetchOrders,
    ],
  )

  const tabs = [
    {
      id: "all",
      icon: "📋",
      label: "All",
      bgColor: "bg-slate-600",
      textColor: "text-white",
      hoverColor: "hover:bg-slate-700",
      count: orders.length,
    },
    {
      id: "pending",
      icon: "⏳",
      label: "Pending",
      bgColor: "bg-orange-500",
      textColor: "text-white",
      hoverColor: "hover:bg-orange-600",
      count: orders.filter((o) => o.status === "pending").length,
    },
    {
      id: "preparing",
      icon: "👨‍🍳",
      label: "Preparing",
      bgColor: "bg-blue-500",
      textColor: "text-white",
      hoverColor: "hover:bg-blue-600",
      count: orders.filter((o) => o.status === "preparing").length,
    },
    {
      id: "ready",
      icon: "✅",
      label: "Ready",
      bgColor: "bg-green-500",
      textColor: "text-white",
      hoverColor: "hover:bg-green-600",
      count: orders.filter((o) => o.status === "ready").length,
    },
    {
      id: "delayed",
      icon: "⏸️",
      label: "Delayed",
      bgColor: "bg-orange-500",
      textColor: "text-white",
      hoverColor: "hover:bg-orange-600",
      count: orders.filter((o) => o.status === "delayed").length,
    },
    {
      id: "served",
      icon: "🍽️",
      label: "Served",
      bgColor: "bg-gray-500",
      textColor: "text-white",
      hoverColor: "hover:bg-gray-600",
      count: orders.filter((o) => o.status === "served").length,
    },
    {
      id: "cancelled",
      icon: "❌",
      label: "Cancelled",
      bgColor: "bg-red-500",
      textColor: "text-white",
      hoverColor: "hover:bg-red-600",
      count: orders.filter((o) => o.status === "cancelled").length,
    },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Order Management</h1>
            <p className="text-muted-foreground">Manage and track all restaurant orders</p>
          </div>
          <Button
            onClick={refreshOrders}
            disabled={refreshing}
            variant="outline"
            className="border-border hover:bg-gray-50 bg-transparent"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            Refresh Orders
          </Button>
        </div>

        <Tabs defaultValue="all" className="w-full" onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 bg-transparent p-0 h-auto">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className={`${tab.bgColor} ${tab.textColor} ${tab.hoverColor} data-[state=active]:shadow-lg transition-all duration-200 rounded-lg border-0 p-4 h-20 flex flex-col items-center justify-center gap-1 font-medium text-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-base">{tab.icon}</span>
                  <span className="font-semibold">{tab.label}</span>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-full px-2 py-0.5 min-w-[24px] text-center">
                  <span className="font-bold text-sm">{tab.count}</span>
                </div>
              </TabsTrigger>
            ))}
          </TabsList>

          {tabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="space-y-4 mt-6">
              {renderOrderTabContent(tab.id as Order["status"] | "all")}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {detailLoading ? (
            <div className="flex justify-center items-center h-64">
              <RefreshCw className="h-8 w-8 animate-spin text-red-500" />
            </div>
          ) : selectedOrder ? (
            <>
              <DialogHeader>
                <DialogTitle>Order Details #{selectedOrder.id}</DialogTitle>
                <DialogDescription>
                  {selectedOrder.type} • {selectedOrder.tableNumber ? `Table ${selectedOrder.tableNumber}` : "No table"}
                  {selectedOrder.customerInfo?.name && ` • ${selectedOrder.customerInfo.name}`}
                </DialogDescription>
                <div className="flex items-center gap-2 mt-2">
                  {selectedOrder.type && (
                    <Badge className="bg-blue-600 text-white border-0">{selectedOrder.type}</Badge>
                  )}
                  {selectedOrder.priority && (
                    <Badge
                      className={`border-0 ${
                        selectedOrder.priority === "High"
                          ? "bg-red-600 text-white"
                          : selectedOrder.priority === "Low"
                            ? "bg-gray-600 text-white"
                            : "bg-orange-500 text-white"
                      }`}
                    >
                      {selectedOrder.priority}
                    </Badge>
                  )}
                </div>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge className={`${getStatusColor(selectedOrder.status)} border`}>
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(selectedOrder.status)}
                      <span className="capitalize">{selectedOrder.status}</span>
                    </div>
                  </Badge>
                  <div className="text-sm text-muted-foreground">
                    Created: {new Date(selectedOrder.createdAt).toLocaleString()}
                  </div>
                </div>

                {selectedOrder.status === "cancelled" && (
                  <div className="p-4 bg-destructive/10 border-l-4 border-destructive/20 rounded-r-lg">
                    <div className="flex items-start space-x-3">
                      <X className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-medium text-destructive mb-2">Cancellation Reason:</h4>
                        <p className="text-destructive-foreground text-sm break-words leading-relaxed">
                          {selectedOrder.cancellationReason || "No reason provided"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedOrder.status === "delayed" && (
                  <div className="p-4 bg-orange-500/10 border-l-4 border-orange-500/20 rounded-r-lg">
                    <div className="flex items-start space-x-3">
                      <Pause className="h-5 w-5 text-orange-500 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-medium text-orange-500 mb-2">Delay Reason:</h4>
                        <p className="text-orange-500 text-sm break-words leading-relaxed">
                          {selectedOrder.delayReason || "No reason provided"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedOrder.specialInstructions && (
                  <div className="p-4 bg-muted/50 border border-border rounded-md">
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Special Instructions</p>
                    <p className="text-sm text-foreground">{selectedOrder.specialInstructions}</p>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="font-medium">Items</h3>
                  {selectedOrder.items.map((item, index) => (
                    <div
                      key={`${item.menuItem.id}-${index}`}
                      className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-lg border"
                    >
                      <div className="flex-1">
                        <span className="font-medium">
                          {item.quantity}x {item.menuItem.name}
                        </span>
                        {item.modifiers.length > 0 && (
                          <div className="text-muted-foreground text-xs mt-1">
                            {item.modifiers.map((mod) => mod.name).join(", ")}
                          </div>
                        )}
                        {item.specialRequests && (
                          <div className="text-orange-500 text-xs mt-1 italic">Special: {item.specialRequests}</div>
                        )}
                      </div>
                      <span className="font-medium">₹{item.subtotal}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-4">
                  <div className="flex justify-between items-center font-bold text-lg">
                    <span>Total</span>
                    <span className="text-foreground">₹{selectedOrder.finalAmount}</span>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OrderManagement
