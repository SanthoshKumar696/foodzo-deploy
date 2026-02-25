"use client"

import type React from "react"
import { useAuth } from "@/src/contexts/AuthContext"

interface PermissionWrapperProps {
  requiredPermissions?: string[]
  requiredRoles?: string[]
  requireAll?: boolean
  fallbackComponent?: React.ReactNode
  children: React.ReactNode
}

export const PermissionWrapper: React.FC<PermissionWrapperProps> = ({
  requiredPermissions = [],
  requiredRoles = [],
  requireAll = false,
  fallbackComponent = null,
  children,
}) => {
  const { hasRole, hasAllPermissions, hasAnyPermission } = useAuth()

  // Check permissions
  let hasRequiredPermissions = true
  if (requiredPermissions.length > 0) {
    hasRequiredPermissions = requireAll ? hasAllPermissions(requiredPermissions) : hasAnyPermission(requiredPermissions)
  }

  // Check roles
  let hasRequiredRole = true
  if (requiredRoles.length > 0) {
    hasRequiredRole = requiredRoles.some((role) => hasRole(role))
  }

  const hasAccess = hasRequiredPermissions && hasRequiredRole

  if (!hasAccess) {
    return <>{fallbackComponent}</>
  }

  return <>{children}</>
}
