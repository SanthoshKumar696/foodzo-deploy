// src/components/inventory/InventoryDashboard.tsx
"use client";

import React from "react";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  ChefHat,
  AlertTriangle,
  ShoppingCart,
  TrendingUp,
  RefreshCw,
  Archive,
  MapPin,
  Users,
} from "lucide-react";
import { inventoryService } from "../../services/inventory.service";
import { useToast } from "@/hooks/use-toast";

export const InventoryDashboard: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalItems: 0,
    totalIngredients: 0,
    lowStock: 0,
    openPOs: 0,
    activeSuppliers: 0,
    totalValue: 0,
  });
  const { toast } = useToast();

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch data in parallel
      const [items, ingredients, lowStockItems, purchaseOrders, suppliers] =
        await Promise.all([
          inventoryService.getItems(),
          inventoryService.getIngredients(),
          inventoryService.getLowStockItems(10),
          inventoryService.getPurchaseOrders(),
          inventoryService.getSuppliers(),
        ]);

      const totalValue = Array.isArray(items)
        ? items.reduce(
            (sum, item) =>
              sum +
              (item.defaultCostPrice || 0) * (item.currentStockLevel || 0),
            0
          )
        : 0;

      setStats({
        totalItems: Array.isArray(items) ? items.length : 0,
        totalIngredients: Array.isArray(ingredients) ? ingredients.length : 0,
        lowStock: Array.isArray(lowStockItems) ? lowStockItems.length : 0,
        openPOs: Array.isArray(purchaseOrders)
          ? purchaseOrders.filter((p: any) => p.status === "OPEN").length
          : 0,
        activeSuppliers: Array.isArray(suppliers)
          ? suppliers.filter((s: any) => s.is_active).length
          : 0,
        totalValue,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const statCards = [
    {
      title: "Total Items",
      value: stats.totalItems,
      icon: Package,
      color: "blue",
    },
    {
      title: "Ingredients",
      value: stats.totalIngredients,
      icon: ChefHat,
      color: "green",
    },
    {
      title: "Low Stock",
      value: stats.lowStock,
      icon: AlertTriangle,
      color: "orange",
    },
    {
      title: "Open POs",
      value: stats.openPOs,
      icon: ShoppingCart,
      color: "purple",
    },
    {
      title: "Suppliers",
      value: stats.activeSuppliers,
      icon: Users,
      color: "indigo",
    },
    {
      title: "Total Value",
      value: `₹${stats.totalValue.toLocaleString()}`,
      icon: TrendingUp,
      color: "red",
    },
  ];

  return (
   <div className="w-full overflow-x-hidden flex flex-col">

      <div className="space-y-6 flex-1 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Inventory Overview
            </h2>
            <p className="text-gray-600">
              Complete inventory analytics and insights
            </p>
          </div>
          <Button variant="outline" onClick={loadDashboardData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title} className="border-gray-200">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">{stat.title}</p>
                      <p className="text-2xl font-bold mt-1">{stat.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg bg-${stat.color}-50`}>
                      <Icon className={`h-5 w-5 text-${stat.color}-600`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        {/* <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Button variant="outline" className="flex-col h-auto py-4 bg-transparent">
                <Package className="h-5 w-5 mb-2" />
                <span>Add Item</span>
              </Button>
              <Button variant="outline" className="flex-col h-auto py-4 bg-transparent">
                <ChefHat className="h-5 w-5 mb-2" />
                <span>Add Ingredient</span>
              </Button>
              <Button variant="outline" className="flex-col h-auto py-4 bg-transparent">
                <ShoppingCart className="h-5 w-5 mb-2" />
                <span>Create PO</span>
              </Button>
              <Button variant="outline" className="flex-col h-auto py-4 bg-transparent">
                <Archive className="h-5 w-5 mb-2" />
                <span>Stock Check</span>
              </Button>
            </div>
          </CardContent>
        </Card> */}

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Low Stock Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm text-gray-500 text-center py-4">
                  No low stock items at the moment
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-green-500" />
                Recent Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm text-gray-500 text-center py-4">
                  No recent activities
                </p>
              </div>
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
};
