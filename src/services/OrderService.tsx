"use client"

import axios, { type AxiosError } from "axios"
import { ordersApi } from "../api/api"

interface OrderItemModifier {
  modifierId: number
  name: string
  price: number
}

interface OrderItem {
  orderItemId: number
  menuItemId: number
  name: string
  quantity: number
  unitPrice: number
  totalPrice: number
  specialRequests: string | null
  modifiers: OrderItemModifier[]
  companyId?: number
}

interface Order {
  orderId: number
  customerId: number
  restaurantId: number
  orderNumber: string
  orderDate: string
  orderType: "Delivery" | "Dine-In" | "Takeaway"
  orderStatus: "Pending" | "Completed" | "Cancelled" | "Preparing" | "Ready" | "Confirmed" | "InProgress" | "Served"
  subtotal: number
  taxAmount: number
  deliveryCharge: number
  discount: number
  totalAmount: number
  deliveryAddressId: number | null
  tableNumber: number | null // Changed from string | null to number | null
  specialInstructions: string | null
  estimatedDeliveryTime: string | null
  actualDeliveryTime: string | null
  paymentStatus: "Pending" | "Paid" | "Failed" | "Refunded"
  paymentMethod: string
  createdAt: string
  updatedAt: string
  assignedStaffId: number | null
  customerPhone?: string
  customerEmail?: string
  assignedStaffName?: string
  orderItems: OrderItem[]
  items?: any[]
  numberOfGuests?: number
  cancellationReason?: string
  cancelReason?: string
  cgst?: number
  sgst?: number
  taxPercentage?: number
  kot?: any
  kotUpdate?: any
  kotitems?: any[] // Added kotitems to Order interface for kitchen display
  delayedReason?: string | null
  companyId?: number
  tableId?: number
}

interface StatusUpdatePayload {
  staffId?: number | null
  estimatedTime?: string
  CancelReason?: string
  cancellationReason?: string
  feedback?: string
  delayedReason?: string
}

interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  errors?: Record<string, string[]> | string[] | string
}

export class OrderService {
  private handleError = (error: unknown, defaultMessage: string): Error => {
    console.error("API Error:", error)

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError

      if (!axiosError.response) {
        return new Error("Network error - please check your connection")
      }

      const responseData = axiosError.response.data as ApiResponse<any> | undefined

      console.error("API Error Response:", responseData)

      if (responseData?.errors) {
        if (typeof responseData.errors === "object" && !Array.isArray(responseData.errors)) {
          const errorMessages = Object.entries(responseData.errors)
            .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(", ") : errors}`)
            .join("; ")
          return new Error(errorMessages)
        } else if (Array.isArray(responseData.errors)) {
          return new Error(responseData.errors.join("; "))
        } else if (typeof responseData.errors === "string") {
          return new Error(responseData.errors)
        }
      }

      return new Error(responseData?.message || axiosError.message || defaultMessage)
    }

    if (error instanceof Error) {
      return error
    }

    return new Error(defaultMessage)
  }

  private normalizeOrder = (order: any): Order => {
    console.log("Normalizing order:", order)

    let items = order.items || order.orderItems || []

    if (items && typeof items === "object" && !Array.isArray(items) && items.$values) {
      items = items.$values
    }

    // Helper function to safely convert tableNumber to number or null
    const parseTableNumber = (value: any): number | null => {
      if (value === null || value === undefined || value === "") {
        return null
      }
      const parsed = Number(value)
      return isNaN(parsed) ? null : parsed
    }

    return {
      orderId: Number(order.orderId || order.id) || 0,
      customerId: Number(order.customerId) || 0,
      restaurantId: Number(order.restaurantId) || 0,
      orderNumber: String(order.orderNumber || `ORD-${order.orderId || order.id || "UNKNOWN"}`),
      orderDate: String(order.orderDate || order.createdAt || new Date().toISOString()),
      orderType: order.orderType || "Dine-In",
      orderStatus: order.orderStatus || "Pending",
      subtotal: Number(order.subtotal) || 0,
      taxAmount: Number(order.taxAmount) || 0,
      deliveryCharge: Number(order.deliveryCharge) || 0,
      discount: Number(order.discount) || 0,
      totalAmount: Number(order.totalAmount) || 0,
      deliveryAddressId: order.deliveryAddressId ? Number(order.deliveryAddressId) : null,
      tableNumber: parseTableNumber(order.tableNumber), // Fixed: now returns number | null
      specialInstructions:
        order.specialInstructions !== undefined && order.specialInstructions !== null
          ? String(order.specialInstructions)
          : null,
      estimatedDeliveryTime: order.estimatedDeliveryTime || null,
      actualDeliveryTime: order.actualDeliveryTime || null,
      paymentStatus: order.paymentStatus || "Pending",
      paymentMethod: String(order.paymentMethod || "Unknown"),
      createdAt: String(order.createdAt || new Date().toISOString()),
      updatedAt: String(order.updatedAt || order.createdAt || new Date().toISOString()),
      assignedStaffId: order.assignedStaffId ? Number(order.assignedStaffId) : null,
      customerPhone: order.customerPhone || undefined,
      customerEmail: order.customerEmail || undefined,
      assignedStaffName: order.assignedStaffName || undefined,
      items: Array.isArray(items)
        ? items.map((item: any) => ({
            menuItemId: Number(item.menuItemId || item.itemId) || 0,
            name: String(item.name || item.menuItemName || "Unknown Item"),
            quantity: Number(item.quantity) || 1,
            unitPrice: Number(item.unitPrice || item.price) || 0,
            totalPrice: Number(item.totalPrice || item.total) || 0,
            specialInstructions:
              item.specialInstructions !== undefined && item.specialInstructions !== null
                ? String(item.specialInstructions)
                : item.specialRequests !== undefined && item.specialRequests !== null
                  ? String(item.specialRequests)
                  : null,
            companyId: item.companyId || undefined,
          }))
        : [],
      orderItems: Array.isArray(items)
        ? items.map((item: any) => ({
            orderItemId: Number(item.orderItemId || item.id) || 0,
            menuItemId: Number(item.menuItemId || item.itemId) || 0,
            name: String(item.name || item.menuItemName || "Unknown Item"),
            quantity: Number(item.quantity) || 1,
            unitPrice: Number(item.unitPrice || item.price) || 0,
            totalPrice: Number(item.totalPrice || item.total) || 0,
            specialRequests:
              item.specialRequests !== undefined && item.specialRequests !== null
                ? String(item.specialRequests)
                : item.specialInstructions !== undefined && item.specialInstructions !== null
                  ? String(item.specialInstructions)
                  : null,
            modifiers: Array.isArray(item.modifiers) ? item.modifiers : [],
            companyId: item.companyId || undefined,
          }))
        : [],
      numberOfGuests: Number(order.numberOfGuests || order.numberofguests) || undefined,
      cancellationReason: order.cancellationReason || order.cancelReason || order.CancelReason || null,
      cgst: order.cgst ? Number(order.cgst) : undefined,
      sgst: order.sgst ? Number(order.sgst) : undefined,
      taxPercentage: order.taxPercentage ? Number(order.taxPercentage) : undefined,
      kot: order.kot || undefined,
      kotUpdate: order.kotUpdate || undefined,
      kotitems: (order as any).kotitems,
      companyId: order.companyId || undefined,
      tableId: order.tableId || undefined,
    }
  }

  private transformOrderForBackend = (orderData: Partial<Order>): any => {
    return {
      customerId: orderData.customerId,
      restaurantId: orderData.restaurantId,
      orderType: orderData.orderType,
      orderStatus: orderData.orderStatus,
      subtotal: orderData.subtotal,
      taxAmount: orderData.taxAmount,
      deliveryCharge: orderData.deliveryCharge,
      discount: orderData.discount,
      totalAmount: orderData.totalAmount,
      deliveryAddressId: orderData.deliveryAddressId === undefined ? undefined : orderData.deliveryAddressId,
      tableNumber: orderData.tableNumber === undefined ? undefined : orderData.tableNumber,
      specialInstructions: orderData.specialInstructions || null,
      estimatedDeliveryTime: orderData.estimatedDeliveryTime,
      actualDeliveryTime: orderData.actualDeliveryTime,
      paymentStatus: orderData.paymentStatus,
      paymentMethod: orderData.paymentMethod,
      createdAt: orderData.createdAt,
      updatedAt: orderData.updatedAt,
      assignedStaffId: orderData.assignedStaffId,
      cgst: orderData.cgst,
      sgst: orderData.sgst,
      taxPercentage: orderData.taxPercentage,
      cancelReason: orderData.cancelReason || orderData.cancellationReason || null,
      delayedReason: orderData.delayedReason || null,
      items: orderData.orderItems
        ? orderData.orderItems.map((item) => ({
            orderItemId: item.orderItemId,
            menuItemId: item.menuItemId,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            specialRequests: item.specialRequests || null,
            modifiers: item.modifiers,
            companyId: item.companyId || undefined,
          }))
        : [],
      kot: orderData.kot,
      kotUpdate: orderData.kotUpdate,
      kotitems: (orderData as any).kotitems,
      companyId: orderData.companyId || undefined,
      tableId: orderData.tableId || undefined,
    }
  }

  async fetchAllOrders(params: {
    fromDate?: string
    toDate?: string
    restaurantId?: number
    page?: number
    pageSize?: number
  }): Promise<Order[]> {
    try {
      console.log("Fetching all orders with params:", params)
      const response = await ordersApi.get("/Order/GetAllOrders", { params })

      console.log("Raw API response:", response.data)

      let ordersData: any[] = []

      if (Array.isArray(response.data)) {
        ordersData = response.data
      } else if (response.data?.$values && Array.isArray(response.data.$values)) {
        ordersData = response.data.$values
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        ordersData = response.data.data
      } else if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          ordersData = Array.isArray(response.data.data) ? response.data.data : [response.data.data]
        } else {
          throw new Error(response.data.message || "API request failed: No valid data received.")
        }
      } else if (response.data) {
        ordersData = [response.data]
      } else {
        throw new Error("No valid order data received")
      }

      console.log("[v0] Extracted orders data:", ordersData)
      return ordersData.map(this.normalizeOrder)
    } catch (error) {
      throw this.handleError(error, "Failed to fetch orders. Please try again.")
    }
  }

  async fetchOrderById(orderId: number): Promise<Order> {
    try {
      if (!orderId || isNaN(orderId) || orderId <= 0) {
        throw new Error("Invalid order ID")
      }

      console.log(`Fetching order by ID: ${orderId}`)
      const response = await ordersApi.get(`/Order/GetOrderById/${orderId}`)

      console.log("Raw order by ID response:", response.data)

      let orderData: any = null

      if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          orderData = response.data.data
        } else {
          throw new Error(response.data.message || `Order with ID ${orderId} not found or API request failed.`)
        }
      } else if (response.data) {
        orderData = response.data
      } else {
        throw new Error("No valid order data received")
      }

      return this.normalizeOrder(orderData)
    } catch (error) {
      console.error(`[OrderService] Error fetching order ${orderId}:`, error)
      throw this.handleError(error, `Failed to fetch order ${orderId}`)
    }
  }

  async createOrder(orderData: Partial<Order> & { items?: any[]; kotitems?: any[] }): Promise<Order> {
    try {
      console.log("[OrderService] Creating order with data:", orderData)

      if (!orderData.orderType) {
        throw new Error("Order type is required.")
      }

      const orderItemsToProcess = orderData.orderItems || orderData.items

      const kotItemsArray =
        orderData.kotitems ||
        (orderItemsToProcess || []).map((item: any) => ({
          kotitemId: 0,
          kotid: 0,
          companyId: orderData.companyId || 2,
          orderItemId: 0,
          menuItemId: Number(item.menuItemId),
          quantity: Number(item.quantity) || 0,
          quantityCompleted: 0,
          quantityServed: 0,
          status: "Pending",
          specialInstructions: item.specialInstructions || item.specialRequests || "",
          modificationReason: "",
          startedAt: null,
          completedAt: null,
          estimatedTime: 20,
          actualTime: 0,
          tableNumber: orderData.tableNumber || null, // Include tableNumber for kitchen display
        }))

      const rawKot = Array.isArray(orderData.kot) ? orderData.kot[0] : orderData.kot || {}
      const kotArray =
        orderData.kot ||
        (rawKot?.stationId || orderData.restaurantId
          ? [
              {
                stationId: Number(rawKot.stationId || orderData.restaurantId || 1),
                kotnumber: String(rawKot.kotnumber || `KOT-${Date.now()}`),
                kotType: String(rawKot.kotType || "Kitchen"),
                priority: String(rawKot.priority || "Normal"),
                companyId: orderData.companyId || 2,
                actualPreparationTime: 0,
                estimatedCompletionTime:
                  rawKot.estimatedCompletionTime || new Date(Date.now() + 20 * 60 * 1000).toISOString(),
              },
            ]
          : [])

      let computedTaxPct: number | undefined = undefined
      if (orderData.taxPercentage != null) {
        computedTaxPct = Number(orderData.taxPercentage)
      } else if (orderData.subtotal != null && orderData.taxAmount != null) {
        const subtotalNum = Number(orderData.subtotal)
        const taxAmountNum = Number(orderData.taxAmount)
        if (subtotalNum > 0) {
          computedTaxPct = Number(((taxAmountNum / subtotalNum) * 100).toFixed(2))
        } else if (taxAmountNum > 0) {
          computedTaxPct = 0
        } else {
          computedTaxPct = 0
        }
      }

      const itemsWithKot = (orderItemsToProcess || []).map((item: any) => ({
        menuItemId: Number(item.menuItemId),
        name: String(item.name || "Item"),
        tableOrderId: item.tableOrderId || 0,
        itemId: Number(item.itemId || item.menuItemId),
        quantity: Number(item.quantity) || 0,
        unitPrice: Number(item.unitPrice) || Number(item.price) || 0,
        totalPrice: Number(item.totalPrice) || Number(item.quantity * (item.unitPrice || item.price || 0)) || 0,
        companyId: orderData.companyId || 2,
        specialInstructions: item.specialRequests || item.specialInstructions || "",
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || new Date().toISOString(),
        deletedAt: item.deletedAt || null,
        ...(item.kot && {
          kot: {
            stationId: item.kot.stationId || 1,
            kotnumber: item.kot.kotnumber || `KOT-${Date.now()}`,
            kotType: item.kot.kotType || "Kitchen",
            priority: item.kot.priority || "High",
            companyId: item.kot.companyId || orderData.companyId || 2,
            actualPreparationTime: item.kot.actualPreparationTime || 0,
            estimatedCompletionTime:
              item.kot.estimatedCompletionTime || new Date(Date.now() + 20 * 60 * 1000).toISOString(),
          },
        }),
      }))

      const sanitizedData = {
        orderId: 0,
        tableId:
          typeof orderData.tableId === "number"
            ? orderData.tableId
            : typeof orderData.tableId === "string"
              ? Number(orderData.tableId) || 0
              : 0,
        companyId: orderData.companyId || 2,
        customerId: orderData.customerId ? Number(orderData.customerId) : 34,
        restaurantId: Number(orderData.restaurantId) || 0, // default to 0 if missing
        orderNumber: String(orderData.orderNumber || `ORD-${Date.now()}`),
        orderDate: orderData.orderDate || new Date().toISOString(),
        orderType: orderData.orderType || "Takeaway",
        orderStatus: orderData.orderStatus || "Pending",
        subtotal: Number(orderData.subtotal) || 0,
        taxAmount: Number(orderData.taxAmount) || 0,
        deliveryCharge: Number(orderData.deliveryCharge) || 0,
        discount: Number(orderData.discount) || 0,
        totalAmount: Number(orderData.totalAmount) || 0,
        deliveryAddressId: Number(orderData.deliveryAddressId) || 0,
        tableNumber: orderData.tableNumber ? String(orderData.tableNumber) : "string",
        specialInstructions: orderData.specialInstructions || "string",
        estimatedDeliveryTime: orderData.estimatedDeliveryTime || new Date().toISOString(),
        actualDeliveryTime: orderData.actualDeliveryTime || new Date().toISOString(),
        paymentStatus: orderData.paymentStatus || "string",
        paymentMethod: orderData.paymentMethod || "string",
        createdAt: orderData.createdAt || new Date().toISOString(),
        updatedAt: orderData.updatedAt || new Date().toISOString(),
        cgst: Number(orderData.cgst) || 0,
        sgst: Number(orderData.sgst) || 0,
        taxPercentage: Number(orderData.taxPercentage) || 0,
        cancelReason: orderData.cancelReason || "string",
        items: itemsWithKot,
        kot: kotArray,
        kotUpdate: orderData.kotUpdate || {
          stationId: 1,
          kotType: "string",
          kotStatus: "string",
          priority: "string",
          estimatedCompletionTime: new Date().toISOString(),
        },
        kotitems: kotItemsArray,
      }

      console.log("[OrderService] Sending sanitized data to backend:", sanitizedData)

      const response = await ordersApi.post("/Order/CreateOrder", sanitizedData, {
        timeout: 20000,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      })

      console.log("[OrderService] Create order response:", response.data)

      if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          return this.normalizeOrder(response.data.data)
        }
        throw new Error(response.data.message || "Failed to create order.")
      }

      if (response.data) {
        return this.normalizeOrder(response.data)
      }

      throw new Error("No valid order data received from API during creation.")
    } catch (error) {
      console.error("[OrderService] Failed to create order:", error)
      throw this.handleError(error, "Failed to create order. Please check your input data.")
    }
  }

  async updateOrder(orderId: number, orderData: Partial<Order>): Promise<Order> {
    try {
      console.log(`[OrderService] Updating order ${orderId}:`, orderData)

      if (!orderId || isNaN(orderId)) {
        throw new Error("Invalid order ID")
      }

      const backendOrderData = this.transformOrderForBackend(orderData)

      const response = await ordersApi.put(`/Order/UpdateOrder/${orderId}`, backendOrderData, {
        timeout: 8000,
      })

      if (response.data && response.data.success === false) {
        throw new Error(response.data.message || "Failed to update order")
      }

      if (response.data?.data) {
        return this.normalizeOrder(response.data.data)
      } else if (response.data) {
        return this.normalizeOrder(response.data)
      }

      throw new Error("No valid order data received after update.")
    } catch (error) {
      console.error(`[OrderService] Error updating order ${orderId}:`, error)
      throw this.handleError(error, `Failed to update order ${orderId}`)
    }
  }

  async deleteOrder(orderId: number): Promise<void> {
    try {
      console.log(`[OrderService] Deleting order ${orderId}`)

      if (!orderId || isNaN(orderId)) {
        throw new Error("Invalid order ID")
      }

      const response = await ordersApi.delete(`/Order/${orderId}`, {
        timeout: 5000,
      })

      if (response.data?.success !== undefined && !response.data.success) {
        throw new Error(response.data.message || "Failed to delete order")
      }
    } catch (error) {
      console.error(`[OrderService] Error deleting order ${orderId}:`, error)
      throw this.handleError(error, `Failed to delete order ${orderId}`)
    }
  }

  async getOrdersByStatus(status: Order["orderStatus"], page = 1, pageSize = 20): Promise<Order[]> {
    try {
      console.log(`[OrderService] Fetching ${status} orders (page ${page})`)

      const response = await ordersApi.get(`/Order/status/${status}`, {
        params: { page, pageSize },
        timeout: 10000,
      })

      if (Array.isArray(response.data)) {
        return response.data.map(this.normalizeOrder)
      }

      if (response.data?.data && Array.isArray(response.data.data)) {
        return response.data.data.map(this.normalizeOrder)
      }

      if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          return Array.isArray(response.data.data)
            ? response.data.data.map(this.normalizeOrder)
            : [this.normalizeOrder(response.data.data)]
        }
        throw new Error(response.data.message || "Failed to fetch orders by status")
      }

      throw new Error("No valid order data received")
    } catch (error) {
      console.error(`[OrderService] Error fetching ${status} orders:`, error)
      throw this.handleError(error, `Failed to fetch ${status} orders`)
    }
  }

  async markOrderAsPreparing(orderId: number, staffId?: number | null, estimatedTime?: string): Promise<Order> {
    try {
      console.log(`[OrderService] Marking order ${orderId} as preparing`)

      if (!orderId || isNaN(orderId)) {
        throw new Error("Invalid order ID")
      }

      const payload: StatusUpdatePayload = {
        staffId: staffId === undefined ? null : staffId,
        estimatedTime,
      }

      const response = await ordersApi.put(`/Order/PreparingOrder/${orderId}`, payload, { timeout: 8000 })

      if (response.data && response.data.success === false) {
        throw new Error(response.data.message || "Failed to mark order as preparing")
      }

      if (response.data?.data) {
        return this.normalizeOrder(response.data.data)
      } else if (response.data) {
        return this.normalizeOrder(response.data)
      } else {
        return await this.fetchOrderById(orderId)
      }
    } catch (error) {
      console.error(`[OrderService] Error marking order ${orderId} as preparing:`, error)
      throw this.handleError(error, `Failed to mark order ${orderId} as preparing`)
    }
  }

  async markOrderAsReady(orderId: number, staffId?: number | null): Promise<Order> {
    try {
      console.log(`[OrderService] Marking order ${orderId} as ready`)

      if (!orderId || isNaN(orderId)) {
        throw new Error("Invalid order ID")
      }

      const payload: StatusUpdatePayload = {
        staffId: staffId === undefined ? null : staffId,
      }

      const response = await ordersApi.put(`/Order/ReadyOrder/${orderId}`, payload, { timeout: 8000 })

      if (response.data && response.data.success === false) {
        throw new Error(response.data.message || "Failed to mark order as ready")
      }

      if (response.data?.data) {
        return this.normalizeOrder(response.data.data)
      } else if (response.data) {
        return this.normalizeOrder(response.data)
      } else {
        return await this.fetchOrderById(orderId)
      }
    } catch (error) {
      console.error(`[OrderService] Error marking order ${orderId} as ready:`, error)
      throw this.handleError(error, `Failed to mark order ${orderId} as ready`)
    }
  }

  async markOrderAsServed(orderId: number, staffId?: number | null): Promise<void> {
    try {
      console.log(`[OrderService] Marking order ${orderId} as served`)

      if (!orderId || isNaN(orderId)) {
        throw new Error("Invalid order ID")
      }

      const payload: StatusUpdatePayload = {
        staffId: staffId === undefined ? null : staffId,
      }

      const response = await ordersApi.put(`/Order/ServedOrder/${orderId}`, payload, { timeout: 8000 })

      if (response.data?.success === false) {
        throw new Error(response.data.message || "Failed to mark order as served")
      }
    } catch (error) {
      console.error(`[OrderService] Error marking order ${orderId} as served:`, error)
      throw this.handleError(error, `Failed to mark order ${orderId} as served`)
    }
  }

  async cancelOrder(orderId: number, reason: string, staffId?: number | null): Promise<void> {
    try {
      console.log(`[OrderService] Cancelling order ${orderId} with reason: ${reason}`)

      if (!orderId || isNaN(orderId) || orderId <= 0) {
        throw new Error("Invalid order ID")
      }

      if (!reason || reason.trim() === "") {
        throw new Error("Cancellation reason is required")
      }

      const payload = {
        CancelReason: reason.trim(),
        staffId: staffId === undefined ? null : staffId,
      }

      console.log(`[OrderService] Sending payload for cancel:`, payload)

      const response = await ordersApi.put(`/Order/CancelOrder/${orderId}`, payload, {
        timeout: 8000,
        validateStatus: (status) => status >= 200 && status < 300,
      })

      console.log(`[OrderService] Cancel response:`, response.data)

      if (response.status === 200 || response.status === 204) {
        console.log(`[OrderService] Order ${orderId} cancelled successfully`)
        return
      }

      if (response.data?.success === false) {
        throw new Error(response.data.message || "Failed to cancel order")
      }

      console.log(`[OrderService] Order ${orderId} cancelled successfully (no explicit success flag)`)
    } catch (error) {
      console.error(`[OrderService] Error cancelling order ${orderId}:`, error)
      throw this.handleError(error, `Failed to cancel order ${orderId}`)
    }
  }

  async delayOrder(orderId: number, delayedReason: string, staffId?: number | null): Promise<Order> {
    try {
      console.log(`[OrderService] Delaying order ${orderId} with reason: ${delayedReason}`)

      if (!orderId || isNaN(orderId)) {
        throw new Error("Invalid order ID")
      }

      if (!delayedReason) {
        throw new Error("Delayed reason is required")
      }

      const payload = {
        delayedReason,
        staffId: staffId === undefined ? null : staffId,
      }

      const response = await ordersApi.put(`/Order/DelayOrder/${orderId}`, payload, {
        timeout: 8000,
      })

      if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          return this.normalizeOrder(response.data.data)
        }
        throw new Error(response.data.message || "Failed to delay order")
      }

      if (response.data) {
        return this.normalizeOrder(response.data)
      }

      throw new Error("No valid order data received")
    } catch (error) {
      console.error(`[OrderService] Error delaying order ${orderId}:`, error)
      throw this.handleError(error, `Failed to delay order ${orderId}`)
    }
  }

  async getTableOrderByOrderId(orderId: number): Promise<Order> {
    try {
      if (!orderId || isNaN(orderId) || orderId <= 0) {
        throw new Error("Invalid order ID")
      }

      console.log(`[OrderService] Fetching table order by order ID: ${orderId}`)
      const response = await ordersApi.get(`/TableOrder/${orderId}`)

      console.log("[OrderService] Raw table order response:", response.data)

      let orderData: any = null

      if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          orderData = response.data.data
        } else {
          throw new Error(response.data.message || `Table order with ID ${orderId} not found or API request failed.`)
        }
      } else if (response.data) {
        orderData = response.data
      } else {
        throw new Error("No valid table order data received")
      }

      return this.normalizeOrder(orderData)
    } catch (error) {
      console.error(`[OrderService] Error fetching table order ${orderId}:`, error)
      throw this.handleError(error, `Failed to fetch table order ${orderId}`)
    }
  }

  async getOrdersByTableNumber(tableNumber: string | number): Promise<Order[]> {
    try {
      if (!tableNumber) {
        throw new Error("Invalid table number")
      }

      console.log(`[OrderService] Fetching orders for table number: ${tableNumber}`)
      const response = await ordersApi.get(`/Order/GetOrdersByTableNumber/${tableNumber}`)

      console.log("[OrderService] Raw response for table orders:", response.data)

      let ordersData: any[] = []

      if (Array.isArray(response.data)) {
        ordersData = response.data
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        ordersData = response.data.data
      } else if (response.data?.success !== undefined) {
        if (response.data.success && response.data.data) {
          ordersData = Array.isArray(response.data.data) ? response.data.data : [response.data.data]
        } else {
          throw new Error(response.data.message || "API request failed: No valid data received.")
        }
      } else if (response.data) {
        ordersData = [response.data]
      } else {
        throw new Error("No valid order data received")
      }

      return ordersData.map(this.normalizeOrder)
    } catch (error) {
      console.error(`[OrderService] Error fetching orders for table ${tableNumber}:`, error)
      throw this.handleError(error, `Failed to fetch orders for table ${tableNumber}`)
    }
  }

  async getLatestOrderByTableId(tableId: number): Promise<Order> {
    try {
      if (!tableId) {
        throw new Error("Invalid table ID")
      }

      console.log(`[OrderService] Fetching latest order for tableId: ${tableId}`)

      const allOrders = await this.fetchAllOrders({ pageSize: 100 })

      const tableOrders = allOrders.filter((order) => {
        return order.tableId === tableId
      })

      if (tableOrders.length === 0) {
        throw new Error(`No orders found for table ID: ${tableId}`)
      }

      tableOrders.sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime()
        const dateB = new Date(b.createdAt).getTime()
        return dateB - dateA
      })

      const latestOrder = tableOrders[0]
      console.log(`[OrderService] Found latest order for tableId ${tableId}:`, latestOrder.orderId)

      const fullOrder = await this.getTableOrderByOrderId(latestOrder.orderId)
      return fullOrder
    } catch (error) {
      console.error(`[OrderService] Error fetching latest order for table ${tableId}:`, error)
      throw this.handleError(error, `Failed to fetch latest order for table ${tableId}`)
    }
  }

  async getLatestOrderByTableName(tableName: string): Promise<Order> {
    try {
      if (!tableName) {
        throw new Error("Invalid table name")
      }

      console.log(`[OrderService] Fetching latest order for table: ${tableName}`)

      const allOrders = await this.fetchAllOrders({ pageSize: 100 })

      const tableOrders = allOrders.filter((order) => {
        const orderTableNum = order.tableNumber?.toString().trim()
        const searchTableNum = tableName?.toString().trim()
        return orderTableNum === searchTableNum
      })

      if (tableOrders.length === 0) {
        throw new Error(`No orders found for table: ${tableName}`)
      }

      tableOrders.sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime()
        const dateB = new Date(b.createdAt).getTime()
        return dateB - dateA
      })

      const latestOrder = tableOrders[0]
      console.log(`[OrderService] Found latest order for table ${tableName}:`, latestOrder)

      const fullOrder = await this.getTableOrderByOrderId(latestOrder.orderId)
      return fullOrder
    } catch (error) {
      console.error(`[OrderService] Error fetching latest order for table ${tableName}:`, error)
      throw this.handleError(error, `Failed to fetch latest order for table ${tableName}`)
    }
  }
}

export const orderService = new OrderService()
