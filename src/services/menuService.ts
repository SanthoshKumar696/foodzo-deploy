import axios from "axios"
import { menuApi } from "../api/api.js"
import type { MenuItem as POSMenuItem } from "../contexts/POSContext.js"

export interface MenuItemAPI {
  id: string
  name: string
  description?: string
  price: number
  category: string
  type: "veg" | "non-veg" | "vegan"
  available: boolean
  preparationTime?: number
  image?: string
  spiceLevelId?: string
  stationId?: number
}

export interface MenuItem extends POSMenuItem {
  [x: string]: any
  containsGluten?: boolean
  containsDairy?: boolean
  containsNuts?: boolean
  isPopular?: boolean
  isChefSpecial?: boolean
  isActive?: boolean
  branchId?: number
  companyId?: number
  stationId?: number
  stationName?: string
  createdAt?: string
  updatedAt?: string
  imageBase64?: string
  isVegetarian?: number
  isSpicy?: boolean
  restaurantId?: number
  customizationGroups?: any[]
}

export interface Category {
  id: number
  categoryId?: number
  name: string
  description?: string
  displayOrder?: number
  isActive?: boolean
  companyId?: number
}

export interface SpiceLevel {
  id: string
  levelId: number
  name: string
  level: number
  color: string
  description?: string
  isActive: boolean
  companyId?: number
}

interface MenuItemAPIResponse {
  type: "veg" | "non-veg" | "vegan"
  itemId?: number
  id?: number
  name: string
  description?: string | null
  price: number
  categoryName?: string
  category?: string
  categoryId?: number
  spiceLevelId?: number
  isVegetarian?: number
  isAvailable?: number
  available?: boolean
  imagePath?: string | null
  image?: string
  containsGluten?: number
  containsDairy?: number
  containsNuts?: number
  isPopular?: number
  isChefSpecial?: number
  branchId?: number | null
  isActive?: number
  companyId?: number
  stationId?: number
  stationName?: string
  createdAt?: string
  updatedAt?: string
  preparationTime?: number
  imageBase64?: string | null
  isSpicy?: number
  restaurantId?: number
  customizationGroups?: any[]
}

interface CategoryAPIResponse {
  categoryId: number
  id?: number
  name: string
  description?: string
  displayOrder?: number
  isActive?: number
  companyId?: number
}

interface SpiceLevelAPIResponse {
  levelId: number
  id?: number
  spiceLevelId?: number
  name: string
  level: number
  color: string
  description?: string
  isActive?: number
  companyId?: number
}

class MenuServiceError extends Error {
  statusCode?: number
  cause?: Error

  constructor(message: string, options?: { cause?: Error; statusCode?: number; context?: any }) {
    super(message)
    this.name = "MenuServiceError"
    this.statusCode = options?.statusCode
    this.cause = options?.cause
  }
}

export async function uploadImage(file: File): Promise<string> {
  try {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp", "image/bmp"]
    if (!allowedTypes.includes(file.type)) {
      throw new MenuServiceError(`Unsupported image format: ${file.type}. Please use JPEG, PNG, GIF, WebP, or BMP.`)
    }

    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      throw new MenuServiceError(`File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Maximum size is 10MB.`)
    }

    const formData = new FormData()
    formData.append("image", file)
    formData.append("fileName", file.name)
    formData.append("fileType", file.type)

    const response = await menuApi.post("/MenuItem/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30000,
    })

    const imageUrl = response.data.imageUrl || response.data.url || response.data.imagePath || response.data
    return imageUrl
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 413) {
        throw new MenuServiceError("File too large for server. Please use a smaller image.", {
          statusCode: error.response.status,
        })
      }
      if (error.response?.status === 415) {
        throw new MenuServiceError("Unsupported media type. Please use a valid image format.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Upload failed: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Image upload failed", { cause: error as Error })
  }
}

export async function getAllMenuItems(restaurantId?: number): Promise<MenuItem[]> {
  try {
    const response = await menuApi.get(restaurantId ? `/MenuItem/GetAllMenu/${restaurantId}` : "/MenuItem/GetAllMenu")

    let data = response.data
    if (data && data.$values) {
      data = data.$values
    } else if (data?.Data) {
      data = data.Data
    }

    if (!Array.isArray(data)) {
      return []
    }

    return data.map((item: MenuItemAPIResponse) => ({
      id: (item.itemId || item.id)?.toString() ?? "",
      name: item.name ?? "",
      description: item.description ?? "",
      price: Number(item.price) ?? 0,
      category: item.categoryName || item.category || "",
      categoryId: item.categoryId || 0,
      type: (item.type as "veg" | "non-veg" | "vegan") || (item.isVegetarian === 1 ? "veg" : "non-veg"),
      available: item.available !== undefined ? item.available : item.isAvailable === 1,
      preparationTime: item.preparationTime,
      image: item.imagePath || item.image || "",
      spiceLevelId: item.spiceLevelId?.toString(),
      containsGluten: item.containsGluten === 1,
      containsDairy: item.containsDairy === 1,
      containsNuts: item.containsNuts === 1,
      isPopular: item.isPopular === 1,
      isChefSpecial: item.isChefSpecial === 1,
      isActive: typeof item.isActive === "number" ? item.isActive === 1 : !!item.isActive,
      branchId: item.branchId || undefined,
      companyId: item.companyId,
      stationId: item.stationId,
      stationName: item.stationName,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      imageBase64: item.imageBase64 || undefined,
      isVegetarian: item.isVegetarian ?? 0,
      isSpicy: item.isSpicy === 1,
      restaurantId: item.restaurantId ?? 0,
      customizationGroups: item.customizationGroups ?? [],
    }))
  } catch (error) {
    console.error("Failed to fetch menu items:", error)
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        throw new MenuServiceError("Authentication failed. Please check your permissions.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to fetch menu items from server", { cause: error as Error })
  }
}

export async function getAllCategories(): Promise<Category[]> {
  try {
    const response = await menuApi.get("/MenuItem/GetAllCategories")

    let data = response.data
    if (data && data.$values) {
      data = data.$values
    } else if (data?.Data) {
      data = data.Data
    }

    if (!Array.isArray(data)) {
      return []
    }

    return data.map((category: CategoryAPIResponse) => ({
      id: category.categoryId || category.id || 0,
      categoryId: category.categoryId || category.id,
      name: category.name || "",
      description: category.description || "",
      displayOrder: category.displayOrder || 0,
      isActive: category.isActive !== undefined ? category.isActive === 1 : true,
      companyId: category.companyId,
    }))
  } catch (error) {
    console.error("Failed to fetch categories:", error)
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        throw new MenuServiceError("Authentication failed. Please check your permissions.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to fetch categories from server", { cause: error as Error })
  }
}

export async function getAllSpiceLevels(): Promise<SpiceLevel[]> {
  try {
    const response = await menuApi.get("/MenuItem/GetAllSpiceLevel")

    let data = response.data
    if (data && data.$values) {
      data = data.$values
    } else if (data?.Data) {
      data = data.Data
    }

    if (!Array.isArray(data)) {
      return []
    }

    console.log("[v0] Raw API response:", data)

    const mappedData = data.map((level: SpiceLevelAPIResponse) => {
      const id = (level.levelId || level.id || level.spiceLevelId)?.toString() ?? ""
      console.log("[v0] Mapping spice level:", {
        rawId: level.id,
        levelId: level.levelId,
        spiceLevelId: level.spiceLevelId,
        mappedId: id,
        name: level.name,
        levelNum: level.level,
      })
      return {
        id,
        levelId: level.levelId,
        name: level.name ?? "",
        level: Number(level.level) ?? 1,
        color: level.color ?? "#000000",
        description: level.description,
        isActive: level.isActive !== undefined ? level.isActive === 1 : true,
        companyId: level.companyId,
      }
    })

    return mappedData
  } catch (error) {
    console.error("Failed to fetch spice levels:", error)
    throw new MenuServiceError("Failed to fetch spice levels from server", { cause: error as Error })
  }
}

export async function createCategory(category: Omit<Category, "id" | "categoryId">): Promise<Category> {
  try {
    const payload = {
      categoryId: 0,
      name: category.name,
      description: category.description || "",
      displayOrder: category.displayOrder || 0,
      isActive: category.isActive !== undefined ? (category.isActive ? 1 : 0) : 1,
      companyId: category.companyId || 0,
    }

    console.log("Creating category with payload:", payload)

    const response = await menuApi.post("/MenuItem/AddedCategory", payload)

    let responseData = response.data
    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData
    } else if (responseData?.Data) {
      responseData = responseData.Data
    }

    return {
      id: responseData.categoryId || responseData.id || Date.now(),
      categoryId: responseData.categoryId || responseData.id,
      name: responseData.name || category.name,
      description: responseData.description || category.description,
      displayOrder: responseData.displayOrder || category.displayOrder,
      isActive: responseData.isActive === 1,
      companyId: responseData.companyId || category.companyId,
    }
  } catch (error) {
    console.error("Failed to create category:", error)
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 400) {
        const validationErrors = error.response.data?.errors || error.response.data?.message || "Invalid request data"
        throw new MenuServiceError(`Validation error: ${validationErrors}`, {
          statusCode: error.response.status,
        })
      }
      if (error.response?.status === 401) {
        throw new MenuServiceError("Authentication failed. Please check your permissions.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(serverMessage, { statusCode: error.response?.status, cause: error as Error })
    }
    throw new MenuServiceError("Failed to create category", { cause: error as Error })
  }
}

export async function updateCategory(id: number, category: Partial<Category>): Promise<Category> {
  try {
    if (!id) {
      throw new MenuServiceError("Category ID is required for update")
    }

    const payload = {
      categoryId: id,
      name: category.name || "",
      description: category.description || "",
      displayOrder: category.displayOrder || 0,
      isActive: category.isActive !== undefined ? (category.isActive ? 1 : 0) : 1,
      companyId: category.companyId || 0,
    }

    console.log("Updating category with payload:", payload)

    const response = await menuApi.put(`/MenuItem/category/by-id/${id}`, payload)

    let responseData = response.data
    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData
    } else if (responseData?.Data) {
      responseData = responseData.Data
    }

    return {
      id: responseData.categoryId || responseData.id || id,
      categoryId: responseData.categoryId || responseData.id,
      name: responseData.name || category.name || "",
      description: responseData.description || category.description,
      displayOrder: responseData.displayOrder || category.displayOrder,
      isActive: typeof responseData.isActive === "number" ? responseData.isActive === 1 : !!responseData.isActive,
      companyId: responseData.companyId || category.companyId,
    }
  } catch (error) {
    console.error("Failed to update category:", error)
    if (axios.isAxiosError(error)) {
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to update category", { cause: error as Error })
  }
}

export async function changeCategoryStatus(id: number, isActive: boolean): Promise<Category> {
  try {
    console.log(`Changing category ${id} status to: ${isActive ? "active" : "inactive"}`)

    const response = await menuApi.put(
      `/MenuItem/category/by-id/${id}/ChangeStatus`,
      { isActive: isActive ? 1 : 0 },
      { timeout: 30000 },
    )

    console.log("Change status response:", response.data)

    let responseData = response.data
    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData
    } else if (responseData?.Data) {
      responseData = responseData.Data
    }

    return {
      id: responseData.categoryId || responseData.id || id,
      categoryId: responseData.categoryId || responseData.id,
      name: responseData.name || "",
      description: responseData.description || "",
      displayOrder: responseData.displayOrder || 0,
      isActive: isActive,
      companyId: responseData.companyId,
    }
  } catch (error) {
    console.error("Failed to change category status:", error)
    if (axios.isAxiosError(error)) {
      if (error.code === "ECONNABORTED" || error.message.includes("timeout")) {
        throw new MenuServiceError("Request timeout. The server is taking too long to respond.", {
          statusCode: 408,
          cause: error as Error,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to change category status", { cause: error as Error })
  }
}

export async function deleteMenuItem(id: string): Promise<void> {
  try {
    const numericId = Number(id)
    if (isNaN(numericId)) {
      throw new MenuServiceError("Invalid menu item ID")
    }

    const response = await menuApi.delete(`/MenuItem/${numericId}`)

    // Accept both 200 and 204 as success
    if (response.status !== 200 && response.status !== 204) {
      throw new MenuServiceError(`Failed to delete: Server returned status ${response.status}`)
    }

    console.log(`Successfully deleted menu item ${numericId}`)
  } catch (error) {
    console.error(`Failed to delete menu item ${id}:`, error)
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        throw new MenuServiceError("Menu item not found. It may have already been deleted.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to delete menu item", { cause: error as Error })
  }
}

export async function deleteCategory(id: number): Promise<void> {
  try {
    const response = await menuApi.delete(`/MenuItem/category/${id}`)
    if (response.status !== 200 && response.status !== 204) {
      throw new MenuServiceError(`Unexpected response status: ${response.status}`)
    }
  } catch (error) {
    console.error(`Failed to delete category ${id}:`, error)
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        throw new MenuServiceError("Category not found. It may have already been deleted.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to delete category", { cause: error as Error })
  }
}

export async function toggleMenuItemStatus(id: string): Promise<MenuItem> {
  try {
    const numericId = Number(id)
    if (isNaN(numericId)) {
      throw new MenuServiceError("Invalid menu item ID")
    }

    const response = await menuApi.patch(`/MenuItem/${numericId}/soft-delete`)

    let responseData = response.data
    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData
    } else if (responseData?.Data) {
      responseData = responseData.Data
    }

    return {
      id: (responseData.itemId || responseData.id)?.toString() ?? id,
      name: responseData.name ?? "",
      description: responseData.description ?? "",
      price: Number(responseData.price) ?? 0,
      category: responseData.categoryName || responseData.category || "",
      categoryId: responseData.categoryId || 0,
      type: (responseData.type as "veg" | "non-veg" | "vegan") || (responseData.isVegetarian === 1 ? "veg" : "non-veg"),
      available: responseData.available !== undefined ? responseData.available : responseData.isAvailable === 1,
      preparationTime: responseData.preparationTime,
      image: responseData.imagePath || responseData.imageBase64 || "",
      spiceLevelId: responseData.spiceLevelId?.toString(),
      containsGluten: responseData.containsGluten === 1,
      containsDairy: responseData.containsDairy === 1,
      containsNuts: responseData.containsNuts === 1,
      isPopular: responseData.isPopular === 1,
      isChefSpecial: responseData.isChefSpecial === 1,
      isActive: typeof responseData.isActive === "number" ? responseData.isActive === 1 : !!responseData.isActive,
      branchId: responseData.branchId || undefined,
      companyId: responseData.companyId,
      stationId: responseData.stationId,
      stationName: responseData.stationName,
      createdAt: responseData.createdAt,
      updatedAt: responseData.updatedAt,
      imageBase64: responseData.imageBase64 || undefined,
      isVegetarian: responseData.isVegetarian ?? 0,
      isSpicy: responseData.isSpicy === 1,
      restaurantId: responseData.restaurantId ?? 0,
      customizationGroups: responseData.customizationGroups ?? [],
    }
  } catch (error) {
    console.error(`Failed to toggle menu item status ${id}:`, error)
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        throw new MenuServiceError("Menu item not found.", {
          statusCode: error.response.status,
        })
      }
      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to toggle menu item status", { cause: error as Error })
  }
}

export const createMenuItem = async (item: Partial<MenuItem> & { imageFile?: File | null }): Promise<MenuItem> => {
  const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null
  if (!token) {
    throw new MenuServiceError("Authentication token is required")
  }

  try {
    const formData = new FormData()

    // Required fields - always send
    formData.append("categoryId", String(Number(item.categoryId) || 0))
    formData.append("name", item.name || "")
    formData.append("price", String(Number(item.price) || 0))

    // Add description field (required by backend)
    formData.append("description", item.description || "")

    // Add restaurantId field (required by backend)
    formData.append("restaurantId", String(Number(item.restaurantId) || 1))

    // CategoryName
    if (item.category && item.category.trim() !== "" && item.category !== "string") {
      formData.append("categoryName", item.category.trim())
    } else {
      formData.append("categoryName", "")
    }

    // SpiceLevelId - always send (0 if not selected)
    if (
      item.spiceLevelId !== undefined &&
      item.spiceLevelId !== null &&
      item.spiceLevelId !== "none" &&
      item.spiceLevelId !== "" &&
      Number(item.spiceLevelId) > 0
    ) {
      formData.append("spiceLevelId", String(Number(item.spiceLevelId)))
    } else {
      formData.append("spiceLevelId", "0")
    }

    // PreparationTime - always send
    if (item.preparationTime && Number(item.preparationTime) > 0) {
      formData.append("preparationTime", String(Number(item.preparationTime)))
    } else {
      formData.append("preparationTime", "0")
    }

    // Determine isVegetarian from type
    const isVeg = item.type === "veg" || item.type === "vegan" ? 1 : item.type === "non-veg" ? 0 : 1
    formData.append("isVegetarian", String(isVeg))

    // Allergen and special flags - always send as 0 or 1
    formData.append("containsGluten", String(item.containsGluten ? 1 : 0))
    formData.append("containsDairy", String(item.containsDairy ? 1 : 0))
    formData.append("containsNuts", String(item.containsNuts ? 1 : 0))
    formData.append("isPopular", String(item.isPopular ? 1 : 0))
    formData.append("isChefSpecial", String(item.isChefSpecial ? 1 : 0))

    // Status flags
    formData.append("isAvailable", String(item.available !== undefined ? (item.available ? 1 : 0) : 1))
    formData.append("isActive", String(item.isActive !== undefined ? (item.isActive ? 1 : 0) : 1))

    // Required IDs
    formData.append("companyId", String(Number(item.companyId) || 1))

    // Station ID - always send (0 if not provided)
    if (item.stationId && Number(item.stationId) > 0) {
      formData.append("stationId", String(Number(item.stationId)))
    } else {
      formData.append("stationId", "0")
    }

    // ✅ IMAGE HANDLING FOR ADD MENU ITEM
    if (item.imageFile instanceof File) {
      // 🔥 IMPORTANT: Backend expects "ImageFile" (capital I & F)
      formData.append("ImageFile", item.imageFile)
      console.log("[ADD] Sending ImageFile:", item.imageFile.name)
    } else if (item.image && item.image.trim().startsWith("http")) {
      // If user provided image URL instead of file
      formData.append("imagePath", item.image.trim())
      console.log("[ADD] Sending imagePath:", item.image)
    }

    console.log("===== ADD MENU FORM DATA =====")
    for (const [key, value] of formData.entries()) {
      console.log(key, value)
    }

    // If neither is provided, don't send any image fields

    // Log all formData entries for debugging
    console.log("[v0] FormData keys being sent:", Array.from(formData.keys()))
    console.log("[v0] FormData entries:")
    for (const [key, value] of formData.entries()) {
      if (key === "imageFile" && value instanceof File) {
        console.log(`[v0] ${key}: [File] ${value.name} (${value.type}, ${value.size} bytes)`)
      } else {
        console.log(`[v0] ${key}:`, value)
      }
    }

    const response = await menuApi.post("/MenuItem/form-data", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": undefined, // 🔥 FORCE multipart
      },
      transformRequest: (data) => data, // 🔥 STOP JSON stringify
    })

    let responseData = response.data
    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData
    } else if (responseData?.Data) {
      responseData = responseData.Data
    }

    console.log("[v0] Menu item created successfully:", responseData)

    // Return the created item
    return {
      id: (responseData.itemId || responseData.id)?.toString() ?? "",
      name: responseData.name ?? item.name ?? "",
      description: responseData.description ?? item.description ?? "",
      price: Number(responseData.price) ?? Number(item.price) ?? 0,
      category: responseData.categoryName || responseData.category || item.category || "",
      categoryId: responseData.categoryId || item.categoryId || 0,
      type: (responseData.type as "veg" | "non-veg" | "vegan") || item.type || "veg",
      available: responseData.available !== undefined ? responseData.available : responseData.isAvailable === 1,
      preparationTime: responseData.preparationTime || item.preparationTime,
      image: responseData.imagePath || responseData.image || item.image || "",
      spiceLevelId: responseData.spiceLevelId?.toString() || item.spiceLevelId,
      containsGluten: responseData.containsGluten === 1,
      containsDairy: responseData.containsDairy === 1,
      containsNuts: responseData.containsNuts === 1,
      isPopular: responseData.isPopular === 1,
      isChefSpecial: responseData.isChefSpecial === 1,
      isActive: typeof responseData.isActive === "number" ? responseData.isActive === 1 : !!responseData.isActive,
      branchId: responseData.branchId || item.branchId,
      companyId: responseData.companyId || item.companyId,
      stationId: responseData.stationId || item.stationId,
      stationName: responseData.stationName || item.stationName,
      createdAt: responseData.createdAt,
      updatedAt: responseData.updatedAt,
      imageBase64: responseData.imageBase64 || item.imageBase64,
      isVegetarian: responseData.isVegetarian ?? item.isVegetarian ?? 0,
      isSpicy: responseData.isSpicy === 1,
      restaurantId: responseData.restaurantId ?? item.restaurantId ?? 0,
      customizationGroups: responseData.customizationGroups ?? item.customizationGroups ?? [],
    }
  } catch (error) {
    console.error("[v0] Failed to create menu item:", error)
    if (axios.isAxiosError(error)) {
      console.error("[v0] API Error Status:", error.response?.status)
      console.error("[v0] API Error Data:", error.response?.data)
      console.error("[v0] API Error Headers:", error.response?.headers)

      const errorData = error.response?.data

      // ASP.NET Core validation errors come in different formats
      if (errorData?.errors) {
        // Format 1: { errors: { "Field": ["error1", "error2"] } }
        const validationErrors = Object.entries(errorData.errors)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`)
          .join("; ")

        console.error("[v0] Validation Errors:", validationErrors)
        throw new MenuServiceError(`Validation failed: ${validationErrors}`, {
          statusCode: error.response?.status,
          cause: error as Error,
        })
      } else if (errorData?.title) {
        // Format 2: { title: "One or more validation errors occurred.", errors: {...} }
        const details = errorData.errors
          ? Object.entries(errorData.errors)
              .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`)
              .join("; ")
          : errorData.title
        console.error("[v0] Error Details:", details)
        throw new MenuServiceError(`${errorData.title} - ${details}`, {
          statusCode: error.response?.status,
          cause: error as Error,
        })
      } else if (errorData?.message) {
        // Format 3: { message: "error message" }
        throw new MenuServiceError(errorData.message, {
          statusCode: error.response?.status,
          cause: error as Error,
        })
      } else if (typeof errorData === "string") {
        // Format 4: Plain string error
        throw new MenuServiceError(errorData, {
          statusCode: error.response?.status,
          cause: error as Error,
        })
      }

      throw new MenuServiceError(`Failed to create menu item: ${error.message}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to create menu item", { cause: error as Error })
  }
}

export async function updateMenuItem(
  id: number,
  item: Partial<MenuItem> & { imageFile?: File | null },
): Promise<MenuItem> {
  try {
    console.log("[v0] Attempting to update menu item:", id, item)

    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null
    if (!token) {
      throw new MenuServiceError("Authentication token is required")
    }

    const formData = new FormData()

    formData.append("itemId", String(id))

    // Always include required fields
    if (item.categoryId !== undefined) {
      formData.append("categoryId", String(Number(item.categoryId) || 0))
    }

    if (item.name !== undefined) {
      formData.append("name", item.name)
    }

    if (item.description !== undefined) {
      formData.append("description", item.description || "")
    }

    if (item.price !== undefined) {
      formData.append("price", String(Number(item.price) || 0))
    }

    // 🚨 CRITICAL: Always include restaurantId for updates
    if (item.restaurantId !== undefined) {
      formData.append("restaurantId", String(Number(item.restaurantId) || 1))
    } else {
      formData.append("restaurantId", "1") // Default if not provided
    }

    // Category name handling
    if (item.category !== undefined) {
      if (item.category && item.category.trim() !== "" && item.category !== "string") {
        formData.append("categoryName", item.category.trim())
      } else {
        formData.append("categoryName", "")
      }
    }

    // Spice level
    if (item.spiceLevelId !== undefined) {
      if (item.spiceLevelId && item.spiceLevelId !== "none" && Number(item.spiceLevelId) > 0) {
        formData.append("spiceLevelId", String(Number(item.spiceLevelId)))
      } else {
        formData.append("spiceLevelId", "0")
      }
    }

    // Type/vegetarian
    if (item.type !== undefined) {
      const isVeg = item.type === "veg" || item.type === "vegan" ? 1 : item.type === "non-veg" ? 0 : 1
      formData.append("isVegetarian", String(isVeg))
    }

    // Allergens and flags
    if (item.containsGluten !== undefined) {
      formData.append("containsGluten", String(item.containsGluten ? 1 : 0))
    }
    if (item.containsDairy !== undefined) {
      formData.append("containsDairy", String(item.containsDairy ? 1 : 0))
    }
    if (item.containsNuts !== undefined) {
      formData.append("containsNuts", String(item.containsNuts ? 1 : 0))
    }
    if (item.isPopular !== undefined) {
      formData.append("isPopular", String(item.isPopular ? 1 : 0))
    }
    if (item.isChefSpecial !== undefined) {
      formData.append("isChefSpecial", String(item.isChefSpecial ? 1 : 0))
    }

    // Preparation time
    if (item.preparationTime !== undefined) {
      formData.append("preparationTime", String(Number(item.preparationTime) || 0))
    }

    // Image handling
    if (item.imageFile) {
      formData.append("imageFile", item.imageFile)
      formData.append("imagePath", "")
    } else if (item.image !== undefined) {
      if (item.image && (item.image.startsWith("http") || item.image.startsWith("data:image"))) {
        formData.append("imagePath", item.image)
      } else {
        formData.append("imagePath", item.image || "")
      }
    }

    // Other fields
    if (item.branchId !== undefined) {
      formData.append("branchId", String(item.branchId || 0))
    }
    if (item.available !== undefined) {
      formData.append("isAvailable", String(item.available ? 1 : 0))
    }
    if (item.isActive !== undefined) {
      formData.append("isActive", String(item.isActive ? 1 : 0))
    }
    if (item.companyId !== undefined) {
      formData.append("companyId", String(Number(item.companyId) || 1))
    }
    if (item.stationId !== undefined) {
      formData.append("stationId", String(item.stationId ? Number(item.stationId) : 0))
    }
    if (item.stationName !== undefined) {
      formData.append("stationName", item.stationName || "")
    }

    formData.append("updatedAt", new Date().toISOString())

    console.log("[v0] Updating menu item with FormData")
    console.log("[v0] FormData keys:", Array.from(formData.keys()))

    const response = await menuApi.put(`/MenuItem/form-data/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      },
    })

    let responseData = response.data
    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData
    } else if (responseData?.Data) {
      responseData = responseData.Data
    }

    console.log("[v0] Menu item updated successfully:", responseData)

    return {
      id: (responseData.itemId || responseData.id)?.toString() ?? id.toString(),
      name: responseData.name || item.name || "",
      description: responseData.description || item.description || "",
      price: Number(responseData.price) || item.price || 0,
      category: responseData.categoryName || responseData.category || item.category || "",
      categoryId: responseData.categoryId || item.categoryId || 0,
      type: (responseData.type as "veg" | "non-veg" | "vegan") || item.type || "veg",
      available: responseData.available === 1 || responseData.isAvailable === 1,
      preparationTime: responseData.preparationTime || item.preparationTime,
      spiceLevelId: responseData.spiceLevelId?.toString() || item.spiceLevelId,
      containsGluten: responseData.containsGluten === 1,
      containsDairy: responseData.containsDairy === 1,
      containsNuts: responseData.containsNuts === 1,
      isPopular: responseData.isPopular === 1,
      isChefSpecial: responseData.isChefSpecial === 1,
      isActive:
        typeof responseData.isActive === "number"
          ? responseData.isActive === 1
          : !!responseData.isActive || item.isActive,
      branchId: responseData.branchId || item.branchId,
      companyId: responseData.companyId || item.companyId,
      stationId: responseData.stationId || item.stationId,
      stationName: responseData.stationName || item.stationName,
      createdAt: responseData.createdAt,
      updatedAt: responseData.updatedAt,
      imageBase64: responseData.imageBase64 || undefined,
      isVegetarian: responseData.isVegetarian ?? item.isVegetarian ?? 0,
      isSpicy: responseData.isSpicy === 1,
      restaurantId: responseData.restaurantId ?? item.restaurantId ?? 0,
      customizationGroups: responseData.customizationGroups ?? item.customizationGroups ?? [],
    }
  } catch (error) {
    console.error("[v0] Failed to update menu item:", error)
    if (axios.isAxiosError(error)) {
      console.error("[v0] API Error Status:", error.response?.status)
      console.error("[v0] API Error Data:", error.response?.data)

      const serverMessage = error.response?.data?.message || error.response?.data?.errors?.join(", ") || error.message
      throw new MenuServiceError(`Server error: ${serverMessage}`, {
        statusCode: error.response?.status,
        cause: error as Error,
      })
    }
    throw new MenuServiceError("Failed to update menu item", { cause: error as Error })
  }
}

export default {
  uploadImage,
  getAllMenuItems,
  getAllCategories,
  getAllSpiceLevels,
  createCategory,
  updateCategory,
  changeCategoryStatus,
  deleteMenuItem,
  deleteCategory,
  toggleMenuItemStatus,
  createMenuItem,
  updateMenuItem,
}
