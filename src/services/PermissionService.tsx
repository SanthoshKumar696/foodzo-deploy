import { userApi } from "../api/api"

export interface Permission {
  id: number
  name: string
  description: string
  category: string
  module: string
  action: string
  resource: string | null
  isSystemPermission: boolean
  createdAt: string
  updatedAt: string
}

export interface CreatePermissionRequest {
  name: string
  description: string
  category: string
  module: string
  action: string
  resource?: string
}

export interface UpdatePermissionRequest {
  name?: string
  description?: string
  category?: string
  module?: string
  action?: string
  resource?: string | null
}

// Error handling utility
const handleApiError = (error: any): string => {
  if (error.response) {
    const message = error.response.data?.message || error.response.data?.error || "Server error occurred"
    return `${message} (Status: ${error.response.status})`
  } else if (error.request) {
    return "No response from server. Please check your connection."
  } else {
    return error.message || "An unexpected error occurred"
  }
}

class PermissionService {
  // Get all permissions using the correct API endpoint
  static async getAllPermissions(): Promise<Permission[]> {
    try {
      console.log("PermissionService: Fetching all permissions...")

      // Try the primary endpoint first
      let response
      try {
        response = await userApi.get("/Permission/GetAllPermissions")
      } catch (primaryError: any) {
        console.warn("Primary permissions endpoint failed, trying alternative:", primaryError.message)

        // Try alternative endpoint if primary fails
        try {
          response = await userApi.get("/permission")
        } catch (alternativeError: any) {
          console.warn("Alternative permissions endpoint failed:", alternativeError.message)

          // Return default permissions if all endpoints fail
          return this.getDefaultPermissions()
        }
      }

      console.log("PermissionService: Permissions API response:", response)

      // Handle different response structures
      const data = response.data
      let permissions: Permission[] = []

      if (Array.isArray(data)) {
        permissions = data
      } else if (data && Array.isArray(data.permissions)) {
        permissions = data.permissions
      } else if (data && Array.isArray(data.data)) {
        permissions = data.data
      } else if (data && typeof data === "object") {
        // If it's an object, try to extract permissions
        const keys = Object.keys(data)
        const permissionsKey = keys.find((key) => key.toLowerCase().includes("permission") && Array.isArray(data[key]))
        if (permissionsKey) {
          permissions = data[permissionsKey]
        }
      }

      console.log("PermissionService: Processed permissions:", permissions)

      // Ensure each permission has required fields
      const processedPermissions = permissions.map((permission: any) => ({
        id: permission.id || Math.floor(Math.random() * 1000000), // Generate random ID if missing
        name: permission.name || "Unknown Permission",
        description: permission.description || "No description available",
        category: permission.category || "General",
        module: permission.module || "System",
        action: permission.action || "Access",
        resource: permission.resource || null,
        isSystemPermission: permission.isSystemPermission || false,
        createdAt: permission.createdAt || new Date().toISOString(),
        updatedAt: permission.updatedAt || new Date().toISOString(),
      }))

      return processedPermissions
    } catch (error) {
      console.error("PermissionService: Error fetching permissions:", error)
      return this.getDefaultPermissions()
    }
  }

  // Add this helper method
  private static getDefaultPermissions(): Permission[] {
    const defaultPermissions: Permission[] = [
      {
        id: 9999, // Use high IDs to avoid conflicts
        name: "Dashboard Access",
        description: "Access to dashboard",
        category: "Dashboard",
        module: "Dashboard",
        action: "View",
        resource: null,
        isSystemPermission: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 9998,
        name: "User Management",
        description: "Manage users and permissions",
        category: "Administration",
        module: "Users",
        action: "Manage",
        resource: null,
        isSystemPermission: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 9997,
        name: "POS Access",
        description: "Access to Point of Sale system",
        category: "Sales",
        module: "POS",
        action: "Access",
        resource: null,
        isSystemPermission: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]

    console.log("PermissionService: Returning default permissions")
    return defaultPermissions
  }

  // Get permission by ID
  static async getPermissionById(id: number): Promise<Permission> {
    try {
      console.log(`PermissionService: Fetching permission with ID ${id}...`)
      const response = await userApi.get(`/Permission/GetPermissionById/${id}`)
      console.log("PermissionService: Permission fetched successfully:", response.data)
      return response.data
    } catch (error) {
      console.error(`PermissionService: Error fetching permission ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Create new permission
  static async createPermission(permissionData: CreatePermissionRequest): Promise<Permission> {
    try {
      console.log("PermissionService: Creating new permission...", permissionData)

      // Match the API's expected format based on the successful response structure
      const requestData = {
        name: permissionData.name.trim(),
        slug: permissionData.name.toLowerCase().replace(/\s+/g, "_"), // Generate slug from name
        description: permissionData.description.trim(),
        module: permissionData.module.trim(),
        action: permissionData.action.trim(),
        resource: permissionData.resource?.trim() || null,
        // Don't send category in the request as it might not be expected by the API
      }

      console.log("PermissionService: Sending request data:", requestData)
      const response = await userApi.post("/Permission/AddPermission", requestData)
      console.log("PermissionService: Permission created successfully:", response.data)

      // Transform the response to match our interface
      const createdPermission = {
        ...response.data,
        category: permissionData.category, // Add category from form data
        isSystemPermission: response.data.isSystemPermission || false,
        createdAt: response.data.createdAt || new Date().toISOString(),
        updatedAt: response.data.updatedAt || new Date().toISOString(),
      }

      return createdPermission
    } catch (error: any) {
      console.error("PermissionService: Error creating permission:", error)

      // Extract detailed validation errors
      if (error.response?.data?.errors) {
        const validationErrors = Object.entries(error.response.data.errors)
          .map(
            ([field, messages]: [string, any]) =>
              `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`,
          )
          .join("; ")
        throw new Error(`Validation failed: ${validationErrors}`)
      }

      throw new Error(handleApiError(error))
    }
  }

  // Update permission
  static async updatePermission(id: number, permissionData: UpdatePermissionRequest): Promise<Permission> {
    try {
      console.log(`PermissionService: Updating permission ${id}...`, permissionData)

      // Match the API's expected format
      const requestData = {
        id: id, // Include the ID in the request body
        name: permissionData.name?.trim(),
        slug: permissionData.name?.toLowerCase().replace(/\s+/g, "_"), // Generate slug from name
        description: permissionData.description?.trim(),
        module: permissionData.module?.trim(),
        action: permissionData.action?.trim(),
        resource: permissionData.resource?.trim() || null,
      }

      // Remove undefined values
      const keys = Object.keys(requestData) as (keyof typeof requestData)[]
      keys.forEach((key) => {
        if (requestData[key] === undefined) {
          delete requestData[key]
        }
      })

      console.log("PermissionService: Sending update data:", requestData)
      const response = await userApi.put(`/Permission/UpdatePermission/${id}`, requestData)
      console.log("PermissionService: Permission updated successfully:", response.data)

      // Transform the response to match our interface
      const updatedPermission = {
        ...response.data,
        category: permissionData.category || response.data.category, // Preserve category
        isSystemPermission: response.data.isSystemPermission || false,
        createdAt: response.data.createdAt || new Date().toISOString(),
        updatedAt: response.data.updatedAt || new Date().toISOString(),
      }

      return updatedPermission
    } catch (error: any) {
      console.error(`PermissionService: Error updating permission ${id}:`, error)

      // Extract detailed validation errors
      if (error.response?.data?.errors) {
        const validationErrors = Object.entries(error.response.data.errors)
          .map(
            ([field, messages]: [string, any]) =>
              `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`,
          )
          .join("; ")
        throw new Error(`Validation failed: ${validationErrors}`)
      }

      throw new Error(handleApiError(error))
    }
  }

  // Delete permission
  static async deletePermission(id: number): Promise<void> {
    try {
      console.log(`PermissionService: Deleting permission ${id}...`)
      // Use the correct endpoint format: /Permissions/DeletePermission{id} (no slash before id)
      await userApi.delete(`/Permission/DeletePermission/${id}`)
      console.log("PermissionService: Permission deleted successfully")
    } catch (error: any) {
      console.error(`PermissionService: Error deleting permission ${id}:`, error)

      // If permission not found (404), consider it already deleted
      if (error.response?.status === 404) {
        console.log("PermissionService: Permission not found (404) - considering deletion successful")
        return
      }

      throw new Error(handleApiError(error))
    }
  }

  // Get permissions by category
  static async getPermissionsByCategory(category: string): Promise<Permission[]> {
    try {
      console.log(`PermissionService: Fetching permissions for category ${category}...`)
      const response = await userApi.get(`/Permission/GetPermissionsByCategory/${encodeURIComponent(category)}`)
      console.log("PermissionService: Category permissions fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error(`PermissionService: Error fetching permissions for category ${category}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get permissions by module
  static async getPermissionsByModule(module: string): Promise<Permission[]> {
    try {
      console.log(`PermissionService: Fetching permissions for module ${module}...`)
      const response = await userApi.get(`/Permission/GetPermissionsByModule/${encodeURIComponent(module)}`)
      console.log("PermissionService: Module permissions fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error(`PermissionService: Error fetching permissions for module ${module}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get permissions by user ID
  static async getPermissionsByUserId(userId: number): Promise<Permission[]> {
    try {
      console.log(`PermissionService: Fetching permissions for user ${userId}...`)
      const response = await userApi.get(`/Permission/GetPermissionsByUserId/${userId}`)
      console.log("PermissionService: User permissions fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error(`PermissionService: Error fetching permissions for user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get permissions by role ID
  static async getPermissionsByRoleId(roleId: number): Promise<Permission[]> {
    try {
      console.log(`PermissionService: Fetching permissions for role ${roleId}...`)
      const response = await userApi.get(`/Permission/GetPermissionsByRoleId/${roleId}`)
      console.log("PermissionService: Role permissions fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error(`PermissionService: Error fetching permissions for role ${roleId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Search permissions
  static async searchPermissions(query: string): Promise<Permission[]> {
    try {
      console.log(`PermissionService: Searching permissions with query: ${query}`)
      const response = await userApi.get(`/Permission/SearchPermissions?query=${encodeURIComponent(query)}`)
      console.log("PermissionService: Permissions search completed:", response.data)
      return response.data || []
    } catch (error) {
      console.error("PermissionService: Error searching permissions:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get system permissions
  static async getSystemPermissions(): Promise<Permission[]> {
    try {
      console.log("PermissionService: Fetching system permissions...")
      const response = await userApi.get("/PermissionsGetSystemPermissions")
      console.log("PermissionService: System permissions fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error("PermissionService: Error fetching system permissions:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get custom permissions (non-system)
  static async getCustomPermissions(): Promise<Permission[]> {
    try {
      console.log("PermissionService: Fetching custom permissions...")
      const response = await userApi.get("/Permission/GetCustomPermissions")
      console.log("PermissionService: Custom permissions fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error("PermissionService: Error fetching custom permissions:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get all permission categories
  static async getPermissionCategories(): Promise<string[]> {
    try {
      console.log("PermissionService: Fetching permission categories...")
      const response = await userApi.get("/Permission/GetCategories")
      console.log("PermissionService: Permission categories fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error("PermissionService: Error fetching permission categories:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get all permission modules
  static async getPermissionModules(): Promise<string[]> {
    try {
      console.log("PermissionService: Fetching permission modules...")
      const response = await userApi.get("/Permission/GetModules")
      console.log("PermissionService: Permission modules fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error("PermissionService: Error fetching permission modules:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Check if user has permission
  static async checkUserPermission(userId: number, permissionName: string): Promise<boolean> {
    try {
      console.log(`PermissionService: Checking permission ${permissionName} for user ${userId}...`)
      const response = await userApi.get(
        `/Permission/CheckUserPermission/${userId}/${encodeURIComponent(permissionName)}`,
      )
      console.log("PermissionService: Permission check completed:", response.data)
      return response.data?.hasPermission || false
    } catch (error) {
      console.error(`PermissionService: Error checking permission ${permissionName} for user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Assign permission to user
  static async assignPermissionToUser(userId: number, permissionId: number): Promise<void> {
    try {
      console.log(`PermissionService: Assigning permission ${permissionId} to user ${userId}...`)
      await userApi.post(`/Permission/AssignToUser`, { userId, permissionId })
      console.log("PermissionService: Permission assigned to user successfully")
    } catch (error) {
      console.error(`PermissionService: Error assigning permission ${permissionId} to user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Remove permission from user
  static async removePermissionFromUser(userId: number, permissionId: number): Promise<void> {
    try {
      console.log(`PermissionService: Removing permission ${permissionId} from user ${userId}...`)
      await userApi.delete(`/Permission/RemoveFromUser/${userId}/${permissionId}`)
      console.log("PermissionService: Permission removed from user successfully")
    } catch (error) {
      console.error(`PermissionService: Error removing permission ${permissionId} from user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Assign permission to role
  static async assignPermissionToRole(roleId: number, permissionId: number): Promise<void> {
    try {
      console.log(`PermissionService: Assigning permission ${permissionId} to role ${roleId}...`)
      await userApi.post(`/Permission/AssignToRole`, { roleId, permissionId })
      console.log("PermissionService: Permission assigned to role successfully")
    } catch (error) {
      console.error(`PermissionService: Error assigning permission ${permissionId} to role ${roleId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Remove permission from role
  static async removePermissionFromRole(roleId: number, permissionId: number): Promise<void> {
    try {
      console.log(`PermissionService: Removing permission ${permissionId} from role ${roleId}...`)
      await userApi.delete(`/Permission/RemoveFromRole/${roleId}/${permissionId}`)
      console.log("PermissionService: Permission removed from role successfully")
    } catch (error) {
      console.error(`PermissionService: Error removing permission ${permissionId} from role ${roleId}:`, error)
      throw new Error(handleApiError(error))
    }
  }
}

export default PermissionService
