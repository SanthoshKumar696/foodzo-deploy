import { inventoryApi } from "../api/api"

export interface Ingredient {
  ingredientId: number
  companyId: number
  name: string
  unit: string
  currentStock: number
  minimumStock: number
  maximumStock: number | null
  costPerUnit: number
  expiryDate: string | null
  supplierId: number | null
  isLowStockNotified: boolean
  createdAt: string
  updatedAt: string
  subcatId: number
  // Additional fields for UI
  categoryName?: string
  status?: string
}

export interface IngredientCategory {
  categoryId: number
  categoryCode: string
  name: string
  description: string
  companyId: number
  isActive?: boolean
}

export interface CreateIngredientDto {
  companyId: number
  name: string
  unit: string
  currentStock: number
  minimumStock: number
  maximumStock: number | null
  costPerUnit: number
  expiryDate: string | null
  supplierId: number | null
  subcatId: number
}

export interface UpdateIngredientDto {
  ingredientId: number
  name?: string
  unit?: string
  currentStock?: number
  minimumStock?: number
  maximumStock?: number | null
  costPerUnit?: number
  expiryDate?: string | null
  supplierId?: number | null
  isLowStockNotified?: boolean
  subcatId?: number
}

export interface CreateCategoryDto {
  categoryCode: string
  name: string
  description: string
  companyId: number
}

export interface PurchaseOrder {
  po_id?: number
  poid?: number
  supplier_name?: string
  supplierName?: string
  total_amount?: number
  status?: string
  order_date?: string
  expected_date?: string
}

export interface StockMovement {
  movement_id: number
  item_name?: string
  location_name?: string
  movement_type?: string
  quantity?: number
  movement_date?: string
  reference_table?: string
  reference_id?: number
}

class InventoryService {
  // Ingredients CRUD operations
  async getIngredients(params?: { search?: string }): Promise<Ingredient[]> {
    try {
      const response = await inventoryApi.get("/Ingredient")
      const data = response.data

      // Extract ingredients from the response structure
      let ingredients: Ingredient[] = []
      if (data && data.$values) {
        ingredients = data.$values
      } else if (Array.isArray(data)) {
        ingredients = data
      }

      // Apply search filter if provided
      if (params?.search) {
        const searchTerm = params.search.toLowerCase()
        ingredients = ingredients.filter(
          (ingredient) =>
            ingredient.name.toLowerCase().includes(searchTerm) || ingredient.unit.toLowerCase().includes(searchTerm),
        )
      }

      return ingredients
    } catch (error) {
      console.error("Error fetching ingredients:", error)
      throw error
    }
  }

  async getIngredientById(id: number): Promise<Ingredient> {
    try {
      const response = await inventoryApi.get(`/Ingredient/${id}`)
      return response.data
    } catch (error) {
      console.error(`Error fetching ingredient ${id}:`, error)
      throw error
    }
  }

  async createIngredient(data: CreateIngredientDto): Promise<Ingredient> {
    try {
      const response = await inventoryApi.post("/Ingredient", data)
      return response.data
    } catch (error) {
      console.error("Error creating ingredient:", error)
      throw error
    }
  }

  async updateIngredient(id: number, data: UpdateIngredientDto): Promise<Ingredient> {
    try {
      const response = await inventoryApi.put(`/Ingredient/${id}`, data)
      return response.data
    } catch (error) {
      console.error(`Error updating ingredient ${id}:`, error)
      throw error
    }
  }

  async deleteIngredient(id: number): Promise<void> {
    try {
      await inventoryApi.delete(`/Ingredient/${id}`)
    } catch (error) {
      console.error(`Error deleting ingredient ${id}:`, error)
      throw error
    }
  }

  // Category CRUD operations
  async getCategories(): Promise<IngredientCategory[]> {
    try {
      const response = await inventoryApi.get("/IngredientCategory/GetAll")
      const data = response.data

      if (data && data.$values) {
        return data.$values
      } else if (Array.isArray(data)) {
        return data
      }
      return []
    } catch (error) {
      console.error("Error fetching categories:", error)
      throw error
    }
  }

  async getIngredientCategories(): Promise<IngredientCategory[]> {
    return this.getCategories()
  }

  async getCategoryById(id: number): Promise<IngredientCategory> {
    try {
      const response = await inventoryApi.get(`/IngredientCategory/ById/${id}`)
      return response.data
    } catch (error) {
      console.error(`Error fetching category ${id}:`, error)
      throw error
    }
  }

  async createCategory(data: CreateCategoryDto): Promise<IngredientCategory> {
    try {
      const response = await inventoryApi.post("/IngredientCategory/Create", data)
      return response.data
    } catch (error) {
      console.error("Error creating category:", error)
      throw error
    }
  }

  async updateCategory(id: number, data: Partial<CreateCategoryDto>): Promise<IngredientCategory> {
    try {
      const response = await inventoryApi.put(`/IngredientCategory/Update/${id}`, data)
      return response.data
    } catch (error) {
      console.error(`Error updating category ${id}:`, error)
      throw error
    }
  }

  async deleteCategory(id: number): Promise<void> {
    try {
      await inventoryApi.delete(`/IngredientCategory/Update/${id}`)
    } catch (error) {
      console.error(`Error deleting category ${id}:`, error)
      throw error
    }
  }

  async deleteIngredientCategory(id: number): Promise<void> {
    return this.deleteCategory(id)
  }

  async toggleIngredientCategory(id: number): Promise<void> {
    try {
      await inventoryApi.put(`/IngredientCategory/Toggle/${id}`)
    } catch (error) {
      console.error(`Error toggling category ${id}:`, error)
      throw error
    }
  }

  async getItems(): Promise<any[]> {
    // Stub method - returns empty array for now
    return []
  }

  async getLowStockItems(limit?: number): Promise<Ingredient[]> {
    try {
      const ingredients = await this.getIngredients()
      return ingredients.filter((ing) => ing.currentStock <= ing.minimumStock).slice(0, limit)
    } catch (error) {
      console.error("Error fetching low stock items:", error)
      return []
    }
  }

  async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    // Stub method - returns empty array for now
    return []
  }

  async deletePurchaseOrder(id: number): Promise<void> {
    // Stub method - does nothing for now
    console.warn(`deletePurchaseOrder stub called with id: ${id}`)
  }

  async getSuppliers(): Promise<any[]> {
    // Stub method - returns empty array for now
    return []
  }

  async getStockMovements(): Promise<StockMovement[]> {
    // Stub method - returns empty array for now
    return []
  }

  // Utility methods
  getStockStatus(ingredient: Ingredient): {
    status: "Low" | "Adequate" | "Overstock"
    variant: "destructive" | "default" | "warning"
  } {
    const currentStock = ingredient.currentStock || 0
    const minimumStock = ingredient.minimumStock || 0
    const maximumStock = ingredient.maximumStock

    if (currentStock <= minimumStock) {
      return { status: "Low", variant: "destructive" as const }
    } else if (maximumStock && currentStock >= maximumStock) {
      return { status: "Overstock", variant: "warning" as const }
    } else {
      return { status: "Adequate", variant: "default" as const }
    }
  }

  formatDate(dateString: string | null): string {
    if (!dateString) return "No expiry"
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  calculateStockValue(ingredient: Ingredient): number {
    return (ingredient.currentStock || 0) * (ingredient.costPerUnit || 0)
  }
}

export const inventoryService = new InventoryService()