import { userApi } from "../api/api"

export interface User {
  id: number
  organizationId: number
  username: string
  email: string
  emailVerifiedAt: string | null
  firstName: string
  lastName: string
  phone: string
  avatarUrl: string
  roleIds: number[]
  roles: string[]
  permissionIds: number[]
  permissions: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
  lastLogin?: Date
  gender?: string
  dateOfBirth?: string
  address?: string
  postalCode?: string
  country?: string
  state?: string
  city?: string
  isPasswordResetRequired?: boolean
}

export interface CreateUserRequest {
  username: string
  email: string
  firstName: string
  lastName: string
  phone: string
  roleIds: number[]
  organizationId: number
  isActive: boolean
  gender?: string
  dateOfBirth?: string
  address?: string
  postalCode?: string
  country?: string
  state?: string
  city?: string
  isPasswordResetRequired?: boolean
}

export interface UpdateUserRequest {
  username?: string
  email?: string
  firstName?: string
  lastName?: string
  phone?: string
  roleIds?: number[]
  organizationId?: number
  isActive?: boolean
  gender?: string
  dateOfBirth?: string
  address?: string
  postalCode?: string
  country?: string
  state?: string
  city?: string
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

// Helper function to normalize user data from API
const normalizeUserData = (userData: any): User => {
  // Handle both camelCase and PascalCase API responses
  const rawAvatarUrl = userData.avatarUrl || userData.AvatarUrl || ""

  // Check if it's a local file path and replace with placeholder
  const avatarUrl =
    rawAvatarUrl.startsWith("file://") || rawAvatarUrl.includes("C:/")
      ? "/placeholder.svg?height=40&width=40"
      : rawAvatarUrl

  const user = {
    id: userData.id || userData.Id || Math.floor(Math.random() * 1000000),
    organizationId: userData.organizationId || userData.OrganizationId || 1,
    username: userData.username || userData.Username || userData.email?.split("@")[0] || `user${Date.now()}`,
    email: userData.email || userData.Email || "",
    emailVerifiedAt: userData.emailVerifiedAt || userData.EmailVerifiedAt || null,
    firstName: userData.firstName || userData.FirstName || "",
    lastName: userData.lastName || userData.LastName || "",
    phone: userData.phone || userData.Phone || "",
    avatarUrl: avatarUrl,
    roleIds: userData.roleIds || userData.RoleIds || [],
    roles: userData.roles || userData.Roles || [],
    permissionIds: userData.permissionIds || userData.PermissionIds || [],
    permissions: userData.permissions || userData.Permissions || [],
    isActive:
      userData.isActive !== undefined
        ? userData.isActive
        : userData.IsActive !== undefined
          ? userData.IsActive
          : userData.status === "active" || userData.Status === "active" || true,
    createdAt: userData.createdAt || userData.CreatedAt || new Date().toISOString(),
    updatedAt: userData.updatedAt || userData.UpdatedAt || new Date().toISOString(),
    lastLogin:
      userData.lastLogin || userData.LastLogin ? new Date(userData.lastLogin || userData.LastLogin) : undefined,
    gender: userData.gender || userData.Gender || "",
    dateOfBirth: userData.dateOfBirth || userData.DateOfBirth || "",
    address: userData.address || userData.Address || "",
    postalCode: userData.postalCode || userData.PostalCode || "",
    country: userData.country || userData.Country || "",
    state: userData.state || userData.State || "",
    city: userData.city || userData.City || "",
    isPasswordResetRequired: userData.isPasswordResetRequired !== undefined ? userData.isPasswordResetRequired : false,
  }

  return user
}

class UserService {
  // Get all users
  static async getAllUsers(): Promise<User[]> {
    try {
      console.log("UserService: Fetching all users...")
      const response = await userApi.get("/User/GetAllUsers")
      console.log("UserService: Raw API response:", response.data)

      if (!response.data) {
        console.warn("UserService: No data received from API")
        return []
      }

      // Handle both array and object responses
      const userData = Array.isArray(response.data) ? response.data : [response.data]
      const normalizedUsers = userData.map(normalizeUserData)

      console.log("UserService: Users fetched and normalized successfully:", normalizedUsers)
      return normalizedUsers
    } catch (error) {
      console.error("UserService: Error fetching users:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get user by ID
  static async getUserById(id: number): Promise<User> {
    try {
      console.log(`UserService: Fetching user with ID ${id}...`)
      const response = await userApi.get(`/User/GetUserById/${id}`)
      console.log("UserService: User fetched successfully:", response.data)
      return normalizeUserData(response.data)
    } catch (error) {
      console.error(`UserService: Error fetching user ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Create new user
  static async createUser(userData: CreateUserRequest): Promise<User> {
    try {
      console.log("UserService: Creating new user...", userData)

      const formData = new FormData()

      // Add all required fields as form data
      formData.append("Username", userData.username)
      formData.append("Email", userData.email)
      formData.append("FirstName", userData.firstName || "")
      formData.append("LastName", userData.lastName || "")
      formData.append("Phone", userData.phone || "")
      formData.append("OrganizationId", userData.organizationId.toString())
      formData.append("IsActive", userData.isActive.toString())

      // Add role IDs - backend expects individual form fields for arrays
      if (userData.roleIds && Array.isArray(userData.roleIds)) {
        userData.roleIds.forEach((roleId) => {
          formData.append("RoleIds", roleId.toString())
        })
      }

      // Add default permission ID
      formData.append("PermissionIds", "5")

      formData.append("Gender", userData.gender || "")
      formData.append("DateOfBirth", userData.dateOfBirth || new Date().toISOString().split("T")[0])
      formData.append("Address", userData.address || "")
      formData.append("PostalCode", userData.postalCode || "")
      formData.append("Country", userData.country || "")
      formData.append("StateProvince", userData.state || "")
      formData.append("City", userData.city || "")

      formData.append("IsPasswordResetRequired", userData.isPasswordResetRequired ? "true" : "false")

      // Add optional fields
      formData.append("Bio", "")
      formData.append("Timezone", "")
      formData.append("Language", "")
      formData.append("AvatarUrl", "")

      console.log("UserService: Sending FormData payload")

      const response = await userApi.post("/User/AddUser", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      console.log("UserService: User created successfully:", response.data)

      if (userData.isPasswordResetRequired && response.data) {
        const userId = response.data.id || response.data.Id
        if (userId) {
          try {
            await this.sendPasswordResetEmail(userId, userData.email)
            console.log("UserService: Password reset email sent successfully")
          } catch (emailError) {
            console.error("UserService: Failed to send password reset email:", emailError)
            // Don't fail user creation if email fails
          }
        }
      }

      return normalizeUserData(response.data)
    } catch (error) {
      console.error("UserService: Error creating user:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Update user
  static async updateUser(id: number, userData: UpdateUserRequest): Promise<User> {
    try {
      console.log(`UserService: Updating user ${id}...`, userData)

      // Use FormData for consistent format with create method
      const formData = new FormData()

      // Add the ID
      formData.append("Id", id.toString())

      // Add other fields if they exist
      if (userData.username) formData.append("Username", userData.username)
      if (userData.email) formData.append("Email", userData.email)
      if (userData.firstName) formData.append("FirstName", userData.firstName)
      if (userData.lastName) formData.append("LastName", userData.lastName)
      if (userData.phone) formData.append("Phone", userData.phone)
      if (userData.organizationId) formData.append("OrganizationId", userData.organizationId.toString())
      if (userData.isActive !== undefined) formData.append("IsActive", userData.isActive.toString())

      // Ensure we handle roleIds properly - this is crucial for role updates
      if (userData.roleIds && Array.isArray(userData.roleIds)) {
        // Clear existing roles first by sending an empty array if needed
        // Then add each role ID as a separate form field
        userData.roleIds.forEach((roleId) => {
          formData.append("RoleIds", roleId.toString())
        })
      }

      // Add other optional fields
      if (userData.gender) formData.append("Gender", userData.gender)
      if (userData.dateOfBirth) formData.append("DateOfBirth", userData.dateOfBirth)
      if (userData.address) formData.append("Address", userData.address)
      if (userData.postalCode) formData.append("PostalCode", userData.postalCode)
      if (userData.country) formData.append("Country", userData.country)
      if (userData.state) formData.append("StateProvince", userData.state)
      if (userData.city) formData.append("City", userData.city)

      // Add updated timestamp
      formData.append("UpdatedAt", new Date().toISOString())

      console.log("UserService: Sending update request with FormData")
      const response = await userApi.put(`/User/UpdateUser/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      console.log("UserService: User updated successfully:", response.data)
      return normalizeUserData(response.data)
    } catch (error) {
      console.error(`UserService: Error updating user ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Delete user
  static async deleteUser(id: number): Promise<void> {
    try {
      console.log(`UserService: Deleting user ${id}...`)
      await userApi.delete(`/User/DeleteUser/${id}`)
      console.log("UserService: User deleted successfully")
    } catch (error: any) {
      console.error(`UserService: Error deleting user ${id}:`, error)

      // If user not found (404), consider it already deleted
      if (error.response?.status === 404) {
        console.log("UserService: User not found (404) - considering deletion successful")
        return
      }

      // Handle constraint violations
      if (error.response?.status === 400 || error.response?.status === 409) {
        const message = error.response.data?.message || error.response.data?.error
        if (
          message &&
          (message.includes("constraint") || message.includes("foreign key") || message.includes("reference"))
        ) {
          throw new Error("Cannot delete user: User has associated data. Please remove all associated records first.")
        }
      }

      throw new Error(handleApiError(error))
    }
  }

  // Update user status
  static async updateUserStatus(id: number): Promise<User> {
    try {
      console.log(`UserService: Toggling user ${id} status...`)
      const response = await userApi.put(`/User/ToggleUserStatus/${id}`)
      console.log("UserService: User status toggled successfully:", response.data)
      return normalizeUserData(response.data)
    } catch (error) {
      console.error(`UserService: Error toggling user ${id} status:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get users by organization
  static async getUsersByOrganization(organizationId: number): Promise<User[]> {
    try {
      console.log(`UserService: Fetching users for organization ${organizationId}...`)
      const response = await userApi.get(`/User/GetUsersByOrganization/${organizationId}`)
      console.log("UserService: Organization users fetched successfully:", response.data)

      const userData = Array.isArray(response.data) ? response.data : [response.data]
      return userData.map(normalizeUserData)
    } catch (error) {
      console.error(`UserService: Error fetching users for organization ${organizationId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Get users by role
  static async getUsersByRole(roleId: number): Promise<User[]> {
    try {
      console.log(`UserService: Fetching users for role ${roleId}...`)
      const response = await userApi.get(`/User/GetUsersByRole/${roleId}`)
      console.log("UserService: Role users fetched successfully:", response.data)

      const userData = Array.isArray(response.data) ? response.data : [response.data]
      return userData.map(normalizeUserData)
    } catch (error) {
      console.error(`UserService: Error fetching users for role ${roleId}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Search users
  static async searchUsers(query: string): Promise<User[]> {
    try {
      console.log(`UserService: Searching users with query: ${query}`)
      const response = await userApi.get(`/User/SearchUsers?query=${encodeURIComponent(query)}`)
      console.log("UserService: Users search completed:", response.data)

      const userData = Array.isArray(response.data) ? response.data : [response.data]
      return userData.map(normalizeUserData)
    } catch (error) {
      console.error("UserService: Error searching users:", error)
      throw new Error(handleApiError(error))
    }
  }

  // Get user profile
  static async getUserProfile(id: number): Promise<User> {
    try {
      console.log(`UserService: Fetching profile for user ${id}...`)
      const response = await userApi.get(`/User/GetUserProfile/${id}`)
      console.log("UserService: User profile fetched successfully:", response.data)
      return normalizeUserData(response.data)
    } catch (error) {
      console.error(`UserService: Error fetching user profile ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Update user profile
  static async updateUserProfile(id: number, profileData: Partial<UpdateUserRequest>): Promise<User> {
    try {
      console.log(`UserService: Updating profile for user ${id}...`, profileData)

      // Use FormData for profile updates as well
      const formData = new FormData()

      // Add fields
      if (profileData.username) formData.append("Username", profileData.username)
      if (profileData.firstName) formData.append("FirstName", profileData.firstName)
      if (profileData.lastName) formData.append("LastName", profileData.lastName)
      if (profileData.phone) formData.append("Phone", profileData.phone)
      if (profileData.gender) formData.append("Gender", profileData.gender)
      if (profileData.dateOfBirth) formData.append("DateOfBirth", profileData.dateOfBirth)
      if (profileData.address) formData.append("Address", profileData.address)
      if (profileData.postalCode) formData.append("PostalCode", profileData.postalCode)
      if (profileData.country) formData.append("Country", profileData.country)
      if (profileData.state) formData.append("StateProvince", profileData.state)
      if (profileData.city) formData.append("City", profileData.city)

      // Handle roleIds separately if they are being updated in the profile
      if (profileData.roleIds && Array.isArray(profileData.roleIds)) {
        profileData.roleIds.forEach((roleId) => {
          formData.append("RoleIds", roleId.toString())
        })
      }

      const response = await userApi.put(`/User/UpdateUserProfile/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      console.log("UserService: User profile updated successfully:", response.data)
      return normalizeUserData(response.data)
    } catch (error) {
      console.error(`UserService: Error updating user profile ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Change user password
  static async changeUserPassword(id: number, currentPassword: string, newPassword: string): Promise<void> {
    try {
      console.log(`UserService: Changing password for user ${id}...`)
      await userApi.post(`/User/ChangePassword/${id}`, {
        currentPassword,
        newPassword,
      })
      console.log("UserService: User password changed successfully")
    } catch (error) {
      console.error(`UserService: Error changing password for user ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Reset user password
  static async resetUserPassword(id: number, newPassword: string): Promise<void> {
    try {
      console.log(`UserService: Resetting password for user ${id}...`)
      await userApi.post(`/User/ResetPassword/${id}`, { newPassword })
      console.log("UserService: User password reset successfully")
    } catch (error) {
      console.error(`UserService: Error resetting password for user ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Update user roles specifically
  static async updateUserRoles(id: number, roleIds: number[]): Promise<User> {
    try {
      console.log(`UserService: Updating roles for user ${id}...`, roleIds)

      const formData = new FormData()
      formData.append("Id", id.toString())

      // Add each role ID as a separate form field
      roleIds.forEach((roleId) => {
        formData.append("RoleIds", roleId.toString())
      })

      const response = await userApi.put(`/User/UpdateUserRoles/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      console.log("UserService: User roles updated successfully:", response.data)
      return normalizeUserData(response.data)
    } catch (error) {
      console.error(`UserService: Error updating roles for user ${id}:`, error)
      throw new Error(handleApiError(error))
    }
  }

  // Send password reset email
  static async sendPasswordResetEmail(userId: number, email: string): Promise<void> {
    try {
      console.log(`UserService: Sending password reset email to user ${userId} (${email})...`)
      await userApi.post(`/User/SendPasswordResetEmail`, {
        userId,
        email,
      })
      console.log("UserService: Password reset email sent successfully")
    } catch (error) {
      console.error(`UserService: Error sending password reset email for user ${userId}:`, error)
      throw new Error(handleApiError(error))
    }
  }
}

export default UserService
