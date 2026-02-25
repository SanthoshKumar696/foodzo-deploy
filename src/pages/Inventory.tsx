"use client"

import type React from "react"

import { useState } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
// import { InventorySidebar } from "../components/Inventory/InventorySidebar";
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"
import { InventoryDashboard } from "../components/Inventory/InventoryDashboard"
import { useTheme } from "../components/theme-provider"
import { InventoryIngredients } from "../components/Inventory/InventoryIngredients"
import { InventoryCategories } from "../components/Inventory/InventoryCategories"
import { InventorySuppliers } from "../components/Inventory/InventorySuppliers"
import { InventoryPurchaseOrders } from "../components/Inventory/InventoryPurchaseOrders"
// import { InventoryStockMovements } from "../components/Inventory/InventoryStockMovements";
import RecipeManagement from "../components/Inventory/RecipeManagement"
import InventoryWasteRecords from "../components/Inventory/InventoryWasteRecords"

const InventoryStockMovements: React.FC = () => {
  return (
    <div className="flex items-center justify-center h-96">
      <p className="text-muted-foreground">Stock Movements feature coming soon</p>
    </div>
  )
}

const Inventory: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { theme } = useTheme()

  // Get page title from URL

  const isDark = theme === "dark"

  return (
    <div className="w-full space-y-6 px-4 py-4 lg:px-6 lg:py-6">
      {/* Page Content with Nested Routes */}
      <Routes>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<InventoryDashboard />} />

        <Route path="ingredients" element={<InventoryIngredients />} />
        <Route path="categories" element={<InventoryCategories />} />

        <Route path="suppliers" element={<InventorySuppliers />} />
        <Route path="purchase-orders" element={<InventoryPurchaseOrders />} />
        <Route path="stock-movements" element={<InventoryStockMovements />} />
        <Route path="recipe" element={<RecipeManagement />} />
        <Route path="waste-records" element={<InventoryWasteRecords />} />
        {/* Add other inventory routes as needed */}
      </Routes>
    </div>
  )
}

export default Inventory
