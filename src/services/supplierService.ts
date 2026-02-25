// src/services/supplierService.ts
import { inventoryApi } from "../api/api"
import type {
  Supplier,
  CreateSupplierDto,
  UpdateSupplierDto,
  SupplierSearchParams,
  SupplierPaymentSummary,
  Payment,
  CreatePaymentDto,
} from "../types/supplierTypes"

class SupplierService {
  private baseEndpoint = "Supplier"
  private paymentBaseEndpoint = "SupplierPayment"

  // GET: Get all suppliers
  async getSuppliers(params?: SupplierSearchParams): Promise<Supplier[]> {
    try {
      const response = await inventoryApi.get(`${this.baseEndpoint}/GetAllSupplier`)
      const data = response.data

      // Extract suppliers from the response structure
      let suppliers: Supplier[] = []
      if (data && data.$values) {
        suppliers = data.$values
      } else if (Array.isArray(data)) {
        suppliers = data
      }

      // Apply filters if provided
      if (params) {
        if (params.search) {
          const searchTerm = params.search.toLowerCase()
          suppliers = suppliers.filter(
            (supplier) =>
              supplier.name.toLowerCase().includes(searchTerm) ||
              supplier.supplierCode.toLowerCase().includes(searchTerm) ||
              supplier.contactName.toLowerCase().includes(searchTerm) ||
              supplier.email.toLowerCase().includes(searchTerm) ||
              supplier.phone.toLowerCase().includes(searchTerm),
          )
        }

        if (params.isActive !== undefined) {
          suppliers = suppliers.filter((supplier) => supplier.isActive === params.isActive)
        }

        if (params.companyId) {
          suppliers = suppliers.filter((supplier) => supplier.companyId === params.companyId)
        }
      }

      return suppliers
    } catch (error) {
      console.error("Error fetching suppliers:", error)
      throw error
    }
  }

  // GET: Get supplier by ID
  async getSupplierById(id: number): Promise<Supplier> {
    try {
      const response = await inventoryApi.get(`${this.baseEndpoint}/Supplier/by-id/${id}`)
      return response.data
    } catch (error) {
      console.error(`Error fetching supplier ${id}:`, error)
      throw error
    }
  }

  // GET: Get supplier payment summary
  async getSupplierPaymentSummary(supplierId: number): Promise<SupplierPaymentSummary> {
    try {
      const response = await inventoryApi.get(`${this.paymentBaseEndpoint}/summary/${supplierId}`)
      // S debug log here too
      console.log("API Response:", response.data)
      return response.data
    } catch (error) {
      console.error(`Error fetching payment summary for supplier ${supplierId}:`, error)
      throw error
    }
  }

  // GET: Get supplier payments
  async getSupplierPayments(supplierId: number): Promise<Payment[]> {
    try {
      const response = await inventoryApi.get(`${this.paymentBaseEndpoint}/supplier/${supplierId}`)
      const data = response.data

      // Extract payments from response structure
      if (data && data.$values) {
        return data.$values
      } else if (Array.isArray(data)) {
        return data
      }
      return []
    } catch (error) {
      console.error(`Error fetching payments for supplier ${supplierId}:`, error)
      throw error
    }
  }

  // POST: Create new payment
  async createPayment(paymentData: CreatePaymentDto): Promise<Payment> {
    try {
      const response = await inventoryApi.post(`${this.paymentBaseEndpoint}`, paymentData)
      return response.data
    } catch (error) {
      console.error("Error creating payment:", error)
      throw error
    }
  }

  // POST: Create new supplier
  async createSupplier(data: CreateSupplierDto): Promise<Supplier> {
    try {
      // Set default values for required fields
      const supplierData: CreateSupplierDto = {
        ...data,
        supplierId: 0, // Let backend auto-generate
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        companyId: data.companyId || 1, // Default to company ID 1 if not provided
      }

      const response = await inventoryApi.post(`${this.baseEndpoint}/AddedSupplier`, supplierData)
      return response.data
    } catch (error) {
      console.error("Error creating supplier:", error)
      throw error
    }
  }

  // PUT: Update supplier
  async updateSupplier(id: number, data: UpdateSupplierDto): Promise<Supplier> {
    try {
      const updateData = {
        ...data,
        updatedAt: new Date().toISOString(),
      }

      const response = await inventoryApi.put(`${this.baseEndpoint}/Supplier/by-id/${id}`, updateData)
      return response.data
    } catch (error) {
      console.error(`Error updating supplier ${id}:`, error)
      throw error
    }
  }

  // DELETE: Delete supplier (hard delete)
  async deleteSupplier(id: number): Promise<void> {
    try {
      await inventoryApi.delete(`${this.baseEndpoint}/Supplier/by-id/${id}`)
    } catch (error) {
      console.error(`Error deleting supplier ${id}:`, error)
      throw error
    }
  }

  // PATCH: Toggle supplier active status (soft delete)
  async toggleSupplierStatus(id: number): Promise<Supplier> {
    try {
      const response = await inventoryApi.patch(`${this.baseEndpoint}/${id}/soft-delete`)
      return response.data
    } catch (error) {
      console.error(`Error toggling supplier status ${id}:`, error)
      throw error
    }
  }

  // Utility methods for formatting and validation
  formatPhoneNumber(phone: string): string {
    const cleaned = phone.replace(/\D/g, "")
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
    }
    return phone
  }

  validateSupplierData(data: Partial<CreateSupplierDto>): {
    isValid: boolean
    errors: Record<string, string>
  } {
    const errors: Record<string, string> = {}

    if (!data.name?.trim()) {
      errors.name = "Company name is required"
    }

    if (!data.contactName?.trim()) {
      errors.contactName = "Contact person name is required"
    }

    if (!data.phone?.trim()) {
      errors.phone = "Phone number is required"
    } else if (!/^\d{10}$/.test(data.phone.replace(/\D/g, ""))) {
      errors.phone = "Phone number must be 10 digits"
    }

    if (!data.email?.trim()) {
      errors.email = "Email is required"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.email = "Invalid email format"
    }

    if (!data.supplierCode?.trim()) {
      errors.supplierCode = "Supplier code is required"
    }

    if (!data.addressLine1?.trim()) {
      errors.addressLine1 = "Address line 1 is required"
    }

    if (!data.city?.trim()) {
      errors.city = "City is required"
    }

    if (!data.country?.trim()) {
      errors.country = "Country is required"
    }

    if (data.termsInDays === undefined || data.termsInDays < 0) {
      errors.termsInDays = "Payment terms must be a positive number"
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    }
  }

  validatePaymentData(data: Partial<CreatePaymentDto>): {
    isValid: boolean
    errors: Record<string, string>
  } {
    const errors: Record<string, string> = {}

    if (!data.supplierId) {
      errors.supplierId = "Supplier ID is required"
    }

    if (!data.amountPaid || data.amountPaid <= 0) {
      errors.amountPaid = "Payment amount must be greater than 0"
    }

    if (!data.paymentMethod?.trim()) {
      errors.paymentMethod = "Payment method is required"
    }

    if (!data.paymentDate?.trim()) {
      errors.paymentDate = "Payment date is required"
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    }
  }

  generateSupplierCode(companyName: string): string {
    const timestamp = Date.now().toString().slice(-4)
    const initials = companyName
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase())
      .join("")
      .slice(0, 3)
    return `SUP-${initials}-${timestamp}`
  }

  formatAddress(supplier: Supplier): string {
    const parts = [
      supplier.addressLine1,
      supplier.addressLine2,
      supplier.city,
      supplier.state,
      supplier.postalCode,
      supplier.country,
    ].filter(Boolean)

    return parts.join(", ")
  }

  getPaymentTermLabel(days: number): string {
    if (days === 0) return "Immediate Payment"
    if (days === 1) return "Next Day"
    if (days === 7) return "Weekly"
    if (days === 15) return "Bi-weekly"
    if (days === 30) return "Monthly"
    if (days === 45) return "45 Days"
    if (days === 60) return "60 Days"
    if (days === 90) return "90 Days"
    return `${days} Days`
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  getPaymentStatusColor(status: string): string {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "failed":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  calculateSupplierMetrics(suppliers: Supplier[]): {
    totalSuppliers: number
    activeSuppliers: number
    inactiveSuppliers: number
    avgPaymentTerms: number
    countries: Set<string>
  } {
    const activeSuppliers = suppliers.filter((s) => s.isActive).length
    const inactiveSuppliers = suppliers.filter((s) => !s.isActive).length
    const totalTerms = suppliers.reduce((sum, s) => sum + s.termsInDays, 0)
    const avgPaymentTerms = suppliers.length > 0 ? Math.round(totalTerms / suppliers.length) : 0
    const countries = new Set(suppliers.map((s) => s.country).filter(Boolean))

    return {
      totalSuppliers: suppliers.length,
      activeSuppliers,
      inactiveSuppliers,
      avgPaymentTerms,
      countries,
    }
  }
}

// Create and export a singleton instance
export const supplierService = new SupplierService()
export type { Supplier, Payment, SupplierPaymentSummary }
