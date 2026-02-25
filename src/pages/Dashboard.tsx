"use client"

import type React from "react"
import { useEffect, useState, useRef } from "react"
import { useReportsService } from "../services/reportService"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { DollarSign, ShoppingCart, TrendingUp, Package, Users, IndianRupee, LayoutGrid } from "lucide-react"
import TopSellingPie from "../components/top-selling-pie"
import { useNavigate } from "react-router-dom"
import { inventoryApi } from "../api/api"
import { useLowStockNotifications } from "../hooks/useLowStockNotifications"

// Define an interface for low stock items
interface LowStockItem {
  name: string
  currentStockLevel: number
  reorderLevel: number
}

const Dashboard: React.FC = () => {
  const [overviewData, setOverviewData] = useState<any[]>([])
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("daily")
  const [revenueToday, setRevenueToday] = useState<number>(0)
  const [ordersToday, setOrdersToday] = useState<number>(0)
  const [top5DailyItems, setTop5DailyItems] = useState<Array<{ name: string; quantity?: number; revenue?: number }>>([])
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([])
  const [activeTables, setActiveTables] = useState<any>({
    activeTables: 0,
    availableTables: 0,
    totalTables: 0,
    occupancyPercentage: 0,
  })

  const {
    fetchOrderCounts,
    getDashboardSummary,
    fetchTop5Items,
    fetchActiveTablesCounts,
    getTodayRevenueFromDailyTotals,
  } = useReportsService()
  const navigate = useNavigate()
  const dataFetchedRef = useRef(false)

  useLowStockNotifications(true)

  const getChartColors = () => {
    return {
      orders: "#FCD34D", // Yellow
      revenue: "#3B82F6", // Blue
    }
  }

  // Function to fetch low stock items directly from API
  const fetchLowStockItems = async () => {
    try {
      const response = await inventoryApi.get("/items/low-stock")

      const items = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.data)
          ? response.data.data
          : []

      const mappedItems: LowStockItem[] = items.map((item: any) => ({
        name: item.name || "Unknown Item",
        currentStockLevel: Number(item.currentStockLevel || item.stock || item.quantity || 0),
        reorderLevel: Number(item.reorderLevel || 10),
      }))

      setLowStockItems(mappedItems)
    } catch (err) {
      console.error("Failed to fetch low stock items:", err)
      setLowStockItems([])
    }
  }

  useEffect(() => {
    if (dataFetchedRef.current) return

    let cancelled = false
    ;(async () => {
      try {
        // Use fetchTodaysOrders from reports service instead
        const todayRevenue = await getTodayRevenueFromDailyTotals()
        console.log("[v0] Today's revenue from daily-total-sales-counts:", todayRevenue)

        const dailyOrderCounts = await fetchOrderCounts("daily")
        const todaysOrdersCount = dailyOrderCounts?.[0]?.orders ?? 0

        const [data, , top5Items, activeTablesData] = await Promise.all([
          fetchOrderCounts("daily"),
          getDashboardSummary(),
          fetchTop5Items("daily"),
          fetchActiveTablesCounts(),
        ])

        await fetchLowStockItems()

        if (!cancelled) {
          setOverviewData(data)
          setRevenueToday(todayRevenue || 0)
          setOrdersToday(todaysOrdersCount)
          setTop5DailyItems(top5Items || [])
          setActiveTables(activeTablesData)
          dataFetchedRef.current = true
        }
      } catch (err) {
        console.error("Dashboard Load Error:", err)
        dataFetchedRef.current = true
      }
    })()
    return () => {
      cancelled = true
    }
  }, [fetchOrderCounts, getDashboardSummary, fetchTop5Items, fetchActiveTablesCounts, getTodayRevenueFromDailyTotals])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        console.log("[v0] Fetching order counts for period:", period)
        const data = await fetchOrderCounts(period)
        console.log("[v0] Order counts data received:", data)
        console.log("[v0] Data length:", data?.length)
        console.log("[v0] Sample data point:", data?.[0])
        if (!cancelled) {
          setOverviewData(data)
        }
      } catch (err) {
        console.error("Failed to fetch period data:", err)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [period, fetchOrderCounts])

  const formatINRCurrency = (value?: number | null) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value ?? 0)
  }

  const colors = getChartColors()

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6 bg-background text-foreground min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Sales Overview</h1>
          <p className="text-xs md:text-sm text-muted-foreground">Quick glance at today's performance</p>
        </div>
        <Button
          className="bg-primary hover:opacity-90 shadow-md text-primary-foreground w-full md:w-auto"
          onClick={() => navigate("/reports")}
        >
          <TrendingUp className="mr-2 h-4 w-4" />
          View Reports
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 lg:gap-6">
        <Card className="bg-card text-success-foreground shadow-lg border-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-6">
            <CardTitle className="text-xs md:text-sm font-medium opacity-90">Revenue Today</CardTitle>
            <IndianRupee className="h-5 w-5 md:h-6 md:w-6 opacity-80 text-primary flex-shrink-0" />
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
            <div className="text-lg md:text-2xl font-bold">{formatINRCurrency(revenueToday)}</div>
            <p className="text-xs opacity-70">Today's Earnings</p>
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground shadow-lg border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-6">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Orders Today</CardTitle>
            <ShoppingCart className="h-5 w-5 md:h-6 md:w-6 text-primary opacity-80 flex-shrink-0" />
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
            <div className="text-lg md:text-2xl font-bold text-foreground">{ordersToday}</div>
            <p className="text-xs text-muted-foreground">Total Orders</p>
          </CardContent>
        </Card>

        <Card
          className="bg-card text-card-foreground shadow-lg hover:shadow-xl transition-all border-border cursor-pointer group"
          onClick={() => navigate("/tables")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-6">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Active Tables</CardTitle>
            <LayoutGrid  className="h-5 w-5 md:h-6 md:w-6 text-primary group-hover:scale-110 transition-transform opacity-80 flex-shrink-0" />
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
            <div className="text-lg md:text-2xl font-bold text-foreground">
              {activeTables.activeTables} / {activeTables.totalTables}
            </div>
            <p className="text-xs text-muted-foreground">Available & Total Tables</p>
          </CardContent>
        </Card>

        <Card
          className="bg-card text-card-foreground shadow-lg hover:shadow-xl transition-all border-border cursor-pointer group"
          onClick={() => navigate("/inventory")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-6">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">Low Stock Items</CardTitle>
            <Package className="h-5 w-5 md:h-6 md:w-6 text-primary group-hover:scale-110 transition-transform opacity-80 flex-shrink-0" />
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
            <div className="text-lg md:text-2xl font-bold text-foreground">{lowStockItems.length}</div>
            <p className="text-xs text-muted-foreground">Needs Restocking</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6">
        {/* Top Selling Pie Chart - spans 2 columns on large screens */}
        <div className="lg:col-span-2">
          <TopSellingPie />
        </div>

        {/* Top 5 Items - single column */}
        <Card className="border-border bg-card overflow-hidden">
          <CardHeader>
            <CardTitle className="text-foreground">Top 5 Daily Items</CardTitle>
            <CardDescription className="text-muted-foreground">Best sellers today</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {top5DailyItems.length > 0 ? (
              [...top5DailyItems]
                .sort((a, b) => (b.quantity ?? 0) - (a.quantity ?? 0))
                .slice(0, 5)
                .map((item, index) => {
                  const maxQty = Math.max(...top5DailyItems.map((i) => i.quantity || 0)) || 1
                  const percentage = ((item.quantity || 0) / maxQty) * 100
                  return (
                    <div
                      key={index}
                      className="p-3 border border-border rounded-lg shadow-sm bg-muted/30 transition hover:bg-muted/50"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">Qty: {item.quantity || 0}</p>
                        </div>
                        <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                          #{index + 1}
                        </Badge>
                      </div>
                      <div className="mt-2 w-full bg-muted rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  )
                })
            ) : (
              <div className="text-center text-muted-foreground py-4">
                <p className="text-sm">No data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sales Overview Chart - spans 2 columns */}
      <div className="grid grid-cols-1 gap-6">
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-foreground">Sales Overview</CardTitle>
              <CardDescription className="text-muted-foreground">
                {period.charAt(0).toUpperCase() + period.slice(1)} Orders & Revenue
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              {["daily", "weekly", "monthly"].map((p) => (
                <Button
                  key={p}
                  size="sm"
                  variant={period === p ? "default" : "outline"}
                  onClick={() => setPeriod(p as any)}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {!overviewData || overviewData.length === 0 ? (
              <div className="flex items-center justify-center h-[380px] text-muted-foreground">
                <div className="text-center">
                  <p className="text-lg font-medium">No data available</p>
                  <p className="text-sm mt-2">Check console logs for API response details</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={380}>
                <BarChart data={overviewData} barGap={14} key={period}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }} />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
                    allowDecimals={false}
                    domain={[0, "auto"]}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
                    domain={[0, "auto"]}
                  />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted) / 0.5)" }}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderRadius: "8px",
                      border: "1px solid hsl(var(--border))",
                      color: "hsl(var(--foreground))",
                    }}
                    formatter={(value, name) => {
                      const displayName = name === "orders" ? "Orders" : "Revenue"
                      const formattedValue = name === "revenue" ? `₹${Number(value).toLocaleString()}` : value
                      return [formattedValue, displayName]
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "14px", paddingTop: "10px", color: "hsl(var(--foreground))" }} />
                  <Bar yAxisId="left" dataKey="orders" fill={colors.orders} name="orders" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="revenue" fill={colors.revenue} name="revenue" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Items - Full Width */}
      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-foreground">Low Stock Items</CardTitle>
            <CardDescription className="text-muted-foreground">Items that need restocking</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/inventory")} className="text-sm">
            View All
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {lowStockItems.length > 0 ? (
              lowStockItems.slice(0, 8).map((item, index) => (
                <div
                  key={index}
                  className="p-4 border border-border rounded-lg shadow-sm bg-muted/20 transition hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm text-foreground">{item.name}</p>
                    <Badge
                      className={`${
                        item.currentStockLevel === 0
                          ? "bg-destructive text-destructive-foreground hover:bg-destructive"
                          : item.currentStockLevel <= item.reorderLevel / 2
                            ? "bg-warning text-warning-foreground"
                            : "bg-yellow-500 text-white"
                      }`}
                    >
                      {item.currentStockLevel === 0
                        ? "Out"
                        : item.currentStockLevel <= item.reorderLevel / 2
                          ? "Critical"
                          : "Low"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Stock:</span>
                    <span className="font-semibold text-foreground">
                      {item.currentStockLevel} / {item.reorderLevel}
                    </span>
                  </div>
                  <div className="mt-2 w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${Math.min((item.currentStockLevel / item.reorderLevel) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center text-muted-foreground py-8">
                <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No low stock items</p>
                <p className="text-xs text-muted-foreground mt-1">All items well stocked</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default Dashboard
