// App.tsx - UPDATED VERSION
"use client"

import type React from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "./contexts/AuthContext"
import { NotificationProvider } from "./contexts/NotificationContext"
import { POSProvider } from "./contexts/POSContext"
import { LanguageProvider } from "./contexts/LanguageContext"
import { ThemeProvider } from "./components/theme-provider"
import { Toaster } from "./components/ui/toaster"
import Layout from "./components/Layout"
import Login from "./pages/Login"
import ForgotPassword from "./pages/ForgotPassword"
import Dashboard from "./pages/Dashboard"
import POS from "./pages/POS"
import MenuManagement from "./pages/MenuManagement"
import OrderManagement from "./pages/OrderManagement"
import TableManagement from "./pages/TableManagement"
import TableCategories from "./pages/TableCategories"
import Inventory from "./pages/Inventory" // Main inventory page with Outlet
import CRM from "./pages/CRM"
import UserManagement from "./pages/UserManagement"
import Staff from "./pages/Staff"
import Reports from "./pages/Reports"
import KitchenDisplay from "./pages/KitchenDisplay"
import Settings from "./pages/Settings"
import Profile from "./pages/Profile"
import KOTManagement from "./pages/KOTManagement"
import StationManagement from "./pages/StationManagement"
import Notifications from "./pages/Notifications"

// import RecipeManagement from "./pages/RecipeManagement"; // Added Recipe Management route
import { useAuth } from "./contexts/AuthContext"

// ... (keep your ProtectedRoute and PublicRoute components the same)

const ProtectedRoute: React.FC<{
  children: React.ReactNode
  requiredPermissions?: string[]
  requiredRoles?: string[]
  requireAll?: boolean
}> = ({ children, requiredPermissions = [], requiredRoles = [], requireAll = false }) => {
  const { isAuthenticated, loading, hasRole, hasAllPermissions, hasAnyPermission, user } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-500 mx-auto"></div>
          <p className="mt-4 text-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Check if user is admin - admins have access to everything
  const isAdmin =
    user?.roles?.some((role: string) => role.toLowerCase() === "admin") || user?.permissions?.includes("all")

  // Check permissions if required
  if (requiredPermissions.length > 0 && !isAdmin) {
    const hasRequiredPermissions = requireAll
      ? hasAllPermissions(requiredPermissions)
      : hasAnyPermission(requiredPermissions)

    if (!hasRequiredPermissions) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center p-8 bg-card rounded-lg shadow-lg border border-border">
            <div className="text-red-500 text-6xl mb-4">🚫</div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
            <p className="text-muted-foreground mb-4">You don't have permission to access this page.</p>
            <p className="text-sm text-muted-foreground">Required permissions: {requiredPermissions.join(", ")}</p>
            <button
              onClick={() => window.history.back()}
              className="mt-4 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      )
    }
  }

  // Check roles if required
  if (requiredRoles.length > 0 && !isAdmin) {
    const hasRequiredRole = requiredRoles.some((role) => hasRole(role))

    if (!hasRequiredRole) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center p-8 bg-card rounded-lg shadow-lg border border-border">
            <div className="text-red-500 text-6xl mb-4">🚫</div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
            <p className="text-muted-foreground mb-4">You don't have the required role to access this page.</p>
            <p className="text-sm text-muted-foreground">Required roles: {requiredRoles.join(", ")}</p>
            <button
              onClick={() => window.history.back()}
              className="mt-4 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      )
    }
  }

  return <>{children}</>
}

// Public Route Component (redirects to dashboard if already authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-500 mx-auto"></div>
          <p className="mt-4 text-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return !isAuthenticated ? <>{children}</> : <Navigate to="/" replace />
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="restaurant-pos-theme">
      <AuthProvider>
        <NotificationProvider>
          <POSProvider>
            <LanguageProvider>
              <div className="App">
                <Routes>
                  {/* Public Routes */}
                  <Route
                    path="/login"
                    element={
                      <PublicRoute>
                        <Login />
                      </PublicRoute>
                    }
                  />
                  <Route
                    path="/forgot-password"
                    element={
                      <PublicRoute>
                        <ForgotPassword />
                      </PublicRoute>
                    }
                  />

                  {/* Protected Routes */}
                  <Route
                    path="/*"
                    element={
                      <ProtectedRoute>
                        <Layout>
                          <Routes>
                            <Route index element={<Dashboard />} />
                            <Route
                              path="pos"
                              element={
                                <ProtectedRoute requiredPermissions={["pos.access"]}>
                                  <POS />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="menu"
                              element={
                                <ProtectedRoute requiredPermissions={["menu.view"]}>
                                  <MenuManagement />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="orders"
                              element={
                                <ProtectedRoute requiredPermissions={["orders.view"]}>
                                  <OrderManagement />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="tables"
                              element={
                                <ProtectedRoute requiredPermissions={["tables.view"]}>
                                  <TableManagement />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="table-categories"
                              element={
                                <ProtectedRoute requiredPermissions={["tables.manage"]}>
                                  <TableCategories />
                                </ProtectedRoute>
                              }
                            />

                            {/* INVENTORY ROUTE - Only main route here */}
                            <Route
                              path="inventory/*"
                              element={
                                <ProtectedRoute requiredPermissions={["inventory.view"]}>
                                  <Inventory />
                                </ProtectedRoute>
                              }
                            />

                            <Route
                              path="crm"
                              element={
                                <ProtectedRoute requiredPermissions={["crm.view"]}>
                                  <CRM />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="user-management"
                              element={
                                <ProtectedRoute requiredPermissions={["users.manage"]}>
                                  <UserManagement />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="staff"
                              element={
                                <ProtectedRoute requiredPermissions={["staff.view"]}>
                                  <Staff />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="reports"
                              element={
                                <ProtectedRoute requiredPermissions={["reports.view"]}>
                                  <Reports />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="kitchen"
                              element={
                                <ProtectedRoute requiredPermissions={["kitchen.view"]}>
                                  <KitchenDisplay />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="kot"
                              element={
                                <ProtectedRoute requiredPermissions={["kitchen.view"]}>
                                  <KOTManagement />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="stations"
                              element={
                                <ProtectedRoute requiredPermissions={["kitchen.manage"]}>
                                  <StationManagement />
                                </ProtectedRoute>
                              }
                            />
                            <Route
                              path="settings"
                              element={
                                <ProtectedRoute requiredPermissions={["settings.manage"]}>
                                  <Settings />
                                </ProtectedRoute>
                              }
                            />
                            <Route path="notifications" element={<Notifications />} />
                            <Route path="profile" element={<Profile />} />
                            {/* <Route
                              path="recipe"
                              element={
                                <ProtectedRoute
                                  requiredPermissions={["menu.view"]}
                                >
                                  <RecipeManagement />
                                </ProtectedRoute>
                              }
                            /> */}
                          </Routes>
                        </Layout>
                      </ProtectedRoute>
                    }
                  />
                </Routes>
                <Toaster />
              </div>
            </LanguageProvider>
          </POSProvider>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
