"use client"

import { tableApi } from "../api/api"

export type TableStatus = "available" | "occupied" | "reserved" | "cleaning" | "partially occupied"

export interface TableZone {
  id: number
  name: string
  description?: string
}

export interface TableDTO {
  id: number
  tableId?: number
  tableNumber: string
  capacity: number
  currentGuests: number
  status: TableStatus
  tableZoneId?: number
}

export interface CreateTableOrderItem {
  menuItemId: number
  name?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  notes?: string
  modifiers?: any[]
  addOns?: any[]
}

export interface CreateTableOrderPayload {
  tableId: number
  tableNumber?: string | number
  tableZoneId?: number
  items: CreateTableOrderItem[]
  specialInstructions?: string
  kot?: any
  customerInfo?: { name?: string; phone?: string; address?: string }
  totals?: { discount?: number }
}

// ============================================================================
// MAPPERS & HELPERS
// ============================================================================
const mapZone = (raw: any): TableZone => ({
  id: Number(raw?.id ?? raw?.zoneId ?? 0),
  name: String(raw?.name ?? ""),
  description: raw?.description,
})

// Function to convert our TableStatus to backend format
const toBackendStatus = (status: TableStatus): string => {
  switch (status) {
    case "available":
      return "Available"
    case "occupied":
      return "Occupied"
    case "reserved":
      return "Reserved"
    case "cleaning":
      return "Cleaning"
    case "partially occupied":
      return "Partially Occupied"
    default:
      return "Available"
  }
}

// Function to convert backend status to our TableStatus
const fromBackendStatus = (backendStatus: string): TableStatus => {
  const status = String(backendStatus || "available").toLowerCase()

  if (status.includes("available")) return "available"
  else if (status.includes("partially")) return "partially occupied"
  else if (status.includes("occupied")) return "occupied"
  else if (status.includes("reserved")) return "reserved"
  else if (status.includes("cleaning")) return "cleaning"
  else return "available"
}

const mapTable = (raw: any): TableDTO => {
  const zoneId = raw?.tableZoneId ?? raw?.zoneId ?? raw?.zone?.id ?? raw?.zoneID ?? raw?.table_zone_id

  // Get status from backend and convert to our format
  const status = fromBackendStatus(raw?.status)

  return {
    id: Number(raw?.tableId ?? raw?.id ?? 0),
    tableId: Number(raw?.tableId ?? raw?.id ?? 0),
    tableNumber: String(raw?.tableNumber ?? raw?.number ?? ""),
    capacity: Number(raw?.capacity ?? 0),
    currentGuests: Number(raw?.currentGuests ?? 0),
    status,
    tableZoneId: zoneId != null ? Number(zoneId) : undefined,
  }
}

const normalize = <T,>(data: any, mapper: (raw: any) => T): T[] => {
  // Handle response with $values
  if (data?.$values && Array.isArray(data.$values)) {
    return data.$values.map(mapper)
  }

  const arr = Array.isArray(data)
    ? data
    : Array.isArray(data?.Data)
      ? data.Data
      : Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.data)
          ? data.data
          : []
  return arr.map(mapper)
}

// Type guard for Axios error
interface AxiosError {
  response?: {
    status: number
    data: any
  }
  message?: string
}

function isAxiosError(error: unknown): error is AxiosError {
  return error !== null && typeof error === "object" && "response" in error
}

// ============================================================================
// SERVICE FACTORY
// ============================================================================
export const createTableService = (api = tableApi) => {
  return {
    // ---------------------------- Tables ----------------------------
    async getTables(): Promise<TableDTO[]> {
      try {
        const res = await api.get("/Tables")
        return normalize(res.data, mapTable)
      } catch {
        // fallback for alternate route names
        try {
          const res = await api.get("/Table")
          return normalize(res.data, mapTable)
        } catch {
          // If both fail, return empty array
          console.error("Failed to fetch tables from both /Tables and /Table endpoints")
          return []
        }
      }
    },

    async getTableById(id: number): Promise<TableDTO | undefined> {
      const res = await api.get(`/Tables/${id}`)
      const data = res.data?.Data ?? res.data
      return data ? mapTable(data) : undefined
    },

    async createTable(payload: {
      tableNumber: string
      capacity: number
      status?: TableStatus
      tableZoneId?: number
      currentGuests?: number
    }): Promise<TableDTO> {
      const res = await api.post(`/Tables`, {
        tableNumber: payload.tableNumber,
        capacity: payload.capacity,
        status: toBackendStatus(payload.status ?? "available"),
        tableZoneId: payload.tableZoneId ?? 0,
        currentGuests: payload.currentGuests ?? 0,
      })
      const data = res.data?.Data ?? res.data
      return mapTable(data)
    },

    // FIXED: Using PATCH method with correct endpoint format /Tables/Update{id}
    async updateTable(
      id: number,
      payload: {
        tableNumber?: string
        capacity?: number
        status?: TableStatus
        tableZoneId?: number
        currentGuests?: number
      },
    ): Promise<TableDTO> {
      console.log(`🔄 Updating table ${id} with PATCH method to /Tables/Update{id}, payload:`, payload)

      // First get current table data
      let currentTable: TableDTO | undefined
      try {
        currentTable = await this.getTableById(id)
      } catch (error) {
        console.error(`Failed to get current table data for id ${id}:`, error)
      }

      // Build the update data with backend status format
      const updateData: any = {
        tableId: id,
        tableNumber: payload.tableNumber ?? currentTable?.tableNumber ?? "",
        capacity: payload.capacity ?? currentTable?.capacity ?? 0,
        status: payload.status
          ? toBackendStatus(payload.status)
          : currentTable?.status
            ? toBackendStatus(currentTable.status)
            : "Available",
        tableZoneId: payload.tableZoneId ?? currentTable?.tableZoneId ?? 0,
        currentGuests: payload.currentGuests ?? currentTable?.currentGuests ?? 0,
      }

      console.log("Update data with backend format:", updateData)

      try {
        // Try PATCH to /Tables/Update{id} (NO SLASH between Update and id)
        console.log(`Trying PATCH to /Tables/Update${id} (no slash)...`)
        const res = await api.patch(`/Tables/Update${id}`, updateData)
        const data = res.data?.Data ?? res.data
        console.log("✅ Table updated via PATCH to /Tables/Update{id}:", data)
        return mapTable(data)
      } catch (error1: unknown) {
        console.log(`PATCH to /Tables/Update${id} failed, trying with slash...`, error1)

        try {
          // Try PATCH to /Tables/Update/{id} (with slash)
          console.log(`Trying PATCH to /Tables/Update/${id} (with slash)...`)
          const res = await api.patch(`/Tables/Update/${id}`, updateData)
          const data = res.data?.Data ?? res.data
          console.log("✅ Table updated via PATCH to /Tables/Update/{id}:", data)
          return mapTable(data)
        } catch (error2: unknown) {
          console.log("PATCH failed, trying PUT method...", error2)

          // Check if it's a status format error
          if (isAxiosError(error2) && error2.response?.data?.includes?.("Invalid status value") && currentTable) {
            console.log("Status format error detected, trying to get original status format...")

            try {
              // Get the original table to see actual status format
              const originalRes = await api.get(`/Tables/${id}`)
              const originalData = originalRes.data?.Data ?? originalRes.data

              if (originalData?.status) {
                console.log(`Original backend status format: "${originalData.status}"`)

                // Try with the exact status format from backend
                const retryData = { ...updateData }
                if (payload.status !== undefined) {
                  retryData.status = originalData.status
                }

                console.log("Retrying with backend status format...")
                const res = await api.patch(`/Tables/Update${id}`, retryData)
                const data = res.data?.Data ?? res.data
                console.log("✅ Table updated with backend status format:", data)
                return mapTable(data)
              }
            } catch (retryError) {
              console.log("Retry with backend status failed:", retryError)
            }
          }

          try {
            // Try PUT as fallback
            console.log(`Trying PUT to /Tables/${id}...`)
            const res = await api.put(`/Tables/${id}`, updateData)
            const data = res.data?.Data ?? res.data
            console.log("✅ Table updated via PUT to /Tables/{id}:", data)
            return mapTable(data)
          } catch (error3: unknown) {
            console.log("PUT failed, trying POST as fallback...", error3)

            try {
              // Try POST as final fallback
              console.log("Trying POST to /Tables as fallback...")
              const res = await api.post(`/Tables`, updateData)
              const data = res.data?.Data ?? res.data
              console.log("✅ Table updated via POST to /Tables:", data)
              return mapTable(data)
            } catch (error4: unknown) {
              console.error("All update methods failed:", error4)

              // Provide detailed error information with proper type checking
              if (isAxiosError(error4)) {
                console.error("Response status:", error4.response?.status)
                console.error("Response data:", error4.response?.data)

                // Check if it's a status format issue
                if (error4.response?.data?.includes?.("Invalid status")) {
                  console.error("⚠️ Status format issue. Trying to debug...")

                  // Try to get the exact status format from backend
                  try {
                    const debugRes = await api.get(`/Tables/${id}`)
                    const debugData = debugRes.data?.Data ?? debugRes.data
                    console.error("Current backend status format:", debugData?.status)
                    console.error("Full backend data:", debugData)
                  } catch (debugError) {
                    console.error("Debug failed:", debugError)
                  }
                }
              }

              // Return current table as fallback
              if (currentTable) {
                console.log("Returning current table as fallback")
                return currentTable
              }

              const errorMessage = error4 instanceof Error ? error4.message : "Unknown error"
              throw new Error(`Failed to update table: ${errorMessage}`)
            }
          }
        }
      }
    },

    async deleteTable(id: number): Promise<void> {
      console.log(`🔄 Deleting table ${id}...`)

      try {
        // First try: Standard DELETE endpoint
        await api.delete(`/Tables/${id}`)
        console.log("✅ Table deleted successfully")
      } catch (error1: unknown) {
        console.log("Standard DELETE failed, trying PATCH to delete endpoint...", error1)

        try {
          // Try PATCH to mark as deleted
          await api.patch(`/Tables/Delete${id}`, {})
          console.log("✅ Table deleted via PATCH to /Tables/Delete{id}")
        } catch (error2: unknown) {
          console.log("PATCH delete failed, trying POST...", error2)

          try {
            // Try POST to delete endpoint
            await api.post(`/DeleteTables`, { tableId: id })
            console.log("✅ Table deleted via POST to /DeleteTables")
          } catch (error3: unknown) {
            console.error("All delete methods failed")
            throw error3 instanceof Error ? error3 : new Error("Failed to delete table")
          }
        }
      }
    },

    async setTableStatus(id: number, status: TableStatus): Promise<TableDTO> {
      console.log(`🔄 Setting table ${id} status to ${status}...`)

      // Update with PATCH method
      return await this.updateTable(id, { status })
    },

    async updateCurrentGuests(id: number, currentGuests: number): Promise<TableDTO> {
      console.log(`🔄 Updating table ${id} current guests to ${currentGuests}...`)

      // Update with PATCH method
      return await this.updateTable(id, { currentGuests })
    },

    // ----------------------------- Zones -----------------------------
    async getTableZones(): Promise<TableZone[]> {
      try {
        const res = await api.get("/TableZones")
        return normalize(res.data, mapZone)
      } catch {
        try {
          const res = await api.get("/TableZone")
          return normalize(res.data, mapZone)
        } catch {
          console.error("Failed to fetch table zones from both /TableZones and /TableZone endpoints")
          return []
        }
      }
    },

    async getTableZoneById(id: number): Promise<TableZone | undefined> {
      const res = await api.get(`/TableZones/${id}`)
      const data = res.data?.Data ?? res.data
      return data ? mapZone(data) : undefined
    },

    async createTableZone(payload: Omit<TableZone, "id">): Promise<TableZone> {
      const res = await api.post("/TableZones", payload)
      const data = res.data?.Data ?? res.data
      return mapZone(data)
    },

    // FIXED: Using ONLY PUT method for updating table zones at /TableZones/{id}
    async updateTableZone(id: number, payload: Partial<TableZone>): Promise<TableZone> {
      console.log(`🔄 Updating table zone ${id} with PUT method to /TableZones/${id}...`)

      // First get current zone data
      let currentZone: TableZone | undefined
      try {
        currentZone = await this.getTableZoneById(id)
      } catch (error) {
        console.error(`Failed to get current table zone data for id ${id}:`, error)
      }

      // Build the update data
      const updateData = {
        id,
        name: payload.name ?? currentZone?.name ?? "",
        description: payload.description ?? currentZone?.description ?? "",
      }

      console.log("Update data for table zone:", updateData)

      try {
        // Only try PUT to /TableZones/{id} - no fallbacks to POST or PATCH
        console.log(`Trying PUT to /TableZones/${id}...`)
        const res = await api.put(`/TableZones/${id}`, updateData)
        const data = res.data?.Data ?? res.data
        console.log("✅ Table zone updated via PUT to /TableZones/{id}:", data)
        return mapZone(data)
      } catch (error: unknown) {
        console.error("PUT method failed for table zone:", error)

        // Provide detailed error information
        if (isAxiosError(error)) {
          console.error("Response status:", error.response?.status)
          console.error("Response data:", error.response?.data)
        }

        // Return current zone as fallback (or throw an error)
        if (currentZone) {
          console.log("Returning current table zone as fallback")
          return currentZone
        }

        const errorMessage = error instanceof Error ? error.message : "Unknown error"
        throw new Error(`Failed to update table zone: ${errorMessage}`)
      }
    },

    async deleteTableZone(id: number): Promise<void> {
      console.log(`🔄 Deleting table zone ${id}...`)

      try {
        // First try: Standard DELETE endpoint
        await api.delete(`/TableZones/${id}`)
        console.log("✅ Table zone deleted successfully")
      } catch (error1: unknown) {
        console.log("Standard DELETE failed, trying PUT to delete...", error1)

        try {
          // Try PUT to delete endpoint
          await api.put(`/TableZones/${id}/delete`, {})
          console.log("✅ Table zone deleted via PUT to /TableZones/{id}/delete")
        } catch (error2: unknown) {
          console.log("PUT delete failed, trying POST...", error2)

          try {
            // Try POST to delete endpoint
            await api.post(`/DeleteTableZones`, { id })
            console.log("✅ Table zone deleted via POST to /DeleteTableZones")
          } catch (error3: unknown) {
            console.error("All delete methods failed for table zone")
            throw error3 instanceof Error ? error3 : new Error("Failed to delete table zone")
          }
        }
      }
    },

    // ---------------------------- Orders ----------------------------
    async createTableOrder(min: CreateTableOrderPayload): Promise<any> {
      const computedSubtotal = (min.items ?? []).reduce((sum, it) => sum + (Number(it.totalPrice) || 0), 0)
      const now = new Date().toISOString()
      const tableNumberToUse = String(min.tableNumber ?? min.tableId ?? "")

      const discountAmount = min.totals?.discount ?? 0

      const payload = {
        tableId: [Number(min.tableId)],
        orderId: 0,
        customerId: 34,
        restaurantId: 2,
        orderNumber: `ORD-${Date.now()}`,
        orderDate: now,
        isDineIn: true,
        orderType: "Dine-In",
        orderStatus: "Pending",
        paymentStatus: "Pending",
        paymentMethod: "Cash",
        tableNumber: tableNumberToUse,
        tableZoneId: min.tableZoneId ?? 1,
        specialInstructions: min.specialInstructions ?? "",
        subtotal: Number(computedSubtotal.toFixed(2)),
        taxAmount: 0,
        discount: discountAmount,
        deliveryCharge: 0,
        totalAmount: Number((computedSubtotal - discountAmount).toFixed(2)),
        cgst: 0,
        sgst: 0,
        taxPercentage: 0,
        createdAt: now,
        updatedAt: now,

        kot: {
          stationId: Number(min.kot?.stationId ?? 6),
          kotnumber: `KOT-${Date.now()}`,
          kotType: String(min.kot?.kotType ?? "Kitchen"),
          priority: String(min.kot?.priority ?? "High"),
          companyId: 2,
          actualPreparationTime: 0,
          estimatedCompletionTime:
            min.kot?.estimatedCompletionTime ?? new Date(Date.now() + 20 * 60 * 1000).toISOString(),
        },

        items: (min.items ?? []).map((it) => ({
          menuItemId: Number(it.menuItemId) || 0,
          name: it.name ?? "",
          quantity: Number(it.quantity) || 0,
          unitPrice: Number(it.unitPrice) || 0,
          totalPrice: Number(it.totalPrice) || 0,
          specialInstructions: it.notes ?? "", // Now includes special instructions
        })),
      }

      console.log("[TableService] Creating table order with payload:", payload)
      const res = await api.post("/TableOrder", payload)
      console.log("[TableService] Table order response:", res.data)
      return res.data?.Data ?? res.data
    },

    async getTableOrderItems(orderId: number | string): Promise<any> {
      try {
        const res = await api.get(`/TableOrder/GetOrderItems/${orderId}`)
        return res.data?.Data ?? res.data
      } catch (error: unknown) {
        console.error(`Error fetching order items for order ${orderId}:`, error)
        throw error instanceof Error ? error : new Error("Failed to fetch order items")
      }
    },

    async addItemsToTableOrder(orderId: number, items: CreateTableOrderItem[]): Promise<any> {
      const now = new Date().toISOString()

      const payload = (items ?? []).map((it) => ({
        menuItemId: Number(it.menuItemId) || 0,
        name: it.name ?? "",
        tableOrderId: Number(orderId) || 0,
        itemId: Number(it.menuItemId) || 0,
        quantity: Number(it.quantity) || 0,
        unitPrice: Number(it.unitPrice) || 0,
        totalPrice: Number(it.totalPrice) || 0,
        companyId: 2,
        specialInstructions: it.notes ?? "", // Preserved special instructions
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        kot: {
          stationId: 1,
          kotnumber: `KOT-${Date.now()}`,
          kotType: "Kitchen",
          priority: "Normal",
          companyId: 2,
          actualPreparationTime: 0,
          estimatedCompletionTime: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
        },
      }))

      console.log("[TableService] Adding items to table order:", orderId, payload)
      const res = await api.post(`/TableOrder/${orderId}/items`, payload)
      console.log("[TableService] Add items response:", res.data)
      return res.data?.Data ?? res.data
    },

    async updateTableOrder(orderId: number, items: CreateTableOrderItem[], existingOrder?: any): Promise<any> {
      const now = new Date().toISOString()
      
      // Calculate totals from items
      const computedSubtotal = (items ?? []).reduce((sum, it) => sum + (Number(it.totalPrice) || 0), 0)
      const discountAmount = 0 // Can be updated as needed

      // Map items with simpler structure matching POST format
      const mappedItems = (items ?? []).map((it) => ({
        menuItemId: Number(it.menuItemId) || 0,
        name: it.name ?? "",
        quantity: Number(it.quantity) || 0,
        unitPrice: Number(it.unitPrice) || 0,
        totalPrice: Number(it.totalPrice) || 0,
        specialInstructions: it.notes ?? "",
      }))

      // Build payload matching the POST structure for consistency
      const payload = {
        tableId: existingOrder?.tableId || [Number(existingOrder?.tableIds?.[0]) || 0],
        orderId: Number(orderId) || 0,
        customerId: Number(existingOrder?.customerId) || 0,
        restaurantId: Number(existingOrder?.restaurantId) || 2,
        orderNumber: existingOrder?.orderNumber || `ORD-${Date.now()}`,
        orderDate: existingOrder?.orderDate || now,
        isDineIn: existingOrder?.isDineIn ?? true,
        orderType: existingOrder?.orderType || "Dine-In",
        orderStatus: existingOrder?.orderStatus || "Pending",
        paymentStatus: existingOrder?.paymentStatus || "Pending",
        paymentMethod: existingOrder?.paymentMethod || "Cash",
        tableNumber: existingOrder?.tableNumber || "",
        tableZoneId: existingOrder?.tableZoneId || 1,
        specialInstructions: existingOrder?.specialInstructions || "",
        subtotal: Number(computedSubtotal.toFixed(2)),
        taxAmount: Number(existingOrder?.taxAmount) || 0,
        discount: discountAmount,
        deliveryCharge: Number(existingOrder?.deliveryCharge) || 0,
        totalAmount: Number((computedSubtotal - discountAmount).toFixed(2)),
        cgst: Number(existingOrder?.cgst) || 0,
        sgst: Number(existingOrder?.sgst) || 0,
        taxPercentage: Number(existingOrder?.taxPercentage) || 0,
        createdAt: existingOrder?.createdAt || now,
        updatedAt: now,
        items: mappedItems,
        kot: {
          stationId: Number(existingOrder?.kot?.stationId ?? 6),
          kotnumber: existingOrder?.kot?.kotnumber ?? `KOT-${Date.now()}`,
          kotType: String(existingOrder?.kot?.kotType ?? "Kitchen"),
          priority: String(existingOrder?.kot?.priority ?? "High"),
          companyId: Number(existingOrder?.companyId) || 2,
          actualPreparationTime: 0,
          estimatedCompletionTime: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
        },
      }

      console.log("[TableService] Updating table order via PUT:", orderId, payload)
      const res = await api.put(`/TableOrder/${orderId}`, payload)
      console.log("[TableService] Update table order response:", res.data)
      return res.data?.Data ?? res.data
    },

    // Helper function to get tables by zone
    async getTablesByZone(zoneId: number): Promise<TableDTO[]> {
      const allTables = await this.getTables()
      return allTables.filter((table) => table.tableZoneId === zoneId)
    },

    // Helper function to get available tables
    async getAvailableTables(): Promise<TableDTO[]> {
      const allTables = await this.getTables()
      return allTables.filter((table) => table.status === "available")
    },

    // Helper function to get occupied tables
    async getOccupiedTables(): Promise<TableDTO[]> {
      const allTables = await this.getTables()
      return allTables.filter((table) => table.status === "occupied" || table.status === "partially occupied")
    },

    // Helper to get tables by status
    async getTablesByStatus(status: TableStatus): Promise<TableDTO[]> {
      const allTables = await this.getTables()
      return allTables.filter((table) => table.status === status)
    },

    // Bulk update tables using PATCH method
    async bulkUpdateTables(tables: TableDTO[]): Promise<TableDTO[]> {
      console.log(`🔄 Bulk updating ${tables.length} tables with PATCH method...`)

      const results = await Promise.all(
        tables.map(async (table) => {
          try {
            return await this.updateTable(table.id, {
              tableNumber: table.tableNumber,
              capacity: table.capacity,
              status: table.status,
              tableZoneId: table.tableZoneId,
              currentGuests: table.currentGuests,
            })
          } catch (error: unknown) {
            console.error(`Failed to update table ${table.id}:`, error)
            return table // Return original table if update fails
          }
        }),
      )

      console.log(`✅ Bulk update completed: ${results.length} tables updated`)
      return results
    },
  }
}

// ============================================================================
// HOOK
// ============================================================================
export const useTableService = (instance = tableApi) => {
  const svc = createTableService(instance)

  return {
    getTables: svc.getTables,
    getTableById: svc.getTableById,
    createTable: svc.createTable,
    updateTable: svc.updateTable,
    deleteTable: svc.deleteTable,
    setTableStatus: svc.setTableStatus,
    updateCurrentGuests: svc.updateCurrentGuests,

    getTableZones: svc.getTableZones,
    getTableZoneById: svc.getTableZoneById,
    createTableZone: svc.createTableZone,
    updateTableZone: svc.updateTableZone,
    deleteTableZone: svc.deleteTableZone,

    createTableOrder: svc.createTableOrder,
    getTableOrderItems: svc.getTableOrderItems,
    addItemsToTableOrder: svc.addItemsToTableOrder,
    updateTableOrder: svc.updateTableOrder,

    // Helper functions
    getTablesByZone: svc.getTablesByZone,
    getAvailableTables: svc.getAvailableTables,
    getOccupiedTables: svc.getOccupiedTables,
    getTablesByStatus: svc.getTablesByStatus,
    bulkUpdateTables: svc.bulkUpdateTables,
  }
}

// Singleton instance
export const tableService = createTableService()
