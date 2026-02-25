// src/services/purchaseOrderService.ts
import { inventoryApi } from "../api/api"

// Types
export interface PurchaseOrderItem {
  poiid: number
  poid: number
  ingredientId: number
  ingredientName: string
  quantityOrdered: number
  quantityReceived: number
  unitPrice: number
  batchNumber: string
  expiryDate: string | null // Changed to string | null
  receivedAt: string | null
  status: string
  notes: string
  companyId: number
  isActive: boolean
}

export interface PurchaseOrder {
  poid: number
  supplierId: number
  supplierName: string
  orderDate: string
  expectedDate: string // Added back
  totalAmount: number
  status: string
  createdAt: string
  updatedAt: string
  companyId: number
  isActive: boolean
  items: {
    $values: PurchaseOrderItem[]
  }
}

export interface CreatePurchaseOrderDto {
  poid?: number
  supplierId: number
  supplierName: string
  status: string // Changed to required
  orderDate: string
  expectedDate: string // Added back
  totalAmount: number
  createdAt?: string
  updatedAt?: string
  isActive?: boolean
  companyId: number
  items: PurchaseOrderItem[]
}

export interface UpdatePurchaseOrderDto {
  poid: number
  supplierId?: number
  supplierName?: string
  status?: string
  orderDate?: string
  expectedDate?: string // Added back
  totalAmount?: number
  updatedAt?: string
  isActive?: boolean
  companyId?: number
  items?: PurchaseOrderItem[]
}

export interface PurchaseOrderSearchParams {
  search?: string
  status?: string
  supplierId?: number
  startDate?: string
  endDate?: string
  companyId?: number
  isActive?: boolean
}

export interface PurchaseOrderMetrics {
  totalOrders: number
  openOrders: number
  completedOrders: number
  cancelledOrders: number
  totalAmount: number
  avgOrderValue: number
  topSuppliers: Array<{
    supplierName: string
    orderCount: number
    totalAmount: number
  }>
  pendingItems: number
  receivedItems: number
}

class PurchaseOrderService {
  private baseEndpoint = "purchase-orders"
  private itemsEndpoint = "purchase-order-items"

  // GET: Get all purchase orders
  async getPurchaseOrders(params?: PurchaseOrderSearchParams): Promise<PurchaseOrder[]> {
    try {
      const response = await inventoryApi.get(this.baseEndpoint)
      const data = response.data

      // Extract purchase orders from the response structure
      let purchaseOrders: PurchaseOrder[] = []
      if (data && data.$values) {
        purchaseOrders = data.$values
      } else if (Array.isArray(data)) {
        purchaseOrders = data
      }

      // Apply filters if provided
      if (params) {
        if (params.search) {
          const searchTerm = params.search.toLowerCase()
          purchaseOrders = purchaseOrders.filter(
            (order) =>
              order.supplierName.toLowerCase().includes(searchTerm) ||
              order.poid.toString().includes(searchTerm) ||
              order.status.toLowerCase().includes(searchTerm),
          )
        }

        if (params.status) {
          purchaseOrders = purchaseOrders.filter((order) => order.status === params.status)
        }

        if (params.supplierId) {
          purchaseOrders = purchaseOrders.filter((order) => order.supplierId === params.supplierId)
        }

        if (params.startDate) {
          const startDate = new Date(params.startDate)
          purchaseOrders = purchaseOrders.filter((order) => new Date(order.orderDate) >= startDate)
        }

        if (params.endDate) {
          const endDate = new Date(params.endDate)
          purchaseOrders = purchaseOrders.filter((order) => new Date(order.orderDate) <= endDate)
        }

        if (params.companyId) {
          purchaseOrders = purchaseOrders.filter((order) => order.companyId === params.companyId)
        }

        if (params.isActive !== undefined) {
          purchaseOrders = purchaseOrders.filter((order) => order.isActive === params.isActive)
        }
      }

      return purchaseOrders
    } catch (error) {
      console.error("Error fetching purchase orders:", error)
      throw error
    }
  }

  // GET: Get purchase order by ID
  async getPurchaseOrderById(id: number): Promise<PurchaseOrder> {
    try {
      const response = await inventoryApi.get(`${this.baseEndpoint}/${id}`)
      return response.data
    } catch (error) {
      console.error(`Error fetching purchase order ${id}:`, error)
      throw error
    }
  }

  // GET: Get all purchase order items
  async getPurchaseOrderItems(): Promise<PurchaseOrderItem[]> {
    try {
      const response = await inventoryApi.get(this.itemsEndpoint)
      const data = response.data

      if (data && data.$values) {
        return data.$values
      } else if (Array.isArray(data)) {
        return data
      }
      return []
    } catch (error) {
      console.error("Error fetching purchase order items:", error)
      throw error
    }
  }

  // GET: Get purchase order items by order ID
  async getItemsByOrderId(orderId: number): Promise<PurchaseOrderItem[]> {
    try {
      const allItems = await this.getPurchaseOrderItems()
      return allItems.filter((item) => item.poid === orderId)
    } catch (error) {
      console.error(`Error fetching items for order ${orderId}:`, error)
      throw error
    }
  }

  // GET: Get purchase order metrics
  async getPurchaseOrderMetrics(params?: {
    startDate?: string
    endDate?: string
    companyId?: number
  }): Promise<PurchaseOrderMetrics> {
    try {
      const orders = await this.getPurchaseOrders(params)
      return this.calculatePurchaseOrderMetrics(orders)
    } catch (error) {
      console.error("Error fetching purchase order metrics:", error)
      throw error
    }
  }

  // POST: Create new purchase order - FIXED VERSION
  async createPurchaseOrder(data: CreatePurchaseOrderDto): Promise<PurchaseOrder> {
    try {
      // Prepare the data for API
      const orderData = {
        poid: 0,
        supplierId: data.supplierId,
        supplierName: data.supplierName,
        status: data.status || "OPEN",
        orderDate: data.orderDate,
        expectedDate: data.expectedDate || data.orderDate, // Use orderDate if expectedDate not provided
        totalAmount: data.totalAmount || 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isActive: data.isActive !== undefined ? data.isActive : true,
        companyId: data.companyId,
        items: data.items.map((item) => ({
          poiid: 0,
          poid: 0,
          ingredientId: item.ingredientId,
          ingredientName: item.ingredientName,
          quantityOrdered: item.quantityOrdered,
          quantityReceived: 0,
          unitPrice: item.unitPrice,
          batchNumber: item.batchNumber || `BATCH-${Date.now().toString().slice(-6)}`,
          expiryDate: item.expiryDate || null, // Can be null
          receivedAt: null,
          status: "OPEN",
          notes: item.notes || "",
          companyId: data.companyId,
          isActive: true,
        })),
      }

      console.log("Creating purchase order with data:", JSON.stringify(orderData, null, 2))

      const response = await inventoryApi.post(this.baseEndpoint, orderData)
      return response.data
    } catch (error: any) {
      console.error("Error creating purchase order:", error)
      if (error.response) {
        console.error("Response data:", error.response.data)
        console.error("Response status:", error.response.status)
      }
      throw error
    }
  }

  // PUT: Update purchase order
  async updatePurchaseOrder(id: number, data: UpdatePurchaseOrderDto): Promise<PurchaseOrder> {
    try {
      const updateData = {
        ...data,
        updatedAt: new Date().toISOString(),
      }

      const response = await inventoryApi.put(`${this.baseEndpoint}/${id}`, updateData)
      return response.data
    } catch (error) {
      console.error(`Error updating purchase order ${id}:`, error)
      throw error
    }
  }

  // DELETE: Delete purchase order (hard delete)
  async deletePurchaseOrder(id: number): Promise<void> {
    try {
      await inventoryApi.delete(`${this.baseEndpoint}/${id}`)
    } catch (error) {
      console.error(`Error deleting purchase order ${id}:`, error)
      throw error
    }
  }

  // PUT: Toggle purchase order active status
  async togglePurchaseOrderStatus(id: number): Promise<PurchaseOrder> {
    try {
      const response = await inventoryApi.put(`${this.baseEndpoint}/${id}/toggle-activity`)
      return response.data
    } catch (error) {
      console.error(`Error toggling purchase order status ${id}:`, error)
      throw error
    }
  }

  // PATCH: Update purchase order status
  async updateOrderStatus(id: number, status: string): Promise<PurchaseOrder> {
    try {
      const order = await this.getPurchaseOrderById(id)
      const updateData: UpdatePurchaseOrderDto = {
        poid: order.poid,
        status: status,
        updatedAt: new Date().toISOString(),
        items: order.items.$values,
      }

      return await this.updatePurchaseOrder(id, updateData)
    } catch (error) {
      console.error(`Error updating purchase order status ${id}:`, error)
      throw error
    }
  }

  // POST: Receive items (update quantity received)
  async receiveItems(
    orderId: number,
    items: Array<{
      poiid: number
      quantityReceived: number
      receivedAt: string
    }>,
  ): Promise<PurchaseOrder> {
    try {
      const order = await this.getPurchaseOrderById(orderId)

      // Update items with received quantities
      const updatedItems = order.items.$values.map((item) => {
        const receivedItem = items.find((i) => i.poiid === item.poiid)
        if (receivedItem) {
          return {
            ...item,
            quantityReceived: receivedItem.quantityReceived,
            receivedAt: receivedItem.receivedAt,
            status: receivedItem.quantityReceived >= item.quantityOrdered ? "RECEIVED" : "PARTIAL",
          }
        }
        return item
      })

      // Check if all items are received
      const allReceived = updatedItems.every((item) => item.quantityReceived >= item.quantityOrdered)
      const newStatus = allReceived ? "RECEIVED" : "PARTIAL"

      const updateData: UpdatePurchaseOrderDto = {
        poid: order.poid,
        status: newStatus,
        items: updatedItems,
        updatedAt: new Date().toISOString(),
      }

      return await this.updatePurchaseOrder(orderId, updateData)
    } catch (error) {
      console.error(`Error receiving items for order ${orderId}:`, error)
      throw error
    }
  }

  // FIXED validation methods
  validatePurchaseOrderData(data: Partial<CreatePurchaseOrderDto>): {
    isValid: boolean
    errors: Record<string, string>
  } {
    const errors: Record<string, string> = {}

    if (!data.supplierId || data.supplierId === 0) {
      errors.supplierId = "Supplier is required"
    }

    if (!data.supplierName?.trim()) {
      errors.supplierName = "Supplier name is required"
    }

    if (!data.orderDate?.trim()) {
      errors.orderDate = "Order date is required"
    }

    if (!data.expectedDate?.trim()) {
      errors.expectedDate = "Expected date is required"
    }

    if (data.totalAmount === undefined || data.totalAmount < 0) {
      errors.totalAmount = "Total amount must be a positive number"
    }

    if (!data.status?.trim()) {
      errors.status = "Status is required"
    }

    if (!data.companyId || data.companyId === 0) {
      errors.companyId = "Company ID is required"
    }

    if (!data.items || data.items.length === 0) {
      errors.items = "At least one item is required"
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    }
  }

  validatePurchaseOrderItemData(data: Partial<PurchaseOrderItem>): {
    isValid: boolean
    errors: Record<string, string>
  } {
    const errors: Record<string, string> = {}

    if (!data.ingredientId || data.ingredientId === 0) {
      errors.ingredientId = "Ingredient ID is required"
    }

    if (!data.ingredientName?.trim()) {
      errors.ingredientName = "Ingredient name is required"
    }

    if (!data.quantityOrdered || data.quantityOrdered <= 0) {
      errors.quantityOrdered = "Quantity must be greater than 0"
    }

    if (data.unitPrice === undefined || data.unitPrice < 0) {
      errors.unitPrice = "Unit price must be a positive number"
    }

    if (!data.batchNumber?.trim()) {
      errors.batchNumber = "Batch number is required"
    }

    // Expiry date is optional, no validation needed

    if (!data.companyId || data.companyId === 0) {
      errors.companyId = "Company ID is required"
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    }
  }

  calculatePurchaseOrderMetrics(orders: PurchaseOrder[]): PurchaseOrderMetrics {
    const totalOrders = orders.length
    const openOrders = orders.filter((o) => o.status === "OPEN").length
    const completedOrders = orders.filter((o) => o.status === "RECEIVED").length
    const cancelledOrders = orders.filter((o) => o.status === "CANCELLED").length
    const totalAmount = orders.reduce((sum, o) => sum + o.totalAmount, 0)
    const avgOrderValue = totalOrders > 0 ? totalAmount / totalOrders : 0

    // Calculate top suppliers
    const supplierMap = new Map<string, { orderCount: number; totalAmount: number }>()

    orders.forEach((order) => {
      const existing = supplierMap.get(order.supplierName) || {
        orderCount: 0,
        totalAmount: 0,
      }
      supplierMap.set(order.supplierName, {
        orderCount: existing.orderCount + 1,
        totalAmount: existing.totalAmount + order.totalAmount,
      })
    })

    const topSuppliers = Array.from(supplierMap.entries())
      .map(([supplierName, data]) => ({
        supplierName,
        orderCount: data.orderCount,
        totalAmount: data.totalAmount,
      }))
      .sort((a, b) => b.orderCount - a.orderCount)
      .slice(0, 5)

    // Calculate pending/received items
    let pendingItems = 0
    let receivedItems = 0

    orders.forEach((order) => {
      order.items.$values.forEach((item) => {
        pendingItems += item.quantityOrdered - item.quantityReceived
        receivedItems += item.quantityReceived
      })
    })

    return {
      totalOrders,
      openOrders,
      completedOrders,
      cancelledOrders,
      totalAmount,
      avgOrderValue,
      topSuppliers,
      pendingItems,
      receivedItems,
    }
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  formatDate(dateString: string | null): string {
    if (!dateString) return "No expiry"
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  getStatusColor(status: string): string {
    switch (status.toUpperCase()) {
      case "OPEN":
        return "bg-blue-100 text-blue-800"
      case "RECEIVED":
        return "bg-green-100 text-green-800"
      case "PARTIAL":
        return "bg-yellow-100 text-yellow-800"
      case "CANCELLED":
        return "bg-red-100 text-red-800"
      case "PROCESSING":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  getStatusIcon(status: string): string {
    switch (status.toUpperCase()) {
      case "OPEN":
        return "📋"
      case "RECEIVED":
        return "✅"
      case "PARTIAL":
        return "🔄"
      case "CANCELLED":
        return "❌"
      case "PROCESSING":
        return "⏳"
      default:
        return "📄"
    }
  }

  calculateOrderTotal(items: PurchaseOrderItem[]): number {
    return items.reduce((total, item) => total + item.quantityOrdered * item.unitPrice, 0)
  }

  generateOrderNumber(): string {
    const timestamp = Date.now().toString().slice(-6)
    return `PO-${timestamp}`
  }

  // Helper to format date for input field
  formatDateForInput(dateString: string | null): string {
    if (!dateString) return ""
    return new Date(dateString).toISOString().split("T")[0]
  }

  // Helper to check if date is valid
  isValidDate(dateString: string | null): boolean {
    if (!dateString) return true // Null is valid
    const date = new Date(dateString)
    return date instanceof Date && !isNaN(date.getTime())
  }
}

// Create and export a singleton instance
const purchaseOrderService = new PurchaseOrderService()
export { purchaseOrderService }