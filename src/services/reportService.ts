"use client"

import { useCallback } from "react"
import { reportsApi } from "../api/api"

// Types used by Reports.tsx
export type TimeSeriesPoint = {
  label: string
  revenue?: number
  orders?: number
  customers?: number
  profit?: number
  loss?: number
  // Raw fields for filtering (optional)
  dateISO?: string // for daily/hourly
  weekStartISO?: string // for weekly
  weekEndISO?: string // for weekly
  monthStartISO?: string // for monthly
  hour?: number // for hourly
}

export type TopItem = {
  name: string
  quantity?: number
  revenue?: number
}

export type TopCustomer = {
  name: string
  orders?: number
  revenue?: number
}

export type OrderTaxDetail = {
  orderId?: number | string
  taxAmount?: number // Changed from tax to taxAmount
  taxPercentage?: number | null // Added taxPercentage field
  subtotal?: number
  total?: number
  createdAt?: string
}

export type DashboardSummary = {
  revenueToday: number
  ordersToday: number
  customersToday?: number
  avgOrderTimeMinutes?: number
}

export type OrderTypeCount = { orderType: string; totalOrders: number } // align to exact API format

export type DailyTotalSales = { saleDate: string; totalSalesAmount: number }

export type ItemSalesData = {
  itemName: string
  totalQuantitySold: number
  saleDate?: string
  companyId?: number
}

// ----- Fallbacks (ensure UI never blanks) -----

// Utility: unwrap common API shapes to an array
const unwrapArray = (data: any): any[] => {
  if (Array.isArray(data)) return data
  if (!data) return []

  // .NET / System.Text.Json with $values - check this first
  if (data?.$values && Array.isArray(data.$values)) {
    return data.$values
  }

  // common envelopes
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.Data)) return data.Data
  if (Array.isArray(data?.result)) return data.result
  if (Array.isArray(data?.Result)) return data.Result
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.Items)) return data.Items
  if (Array.isArray(data?.rows)) return data.rows
  if (Array.isArray(data?.Rows)) return data.Rows
  if (Array.isArray(data?.records)) return data.records
  if (Array.isArray(data?.Records)) return data.Records

  // Additional .NET patterns
  if (data?.value && Array.isArray(data.value)) return data.value
  if (data?.Value && Array.isArray(data.Value)) return data.Value

  // nested common shapes
  if (data?.data?.$values && Array.isArray(data.data.$values)) return data.data.$values
  if (data?.result?.$values && Array.isArray(data.result.$values)) return data.result.$values
  if (data?.Result?.$values && Array.isArray(data.Result.$values)) return data.Result.$values

  if (data && typeof data === "object") return [data]
  return []
}

const toNum = (v: any): number | undefined => {
  if (v === undefined || v === null || v === "") return undefined
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined
  if (typeof v === "string") {
    const s = v.trim()
    if (!s) return undefined
    // remove currency symbols and thousands separators, keep digits, dot, minus
    const cleaned = s.replace(/[^\d.-]/g, "")
    if (!cleaned) return undefined
    const n = Number(cleaned)
    return Number.isFinite(n) ? n : undefined
  }
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

// Helper: detect YYYY-MM-DD
const isISODate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s)

// Helper: normalize to YYYY-MM-DD from Date constructed locally
const toLocalISO = (dt: Date) => {
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, "0")
  const d = String(dt.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

// Helper: build label from ISO using local date parts (no UTC parsing)
const labelFromISO = (iso: string) => {
  const [y, m, d] = iso.split("-").map((n) => Number(n))
  const dt = new Date(y, (m || 1) - 1, d || 1)
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

const normalizeTopItems = (rows: any[]): TopItem[] => {
  if (!rows.length) return []
  try {
    const pickName = (r: any) =>
      String(
        r.name ??
          (r.firstName && r.lastName ? `${r.firstName} ${r.lastName}` : null) ??
          r.itemName ??
          r.ItemName ??
          r.dishName ??
          r.DishName ??
          r.title ??
          r.Title ??
          (typeof r.item === "string" ? r.item : typeof r.Item === "string" ? r.Item : null) ??
          r.product ??
          r.Product ??
          r.productName ??
          r.ProductName ??
          r.menuItem ??
          r.MenuItem ??
          r.menuItemName ??
          r.MenuItemName ??
          r.item_name ??
          r.Item_Name ??
          "Unknown",
      )

    const firstNumber = (obj: any, keys: string[]): number | undefined => {
      for (const k of keys) {
        const v = obj?.[k as keyof typeof obj]
        if (v !== undefined && v !== null && v !== "") {
          const n = Number(v)
          if (Number.isFinite(n)) return n
        }
      }
      return undefined
    }

    const map = (r: any): TopItem => {
      const qtyAliases = [
        "totalQuantitySold",
        "TotalQuantitySold",
        "totalQty",
        "TotalQty",
        "totalQuantity",
        "TotalQuantity",
        "quantity",
        "Quantity",
        "qty",
        "Qty",
        "count",
        "Count",
        "salesCount",
        "SalesCount",
        "quantitySold",
        "QuantitySold",
        "qtySold",
        "QtySold",
        "units",
        "Units",
        "unitCount",
        "UnitCount",
        "itemCount",
        "ItemCount",
        "totalItemsSold",
        "TotalItemsSold",
        "ordersCount",
        "OrdersCount",
        "sold",
        "Sold",
      ]

      const revenueAliases = [
        "totalRevenue",
        "TotalRevenue",
        "revenue",
        "Revenue",
        "total",
        "Total",
        "totalAmount",
        "TotalAmount",
        "amount",
        "Amount",
        "sum",
        "Sum",
        "sales",
        "Sales",
        "totalSales",
        "TotalSales",
        "grandTotal",
        "GrandTotal",
        "value",
        "Value",
        "netAmount",
        "NetAmount",
      ]

      let quantity = firstNumber(r, qtyAliases)
      let revenue = firstNumber(r, revenueAliases)

      // generic numeric fallback stays the same
      if (quantity === undefined && revenue === undefined) {
        const numericEntries = Object.entries(r)
          .map(([k, v]) => [k, Number(v)] as const)
          .filter(([, n]) => Number.isFinite(n) && n > 0)
          .sort((a, b) => b[1] - a[1])

        if (numericEntries.length) {
          const [k, v] = numericEntries[0]
          if (/count|qty|quantity|units|sold/i.test(k)) quantity = v
          else revenue = v
        }
      }

      const item: TopItem = { name: pickName(r), quantity, revenue }
      return item
    }

    const normalized = rows.map(map)
    return normalized
  } catch {
    return []
  }
}

const normalizeTopCustomers = (rows: any[]): TopCustomer[] => {
  if (!rows.length) return []
  try {
    return rows.map((r) => ({
      name: String(
        r.name ?? (r.firstName && r.lastName ? `${r.firstName} ${r.lastName}` : null) ?? r.customerName ?? "Unknown",
      ),
      orders:
        r.orders !== undefined
          ? Number(r.orders)
          : r.orderCount !== undefined
            ? Number(r.orderCount)
            : r.totalOrders !== undefined
              ? Number(r.totalOrders)
              : undefined,
      revenue:
        r.revenue !== undefined
          ? Number(r.revenue)
          : r.total !== undefined
            ? Number(r.total)
            : r.totalSpent !== undefined
              ? Number(r.totalSpent)
              : undefined,
    }))
  } catch {
    return []
  }
}

const normalizeOrderTax = (rows: any[]): OrderTaxDetail[] => {
  if (!rows.length) return []
  try {
    return rows.map((r) => ({
      orderId: r.orderId ?? r.id ?? r.orderNumber,
      taxAmount: r.taxAmount ?? r.tax, // Handle both taxAmount and tax fields
      taxPercentage: r.taxPercentage ?? null,
      subtotal: r.subtotal ?? r.subTotal ?? r.amountBeforeTax,
      total: r.total ?? r.totalAmount ?? (r.subtotal && r.taxAmount ? r.subtotal + r.taxAmount : undefined),
      createdAt: r.createdAt ?? r.created_on ?? r.date ?? r.orderDate,
    }))
  } catch {
    return []
  }
}

// Main hook
export function useReportsService() {
  // SALES REPORT endpoints (from /api/SalesReport) - keeping these as they work
  const fetchSalesSeries = useCallback(
    async (period: "daily" | "hourly" | "monthly" | "weekly"): Promise<TimeSeriesPoint[]> => {
      try {
        let url = ""
        if (period === "daily") url = "/SalesReport/daily-sales"
        if (period === "hourly") url = "/SalesReport/hourly-sales"
        if (period === "monthly") url = "/SalesReport/monthly-sales"

        console.log(`[v0] Fetching ${period} sales from:`, url)
        console.log(`[v0] Period type:`, typeof period, period)
        const response = await reportsApi.get(url)

        const rows = unwrapArray(response.data)
        console.log(`[v0] ${period} sales API response:`, rows)
        console.log(`[v0] Rows length:`, rows.length)
        console.log(`[v0] First row:`, rows[0])

        if (period === "monthly" && rows.length > 0) {
          const monthlyData: Record<string, TimeSeriesPoint> = {}

          rows.forEach((item) => {
            const monthKey = item.month
            if (!monthKey) return

            if (!monthlyData[monthKey]) {
              const date = new Date(monthKey + "-01")
              monthlyData[monthKey] = {
                label: date.toLocaleDateString("en-US", { year: "numeric", month: "long" }),
                revenue: 0,
                orders: 0,
                monthStartISO: monthKey + "-01",
              }
            }

            monthlyData[monthKey].revenue = (monthlyData[monthKey].revenue || 0) + (item.totalAmount || 0)
            monthlyData[monthKey].orders = (monthlyData[monthKey].orders || 0) + (item.totalOrders || 0)
          })

          const result = Object.values(monthlyData)
          console.log(`[v0] Processed monthly sales data:`, result)
          return result
        }

        if (period === "daily" && rows.length > 0) {
          const dailyData: Record<string, TimeSeriesPoint> = {}

          rows.forEach((item) => {
            const dateKey = item.date
            if (!dateKey) return

            if (!dailyData[dateKey]) {
              const date = new Date(dateKey)
              dailyData[dateKey] = {
                label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                revenue: 0,
                orders: 0,
                dateISO: dateKey,
              }
            }

            dailyData[dateKey].revenue = (dailyData[dateKey].revenue || 0) + (item.totalAmount || 0)
            dailyData[dateKey].orders = (dailyData[dateKey].orders || 0) + (item.totalOrders || 0)
          })

          const result = Object.values(dailyData).sort((a, b) => (a.dateISO || "").localeCompare(b.dateISO || ""))
          console.log(`[v0] Processed daily sales data:`, result)
          return result
        }

        if (period === "hourly" && rows.length > 0) {
          console.log(`[v0] Processing hourly sales data...`)
          const groupedByHour: Record<string, TimeSeriesPoint> = {}

          rows.forEach((item, index) => {
            console.log(`[v0] Processing item ${index}:`, item)
            const hour = item.hour
            console.log(`[v0] Hour value:`, hour, typeof hour)

            if (hour === undefined || hour === null) {
              console.log(`[v0] Skipping item with undefined hour`)
              return
            }

            if (!groupedByHour[hour]) {
              groupedByHour[hour] = {
                label: `${hour}:00`,
                revenue: 0,
                orders: 0,
              }
            }

            groupedByHour[hour].revenue = (groupedByHour[hour].revenue || 0) + (item.totalAmount || 0)
            groupedByHour[hour].orders = (groupedByHour[hour].orders || 0) + (item.totalOrders || 0)
            console.log(`[v0] Updated hourly data for hour ${hour}:`, groupedByHour[hour])
          })

          console.log(`[v0] All hourly data:`, groupedByHour)

          const result = Object.values(groupedByHour).sort((a, b) => {
            // Sort by the hour label
            return a.label.localeCompare(b.label)
          })
          console.log(`[v0] Final processed hourly sales data:`, result)
          return result
        }

        console.log(`[v0] No matching condition for ${period} sales, returning empty array`)
        return []
      } catch (error) {
        console.error(`[v0] Error fetching ${period} sales:`, error)
        return []
      }
    },
    [reportsApi, unwrapArray],
  )

  const fetchTopItems = useCallback(async (period: "daily" | "weekly" | "monthly"): Promise<TopItem[]> => {
    try {
      const url = `/SalesReport/${period}-top-selling-items`

      const res = await reportsApi.get(url)
      const rows = unwrapArray(res?.data)

      return normalizeTopItems(rows)
    } catch (error) {
      console.error("Error fetching top items:", error)
      return []
    }
  }, [])

  const fetchTop5Items = useCallback(
    async (
      period: "daily" | "weekly" | "monthly",
      weekStartDate?: string,
      weekEndDate?: string,
    ): Promise<TopItem[]> => {
      try {
        let url = `/SalesReport/top5-${period}-sales-items`

        if (period === "weekly" && weekStartDate && weekEndDate) {
          const params = new URLSearchParams({
            weekStartDate,
            weekEndDate,
          })
          url += `?${params.toString()}`
        }

        console.log(`[v0] Fetching top 5 ${period} items from:`, url)
        const res = await reportsApi.get(url)
        const rows = unwrapArray(res?.data)
        console.log(`[v0] Top 5 ${period} items API response:`, rows)
        console.log("[v0] Raw item keys:", rows?.[0] ? Object.keys(rows[0]) : null)

        const normalized = normalizeTopItems(rows).slice(0, 5)
        console.log("[v0] Normalized items (first 3):", normalized.slice(0, 3))
        return normalized
      } catch (error) {
        console.error(`[v0] Error fetching top 5 ${period} items:`, error)
        return []
      }
    },
    [],
  )

  const fetchOrderCounts = useCallback(
    async (period: "daily" | "weekly" | "monthly" | "hourly"): Promise<TimeSeriesPoint[]> => {
      try {
        let url = ""
        if (period === "daily") url = "/SalesReport/daily-sales-order-count"
        if (period === "weekly") url = "/SalesReport/weekly-sales-order-count"
        if (period === "monthly") url = "/SalesReport/monthly-sales-order-count"
        if (period === "hourly") url = "/SalesReport/hourly-sales-order-count"

        console.log(`[v0] Fetching ${period} order counts from:`, url)
        const res = await reportsApi.get(url)
        const data = res?.data
        console.log(`[v0] ${period} order counts API response:`, data)
        console.log(`[v0] Response has $values:`, data?.$values ? "YES" : "NO")
        console.log(`[v0] $values length:`, data?.$values?.length)

        const rows = unwrapArray(data)
        console.log(`[v0] Unwrapped ${period} data:`, rows)
        console.log(`[v0] Unwrapped data length:`, rows?.length)
        console.log(`[v0] First unwrapped item:`, rows?.[0])

        if (!Array.isArray(rows) || !rows.length) {
          console.log(`[v0] No data found for ${period} period`)
          return []
        }

        const normalized = rows.map((item, index) => {
          let label = ""
          let orders = 0
          let revenue = 0
          // include raw fields for filters
          let dateISO: string | undefined
          let weekStartISO: string | undefined
          let weekEndISO: string | undefined
          let monthStartISO: string | undefined
          let hour: number | undefined

          const extractDatePart = (s: unknown): string | null => {
            if (typeof s !== "string") return null
            const m = s.match(/^\d{4}-\d{2}-\d{2}/) // grabs YYYY-MM-DD at start
            return m ? m[0] : null
          }

          if (period === "daily") {
            const raw = String(item.day ?? item.date ?? item.saleDate ?? "")
            const part = extractDatePart(raw)
            if (part) {
              const y = Number(part.slice(0, 4))
              const m = Number(part.slice(5, 7)) - 1
              const d = Number(part.slice(8, 10))
              const dt = new Date(y, m, d)
              dateISO = toLocalISO(dt)
              label = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
            } else if (raw) {
              const dt = new Date(raw)
              if (!isNaN(dt.getTime())) {
                dateISO = toLocalISO(dt)
                label = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
              } else {
                label = raw || `Day ${index + 1}`
              }
            } else {
              label = `Day ${index + 1}`
            }
            orders = item.totalOrdersCount ?? item.orders ?? 0
            revenue = item.totalAmount ?? item.revenue ?? 0
          } else if (period === "weekly") {
            const wsRaw = String(item.weekStartDate ?? "")
            const weRaw = String(item.weekEndDate ?? "")
            const wsPart = extractDatePart(wsRaw)
            const wePart = extractDatePart(weRaw)
            if (wsPart && wePart) {
              const ws = new Date(
                Number(wsPart.slice(0, 4)),
                Number(wsPart.slice(5, 7)) - 1,
                Number(wsPart.slice(8, 10)),
              )
              const we = new Date(
                Number(wePart.slice(0, 4)),
                Number(wePart.slice(5, 7)) - 1,
                Number(wePart.slice(8, 10)),
              )
              label = `${ws.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${we.toLocaleDateString(
                "en-US",
                { month: "short", day: "numeric" },
              )}`
              weekStartISO = toLocalISO(ws)
              weekEndISO = toLocalISO(we)
            } else {
              label = item.label ?? "Week"
            }
            orders = item.totalOrdersCount ?? item.orders ?? 0
            revenue = item.totalAmount ?? item.revenue ?? 0
          } else if (period === "monthly") {
            const msRaw = String(item.monthStartDate ?? item.month ?? "")
            const part = extractDatePart(msRaw)
            if (part) {
              const ms = new Date(Number(part.slice(0, 4)), Number(part.slice(5, 7)) - 1, Number(part.slice(8, 10)))
              label = ms.toLocaleDateString("en-US", { year: "numeric", month: "long" })
              monthStartISO = toLocalISO(ms)
            } else if (typeof item.month === "string" && /^\d{4}-\d{2}$/.test(item.month)) {
              const [y, m] = item.month.split("-").map((n: string) => Number(n))
              const ms = new Date(Number(y), Number(m) - 1, 1)
              label = ms.toLocaleDateString("en-US", { year: "numeric", month: "long" })
              monthStartISO = toLocalISO(ms)
            } else {
              label = item.label ?? "Month"
            }
            orders = item.totalOrdersCount ?? item.orders ?? 0
            revenue = item.totalAmount ?? item.revenue ?? 0
          } else if (period === "hourly") {
            label = String(item.hour ?? `Hour ${index + 1}`)
            orders = item.totalOrdersCount ?? item.orders ?? 0
            revenue = item.totalAmount ?? item.revenue ?? 0
            hour = Number(item.hour)
            const raw = String(item.day ?? item.date ?? "")
            const part = extractDatePart(raw)
            if (part) {
              const dt = new Date(Number(part.slice(0, 4)), Number(part.slice(5, 7)) - 1, Number(part.slice(8, 10)))
              dateISO = toLocalISO(dt)
            } else if (raw) {
              const dt = new Date(raw)
              if (!isNaN(dt.getTime())) dateISO = toLocalISO(dt)
            }
          }

          return { label, orders, revenue, dateISO, weekStartISO, weekEndISO, monthStartISO, hour }
        })

        console.log(`[v0] Normalized ${period} order counts:`, normalized)
        return normalized
      } catch (error) {
        console.error(`[v0] Error fetching ${period} order counts:`, error)
        // Return empty on error; do not use any mock/fallback data
        return []
      }
    },
    [],
  )

  const fetchOrderTaxDetails = useCallback(async (): Promise<OrderTaxDetail[]> => {
    try {
      console.log("[v0] Fetching order tax details from API")
      const res = await reportsApi.get("/SalesReport/order-tax-details")
      console.log("[v0] Order tax details API response:", res?.data)

      const rows = unwrapArray(res?.data)
      console.log("[v0] Normalized order tax rows:", rows)

      if (!rows.length) {
        console.log("[v0] No order tax data received, using fallback")
        return []
      }

      const normalized = normalizeOrderTax(rows)
      console.log("[v0] Final normalized order tax data:", normalized)

      return normalized
    } catch (error) {
      console.error("[v0] Error fetching order tax details:", error)
      return []
    }
  }, [])

  const fetchTopCustomers = useCallback(async (): Promise<TopCustomer[]> => {
    try {
      const res = await reportsApi.get("/Report/top-customers")
      const rows = unwrapArray(res?.data)

      return normalizeTopCustomers(rows)
    } catch (error) {
      console.error("Error fetching top customers:", error)
      return []
    }
  }, [])

  const getDashboardSummary = useCallback(async (): Promise<DashboardSummary> => {
    try {
      // Prefer a dedicated endpoint if your API has it
      // Fallback to daily sales/order count aggregate
      const res = await reportsApi.get("/SalesReport/daily-sales-order-count")
      const data = res?.data || {}
      const revenue = toNum(data.totalAmount) ?? 0
      const orders = toNum(data.totalOrdersCount) ?? 0

      // Best-effort derivations; adjust if your API returns these directly
      const customers = toNum(data.totalCustomers) ?? undefined
      const avgTime =
        toNum(data.avgOrderTimeMinutes) ??
        (toNum(data.totalPrepMinutes) && orders ? Math.round(Number(data.totalPrepMinutes) / orders) : undefined)

      return {
        revenueToday: revenue,
        ordersToday: orders,
        customersToday: customers,
        avgOrderTimeMinutes: avgTime,
      }
    } catch {
      // Safe fallback to zeros to avoid UI blanking
      return {
        revenueToday: 0,
        ordersToday: 0,
      }
    }
  }, [])

  const fetchPeriodSeries = useCallback(
    async (period: "daily" | "weekly" | "monthly"): Promise<TimeSeriesPoint[]> => {
      try {
        if (period === "weekly") {
          // Use the existing weekly order counts endpoint for weekly data
          return await fetchOrderCounts("weekly")
        } else if (period === "daily") {
          return await fetchSalesSeries("daily")
        } else if (period === "monthly") {
          return await fetchSalesSeries("monthly")
        }
        return []
      } catch (error) {
        console.error(`[v0] Error fetching ${period} period series:`, error)
        if (period === "weekly") return []
        if (period === "monthly") return []
        return []
      }
    },
    [fetchOrderCounts, fetchSalesSeries],
  )

  const fetchSalesByCategory = useCallback(async (): Promise<{ name: string; value: number; color: string }[]> => {
    try {
      console.log("[v0] Fetching sales by category from API")
      const res = await reportsApi.get("/SalesReport/daily-sales")
      const rows = unwrapArray(res?.data)
      console.log("[v0] Sales by category API response:", rows)

      if (!rows.length) {
        console.log("[v0] No category data received, using fallback")
        return [
          { name: "Main Dishes", value: 400, color: "#ef4444" },
          { name: "Appetizers", value: 300, color: "#f97316" },
          { name: "Desserts", value: 200, color: "#eab308" },
          { name: "Beverages", value: 100, color: "#22c55e" },
        ]
      }

      // Group by dish name and aggregate
      const categoryData: Record<string, number> = {}
      rows.forEach((item) => {
        const dishName = item.dishName || "Unknown"
        const amount = item.totalAmount || 0
        categoryData[dishName] = (categoryData[dishName] || 0) + amount
      })

      // Convert to chart format with colors
      const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#8b5cf6", "#06b6d4", "#f59e0b"]
      const result = Object.entries(categoryData)
        .sort(([, a], [, b]) => b - a) // Sort by value descending
        .slice(0, 6) // Top 6 categories
        .map(([name, value], index) => ({
          name,
          value,
          color: colors[index % colors.length],
        }))

      console.log("[v0] Processed sales by category:", result)
      return result
    } catch (error) {
      console.error("[v0] Error fetching sales by category:", error)
      return [
        { name: "Main Dishes", value: 400, color: "#ef4444" },
        { name: "Appetizers", value: 300, color: "#f97316" },
        { name: "Desserts", value: 200, color: "#eab308" },
        { name: "Beverages", value: 100, color: "#22c55e" },
      ]
    }
  }, [])

  const getLastWeekDateRange = () => {
    const today = new Date()
    const lastWeek = new Date(today)
    lastWeek.setDate(today.getDate() - 7)

    // Get Monday of last week
    const lastMonday = new Date(lastWeek)
    lastMonday.setDate(lastWeek.getDate() - lastWeek.getDay() + 1)

    // Get Sunday of last week
    const lastSunday = new Date(lastMonday)
    lastSunday.setDate(lastMonday.getDate() + 6)

    return {
      weekStartDate: lastMonday.toISOString().split("T")[0],
      weekEndDate: lastSunday.toISOString().split("T")[0],
    }
  }

  const fetchDailyTotalSalesCounts = useCallback(async (): Promise<DailyTotalSales[]> => {
    try {
      const res = await reportsApi.get("/SalesReport/daily-total-sales-counts")
      const rows = Array.isArray(res?.data) ? res.data : unwrapArray(res?.data)
      console.log("[v0] daily-total-sales-counts API response:", rows)
      return rows
        .map((r: any) => ({
          saleDate: String(r.saleDate ?? r.day ?? r.date ?? r.salesDate ?? r.dt),
          totalSalesAmount: Number(r.totalSalesAmount ?? r.totalAmount ?? r.amount ?? 0),
        }))
        .filter((r: DailyTotalSales) => !!r.saleDate)
    } catch (e) {
      console.warn("[v0] fetchDailyTotalSalesCounts failed:", e)
      return []
    }
  }, [])

  const getRevenueForDate = useCallback(
    async (isoDate: string): Promise<number> => {
      const list = await fetchDailyTotalSalesCounts()
      const target = new Date(isoDate)
      const rev =
        list.find((r) => {
          const d = new Date(r.saleDate)
          return d.toDateString() === target.toDateString()
        })?.totalSalesAmount ?? 0
      return rev
    },
    [fetchDailyTotalSalesCounts],
  )

  const getTodayRevenueFromDailyTotals = useCallback(async (): Promise<number> => {
    try {
      const today = new Date()
      const isoDate = today.toISOString().split("T")[0] // e.g. "2025-09-15"
      const revenue = await getRevenueForDate(isoDate)
      return revenue
    } catch (e) {
      console.error("[v0] getTodayRevenueFromDailyTotals failed:", e)
      return 0
    }
  }, [getRevenueForDate])

  const fetchTopSellingByRange = useCallback(
    async (fromDate: string, toDate: string, count: number): Promise<TopItem[]> => {
      try {
        const params = new URLSearchParams({ from: fromDate, to: toDate, count: count.toString() })
        const url = `/Report/top-selling?${params.toString()}`

        console.log(`[v0] Fetching top selling items from:`, url)
        const res = await reportsApi.get(url)
        const rows = unwrapArray(res?.data)
        console.log(`[v0] Top selling items API response:`, rows)
        console.log("[v0] Raw item keys:", rows?.[0] ? Object.keys(rows[0]) : null)

        const normalized = normalizeTopItems(rows).slice(0, count)
        console.log("[v0] Normalized items (first 3):", normalized.slice(0, 3))
        return normalized
      } catch (error) {
        console.error(`[v0] Error fetching top selling items:`, error)
        return []
      }
    },
    [],
  )

  const fetchOrderTypeCounts = useCallback(async (): Promise<OrderTypeCount[]> => {
    try {
      const res = await reportsApi.get("/SalesReport/order-type-counts")
      const rows = unwrapArray(res?.data)

      const normalizeName = (raw: unknown): "Delivery" | "Takeaway" | "Dine-In" | null => {
        const s = String(
          (raw as any)?.orderType ??
            (raw as any)?.OrderType ??
            (raw as any)?.type ??
            (raw as any)?.Type ??
            (raw as any)?.name ??
            (raw as any)?.Name ??
            (raw as any)?.category ??
            (raw as any)?.Category ??
            raw ??
            "",
        )
          .replace(/\s+/g, " ")
          .trim()

        if (/delivery/i.test(s)) return "Delivery"
        if (/take[\s-]?away|pickup|pick[-\s]?up/i.test(s)) return "Takeaway"
        if (/dine[-\s]?in|dining|dinein/i.test(s)) return "Dine-In"
        return null
      }

      const getCount = (r: any): number =>
        (toNum(r?.totalOrders) ??
          toNum(r?.TotalOrders) ??
          toNum(r?.totalOrdersCount) ??
          toNum(r?.orders) ??
          toNum(r?.orderCount) ??
          toNum(r?.count) ??
          toNum(r?.totalCount) ??
          toNum(r?.TotalCount) ??
          0) as number

      // 1) Try to pass-through if API already returns 3 recognized rows
      const mapped = rows
        .map((r: any) => {
          const label = normalizeName(r)
          if (!label) return null
          return { orderType: label, totalOrders: getCount(r) }
        })
        .filter(Boolean) as OrderTypeCount[]

      if (mapped.length === 3) {
        // preserve API-provided order but normalize labels consistently
        console.log("[v0] OrderTypeCounts (pass-through):", mapped)
        return mapped
      }

      // 2) Otherwise aggregate into the three buckets
      const bucket: Record<"Delivery" | "Takeaway" | "Dine-In", number> = {
        Delivery: 0,
        Takeaway: 0,
        "Dine-In": 0,
      }

      rows.forEach((r: any) => {
        const key = normalizeName(r)
        if (key) bucket[key] += getCount(r)
      })

      const result: OrderTypeCount[] = [
        { orderType: "Delivery", totalOrders: bucket["Delivery"] },
        { orderType: "Takeaway", totalOrders: bucket["Takeaway"] },
        { orderType: "Dine-In", totalOrders: bucket["Dine-In"] },
      ]

      console.log("[v0] OrderTypeCounts (bucketed):", result)
      return result
    } catch (e) {
      console.error("[v0] fetchOrderTypeCounts failed:", e)
      return [
        { orderType: "Delivery", totalOrders: 0 },
        { orderType: "Takeaway", totalOrders: 0 },
        { orderType: "Dine-In", totalOrders: 0 },
      ]
    }
  }, [])

  const fetchDateRangeSalesItems = useCallback(async (startDate: string, endDate: string): Promise<TopItem[]> => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate,
      })
      const url = `/SalesReport/date-range-sales-items-name?${params.toString()}`

      console.log(`[v0] Fetching date range sales items from:`, url)
      const res = await reportsApi.get(url)
      const rows = unwrapArray(res?.data)
      console.log(`[v0] Date range sales items API response:`, rows)
      console.log("[v0] Raw date range item keys:", rows?.[0] ? Object.keys(rows[0]) : null)

      const normalized = normalizeTopItems(rows)
      console.log("[v0] Normalized date range items (first 3):", normalized.slice(0, 3))
      return normalized
    } catch (error) {
      console.error(`[v0] Error fetching date range sales items:`, error)
      return []
    }
  }, [])

  const fetchWeekendSalesItems = useCallback(async (startDate: string, endDate: string): Promise<TopItem[]> => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate,
      })
      const url = `/SalesReport/weekend-sales-items-name?${params.toString()}`

      console.log(`[v0] Fetching weekend sales items from:`, url)
      const res = await reportsApi.get(url)
      const rows = unwrapArray(res?.data)
      console.log(`[v0] Weekend sales items API response:`, rows)
      console.log("[v0] Raw weekend item keys:", rows?.[0] ? Object.keys(rows[0]) : null)

      const normalized = normalizeTopItems(rows)
      console.log("[v0] Normalized weekend items (first 3):", normalized.slice(0, 3))
      return normalized
    } catch (error) {
      console.error(`[v0] Error fetching weekend sales items:`, error)
      return []
    }
  }, [])

  const fetchActiveTablesCounts = useCallback(async (): Promise<any> => {
    try {
      console.log("[v0] Fetching active table counts from kitchen dashboard API...")
      const res = await reportsApi.get("/TableCounts/summary")

      const data = res?.data
      console.log("[v0] Table counts response:", data)
      console.log(
        "[v0] Table counts breakdown - activeTables:",
        data?.activeTables,
        "availableTables:",
        data?.availableTables,
        "totalTables:",
        data?.totalTables,
      )

      return {
        totalTables: data?.totalTables ?? 0,
        activeTables: data?.activeTables ?? 0,
        availableTables: data?.availableTables ?? 0,
        occupancyPercentage: data?.occupancyPercentage ?? 0,
        tables: Array.isArray(data?.tables) ? data.tables : [],
      }
    } catch (error) {
      console.error("[v0] Failed to fetch table counts:", error)
      return {
        totalTables: 0,
        activeTables: 0,
        availableTables: 0,
        occupancyPercentage: 0,
        tables: [],
      }
    }
  }, [])

  const getPeriodKey = (item: any, period: "daily" | "hourly" | "monthly" | "weekly"): string => {
    if (period === "daily" || (period === "weekly") || (period === "monthly")) {
      return item[period] || item.label
    }
    if (period === "hourly") {
      return `${item.hour}:00`
    }
    return item.label
  }

  const normalizeChartData = useCallback(
    (rows: any[], period: "daily" | "hourly" | "monthly" | "weekly"): TimeSeriesPoint[] => {
      const aggregatedData: Record<string, TimeSeriesPoint> = {}

      rows.forEach((item) => {
        const key =
          period === "hourly"
            ? item.hour?.split(" - ")[0]
            : period === "daily"
              ? item.date
              : period === "weekly"
                ? item.week
                : item.month

        if (!key) return

        if (!aggregatedData[key]) {
          aggregatedData[key] = {
            label: key,
            revenue: 0,
            orders: 0,
            customers: 0,
            dateISO: period === "daily" ? item.date : undefined,
            weekStartISO: period === "weekly" ? item.weekStartDate : undefined,
            weekEndISO: period === "weekly" ? item.weekEndDate : undefined,
            monthStartISO: period === "monthly" ? item.monthStartDate : undefined,
            hour: period === "hourly" ? Number(key) : undefined,
          }
        }

        aggregatedData[key].revenue = (aggregatedData[key].revenue || 0) + (item.totalAmount || 0)
        aggregatedData[key].orders = (aggregatedData[key].orders || 0) + (item.totalOrders || 1)
      })

      const result = Object.values(aggregatedData)
      return result
    },
    [],
  )

  const fetchOverallTotalRevenue = useCallback(async (): Promise<number> => {
    try {
      const response = await reportsApi.get("/SalesReport/overall-total-revenue")
      const data = response?.data
      console.log("[reportService] Overall total revenue API response:", data)

      if (data && typeof data === "object" && "totalRevenue" in data) {
        return Number(data.totalRevenue) || 0
      }
      // Fallback if response is directly a number
      if (typeof data === "number") {
        return data
      }
      return 0
    } catch (error) {
      console.error("[reportService] fetchOverallTotalRevenue failed:", error)
      return 0
    }
  }, [])

  const fetchTodaysOrders = useCallback(async (): Promise<any[]> => {
    try {
      const today = new Date()
      const isoDate = today.toISOString().split("T")[0] // e.g. "2025-09-15"

      const params = {
        fromDate: isoDate,
        toDate: isoDate,
        pageSize: 1000,
      }

      const res = await reportsApi.get("/SalesReport/dailysales-orders-count", { params })
      console.log("[v0] Today's orders API response:", res?.data)

      let ordersData: any[] = []

      if (Array.isArray(res?.data)) {
        ordersData = res.data
      } else if (res?.data?.$values && Array.isArray(res.data.$values)) {
        ordersData = res.data.$values
      } else if (res?.data?.data && Array.isArray(res.data.data)) {
        ordersData = res.data.data
      } else if (res?.data?.success !== undefined) {
        if (res.data.success && res.data.data) {
          ordersData = Array.isArray(res.data.data) ? res.data.data : [res.data.data]
        }
      }

      return ordersData || []
    } catch (e) {
      console.error("[v0] fetchTodaysOrders failed:", e)
      return []
    }
  }, [])

  const fetchTodayItemSales = useCallback(async (startDate?: string, endDate?: string): Promise<ItemSalesData[]> => {
    try {
      const params: any = {}

      // If only startDate provided, use it as the date parameter
      if (startDate && !endDate) {
        let dateParam = startDate

        // If date is in DD-MM-YYYY format, convert to YYYY-MM-DD
        if (startDate.includes("-") && startDate.length === 10) {
          const parts = startDate.split("-")
          if (parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
            dateParam = `${parts[2]}-${parts[1]}-${parts[0]}`
          }
        }
        params.date = dateParam
      }
      // If both dates provided, fetch date range
      else if (startDate && endDate) {
        params.startDate = startDate
        params.endDate = endDate
      }

      console.log("[v0] Fetching item sales with params:", params)
      const res = await reportsApi.get("/TenantSalesReport/today-item-sales", { params })
      console.log("[v0] Today's item sales API response:", res?.data)

      let itemSalesData: ItemSalesData[] = []

      if (Array.isArray(res?.data)) {
        itemSalesData = res.data
      } else if (res?.data?.$values && Array.isArray(res.data.$values)) {
        itemSalesData = res.data.$values
      } else if (res?.data?.data && Array.isArray(res.data.data)) {
        itemSalesData = res.data.data
      }

      return itemSalesData || []
    } catch (error) {
      console.error("[v0] Error fetching today's item sales:", error)
      return []
    }
  }, [])

  const fetchDailyTotalSalesCountsAPI = useCallback(async (): Promise<number> => {
    try {
      console.log("[v0] Fetching daily total sales counts...")
      const res = await reportsApi.get("/SalesReport/daily-total-sales-counts")
      const data = res?.data
      console.log("[v0] Daily total sales counts API response:", data)

      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split("T")[0]

      // If data is an array, find today's entry
      if (Array.isArray(data)) {
        const todayData = data.find((item: any) => {
          const itemDate = new Date(item.saleDate || item.date).toISOString().split("T")[0]
          return itemDate === today
        })
        return Number(todayData?.totalSalesCount || todayData?.totalSales || 0)
      }

      // If data is an object with totalSalesCount
      if (data?.totalSalesCount !== undefined) {
        return Number(data.totalSalesCount)
      }

      // If data is just a number
      if (typeof data === "number") {
        return data
      }

      return 0
    } catch (error) {
      console.error("[v0] Failed to fetch daily total sales counts:", error)
      return 0
    }
  }, [])

  const fetchPaymentMethods = useCallback(async (fromDate?: string, toDate?: string): Promise<any[]> => {
    try {
      const companyId = localStorage.getItem("companyId")
      if (!companyId) return []
      
      let url = `/TenantSalesReport/payment-method-amounts?tenantId=${companyId}`
      
      if (fromDate && toDate) {
        url += `&fromDate=${fromDate}&toDate=${toDate}`
      }
      
      console.log("[v0] Fetching payment methods from:", url)
      const response = await reportsApi.get(url)
      const data = unwrapArray(response.data || response)
      console.log("[v0] Payment method amounts data:", data)
      return data || []
    } catch (err) {
      console.error("[v0] fetchPaymentMethods failed:", err)
      return []
    }
  }, [])

  const fetchItemSalesData = useCallback(async (): Promise<ItemSalesData[]> => {
    try {
      console.log("[v0] Fetching item sales data from API")
      const res = await reportsApi.get("/SalesReport/item-sales-data")
      const rows = unwrapArray(res?.data)
      console.log("[v0] Item sales data API response:", rows)

      return rows.map((r: any) => ({
        itemName: r.itemName ?? r.ItemName ?? "Unknown",
        totalQuantitySold: Number(r.totalQuantitySold) || 0,
        saleDate: r.saleDate ?? r.SaleDate,
        companyId: r.companyId ?? r.CompanyId,
      }))
    } catch (error) {
      console.error("[v0] Error fetching item sales data:", error)
      return []
    }
  }, [])

  return {
    fetchSalesSeries,
    fetchTopItems,
    fetchTop5Items,
    fetchOrderCounts,
    fetchOrderTaxDetails,
    fetchTopCustomers,
    getDashboardSummary,
    fetchPeriodSeries,
    fetchSalesByCategory,
    getLastWeekDateRange,
    fetchDailyTotalSalesCounts,
    getRevenueForDate,
    getTodayRevenueFromDailyTotals,
    fetchTopSellingByRange,
    fetchOrderTypeCounts,
    fetchDateRangeSalesItems,
    fetchWeekendSalesItems,
    isISODate,
    labelFromISO,
    toLocalISO,
    fetchActiveTablesCounts,
    getPeriodKey,
    normalizeChartData,
    fetchOverallTotalRevenue,
    fetchTodaysOrders,
    fetchTodayItemSales,
    fetchDailyTotalSalesCountsAPI,
    fetchItemSalesData,
    fetchPaymentMethods,
  }
}
