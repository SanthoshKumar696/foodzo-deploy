import { roleApi } from "../api/api"

export interface Role {
  id: number
  name: string
  description: string
  color: string
  level: number
  permissionIds: number[]
  permissions: string[]
  isSystemRole: boolean
  organizationId: number
  slug: string
  createdAt: string
  updatedAt: string
}

export interface CreateRoleRequest {
  name: string
  description: string
  color: string
  level: number
  permissionIds: number[]
}

export interface UpdateRoleRequest {
  id: number
  name: string
  description: string
  color: string
  level: number
  permissionIds: number[]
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

// Cache for role permissions to avoid excessive API calls
const permissionCache = new Map<number, number[]>()
// const cacheTimeout = 30000 // 30 seconds

class RoleService {
  // Get all roles with their permissions
  static async getAllRoles(): Promise<Role[]> {
    try {
      console.log("RoleService: Fetching all roles...")
      const response = await roleApi.get("/GetAllRoles")
      console.log("RoleService: Raw roles response:", response.data)

      const roles = response.data || []

      // Process roles in batches to avoid overwhelming the API
      const batchSize = 3
      const processedRoles: Role[] = []

      for (let i = 0; i < roles.length; i += batchSize) {
        const batch = roles.slice(i, i + batchSize)

        const batchPromises = batch.map(async (roleItem: any) => {
          console.log(`RoleService: Processing role ${roleItem.id} (${roleItem.name})`)

          try {
            const permissions = await this.getRolePermissions(roleItem.id)
            console.log(`RoleService: Role ${roleItem.name} (${roleItem.id}) permissions:`, permissions)

            const processedRole: Role = {
              id: roleItem.id,
              name: roleItem.name || "Unknown Role",
              description: roleItem.description || "",
              color: roleItem.color || "#6366f1",
              level: roleItem.level || 1,
              permissionIds: Array.isArray(permissions) ? [...new Set(permissions)] : [], // Remove duplicates
              permissions: [],
              isSystemRole: roleItem.isSystemRole || false,
              organizationId: roleItem.organizationId || 1,
              slug: roleItem.slug || roleItem.name?.toLowerCase().replace(/\s+/g, "-") || "",
              createdAt: roleItem.createdAt || new Date().toISOString(),
              updatedAt: roleItem.updatedAt || new Date().toISOString(),
            }

            console.log(`RoleService: Processed role ${roleItem.name}:`, processedRole)
            return processedRole
          } catch (error) {
            console.warn(`RoleService: Failed to fetch permissions for role ${roleItem.id} (${roleItem.name}):`, error)

            return {
              id: roleItem.id,
              name: roleItem.name || "Unknown Role",
              description: roleItem.description || "",
              color: roleItem.color || "#6366f1",
              level: roleItem.level || 1,
              permissionIds: [],
              permissions: [],
              isSystemRole: roleItem.isSystemRole || false,
              organizationId: roleItem.organizationId || 1,
              slug: roleItem.slug || roleItem.name?.toLowerCase().replace(/\s+/g, "-") || "",
              createdAt: roleItem.createdAt || new Date().toISOString(),
              updatedAt: roleItem.updatedAt || new Date().toISOString(),
            }
          }
        })

        const batchResults = await Promise.all(batchPromises)
        processedRoles.push(...batchResults)

        // Small delay between batches to prevent API overload
        if (i + batchSize < roles.length) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }

      console.log("RoleService: Final roles with permissions:", processedRoles)
      return processedRoles
    } catch (error) {
      console.error("RoleService: Error fetching roles:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get role by ID
  static async getRoleById(id: number): Promise<Role> {
    try {
      console.log(`RoleService: Fetching role with ID ${id}...`)
      const response = await roleApi.get(`/GetRoleById/${id}`)
      console.log("RoleService: Role fetched successfully:", response.data)

      const roleData = response.data

      // Fetch permissions for this role
      try {
        const permissions = await this.getRolePermissions(id)
        roleData.permissionIds = Array.isArray(permissions) ? [...new Set(permissions)] : []
        roleData.permissions = []
      } catch (error) {
        console.warn(`Failed to fetch permissions for role ${id}:`, error)
        roleData.permissionIds = []
        roleData.permissions = []
      }

      return roleData
    } catch (error) {
      console.error(`RoleService: Error fetching role ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Create new role
  static async createRole(roleData: CreateRoleRequest): Promise<Role> {
    try {
      console.log("RoleService: Creating new role...", roleData)

      const requestData = {
        name: roleData.name,
        description: roleData.description,
        color: roleData.color,
        level: roleData.level,
        organizationId: 1,
        slug: roleData.name.toLowerCase().replace(/\s+/g, "-"),
        isSystemRole: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      const response = await roleApi.post("/CreateRole", requestData)
      console.log("RoleService: Role created successfully:", response.data)

      const createdRole = response.data

      // Assign permissions to the newly created role if any permissions were specified
      if (roleData.permissionIds && roleData.permissionIds.length > 0) {
        console.log("RoleService: Assigning permissions to newly created role...")
        try {
          // Remove duplicates before assigning
          const uniquePermissionIds = [...new Set(roleData.permissionIds)]
          await this.assignPermissionsToRole(createdRole.id, uniquePermissionIds)
          createdRole.permissionIds = uniquePermissionIds

          // Clear cache for this role
          permissionCache.delete(createdRole.id)
        } catch (error) {
          console.warn("RoleService: Failed to assign permissions to new role:", error)
          createdRole.permissionIds = []
        }
      } else {
        createdRole.permissionIds = []
      }

      createdRole.permissions = []
      return createdRole
    } catch (error) {
      console.error("RoleService: Error creating role:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Update role
  static async updateRole(id: number, roleData: UpdateRoleRequest): Promise<Role> {
    try {
      console.log(`RoleService: Updating role ${id}...`, roleData)

      const requestData = {
        id: roleData.id,
        name: roleData.name,
        description: roleData.description,
        color: roleData.color,
        level: roleData.level,
        organizationId: 1,
        slug: roleData.name.toLowerCase().replace(/\s+/g, "-"),
        isSystemRole: false,
        updatedAt: new Date().toISOString(),
      }

      const response = await roleApi.put("/UpdateRole", requestData)
      console.log("RoleService: Role updated successfully:", response.data)

      const updatedRole = response.data

      if (roleData.permissionIds && Array.isArray(roleData.permissionIds)) {
        console.log("RoleService: Updating permissions for role...", roleData.permissionIds)
        try {
          // Clear cache first
          permissionCache.delete(id)

          // Remove duplicates before assigning
          const uniquePermissionIds = [...new Set(roleData.permissionIds)]

          // If no permissions, we need to clear all existing permissions
          if (uniquePermissionIds.length === 0) {
            console.log("RoleService: Clearing all permissions for role")
            // Try to get current permissions and remove them one by one
            try {
              const currentPermissions = await this.getRolePermissions(id)
              if (currentPermissions.length > 0) {
                console.log("RoleService: Removing existing permissions:", currentPermissions)
                for (const permissionId of currentPermissions) {
                  try {
                    await this.removePermissionFromRole(id, permissionId)
                  } catch (removeError) {
                    console.warn(`Failed to remove permission ${permissionId} from role ${id}:`, removeError)
                  }
                }
              }
            } catch (error) {
              console.warn("Failed to get current permissions for clearing:", error)
            }
          } else {
            // First clear all existing permissions, then assign new ones
            try {
              const currentPermissions = await this.getRolePermissions(id)
              if (currentPermissions.length > 0) {
                console.log("RoleService: Clearing existing permissions before assigning new ones")
                for (const permissionId of currentPermissions) {
                  if (!uniquePermissionIds.includes(permissionId)) {
                    try {
                      await this.removePermissionFromRole(id, permissionId)
                    } catch (removeError) {
                      console.warn(`Failed to remove permission ${permissionId} from role ${id}:`, removeError)
                    }
                  }
                }
              }
            } catch (error) {
              console.warn("Failed to clear existing permissions:", error)
            }

            // Now assign the new permissions
            await this.assignPermissionsToRole(id, uniquePermissionIds)
          }

          updatedRole.permissionIds = uniquePermissionIds

          // Clear cache again after update
          permissionCache.delete(id)
        } catch (error) {
          console.warn("RoleService: Failed to update permissions for role:", error)
          updatedRole.permissionIds = []
        }
      } else {
        updatedRole.permissionIds = []
      }

      updatedRole.permissions = []
      return updatedRole
    } catch (error) {
      console.error(`RoleService: Error updating role ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Delete role
  static async deleteRole(id: number): Promise<void> {
    try {
      console.log(`RoleService: Deleting role ${id}...`)
      await roleApi.delete(`/DeleteRole/${id}`)
      console.log("RoleService: Role deleted successfully")

      // Clear cache for this role
      permissionCache.delete(id)
    } catch (error: any) {
      console.error(`RoleService: Error deleting role ${id}:`, error)

      if (error.response?.status === 404) {
        console.log("RoleService: Role not found (404) - considering deletion successful")
        permissionCache.delete(id)
        return
      }

      if (error.response?.status === 400 || error.response?.status === 409) {
        const message = error.response.data?.message || error.response.data?.error
        if (
          message &&
          (message.includes("constraint") || message.includes("foreign key") || message.includes("reference"))
        ) {
          throw new Error("Cannot delete role: Role is assigned to users. Please remove all user assignments first.")
        }
      }

      throw new Error(handleApiError(error))
    }
  }

  // Get roles by organization
  static async getRolesByOrganization(organizationId: number): Promise<Role[]> {
    try {
      console.log(`RoleService: Fetching roles for organization ${organizationId}...`)
      const response = await roleApi.get(`/GetRolesByOrganization/${organizationId}`)
      console.log("RoleService: Organization roles fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error(`RoleService: Error fetching roles for organization ${organizationId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get system roles
  static async getSystemRoles(): Promise<Role[]> {
    try {
      console.log("RoleService: Fetching system roles...")
      const response = await roleApi.get("/GetSystemRoles")
      console.log("RoleService: System roles fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error("RoleService: Error fetching system roles:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get custom roles (non-system)
  static async getCustomRoles(): Promise<Role[]> {
    try {
      console.log("RoleService: Fetching custom roles...")
      const response = await roleApi.get("/GetCustomRoles")
      console.log("RoleService: Custom roles fetched successfully:", response.data)
      return response.data || []
    } catch (error) {
      console.error("RoleService: Error fetching custom roles:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Search roles
  static async searchRoles(query: string): Promise<Role[]> {
    try {
      console.log(`RoleService: Searching roles with query: ${query}`)
      const response = await roleApi.get(`/SearchRoles?query=${encodeURIComponent(query)}`)
      console.log("RoleService: Roles search completed:", response.data)
      return response.data || []
    } catch (error) {
      console.error("RoleService: Error searching roles:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Assign multiple permissions to role (bulk assignment)
  static async assignPermissionsToRole(roleId: number, permissionIds: number[]): Promise<void> {
    try {
      console.log(`RoleService: Assigning permissions to role ${roleId}...`, permissionIds)

      if (!Array.isArray(permissionIds) || permissionIds.length === 0) {
        console.log("RoleService: No permissions to assign")
        // Clear cache to ensure empty permissions are reflected
        permissionCache.delete(roleId)
        return
      }

      // Remove duplicates
      const uniquePermissionIds = [...new Set(permissionIds)]
      console.log(`RoleService: Assigning unique permissions:`, uniquePermissionIds)

      const response = await roleApi.post(`/AssignPermissionsToRole/${roleId}`, uniquePermissionIds)
      console.log("RoleService: Permissions assigned successfully:", response.data)

      // Update cache
      permissionCache.set(roleId, uniquePermissionIds)
    } catch (error) {
      console.error(`RoleService: Error assigning permissions to role ${roleId}:`, error)
      // Clear cache on error to force refresh
      permissionCache.delete(roleId)
      throw new Error(handleApiError(error))
    }
  }

  // Remove permission from role
  static async removePermissionFromRole(roleId: number, permissionId: number): Promise<void> {
    try {
      console.log(`RoleService: Removing permission ${permissionId} from role ${roleId}...`)
      await roleApi.delete(`/RemovePermissionFromRole?roleId=${roleId}&permissionId=${permissionId}`)
      console.log("RoleService: Permission removed from role successfully")

      // Clear cache for this role
      permissionCache.delete(roleId)
    } catch (error) {
      console.error(`RoleService: Error removing permission ${permissionId} from role ${roleId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get role permissions - Enhanced version with caching and better error handling
  static async getRolePermissions(roleId: number): Promise<number[]> {
    try {
      // Check cache first
      const cached = permissionCache.get(roleId)
      if (cached) {
        console.log(`RoleService: Using cached permissions for role ${roleId}:`, cached)
        return cached
      }

      console.log(`RoleService: Fetching permissions for role ${roleId}...`)

      const endpointsToTry = [
        `/GetRolePermissions/${roleId}`, // Correct endpoint from Swagger UI
        `/GetRolePermissions/RoleId/${roleId}`, // Alternative with RoleId prefix
        `/GetPermissionsByRole/${roleId}`,
        `/RolePermissions/${roleId}`,
        `/Permissions/${roleId}`,
      ]

      let lastError: any = null

      for (const endpoint of endpointsToTry) {
        try {
          console.log(`RoleService: Trying endpoint: ${endpoint}`)
          const response = await roleApi.get(endpoint)
          console.log(`RoleService: Success with endpoint ${endpoint} for role ${roleId}:`, response.data)

          const permissionIds = this.extractPermissionIds(response.data)

          // Cache the result
          permissionCache.set(roleId, permissionIds)

          console.log(`RoleService: ✅ Working endpoint found: ${endpoint}`)
          return permissionIds
        } catch (error: any) {
          lastError = error
          console.log(`RoleService: ❌ Endpoint ${endpoint} failed:`, error.response?.status || error.message)

          if (error.response?.status === 404) {
            // Continue to next endpoint
            continue
          } else if (error.response?.status >= 500) {
            // Server error, continue to next endpoint
            continue
          } else {
            // Other errors (400, 401, 403, etc.) might indicate the endpoint exists but has other issues
            console.warn(`RoleService: Endpoint ${endpoint} returned ${error.response?.status}, continuing...`)
            continue
          }
        }
      }

      console.warn(`RoleService: All ${endpointsToTry.length} endpoints failed for role ${roleId}.`)
      console.warn(`RoleService: Last error:`, lastError?.response?.status, lastError?.message)
      console.log(`RoleService: Tried endpoints:`, endpointsToTry)
      console.log(`RoleService: No permissions found for role ${roleId} (404) - returning empty array`)

      const emptyResult: number[] = []
      permissionCache.set(roleId, emptyResult)
      return emptyResult
    } catch (error) {
      console.error(`RoleService: Unexpected error fetching permissions for role ${roleId}:`, error)
      return []
    }
  }

  // Helper method to extract permission IDs from various response formats
  private static extractPermissionIds(data: any): number[] {
    if (!data) {
      return []
    }

    let permissionIds: number[] = []

    // Case 1: Direct array of numbers or objects
    if (Array.isArray(data)) {
      permissionIds = data
        .map((item: any) => {
          if (typeof item === "number") return item
          if (typeof item === "string" && !isNaN(Number(item))) return Number(item)
          if (item && typeof item.id === "number") return item.id
          if (item && typeof item.permissionId === "number") return item.permissionId
          return null
        })
        .filter((id: any) => id !== null && !isNaN(id))
    }
    // Case 2: Object with permissionIds array
    else if (data.permissionIds && Array.isArray(data.permissionIds)) {
      permissionIds = data.permissionIds
        .map((id: any) =>
          typeof id === "number" ? id : typeof id === "string" && !isNaN(Number(id)) ? Number(id) : null,
        )
        .filter((id: any) => id !== null)
    }
    // Case 3: Object with permissions array
    else if (data.permissions && Array.isArray(data.permissions)) {
      permissionIds = data.permissions
        .map((perm: any) => {
          if (typeof perm === "number") return perm
          if (perm && typeof perm.id === "number") return perm.id
          if (perm && typeof perm.permissionId === "number") return perm.permissionId
          return null
        })
        .filter((id: any) => id !== null)
    }
    // Case 4: Object with data property
    else if (data.data && Array.isArray(data.data)) {
      permissionIds = data.data
        .map((item: any) => {
          if (typeof item === "number") return item
          if (item && typeof item.id === "number") return item.id
          if (item && typeof item.permissionId === "number") return item.permissionId
          return null
        })
        .filter((id: any) => id !== null)
    }

    // Ensure all IDs are valid numbers and remove duplicates
    const validIds = permissionIds.filter((id: any) => typeof id === "number" && !isNaN(id) && id > 0)

    const uniqueIds = [...new Set(validIds)]

    console.log(`RoleService: Extracted and deduplicated permission IDs:`, uniqueIds)
    return uniqueIds
  }

  // Clear permission cache
  static clearPermissionCache(): void {
    permissionCache.clear()
    console.log("RoleService: Permission cache cleared")
  }

  // Assign role to user
  static async assignRoleToUser(userId: number, roleId: number): Promise<void> {
    try {
      console.log(`RoleService: Assigning role ${roleId} to user ${userId}...`)
      await roleApi.post(`/AssignRoleToUser`, { userId, roleId })
      console.log("RoleService: Role assigned to user successfully")
    } catch (error) {
      console.error(`RoleService: Error assigning role ${roleId} to user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Remove role from user
  static async removeRoleFromUser(userId: number, roleId: number): Promise<void> {
    try {
      console.log(`RoleService: Removing role ${roleId} from user ${userId}...`)
      await roleApi.delete(`/RemoveRoleFromUser/${userId}/${roleId}`)
      console.log("RoleService: Role removed from user successfully")
    } catch (error) {
      console.error(`RoleService: Error removing role ${roleId} from user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }
}

export default RoleService
