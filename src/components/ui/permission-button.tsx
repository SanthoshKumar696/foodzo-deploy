"use client"

import type React from "react"
import { Button, type ButtonProps } from "@/components/ui/button"
import { useAuth } from "@/src/contexts/AuthContext"

interface PermissionButtonProps extends ButtonProps {
  requiredPermissions?: string[]
  requiredRoles?: string[]
  requireAll?: boolean
  fallbackComponent?: React.ReactNode
  hideIfNoAccess?: boolean
}

export const PermissionButton: React.FC<PermissionButtonProps> = ({
  requiredPermissions = [],
  requiredRoles = [],
  requireAll = false,
  fallbackComponent = null,
  hideIfNoAccess = false,
  children,
  disabled,
  ...props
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

  // Hide component if no access and hideIfNoAccess is true
  if (!hasAccess && hideIfNoAccess) {
    return <>{fallbackComponent}</>
  }

  // Disable button if no access
  const isDisabled = disabled || !hasAccess

  return (
    <Button
      {...props}
      disabled={isDisabled}
      className={`${props.className || ""} ${!hasAccess ? "opacity-50 cursor-not-allowed" : ""}`}
      title={!hasAccess ? "You do not have permission to perform this action" : props.title}
    >
      {children}
    </Button>
  )
}
