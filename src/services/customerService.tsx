import axios from "axios"
import { customerApi } from "../api/api"

export interface Customer {
  id?: number
  customerId: number
  companyId?: number
  firstName: string
  lastName: string
  email: string
  phone: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  dateOfBirth?: string | Date | null
  customerSegment?: string
  createdAt: string | Date
  loyaltyPoints: number
  lastOrderDate?: string | Date | null
  totalOrders?: number
  totalSpent?: number
  tier?: "Bronze" | "Silver" | "Gold" | "Platinum"
  status?: "active" | "inactive" | "new"
  preferences?: string[]
}

export interface CustomerVisitHistory {
  visitId: number
  customerId: number
  visitDate: string | Date
  visitDuration?: number
  tableNumber?: string
  orderTotal?: number
  items?: string[]
  notes?: string
}

export interface LogVisitDto {
  customerId: number
  visitDate?: string | Date
  visitDuration?: number
  tableNumber?: string
  orderTotal?: number
  items?: string[]
  notes?: string
}

export interface FavoriteDish {
  dishId: number
  dishName: string
  orderCount: number
  lastOrdered?: string | Date
  customerId: number
}

export interface CreateCustomerDto {
  customerId?: number
  companyId?: number
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth?: string | Date | null
  customerSegment?: string
  preferences?: string | string[]
  createdAt?: string | Date
  loyaltyPoints?: number
  lastOrderDate?: string | Date | null
}

export interface UpdateCustomerDto extends Partial<Omit<CreateCustomerDto, "createdAt">> {
  loyaltyPoints?: number
  createdAt?: string | Date
  lastOrderDate?: string | Date | null
}

export interface Reservation {
  reservationId: number
  customerId: number
  customerName: string
  customerPhone: string
  customerEmail?: string
  reservationDate: string | Date
  reservationTime: string
  reservationFrom?: string | Date
  reservationTo?: string | Date
  partySize: number
  tableId?: number
  tableNumber?: string
  status: "Pending" | "Confirmed" | "Seated" | "Completed" | "Cancelled"
  specialRequests?: string
  createdAt?: string | Date
}

export interface CreateReservationDto {
  customerId: number
  reservationDate: string | Date
  reservationTime: string
  reservationFrom?: string | Date
  reservationTo?: string | Date
  tableId?: number
  specialRequests?: string
}

export interface UpdateReservationDto extends Partial<CreateReservationDto> {
  status?: "Pending" | "Confirmed" | "Seated" | "Completed" | "Cancelled"
}

export interface Feedback {
  feedbackId: number
  customerId: number
  customerName: string
  rating: number
  comment?: string
  comments?: string
  sentiment?: "Positive" | "Neutral" | "Negative"
  category?: string
  createdAt: string | Date
  status?: "New" | "Reviewed" | "Resolved"
}

export interface CreateFeedbackDto {
  customerId: number
  rating: number
  comment: string
  category?: string
}

export interface CustomerLifetimeValue {
  companyId: number
  customerId: number
  customerName: string
  lifetimeValue: number
  totalOrders: number
}

export interface CustomerRetention {
  companyId: number
  customerId: number
  customerName: string
  orderCount: number
  customerStatus: "Retained" | "Forgot"
}

export interface LoyaltyTransaction {
  loyaltyTransactionId: number
  customerId: number
  companyId: number
  orderId: number
  points: number
  transactionType: "Earned" | "Redeemed"
  createdAt: string | Date
  customerName?: string
}

export interface LoyaltyEarningRule {
  loyaltyEarningRuleId: number
  companyId: number
  customerSegment: string
  pointsMultiplier: number
  amountPerPoint: number
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface CreateLoyaltyEarningRuleDto {
  customerSegment: string
  pointsMultiplier: number
  amountPerPoint: number
}

export interface UpdateLoyaltyEarningRuleDto {
  pointsMultiplier?: number
  amountPerPoint?: number
}

// START_UPDATES
export interface EventData {
  eventId: number
  campaignId: number
  eventName: string
  eventDate: string
  startTime: string
  endTime: string
  maxCapacity: number
  requiresBooking: boolean
}

export interface TargetSegment {
  id: number
  campaignId: number
  segments: string
}

export interface CampaignCustomer {
  id: number
  campaignId: number
  customerId: number
  sentAt: string | Date
  viewedAt?: string | Date | null
  clickedAt?: string | Date | null
}

export interface Campaign {
  campaignId: number
  companyId?: number
  campaignName: string
  campaignType: "Email" | "SMS" | "Push" | "Event" | "Promotion"
  description?: string
  startDateTime: string | Date
  endDateTime: string | Date
  status: "Draft" | "Scheduled" | "Active" | "Completed" | "Paused"
  createdBy?: number
  isActive: boolean
  events?: EventData[]
  targetSegments?: TargetSegment[]
  campaignCustomers?: CampaignCustomer[]
  createdAt?: string | Date
  updatedAt?: string | Date
}

interface CreateCampaignDto {
  companyId: number
  campaignName: string
  campaignType: string
  description: string
  startDateTime: string
  endDateTime: string
  status: string
  isActive: boolean
  createdBy?: number
  events?: Array<{
    eventId?: number
    campaignId?: number
    eventName: string
    eventDate: string
    startTime: string
    endTime: string
    maxCapacity: number
    requiresBooking: boolean
  }>
  targetSegments?: Array<{
    id?: number
    campaignId?: number
    segments: string
  }>
  campaignCustomers?: Array<{
    id?: number
    campaignId?: number
    customerId: number
    sentAt: string | Date
    viewedAt?: string | Date | null
    clickedAt?: string | Date | null
  }>
}

export interface UpdateCampaignDto {
  campaignName?: string
  campaignType?: "Email" | "SMS" | "Push" | "Event" | "Promotion"
  description?: string
  startDateTime?: string | Date
  endDateTime?: string | Date
  status?: "Draft" | "Scheduled" | "Active" | "Completed" | "Paused"
  isActive?: boolean
}
// END_UPDATES

export const CustomerService = () => {
  const hasValidToken = (): boolean => {
    const token = localStorage.getItem("authToken")
    if (!token) return false

    try {
      const tokenParts = token.split(".")
      if (tokenParts.length !== 3) return false

      const payload = JSON.parse(atob(tokenParts[1]))
      const currentTime = Math.floor(Date.now() / 1000)

      return payload.exp > currentTime
    } catch {
      return false
    }
  }

  const ensureValidToken = async (): Promise<void> => {
    if (!hasValidToken()) {
      throw new Error("Authentication token is missing or expired. Please log in again.")
    }
  }

  const getAllCustomers = async (): Promise<Customer[]> => {
    try {
      console.log("🔍 Fetching all customers...")
      await ensureValidToken()

      const response = await customerApi.get("/Customer", {
        timeout: 10000,
      })

      console.log("✅ Customers response:", response.data)

      const customers = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.customers || response.data.data || []

      console.log("[v0] Extracted customers array:", customers, "Length:", customers.length)

      return customers.map((customer: any) => ({
        customerId: customer.customerId || customer.id,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment,
        createdAt: customer.createdAt || new Date(),
        loyaltyPoints: customer.loyaltyPoints || 0,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: customer.tier || "Bronze",
        status: customer.status || "new",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : Array.isArray(customer.preferences)
              ? customer.preferences
              : [],
      }))
    } catch (error: any) {
      console.error("❌ Error fetching customers:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          const token = localStorage.getItem("authToken")
          if (token) {
            try {
              const tokenParts = token.split(".")
              if (tokenParts.length === 3) {
                const payload = JSON.parse(atob(tokenParts[1]))
                const currentTime = Math.floor(Date.now() / 1000)

                if (payload.exp && payload.exp < currentTime) {
                  throw new Error("Your session has expired. Please log in again.")
                }
              }
            } catch (decodeError) {
              throw new Error("Authentication token is invalid. Please log in again.")
            }
          }
          throw new Error("Authentication failed. Please check your credentials and try again.")
        }

        if (error.response?.status === 403) {
          throw new Error("Access forbidden. You don't have permission to access customer data.")
        }

        if (error.response?.status === 500) {
          throw new Error("Server error occurred. Please try again later or contact support.")
        }

        if (error.code === "ECONNABORTED") {
          throw new Error("Request timeout. Please check your connection and try again.")
        }

        if (error.code === "ERR_NETWORK") {
          throw new Error("Network error. Please check if the customer service is running and try again.")
        }

        const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch customers: ${error.message}`)
    }
  }

  const getCustomerById = async (id: number): Promise<Customer> => {
    try {
      console.log(`🔍 Fetching customer with ID: ${id}`)
      await ensureValidToken()

      const response = await customerApi.get(`/Customer/${id}`, {
        timeout: 8000,
      })

      const customer = response.data
      const customerId = customer.customerId || customer.id
      return {
        id: customerId,
        customerId: customerId,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment,
        createdAt: customer.createdAt || new Date(),
        loyaltyPoints: customer.loyaltyPoints || 0,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: customer.tier || "Bronze",
        status: customer.status || "new",
        preferences: customer.preferences,
      } as Customer
    } catch (error: any) {
      console.error(`❌ Error fetching customer ${id}:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Customer not found")
        }

        const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch customer: ${error.message}`)
    }
  }

  const createCustomer = async (customerData: CreateCustomerDto): Promise<Customer> => {
    try {
      console.log("[v0] ➕ Creating customer:", customerData)
      await ensureValidToken()

      const payload = {
        companyId: customerData.companyId || 0,
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        email: customerData.email,
        phone: customerData.phone,
        dateOfBirth: customerData.dateOfBirth || new Date().toISOString().split("T")[0],
        customerSegment: customerData.customerSegment || "Regular",
        preferences: Array.isArray(customerData.preferences)
          ? customerData.preferences.join(", ")
          : customerData.preferences || "",
      }

      console.log("[v0] Customer creation payload:", payload)

      const response = await customerApi.post("/Customer", payload, {
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
        },
      })

      console.log("[v0] Create customer response:", response.data)

      const customer = response.data
      const customerId = customer.customerId || customer.id
      return {
        id: customerId,
        customerId: customerId,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address || "",
        city: customer.city || "",
        state: customer.state || "",
        zipCode: customer.zipCode || "",
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment || "Regular",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : customer.preferences || [],
        loyaltyPoints: customer.loyaltyPoints || 0,
        createdAt: customer.createdAt,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: "Bronze",
        status: "new",
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error creating customer:", error)

      if (axios.isAxiosError(error)) {
        console.error("[v0] Error details:", {
          status: error.response?.status,
          data: error.response?.data,
          headers: error.response?.headers,
        })

        if (error.response?.status === 400) {
          const errorData = error.response.data
          let errorMessage = "Validation failed"

          if (errorData.errors) {
            const validationErrors: string[] = []
            Object.entries(errorData.errors).forEach(([field, errors]: [string, any]) => {
              if (Array.isArray(errors)) {
                validationErrors.push(`${field}: ${errors.join(", ")}`)
              } else if (typeof errors === "string") {
                validationErrors.push(`${field}: ${errors}`)
              }
            })

            if (validationErrors.length > 0) {
              errorMessage = validationErrors.join("\n")
            } else if (errorData.message) {
              errorMessage = errorData.message
            }
          } else if (errorData.message) {
            errorMessage = errorData.message
          }

          throw new Error(errorMessage)
        }

        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 409) {
          throw new Error("Customer with this email already exists.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to create customer: ${error.message}`)
    }
  }

  const updateCustomer = async (id: number, customerData: UpdateCustomerDto): Promise<Customer> => {
    try {
      console.log("[v0] ✏️ Updating customer ${id}:", customerData)
      await ensureValidToken()

      // First, get the existing customer data
      const existingCustomer = await getCustomerById(id)
      console.log("[v0] Existing customer data:", existingCustomer)

      // Create payload with ONLY the fields shown in the working example
      const payload: any = {
        customerId: id,
        companyId: customerData.companyId !== undefined ? customerData.companyId : existingCustomer.companyId || 0,
        firstName: customerData.firstName !== undefined ? customerData.firstName : existingCustomer.firstName,
        lastName: customerData.lastName !== undefined ? customerData.lastName : existingCustomer.lastName,
        email: customerData.email !== undefined ? customerData.email : existingCustomer.email,
        phone: customerData.phone !== undefined ? customerData.phone : existingCustomer.phone,
        dateOfBirth:
          customerData.dateOfBirth !== undefined
            ? customerData.dateOfBirth
              ? new Date(customerData.dateOfBirth).toISOString().split("T")[0]
              : null
            : existingCustomer.dateOfBirth
              ? new Date(existingCustomer.dateOfBirth).toISOString().split("T")[0]
              : null,
        customerSegment:
          customerData.customerSegment !== undefined ? customerData.customerSegment : existingCustomer.customerSegment,
        preferences:
          customerData.preferences !== undefined
            ? Array.isArray(customerData.preferences)
              ? customerData.preferences.join(", ")
              : customerData.preferences
            : Array.isArray(existingCustomer.preferences)
              ? existingCustomer.preferences.join(", ")
              : existingCustomer.preferences || "",
      }

      // Add loyaltyPoints if provided or use existing
      if (customerData.loyaltyPoints !== undefined) {
        payload.loyaltyPoints = customerData.loyaltyPoints
      } else {
        payload.loyaltyPoints = existingCustomer.loyaltyPoints || 0
      }

      // Add lastOrderDate if provided or use existing
      if (customerData.lastOrderDate !== undefined) {
        if (customerData.lastOrderDate instanceof Date) {
          payload.lastOrderDate = customerData.lastOrderDate.toISOString()
        } else if (customerData.lastOrderDate) {
          payload.lastOrderDate = new Date(customerData.lastOrderDate).toISOString()
        } else {
          payload.lastOrderDate = null
        }
      } else {
        payload.lastOrderDate = existingCustomer.lastOrderDate
          ? new Date(existingCustomer.lastOrderDate).toISOString()
          : null
      }

      // Add createdAt (required by backend)
      if (customerData.createdAt !== undefined) {
        if (customerData.createdAt instanceof Date) {
          payload.createdAt = customerData.createdAt.toISOString()
        } else if (typeof customerData.createdAt === "string") {
          payload.createdAt = customerData.createdAt
        }
      } else {
        payload.createdAt =
          existingCustomer.createdAt instanceof Date
            ? existingCustomer.createdAt.toISOString()
            : existingCustomer.createdAt
      }

      console.log("[v0] Update customer payload:", JSON.stringify(payload, null, 2))

      const response = await customerApi.put(`/Customer/${id}`, payload, {
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
        },
      })

      console.log("[v0] Update customer response:", response.data)

      const customer = response.data
      const customerId = customer.customerId || customer.id
      return {
        id: customerId,
        customerId: customerId,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address || existingCustomer.address,
        city: customer.city || existingCustomer.city,
        state: customer.state || existingCustomer.state,
        zipCode: customer.zipCode || existingCustomer.zipCode,
        dateOfBirth: customer.dateOfBirth || existingCustomer.dateOfBirth,
        customerSegment: customer.customerSegment || existingCustomer.customerSegment,
        createdAt: customer.createdAt || existingCustomer.createdAt,
        loyaltyPoints: customer.loyaltyPoints || existingCustomer.loyaltyPoints,
        lastOrderDate: customer.lastOrderDate || existingCustomer.lastOrderDate,
        totalOrders: customer.totalOrders || existingCustomer.totalOrders || 0,
        totalSpent: customer.totalSpent || existingCustomer.totalSpent || 0,
        tier: customer.tier || existingCustomer.tier || "Bronze",
        status: customer.status || existingCustomer.status || "new",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : Array.isArray(customer.preferences)
              ? customer.preferences
              : existingCustomer.preferences || [],
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error updating customer ${id}:`, error)

      if (axios.isAxiosError(error)) {
        console.error("[v0] Error details:", {
          status: error.response?.status,
          data: error.response?.data,
          headers: error.response?.headers,
        })

        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Customer not found")
        }

        if (error.response?.status === 400) {
          const errorData = error.response.data
          console.error("[v0] 400 Error Response Data:", errorData)

          let errorMessage = "Invalid customer data"

          if (errorData.errors) {
            const validationErrors: string[] = []
            Object.entries(errorData.errors).forEach(([field, errors]: [string, any]) => {
              if (Array.isArray(errors)) {
                validationErrors.push(`${field}: ${errors.join(", ")}`)
              } else if (typeof errors === "string") {
                validationErrors.push(`${field}: ${errors}`)
              }
            })

            if (validationErrors.length > 0) {
              errorMessage = validationErrors.join("\n")
            } else if (errorData.message) {
              errorMessage = errorData.message
            }
          } else if (errorData.message) {
            errorMessage = errorData.message
          }

          throw new Error(errorMessage)
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to update customer: ${error.message}`)
    }
  }

  const deleteCustomer = async (id: number): Promise<void> => {
    try {
      console.log(`[v0] 🗑️ Deleting customer with ID: ${id}`)
      await ensureValidToken()

      await customerApi.delete(`/Customer/${id}`, {
        timeout: 8000,
      })

      console.log(`[v0] ✅ Customer ${id} deleted successfully`)
    } catch (error: any) {
      console.error(`[v0] ❌ Error deleting customer ${id}:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Customer not found")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to delete customer: ${error.message}`)
    }
  }

  const getCustomerVisitHistory = async (customerId: number): Promise<CustomerVisitHistory[]> => {
    try {
      console.log(`[v0] 🔍 Fetching visit history for customer ${customerId}`)
      await ensureValidToken()

      const response = await customerApi.get(`/CustomerVisitHistory/GetVisitHistory/${customerId}`, {
        timeout: 10000,
      })

      console.log("[v0] Visit history response:", response.data)

      const visits = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.visits || response.data.data || []

      return visits.map((visit: any) => ({
        visitId: visit.visitId || visit.id,
        customerId: visit.customerId,
        visitDate: visit.visitDate || visit.date,
        visitDuration: visit.visitDuration || visit.duration,
        tableNumber: visit.tableNumber,
        orderTotal: visit.orderTotal || visit.total,
        items: visit.items || [],
        notes: visit.notes,
      }))
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching visit history for customer ${customerId}:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("No visit history found for this customer")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch visit history: ${error.message}`)
    }
  }

  const logCustomerVisit = async (visitData: LogVisitDto): Promise<CustomerVisitHistory> => {
    try {
      console.log("[v0] ➕ Logging customer visit:", visitData)
      await ensureValidToken()

      const payload = {
        customerId: visitData.customerId,
        visitDate: visitData.visitDate || new Date().toISOString().split("T")[0],
        visitDuration: visitData.visitDuration || 0,
        tableNumber: visitData.tableNumber || null,
        orderTotal: visitData.orderTotal || 0,
        items: visitData.items || [],
        notes: visitData.notes || null,
      }

      const response = await customerApi.post("/CustomerVisitHistory/LogVisit", payload, {
        timeout: 10000,
      })

      console.log("[v0] Log visit response:", response.data)

      const visit = response.data
      return {
        visitId: visit.visitId || visit.id,
        customerId: visit.customerId,
        visitDate: visit.visitDate || visit.date,
        visitDuration: visit.visitDuration,
        tableNumber: visit.tableNumber,
        orderTotal: visit.orderTotal,
        items: visit.items || [],
        notes: visit.notes,
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error logging visit:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to log visit: ${error.message}`)
    }
  }

  const getAllVisitHistory = async (): Promise<CustomerVisitHistory[]> => {
    try {
      console.log("[v0] 🔍 Fetching all visit history")
      await ensureValidToken()

      const response = await customerApi.get("/CustomerVisitHistory/all", {
        timeout: 10000,
      })

      console.log("[v0] All visit history response:", response.data)

      const visits = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.visits || response.data.data || []

      return visits.map((visit: any) => ({
        visitId: visit.visitId || visit.id,
        customerId: visit.customerId,
        visitDate: visit.visitDate || visit.date,
        visitDuration: visit.visitDuration || visit.duration,
        tableNumber: visit.tableNumber,
        orderTotal: visit.orderTotal,
        items: visit.items || [],
        notes: visit.notes,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching all visit history:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch visit history: ${error.message}`)
    }
  }

  const getCustomerByEmail = async (email: string): Promise<Customer> => {
    try {
      console.log(`[v0] 🔍 Fetching customer with email: ${email}`)
      await ensureValidToken()

      const response = await customerApi.get(`/Customer/email/${encodeURIComponent(email)}`, {
        timeout: 8000,
      })

      const customer = response.data
      const customerId = customer.customerId || customer.id
      return {
        id: customerId,
        customerId: customerId,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment,
        createdAt: customer.createdAt || new Date(),
        loyaltyPoints: customer.loyaltyPoints || 0,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: customer.tier || "Bronze",
        status: customer.status || "new",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : Array.isArray(customer.preferences)
              ? customer.preferences
              : [],
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching customer by email:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Customer not found")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch customer: ${error.message}`)
    }
  }

  const getCustomerByPhone = async (phone: string): Promise<Customer> => {
    try {
      console.log(`[v0] 🔍 Fetching customer with phone: ${phone}`)
      await ensureValidToken()

      const response = await customerApi.get(`/Customer/by-phone/${encodeURIComponent(phone)}`, {
        timeout: 8000,
      })

      const customer = response.data
      const customerId = customer.customerId || customer.id
      return {
        id: customerId,
        customerId: customerId,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment,
        createdAt: customer.createdAt || new Date(),
        loyaltyPoints: customer.loyaltyPoints || 0,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: customer.tier || "Bronze",
        status: customer.status || "new",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : Array.isArray(customer.preferences)
              ? customer.preferences
              : [],
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching customer by phone:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Customer not found")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch customer: ${error.message}`)
    }
  }

  const sendOffersToAllWhatsApp = async (): Promise<{ success: boolean; message: string }> => {
    try {
      console.log("[v0] 📱 Sending offers to all customers via WhatsApp")
      await ensureValidToken()

      const response = await customerApi.post(
        "/Customer/send-offers-to-all-whatsapp",
        {},
        {
          timeout: 30000,
        },
      )

      console.log("[v0] WhatsApp offers response:", response.data)

      return {
        success: true,
        message: response.data?.message || "Offers sent successfully",
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error sending WhatsApp offers:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to send offers: ${error.message}`)
    }
  }

  const sendTestOffer = async (): Promise<{ success: boolean; message: string }> => {
    try {
      console.log("[v0] 🧪 Sending test offer")
      await ensureValidToken()

      const response = await customerApi.post(
        "/Customer/test-offer-one",
        {},
        {
          timeout: 15000,
        },
      )

      console.log("[v0] Test offer response:", response.data)

      return {
        success: true,
        message: response.data?.message || "Test offer sent successfully",
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error sending test offer:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to send test offer: ${error.message}`)
    }
  }

  const sendDiscountPhoneMessage = async (): Promise<{ success: boolean; message: string }> => {
    try {
      console.log("[v0] 📧 Sending discount phone message")
      await ensureValidToken()

      const response = await customerApi.post(
        "/Customer/send-discount-phonemessage",
        {},
        {
          timeout: 15000,
        },
      )

      console.log("[v0] Discount message response:", response.data)

      return {
        success: true,
        message: response.data?.message || "Discount message sent successfully",
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error sending discount message:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to send discount message: ${error.message}`)
    }
  }

  const getCustomerFavoriteDishes = async (): Promise<FavoriteDish[]> => {
    try {
      console.log("[v0] 🔍 Fetching customer favorite dishes")
      await ensureValidToken()

      const response = await customerApi.get("/Customer/customer-favorite-dish", {
        timeout: 10000,
      })

      console.log("[v0] Favorite dishes response:", response.data)

      const dishes = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.dishes || response.data.data || []

      return dishes.map((dish: any) => ({
        dishId: dish.dishId || dish.id,
        dishName: dish.dishName || dish.name,
        orderCount: dish.orderCount || dish.count || 0,
        lastOrdered: dish.lastOrdered || dish.lastOrderDate,
        customerId: dish.customerId,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching favorite dishes:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch favorite dishes: ${error.message}`)
    }
  }

  const getAllReservations = async (): Promise<Reservation[]> => {
    try {
      console.log("[v0] 🔍 Fetching all reservations from /reservations")
      await ensureValidToken()

      const response = await customerApi.get("/reservations", {
        timeout: 10000,
      })

      const reservations = Array.isArray(response.data) ? response.data : response.data.$values || []

      return reservations.map((reservation: any) => ({
        reservationId: reservation.reservationId || reservation.id,
        customerId: reservation.customerId,
        customerName:
          reservation.customerName || `${reservation.firstName || ""} ${reservation.lastName || ""}`.trim() || "Guest",
        customerPhone: reservation.customerPhone || reservation.phone || "",
        customerEmail: reservation.customerEmail || reservation.email,
        reservationDate: reservation.reservationDate,
        reservationTime: reservation.reservationTime,
        reservationFrom: reservation.reservationFrom || reservation.reservationDate,
        reservationTo: reservation.reservationTo || reservation.reservationDate,
        partySize: reservation.partySize || 2,
        tableId: reservation.tableId,
        tableNumber: reservation.tableNumber,
        status: reservation.status || "Pending",
        specialRequests: reservation.specialRequests,
        createdAt: reservation.createdAt,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching reservations:", error)
      throw new Error(`Failed to fetch reservations: ${error.message}`)
    }
  }

  const getReservationById = async (id: number): Promise<Reservation> => {
    try {
      await ensureValidToken()
      const response = await customerApi.get(`/Reservation/${id}`)
      return response.data
    } catch (error: any) {
      throw new Error(`Failed to fetch reservation ${id}: ${error.message}`)
    }
  }

  const createReservation = async (reservationData: CreateReservationDto): Promise<Reservation> => {
    try {
      await ensureValidToken()
      const response = await customerApi.post("/reservations", {
        ...reservationData,
        status: "Pending",
        createdAt: new Date().toISOString(),
      })
      return response.data
    } catch (error: any) {
      throw new Error(`Failed to create reservation: ${error.message}`)
    }
  }

  const assignTableToReservation = async (reservationId: number, tableId: number | string): Promise<void> => {
    try {
      await ensureValidToken()
      await customerApi.put(`/reservations/${reservationId}/assign-table/${tableId}`)
    } catch (error: any) {
      console.error("[v0] ❌ Error assigning table:", error)
      throw new Error(`Failed to assign table to reservation: ${error.message}`)
    }
  }

  const cancelReservation = async (reservationId: number, reason: string): Promise<void> => {
    try {
      await ensureValidToken()
      await customerApi.put(`/reservations/${reservationId}/cancel?reason=${encodeURIComponent(reason)}`)
    } catch (error: any) {
      console.error("[v0] ❌ Error cancelling reservation:", error)
      throw new Error(`Failed to cancel reservation: ${error.message}`)
    }
  }

  const confirmReservation = async (reservationId: number): Promise<void> => {
    try {
      await ensureValidToken()
      await customerApi.put(`/reservations/${reservationId}/confirm`)
      console.log(`[v0] ✅ Reservation ${reservationId} confirmed successfully`)
    } catch (error: any) {
      console.error("[v0] ❌ Error confirming reservation:", error)
      throw new Error(`Failed to confirm reservation: ${error.message}`)
    }
  }

  const completeReservation = async (reservationId: number): Promise<void> => {
    try {
      await ensureValidToken()
      await customerApi.put(`/reservations/${reservationId}/complete`)
      console.log(`[v0] ✅ Reservation ${reservationId} completed successfully`)
    } catch (error: any) {
      console.error("[v0] ❌ Error completing reservation:", error)
      throw new Error(`Failed to complete reservation: ${error.message}`)
    }
  }

  const getAllFeedback = async (): Promise<Feedback[]> => {
    try {
      console.log("[v0] 🔍 Fetching all feedback from /Feedback")
      await ensureValidToken()

      const response = await customerApi.get("/Feedback", {
        timeout: 10000,
      })

      const feedbacks = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.feedback || response.data.data || []

      return feedbacks.map((feedback: any) => ({
        feedbackId: feedback.feedbackId || feedback.id,
        customerId: feedback.customerId,
        customerName: feedback.customerName || "Anonymous",
        rating: feedback.rating,
        comment: feedback.comment || feedback.comments || "No comment provided",
        sentiment:
          feedback.sentiment || (feedback.rating >= 4 ? "Positive" : feedback.rating === 3 ? "Neutral" : "Negative"),
        category: feedback.category,
        createdAt: feedback.createdAt,
        status: feedback.status || "New",
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching feedback:", error)
      throw new Error(`Failed to fetch feedback: ${error.message}`)
    }
  }

  const createFeedback = async (feedbackData: CreateFeedbackDto): Promise<Feedback> => {
    try {
      await ensureValidToken()
      const response = await customerApi.post("/Feedback", {
        ...feedbackData,
        createdAt: new Date().toISOString(),
        status: "New",
      })
      return response.data
    } catch (error: any) {
      throw new Error(`Failed to create feedback: ${error.message}`)
    }
  }

  const getFeedbackById = async (id: number): Promise<Feedback> => {
    try {
      console.log(`[v0] 🔍 Fetching feedback ${id}`)
      await ensureValidToken()

      const response = await customerApi.get(`/Feedback/${id}`, {
        timeout: 8000,
      })

      const feedback = response.data
      return {
        feedbackId: feedback.feedbackId || feedback.id,
        customerId: feedback.customerId,
        customerName: feedback.customerName || "",
        rating: feedback.rating,
        comment: feedback.comment || feedback.comments || "No comment provided",
        sentiment: feedback.sentiment,
        category: feedback.category,
        createdAt: feedback.createdAt,
        status: feedback.status || "New",
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching feedback ${id}:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Feedback not found")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch feedback: ${error.message}`)
    }
  }

  const getCustomerLifetimeValue = async (): Promise<CustomerLifetimeValue[]> => {
    try {
      console.log("🔍 Fetching customer lifetime value data...")
      await ensureValidToken()

      const response = await customerApi.get("/Customer/customer-lifetime-value", {
        timeout: 10000,
      })

      console.log("✅ Customer lifetime value response:", response.data)

      let data = []
      if (Array.isArray(response.data)) {
        data = response.data
      } else if (response.data.$values && Array.isArray(response.data.$values)) {
        data = response.data.$values
      } else if (response.data.data && Array.isArray(response.data.data)) {
        data = response.data.data
      }

      console.log("[v0] Extracted lifetime value data:", data)

      return data
    } catch (error: any) {
      console.error("[v0] Error fetching customer lifetime value:", error)

      if (error.response?.status === 401) {
        removeAuthToken()
        throw new Error("Session expired. Please login again.")
      }

      const serverMessage = error.response?.data?.message || error.message
      throw new Error(`Failed to fetch customer lifetime value: ${serverMessage}`)
    }
  }

  const getCustomerRetention = async (): Promise<CustomerRetention[]> => {
    try {
      console.log("🔍 Fetching customer retention data...")
      await ensureValidToken()

      const response = await customerApi.get("/Customer/customer-retention", {
        timeout: 10000,
      })

      console.log("✅ Customer retention response:", response.data)

      let data = []
      if (Array.isArray(response.data)) {
        data = response.data
      } else if (response.data.$values && Array.isArray(response.data.$values)) {
        data = response.data.$values
      } else if (response.data.data && Array.isArray(response.data.data)) {
        data = response.data.data
      }

      console.log("[v0] Extracted retention data:", data)

      return data
    } catch (error: any) {
      console.error("[v0] Error fetching customer retention:", error)

      if (error.response?.status === 401) {
        removeAuthToken()
        throw new Error("Session expired. Please login again.")
      }

      const serverMessage = error.response?.data?.message || error.message
      throw new Error(`Failed to fetch customer retention: ${serverMessage}`)
    }
  }

  // Add loyalty transaction and earning rule methods
  const getAllLoyaltyTransactions = async (): Promise<LoyaltyTransaction[]> => {
    try {
      console.log("[v0] 🎁 Fetching all loyalty transactions")
      await ensureValidToken()

      const response = await customerApi.get("/loyalty-transactions/all", {
        timeout: 10000,
      })

      console.log("[v0] Loyalty transactions response:", response.data)

      const transactions = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.transactions || response.data.data || []

      return transactions.map((txn: any) => ({
        loyaltyTransactionId: txn.loyaltyTransactionId || txn.id,
        customerId: txn.customerId,
        companyId: txn.companyId,
        orderId: txn.orderId,
        points: txn.points,
        transactionType: txn.transactionType || "Earned",
        createdAt: txn.createdAt,
        customerName: txn.customerName || txn.customer?.name || `Customer #${txn.customerId}`,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching loyalty transactions:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch loyalty transactions: ${error.message}`)
    }
  }

  const getLoyaltyTransactionsByCustomer = async (customerId: number): Promise<LoyaltyTransaction[]> => {
    try {
      console.log(`[v0] 🎁 Fetching loyalty transactions for customer ${customerId}`)
      await ensureValidToken()

      const response = await customerApi.get(`/loyalty-transactions/customer/${customerId}`, {
        timeout: 10000,
      })

      console.log("[v0] Customer loyalty transactions response:", response.data)

      const transactions = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.transactions || response.data.data || []

      return transactions.map((txn: any) => ({
        loyaltyTransactionId: txn.loyaltyTransactionId || txn.id,
        customerId: txn.customerId,
        companyId: txn.companyId,
        orderId: txn.orderId,
        points: txn.points,
        transactionType: txn.transactionType || "Earned",
        createdAt: txn.createdAt,
        customerName: txn.customerName || txn.customer?.name || `Customer #${txn.customerId}`,
      }))
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching customer loyalty transactions:`, error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          return []
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch loyalty transactions: ${error.message}`)
    }
  }

  const getLoyaltyEarningRules = async (companyId?: number): Promise<LoyaltyEarningRule[]> => {
    try {
      console.log(`[v0] 📋 Fetching loyalty earning rules`)
      await ensureValidToken()

      const cId = companyId || localStorage.getItem("companyId") || "1"
      const response = await customerApi.get(`/loyalty/earning-rule/${cId}`, {
        timeout: 10000,
      })

      console.log("[v0] Loyalty earning rules response:", response.data)

      const rules = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.rules || response.data.data || []

      return rules.map((rule: any) => ({
        loyaltyEarningRuleId: rule.loyaltyEarningRuleId || rule.id,
        companyId: rule.companyId,
        customerSegment: rule.customerSegment,
        pointsMultiplier: rule.pointsMultiplier,
        amountPerPoint: rule.amountPerPoint,
        createdAt: rule.createdAt,
        updatedAt: rule.updatedAt,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching loyalty earning rules:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          return []
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch earning rules: ${error.message}`)
    }
  }

  const createLoyaltyEarningRule = async (ruleData: CreateLoyaltyEarningRuleDto): Promise<LoyaltyEarningRule> => {
    try {
      console.log("[v0] ➕ Creating loyalty earning rule:", ruleData)
      await ensureValidToken()

      const payload = {
        customerSegment: ruleData.customerSegment,
        pointsMultiplier: ruleData.pointsMultiplier,
        amountPerPoint: ruleData.amountPerPoint,
      }

      const response = await customerApi.post("/loyalty/earning-rule", payload, {
        timeout: 10000,
      })

      console.log("[v0] Create earning rule response:", response.data)

      const rule = response.data
      return {
        loyaltyEarningRuleId: rule.loyaltyEarningRuleId || rule.id,
        companyId: rule.companyId,
        customerSegment: rule.customerSegment,
        pointsMultiplier: rule.pointsMultiplier,
        amountPerPoint: rule.amountPerPoint,
        createdAt: rule.createdAt,
        updatedAt: rule.updatedAt,
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error creating earning rule:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 400) {
          throw new Error(error.response.data?.message || "Invalid earning rule data")
        }

        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
      }

      throw new Error(`Failed to create earning rule: ${error.message}`)
    }
  }

  const updateLoyaltyEarningRule = async (
    companyId: number,
    customerSegment: string,
    ruleData: UpdateLoyaltyEarningRuleDto,
  ): Promise<LoyaltyEarningRule> => {
    try {
      console.log(`[v0] ✏️ Updating loyalty earning rule for ${customerSegment}:`, ruleData)
      await ensureValidToken()

      const payload = {
        pointsMultiplier: ruleData.pointsMultiplier,
        amountPerPoint: ruleData.amountPerPoint,
      }

      const response = await customerApi.put(`/loyalty/earning-rule/${companyId}/${customerSegment}`, payload, {
        timeout: 10000,
      })

      console.log("[v0] Update earning rule response:", response.data)

      const rule = response.data
      return {
        loyaltyEarningRuleId: rule.loyaltyEarningRuleId || rule.id,
        companyId: rule.companyId,
        customerSegment: rule.customerSegment,
        pointsMultiplier: rule.pointsMultiplier,
        amountPerPoint: rule.amountPerPoint,
        createdAt: rule.createdAt,
        updatedAt: rule.updatedAt,
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error updating earning rule:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 400) {
          throw new Error(error.response.data?.message || "Invalid earning rule data")
        }

        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Earning rule not found")
        }
      }

      throw new Error(`Failed to update earning rule: ${error.message}`)
    }
  }

  const deleteLoyaltyEarningRule = async (ruleId: number): Promise<void> => {
    try {
      console.log(`[v0] 🗑️ Deleting loyalty earning rule: ${ruleId}`)
      await ensureValidToken()

      await customerApi.delete(`/loyalty/earning-rule/${ruleId}`, {
        timeout: 10000,
      })

      console.log("[v0] Earning rule deleted successfully")
    } catch (error: any) {
      console.error("[v0] ❌ Error deleting earning rule:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        if (error.response?.status === 404) {
          throw new Error("Earning rule not found")
        }

        if (error.response?.status === 400) {
          throw new Error(error.response.data?.message || "Cannot delete this earning rule")
        }
      }

      throw new Error(`Failed to delete earning rule: ${error.message}`)
    }
  }

  // Campaign API endpoints
  const getAllCampaigns = async (): Promise<Campaign[]> => {
    try {
      console.log("[v0] 📊 Fetching all campaigns...")
      await ensureValidToken()

      const response = await customerApi.get("/campaigns", {
        timeout: 10000,
      })

      console.log("[v0] Campaigns response:", response.data)

      const campaigns = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.campaigns || response.data.data || []

      return campaigns.map((campaign: any) => ({
        campaignId: campaign.campaignId || campaign.id, // Use campaignId for consistency
        companyId: campaign.companyId,
        campaignName: campaign.campaignName || campaign.name || campaign.title,
        campaignType: campaign.campaignType || campaign.type || "Email",
        description: campaign.description,
        startDateTime: campaign.startDateTime || campaign.sendDate,
        endDateTime: campaign.endDateTime || campaign.sentDate,
        status: campaign.status || "Draft",
        createdBy: campaign.createdBy,
        isActive: campaign.isActive || false, // Default to false if not provided
        events: campaign.events,
        targetSegments: campaign.targetSegments,
        campaignCustomers: campaign.campaignCustomers,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching campaigns:", error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to fetch campaigns: ${error.message}`)
    }
  }

  const getCampaignById = async (id: number): Promise<Campaign> => {
    // Changed id type to number based on API response
    try {
      console.log(`[v0] 📊 Fetching campaign with ID: ${id}`)
      await ensureValidToken()

      const response = await customerApi.get(`/campaigns/${id}`, {
        // Assuming ID is numeric from API
        timeout: 8000,
      })

      const campaign = response.data
      return {
        campaignId: campaign.campaignId || campaign.id, // Use campaignId for consistency
        companyId: campaign.companyId,
        campaignName: campaign.campaignName || campaign.name || campaign.title,
        campaignType: campaign.campaignType || campaign.type || "Email",
        description: campaign.description,
        startDateTime: campaign.startDateTime || campaign.sendDate,
        endDateTime: campaign.endDateTime || campaign.sentDate,
        status: campaign.status || "Draft",
        createdBy: campaign.createdBy,
        isActive: campaign.isActive || false,
        events: campaign.events,
        targetSegments: campaign.targetSegments,
        campaignCustomers: campaign.campaignCustomers,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error fetching campaign ${id}:`, error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        if (error.response?.status === 404) {
          throw new Error("Campaign not found")
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to fetch campaign: ${error.message}`)
    }
  }

  const createCampaign = async (campaignData: CreateCampaignDto): Promise<Campaign> => {
    try {
      console.log("[v0] ➕ Creating campaign:", campaignData)
      await ensureValidToken()

      const payload = {
        companyId: campaignData.companyId,
        campaignName: campaignData.campaignName,
        campaignType: campaignData.campaignType,
        description: campaignData.description,
        startDateTime: new Date(campaignData.startDateTime).toISOString(),
        endDateTime: new Date(campaignData.endDateTime).toISOString(),
        status: campaignData.status || "Scheduled",
        isActive: campaignData.isActive !== undefined ? campaignData.isActive : true,
        createdBy: campaignData.createdBy || 1,
        events: (campaignData.events || []).map((event) => ({
          eventId: event.eventId || 0,
          campaignId: event.campaignId || 0,
          eventName: event.eventName,
          eventDate: event.eventDate,
          startTime: event.startTime,
          endTime: event.endTime,
          maxCapacity: event.maxCapacity,
          requiresBooking: event.requiresBooking,
        })),
        targetSegments: (campaignData.targetSegments || []).map((segment) => ({
          id: segment.id || 0,
          campaignId: segment.campaignId || 0,
          segments: segment.segments,
        })),
        campaignCustomers: (campaignData.campaignCustomers || []).map((customer) => ({
          id: customer.id || 0,
          campaignId: customer.campaignId || 0,
          customerId: customer.customerId,
          sentAt: customer.sentAt,
          viewedAt: customer.viewedAt || null,
          clickedAt: customer.clickedAt || null,
        })),
      }

      console.log("[v0] Campaign creation payload:", JSON.stringify(payload, null, 2))

      const response = await customerApi.post("/campaigns", payload, {
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
        },
      })

      console.log("[v0] Create campaign response:", response.data)

      const campaign = response.data
      return {
        campaignId: campaign.campaignId || campaign.id,
        companyId: campaign.companyId,
        campaignName: campaign.campaignName || campaign.name || campaign.title,
        campaignType: campaign.campaignType || campaign.type || "Email",
        description: campaign.description,
        startDateTime: campaign.startDateTime || campaign.sendDate,
        endDateTime: campaign.endDateTime || campaign.sentDate,
        status: campaign.status || "Scheduled",
        createdBy: campaign.createdBy,
        isActive: campaign.isActive || false,
        events: campaign.events || [],
        targetSegments: campaign.targetSegments || [],
        campaignCustomers: campaign.campaignCustomers || [],
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      }
    } catch (error: any) {
      console.error("[v0] ❌ Error creating campaign:", error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        if (error.response?.status === 400) {
          const errorData = error.response.data
          let errorMessage = "Validation failed"
          if (errorData.errors) {
            const validationErrors: string[] = []
            Object.entries(errorData.errors).forEach(([field, errors]: [string, any]) => {
              if (Array.isArray(errors)) {
                validationErrors.push(`${field}: ${errors.join(", ")}`)
              } else if (typeof errors === "string") {
                validationErrors.push(`${field}: ${errors}`)
              }
            })
            if (validationErrors.length > 0) {
              errorMessage = validationErrors.join("; ")
            }
          }
          throw new Error(errorMessage)
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to create campaign: ${error.message}`)
    }
  }

  const updateCampaign = async (id: number, campaignData: UpdateCampaignDto): Promise<Campaign> => {
    // Changed id type to number
    try {
      console.log(`[v0] ✏️ Updating campaign ${id}:`, campaignData)
      await ensureValidToken()

      const payload: any = { ...campaignData }
      if (campaignData.startDateTime) {
        payload.startDateTime = new Date(campaignData.startDateTime).toISOString()
      }
      if (campaignData.endDateTime) {
        payload.endDateTime = new Date(campaignData.endDateTime).toISOString()
      }

      const response = await customerApi.put(`/campaigns/${id}`, payload, {
        // Assuming ID is numeric
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
        },
      })

      console.log("[v0] Update campaign response:", response.data)

      const campaign = response.data
      return {
        campaignId: campaign.campaignId || campaign.id,
        companyId: campaign.companyId,
        campaignName: campaign.campaignName || campaign.name || campaign.title,
        campaignType: campaign.campaignType || campaign.type || "Email",
        description: campaign.description,
        startDateTime: campaign.startDateTime || campaign.sendDate,
        endDateTime: campaign.endDateTime || campaign.sentDate,
        status: campaign.status || "Draft",
        createdBy: campaign.createdBy,
        isActive: campaign.isActive || false,
        events: campaign.events,
        targetSegments: campaign.targetSegments,
        campaignCustomers: campaign.campaignCustomers,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      }
    } catch (error: any) {
      console.error(`[v0] ❌ Error updating campaign ${id}:`, error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        if (error.response?.status === 404) {
          throw new Error("Campaign not found")
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to update campaign: ${error.message}`)
    }
  }

  const deleteCampaign = async (id: number): Promise<void> => {
    // Changed id type to number
    try {
      console.log(`[v0] 🗑️ Deleting campaign: ${id}`)
      await ensureValidToken()

      await customerApi.delete(`/campaigns/${id}`, {
        // Assuming ID is numeric
        timeout: 10000,
      })

      console.log("[v0] Campaign deleted successfully")
    } catch (error: any) {
      console.error("[v0] ❌ Error deleting campaign:", error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        if (error.response?.status === 404) {
          throw new Error("Campaign not found")
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to delete campaign: ${error.message}`)
    }
  }

  const getCampaignsBySegment = async (segment: string): Promise<Campaign[]> => {
    try {
      console.log(`[v0] 📊 Fetching campaigns for segment: ${segment}`)
      await ensureValidToken()

      const response = await customerApi.get(`/campaigns/segment/${segment}`, {
        timeout: 10000,
      })

      console.log("[v0] Segment campaigns response:", response.data)

      const campaigns = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.campaigns || response.data.data || []

      return campaigns.map((campaign: any) => ({
        campaignId: campaign.campaignId || campaign.id,
        companyId: campaign.companyId,
        campaignName: campaign.campaignName || campaign.name || campaign.title,
        campaignType: campaign.campaignType || campaign.type || "Email",
        description: campaign.description,
        startDateTime: campaign.startDateTime || campaign.sendDate,
        endDateTime: campaign.endDateTime || campaign.sentDate,
        status: campaign.status || "Draft",
        createdBy: campaign.createdBy,
        isActive: campaign.isActive || false,
        events: campaign.events,
        targetSegments: campaign.targetSegments,
        campaignCustomers: campaign.campaignCustomers,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching campaigns by segment:", error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to fetch campaigns by segment: ${error.message}`)
    }
  }

  const getCampaignsList = async (): Promise<Campaign[]> => {
    try {
      console.log("[v0] 📊 Fetching campaigns list...")
      await ensureValidToken()

      const response = await customerApi.get("/campaigns/list", {
        timeout: 10000,
      })

      console.log("[v0] Campaigns list response:", response.data)

      const campaigns = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.campaigns || response.data.data || []

      return campaigns.map((campaign: any) => ({
        campaignId: campaign.campaignId || campaign.id,
        companyId: campaign.companyId,
        campaignName: campaign.campaignName || campaign.name || campaign.title,
        campaignType: campaign.campaignType || campaign.type || "Email",
        description: campaign.description,
        startDateTime: campaign.startDateTime || campaign.sendDate,
        endDateTime: campaign.endDateTime || campaign.sentDate,
        status: campaign.status || "Draft",
        createdBy: campaign.createdBy,
        isActive: campaign.isActive || false,
        events: campaign.events,
        targetSegments: campaign.targetSegments,
        campaignCustomers: campaign.campaignCustomers,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      }))
    } catch (error: any) {
      console.error("[v0] ❌ Error fetching campaigns list:", error)
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }
        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }
      throw new Error(`Failed to fetch campaigns list: ${error.message}`)
    }
  }

  const removeAuthToken = (): void => {
    localStorage.removeItem("authToken")
    localStorage.removeItem("refreshToken")
    localStorage.removeItem("userData")
    localStorage.removeItem("companyId")
  }

  const getTop5CustomersByLoyaltyPoints = async (): Promise<Customer[]> => {
    try {
      console.log("🏆 Fetching top 5 customers by loyalty points...")
      await ensureValidToken()

      const response = await customerApi.get("/Customer/top5-customer-by-loyaltypoints", {
        timeout: 10000,
      })

      console.log("✅ Top 5 customers by loyalty points response:", response.data)

      const customers = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.customers || response.data.data || []

      console.log("[v0] Extracted top 5 customers:", customers)

      return customers.map((customer: any) => ({
        customerId: customer.customerId || customer.id,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment,
        createdAt: customer.createdAt || new Date(),
        loyaltyPoints: customer.loyaltyPoints || 0,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: customer.tier || "Bronze",
        status: customer.status || "new",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : Array.isArray(customer.preferences)
              ? customer.preferences
              : [],
      }))
    } catch (error: any) {
      console.error("❌ Error fetching top 5 customers by loyalty points:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch top customers: ${error.message}`)
    }
  }

  const getNewlyJoinedCustomers = async (): Promise<Customer[]> => {
    try {
      console.log("👤 Fetching newly joined customers...")
      await ensureValidToken()

      const response = await customerApi.get("/Customer/newly-joined-customer", {
        timeout: 10000,
      })

      console.log("✅ Newly joined customers response:", response.data)

      const customers = Array.isArray(response.data)
        ? response.data
        : response.data.$values || response.data.customers || response.data.data || []

      console.log("[v0] Extracted newly joined customers:", customers)

      return customers.map((customer: any) => ({
        customerId: customer.customerId || customer.id,
        companyId: customer.companyId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zipCode: customer.zipCode,
        dateOfBirth: customer.dateOfBirth,
        customerSegment: customer.customerSegment,
        createdAt: customer.createdAt || new Date(),
        loyaltyPoints: customer.loyaltyPoints || 0,
        lastOrderDate: customer.lastOrderDate,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: customer.tier || "Bronze",
        status: customer.status || "new",
        preferences:
          typeof customer.preferences === "string"
            ? customer.preferences.split(", ").filter(Boolean)
            : Array.isArray(customer.preferences)
              ? customer.preferences
              : [],
      }))
    } catch (error: any) {
      console.error("❌ Error fetching newly joined customers:", error)

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error("Authentication failed. Please log in again.")
        }

        const serverMessage = error.response?.data?.message || error.message
        throw new Error(`Server error: ${serverMessage}`)
      }

      throw new Error(`Failed to fetch newly joined customers: ${error.message}`)
    }
  }

  return {
    getAllCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomerVisitHistory,
    logCustomerVisit,
    getAllVisitHistory,
    getCustomerByEmail,
    getCustomerByPhone, // Added new function to exports
    sendOffersToAllWhatsApp,
    sendTestOffer,
    sendDiscountPhoneMessage,
    getCustomerFavoriteDishes,
    getAllReservations,
    getReservationById,
    createReservation,
    assignTableToReservation,
    cancelReservation,
    confirmReservation,
    completeReservation,
    getAllFeedback,
    createFeedback,
    getFeedbackById,
    getCustomerLifetimeValue,
    getCustomerRetention,
    getAllLoyaltyTransactions,
    getLoyaltyTransactionsByCustomer,
    getLoyaltyEarningRules,
    createLoyaltyEarningRule,
    updateLoyaltyEarningRule,
    deleteLoyaltyEarningRule,
    getAllCampaigns,
    getCampaignById,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    getCampaignsBySegment,
    getCampaignsList,
    getTop5CustomersByLoyaltyPoints,
    getNewlyJoinedCustomers,
  }
}
