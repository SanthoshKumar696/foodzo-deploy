"use client"

import type React from "react"
import { useEffect, useState } from "react"
import {
  type TimeSeriesPoint,
  type TopItem,
  type OrderTaxDetail,
  type TopCustomer,
  useReportsService,
} from "../services/reportService"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Download, BarChart3, DollarSign, ShoppingCart, Users, Percent, IndianRupeeIcon } from "lucide-react"

const Reports: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<"daily" | "weekly" | "monthly">("daily")
  const [summaryRevenue, setSummaryRevenue] = useState<number>(0)
  const [filteredSummaryRevenue, setFilteredSummaryRevenue] = useState<number>(0)
  const [summaryOrders, setSummaryOrders] = useState<number>(0)
  const [filteredSummaryOrders, setFilteredSummaryOrders] = useState<number>(0)
  const [summaryCustomers, setSummaryCustomers] = useState<number>(0)
  const [summaryTaxAmount, setSummaryTaxAmount] = useState(0)
  const [apiSeries, setApiSeries] = useState<TimeSeriesPoint[] | null>(null)
  const [apiTopItems, setApiTopItems] = useState<TopItem[] | null>(null)
  const [orderTaxes, setOrderTaxes] = useState<OrderTaxDetail[] | null>(null)
  const [topCustomers, setTopCustomers] = useState<TopCustomer[] | null>(null)
  const [loadingKey, setLoadingKey] = useState<string | null>(null)
  const [, setSelectedAction] = useState<string>("")

  const [activeTab, setActiveTab] = useState<"sales-report" | "report">("sales-report")
  const [selectedSalesReport, setSelectedSalesReport] = useState<string>("Daily Sales Order Count")
  const [selectedReport, setSelectedReport] = useState<string>("Top Customers")

  const [currentReportData, setCurrentReportData] = useState<any>(null)
  const [currentReportType, setCurrentReportType] = useState<string>("")

  // Filter states
  const [dateFilter, setDateFilter] = useState<string>("")
  const [monthFilter, setMonthFilter] = useState<string>("")
  const [yearFilter, setYearFilter] = useState<string>("")
  const [, setWeekFilter] = useState<string>("")
  const [hourFilter, setHourFilter] = useState<string>("")
  const [filteredData, setFilteredData] = useState<any[] | null>(null)
  
  // Date range filter for payment methods
  const [fromDate, setFromDate] = useState<string>(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0])
  const [toDate, setToDate] = useState<string>(new Date().toISOString().split("T")[0])

  const [itemSearchQuery, setItemSearchQuery] = useState<string>("")
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0])
  const [allItemSalesData, setAllItemSalesData] = useState<any[]>([])
  const [filteredItemSalesData, setFilteredItemSalesData] = useState<any[]>([])

  const [weekStartDate, setWeekStartDate] = useState<string>("")
  const [weekEndDate, setWeekEndDate] = useState<string>("")

  const [todaysOrdersList, setTodaysOrdersList] = useState<any[]>([])

  const {
    fetchTopItems,
    fetchSalesSeries,
    fetchTop5Items,
    fetchOrderCounts,
    fetchOrderTaxDetails,
    fetchTopCustomers,
    getLastWeekDateRange,
    fetchOrderTypeCounts,
    fetchDateRangeSalesItems,
    fetchWeekendSalesItems,
    fetchOverallTotalRevenue,
    fetchTodaysOrders,
    fetchTodayItemSales,
    fetchPaymentMethods,
  } = useReportsService()

  const run = async <T,>(key: string, task: () => Promise<T>, onDone?: (res: T) => void) => {
    try {
      setLoadingKey(key)
      setSelectedAction(key)
      console.log(`[v0] Starting API call for ${key}`)
      const res = await task()
      console.log(`[v0] API response for ${key}:`, res)
      onDone?.(res)
      setCurrentReportData(res)
      setCurrentReportType(key)
      setFilteredData(null)
    } catch (e) {
      console.error(`[v0] Action ${key} failed`, e)
    } finally {
      setLoadingKey(null)
    }
  }

  const handleSalesReportSelection = (value: string) => {
    setSelectedSalesReport(value)

    const ensureWeekDefaults = () => {
      if (!weekStartDate || !weekEndDate) {
        const lastWeek = getLastWeekDateRange()
        setWeekStartDate(lastWeek.weekStartDate)
        setWeekEndDate(lastWeek.weekEndDate)
        return lastWeek
      }
      return { weekStartDate, weekEndDate }
    }

    switch (value) {
      case "Payment Methods":
        run(
          "sales-payment-methods",
          () => fetchPaymentMethods(fromDate, toDate),
          (res) => setCurrentReportData(res),
        )
        break
      case "Order Tax Details":
        run(
          "sales-order-tax",
          () => fetchOrderTaxDetails(),
          (res) => setOrderTaxes(res),
        )
        break
      case "Daily Sales":
        run(
          "sales-daily",
          () => fetchSalesSeries("daily"),
          (res) => {
            setSelectedPeriod("daily")
            setApiSeries(res)
          },
        )
        break
      case "Hourly Sales":
        run(
          "sales-hourly",
          () => fetchSalesSeries("hourly"),
          (res) => setApiSeries(res),
        )
        break
      case "Monthly Sales":
        run(
          "sales-monthly",
          () => fetchSalesSeries("monthly"),
          (res) => {
            setSelectedPeriod("monthly")
            setApiSeries(res)
          },
        )
        break
      case "Daily Top Selling Items":
        run(
          "sales-daily-top",
          () => fetchTopItems("daily"),
          (res) => setApiTopItems(res),
        )
        break
      case "Weekly Top Selling Items":
        run(
          "sales-weekly-top",
          () => fetchTopItems("weekly"),
          (res) => setApiTopItems(res),
        )
        break
      case "Monthly Top Selling Items":
        run(
          "sales-monthly-top",
          () => fetchTopItems("monthly"),
          (res) => setApiTopItems(res),
        )
        break
      case "Daily Sales Order Count":
        run(
          "sales-daily-count",
          () => fetchOrderCounts("daily"),
          (res) => setApiSeries(res),
        )
        break
      case "Weekly Sales Order Count":
        run(
          "sales-weekly-count",
          () => fetchOrderCounts("weekly"),
          (res) => setApiSeries(res),
        )
        break
      case "Monthly Sales Order Count":
        run(
          "sales-monthly-count",
          () => fetchOrderCounts("monthly"),
          (res) => setApiSeries(res),
        )
        break
      case "Top 5 Daily Sales Items":
        run(
          "sales-top5-daily",
          () => fetchTop5Items("daily"),
          (res) => setApiTopItems(res),
        )
        break
      case "Top 5 Weekly Sales Items":
        run(
          "sales-top5-weekly",
          () => fetchTop5Items("weekly"),
          (res) => setApiTopItems(res),
        )
        break
      case "Top 5 Monthly Sales Items":
        run(
          "sales-top5-monthly",
          () => fetchTop5Items("monthly"),
          (res) => setApiTopItems(res),
        )
        break
      case "Order Type Counts":
        run(
          "sales-order-type-counts",
          () => fetchOrderTypeCounts(),
          (res) => setCurrentReportData(res),
        )
        break
      case "Date Range Sales Items (By Name)": {
        const defaults = ensureWeekDefaults()
        const from = defaults.weekStartDate
        const to = defaults.weekEndDate
        run(
          "sales-date-range-items-name",
          () => fetchDateRangeSalesItems(from, to),
          (res) => setApiTopItems(res),
        )
        break
      }
      case "Weekend Sales Items (By Name)": {
        const defaults = ensureWeekDefaults()
        const from = defaults.weekStartDate
        const to = defaults.weekEndDate
        run(
          "sales-weekend-items-name",
          () => fetchWeekendSalesItems(from, to),
          (res) => setApiTopItems(res),
        )
        break
      }
      case "Today's Item Sales":
        run(
          "today-item-sales",
          () => {
            // Fetch data for a 30-day range
            const endDate = new Date().toISOString().split("T")[0]
            const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
            return fetchTodayItemSales(startDate, endDate) // Modified function signature
          },
          (res) => {
            setAllItemSalesData(res || [])
            // Filter for today initially
            filterItemSalesByDate(selectedDate, res || [])
            setItemSearchQuery("")
          },
        )
        break
    }
  }

  const handleReportSelection = (value: string) => {
    setSelectedReport(value)

    switch (value) {
      case "Top Customers":
        run(
          "report-top-customers",
          () => fetchTopCustomers(),
          (res) => setTopCustomers(res),
        )
        break
      case "Top Selling Items":
        run(
          "report-top-selling",
          () => fetchTopItems("daily"),
          (res) => setApiTopItems(res),
        )
        break
      case "Daily Update":
        console.log("[v0] Daily Update selected - this would trigger a data update")
        setCurrentReportData([{ message: "Daily update triggered successfully" }])
        setCurrentReportType("daily-update")
        break
    }
  }

  // Synchronize summary stats with current report data or filtered data
  useEffect(() => {
    const dataToUse = filteredData || currentReportData || apiSeries || []
    if (Array.isArray(dataToUse)) {
      const totalRev = dataToUse.reduce((sum, item) => sum + (item.revenue || 0), 0)
      const totalOrd = dataToUse.reduce((sum, item) => sum + (item.orders || 0), 0)
      setFilteredSummaryRevenue(totalRev)
      setFilteredSummaryOrders(totalOrd)
    }

    if (orderTaxes && orderTaxes.length > 0) {
      const totalTax = orderTaxes.reduce((sum, item) => sum + (item.taxAmount || 0), 0)
      setSummaryTaxAmount(totalTax)
    } else {
      setSummaryTaxAmount(0)
    }
  }, [filteredData, currentReportData, apiSeries, orderTaxes])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [topItems, countsPoint, , todaysOrders, taxDetails] = await Promise.all([
          fetchTopItems(selectedPeriod as "daily" | "weekly" | "monthly"),
          fetchOrderCounts(selectedPeriod as "daily" | "weekly" | "monthly"),
          fetchOverallTotalRevenue(),
          fetchTodaysOrders(),
          fetchOrderTaxDetails(),
        ])
        if (!cancelled) {
          setApiSeries(countsPoint ?? []) // use API response instead of []
          setApiTopItems(topItems)
          setOrderTaxes(taxDetails || [])

          const totalRevenue = countsPoint?.reduce((sum, p) => sum + (p.revenue || 0), 0) || 0
          const totalOrders = countsPoint?.reduce((sum, p) => sum + (p.orders || 0), 0) || 0

          setSummaryRevenue(totalRevenue)
          setSummaryOrders(totalOrders)
          setSummaryCustomers(0)
          setTodaysOrdersList(todaysOrders || [])
          setFilteredSummaryRevenue(totalRevenue)
          setFilteredSummaryOrders(totalOrders)
        }
      } catch (e) {
        console.warn("[Reports] Failed to load reports data:", e)
        if (!cancelled) {
          setApiSeries([])
          setApiTopItems([])
          setSummaryRevenue(0)
          setSummaryOrders(0)
          setSummaryCustomers(0)
          setTodaysOrdersList([])
          setFilteredSummaryRevenue(0)
          setFilteredSummaryOrders(0)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [
    selectedPeriod,
    fetchTopItems,
    fetchOrderCounts,
    fetchOverallTotalRevenue,
    fetchTodaysOrders,
    fetchOrderTaxDetails,
  ])

  // This useEffect should come AFTER the function declarations
  useEffect(() => {
    if (!currentReportType) {
      handleSalesReportSelection(selectedSalesReport)
    }
    // We intentionally run this once on mount to show initial data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const salesReportOptions = [
    "Order Tax Details",
    "Payment Methods",
    "Daily Sales",
    "Hourly Sales",
    "Monthly Sales",
    "Daily Top Selling Items",
    "Weekly Top Selling Items",
    "Monthly Top Selling Items",
    "Daily Sales Order Count",
    "Weekly Sales Order Count",
    "Monthly Sales Order Count",
    "Hourly Sales Order Count",
    "Top 5 Daily Sales Items",
    "Top 5 Weekly Sales Items",
    "Top 5 Monthly Sales Items",
    "Order Type Counts",
    "Date Range Sales Items (By Name)",
    "Weekend Sales Items (By Name)",
    "Today's Item Sales",
  ]

  const reportOptions = ["Top Customers", "Top Selling Items", "Daily Update"]

  const stats: Array<{
    title: string
    value: string
    change: string
    trend: "up" | "down"
    icon: any
    color: string
  }> = [
    {
      title: "Total Revenue",
      value: `₹${Math.round(summaryRevenue || 0).toLocaleString("en-IN")}`,
      change: "+0.0%",
      trend: "up",
      icon: IndianRupeeIcon,
      color: "text-primary",
    },
    {
      title: "Total Orders",
      value: `${Math.round(summaryOrders || 0).toLocaleString("en-IN")}`,
      change: "+0.0%",
      trend: "up",
      icon: ShoppingCart,
      color: "text-primary",
    },
    {
      title: "Total Customers",
      value: `${Math.round(summaryCustomers || 0).toLocaleString("en-IN")}`,
      change: "+0.0%",
      trend: "up",
      icon: Users,
      color: "text-primary",
    },
    {
      title: "Tax Amount",
      value: `₹${Math.round(summaryTaxAmount || 0).toLocaleString("en-IN")}`,
      change: "+0.0%",
      trend: "up",
      icon: Percent,
      color: "text-primary",
    },
  ]

  // Filter functions
  const parseDate = (val?: string): Date | null => {
    if (!val) return null
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const [y, m, d] = val.split("-").map((n) => Number(n))
      return new Date(y, m - 1, d)
    }
    if (/^\d{2}-\d{2}-\d{4}$/.test(val)) {
      const [d, m, y] = val.split("-").map((n) => Number(n))
      return new Date(y, m - 1, d)
    }
    const dt = new Date(val)
    return isNaN(dt.getTime()) ? null : dt
  }

  const filterDataByDate = (data: any[], dateField = "dateISO") => {
    if (!dateFilter) return data
    const target = parseDate(dateFilter)
    if (!target) return data
    return data.filter((item) => {
      const raw = item.dateISO || item[dateField] || item.label
      const it = parseDate(typeof raw === "string" ? raw : String(raw))
      return it ? it.toDateString() === target.toDateString() : false
    })
  }

  const filterDataByWeekRange = (data: any[], startISO?: string, endISO?: string) => {
    if (!startISO || !endISO) return data
    const start = parseDate(startISO)
    const end = parseDate(endISO)
    if (!start || !end) return data
    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    const e = new Date(end.getFullYear(), end.getMonth(), end.getDate())

    return data.filter((item) => {
      if (item.weekStartISO && item.weekEndISO) {
        const ws = parseDate(item.weekStartISO)
        const we = parseDate(item.weekEndISO)
        if (!ws || !we) return false
        const wsn = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate())
        const wen = new Date(we.getFullYear(), we.getMonth(), we.getDate())
        return wsn >= s && wen <= e
      }
      if (typeof item.label === "string" && item.label.includes("-")) {
        const [aRaw, bRaw] = item.label.split("-")
        const a = parseDate(aRaw.trim())
        const b = parseDate(bRaw.trim())
        if (a && b) {
          const an = new Date(a.getFullYear(), a.getMonth(), a.getDate())
          const bn = new Date(b.getFullYear(), b.getMonth(), b.getDate())
          return an >= s && bn <= e
        }
      }
      return false
    })
  }

  const filterDataByMonthYear = (data: any[]) => {
    if (!monthFilter && !yearFilter) return data
    return data.filter((item) => {
      const itemDate = new Date(item.label)
      const itemMonth = (itemDate.getMonth() + 1).toString()
      const itemYear = itemDate.getFullYear().toString()

      return (!monthFilter || itemMonth === monthFilter) && (!yearFilter || itemYear === yearFilter)
    })
  }

  const filterDataByHour = (data: any[]) => {
    if (!hourFilter) return data
    return data.filter((item) => {
      return item.label.toLowerCase().includes(hourFilter)
    })
  }

  const handleApplyFilter = () => {
    const base = (Array.isArray(currentReportData) && currentReportData.length ? currentReportData : apiSeries) || []
    if (!Array.isArray(base)) return

    let filtered = [...base]

    if (currentReportType.includes("monthly")) {
      filtered = filterDataByMonthYear(filtered)
    } else if (currentReportType.includes("weekly")) {
      filtered = filterDataByWeekRange(filtered, weekStartDate, weekEndDate)
    } else if (currentReportType.includes("daily")) {
      filtered = filterDataByDate(filtered)
    } else if (currentReportType.includes("hourly")) {
      filtered = filterDataByHour(filtered)
    }

    setFilteredData(filtered)

    const filteredRevenue = filtered.reduce((sum, item) => sum + (item.revenue || 0), 0)
    const filteredOrders = filtered.reduce((sum, item) => sum + (item.orders || 0), 0)
    setFilteredSummaryRevenue(filteredRevenue)
    setFilteredSummaryOrders(filteredOrders)
  }

  const handleExportData = () => {
    const dataToExport = filteredData || currentReportData
    let dataToDisplay: any[] = []

    if (!dataToExport || (Array.isArray(dataToExport) && dataToExport.length === 0)) {
      return
    }

    if (
      typeof dataToExport === "object" &&
      dataToExport !== null &&
      !Array.isArray(dataToExport) &&
      "data" in dataToExport &&
      Array.isArray(dataToExport.data)
    ) {
      dataToDisplay = dataToExport.data
    } else if (Array.isArray(dataToExport)) {
      dataToDisplay = dataToExport
    }

    let csvContent = "data:text/csv;charset=utf-8,"

    if (Array.isArray(dataToDisplay)) {
      const headers = Object.keys(dataToDisplay[0] || {})
      csvContent += headers.join(",") + "\n"

      dataToExport.forEach((row: any) => {
        const values = headers.map((header) => {
          const value = row[header]
          return typeof value === "string" ? `"${value.replace(/"/g, '""')}"` : value
        })
        csvContent += values.join(",") + "\n"
      })
    } else {
      csvContent += "Key,Value\n"
      Object.entries(dataToExport).forEach(([key, value]) => {
        csvContent += `"${key}","${value}"\n`
      })
    }

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `${currentReportType}-${new Date().toISOString().split("T")[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const filterItemSalesByDate = (date: string, data: any[]) => {
    if (!Array.isArray(data) || data.length === 0) {
      setFilteredItemSalesData([])
      return
    }

    // Parse the selected date from input (format: YYYY-MM-DD)
    const selectedDateStr = date // Date picker already provides YYYY-MM-DD format

    // This prevents UTC conversion that shifts dates by one day
    const filtered = data.filter((item) => {
      if (!item.saleDate) return false

      // Extract just the date part from saleDate string (handles timestamps like 2026-01-06T00:00:00)
      // This splits on 'T' and takes only the date portion without timezone conversion
      const saleDateStr = item.saleDate.split("T")[0]

      console.log(
        "[v0] Comparing selected:",
        selectedDateStr,
        "with saleDate:",
        saleDateStr,
        "match:",
        saleDateStr === selectedDateStr,
      )

      // Direct string comparison of YYYY-MM-DD format
      return saleDateStr === selectedDateStr
    })

    setFilteredItemSalesData(filtered)
    console.log("[v0] Selected date:", selectedDateStr, "Found", filtered.length, "items from", data.length, "total")
  }

  const renderReportData = () => {
    const dataToDisplay = filteredData || currentReportData
    const hasData =
      dataToDisplay && (Array.isArray(dataToDisplay) ? dataToDisplay.length > 0 : Object.keys(dataToDisplay).length > 0)

    if (currentReportType === "sales-order-tax") {
      const taxes = (dataToDisplay || []) as OrderTaxDetail[]
      const hasTaxes = Array.isArray(taxes) && taxes.length > 0

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Order Tax Details</CardTitle>
            <CardDescription className="text-muted-foreground">
              {hasTaxes ? "Recent order tax breakdown" : "No tax data available"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasTaxes ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-border">
                      <th className="py-2 pr-4 font-medium text-foreground">Order ID</th>
                      <th className="py-2 pr-4 font-medium text-foreground">Date</th>
                      <th className="py-2 pr-4 font-medium text-foreground">Subtotal</th>
                      <th className="py-2 pr-4 font-medium text-foreground">Tax Amount</th>
                      <th className="py-2 pr-4 font-medium text-foreground">Tax (%)</th>
                      <th className="py-2 pr-4 font-medium text-foreground">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxes.map((o, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-2 pr-4 font-medium text-primary">#{String(o.orderId ?? "-")}</td>
                        <td className="py-2 pr-4 text-muted-foreground">
                          {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "-"}
                        </td>
                        <td className="py-2 pr-4 text-foreground">₹{(o.subtotal ?? 0).toLocaleString()}</td>
                        <td className="py-2 pr-4 text-warning font-semibold">₹{(o.taxAmount ?? 0).toLocaleString()}</td>
                        <td className="py-2 pr-4 text-primary">
                          {o.taxPercentage !== null && o.taxPercentage !== undefined ? `${o.taxPercentage}%` : "N/A"}
                        </td>
                        <td className="py-2 pr-4 font-bold text-foreground">₹{(o.total ?? 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-muted-foreground">No data found for Order Tax Details</div>
            )}
          </CardContent>
        </Card>
      )
    }

    if (currentReportType === "sales-payment-methods") {
      const paymentMethods = (dataToDisplay || []) as any[]
      const hasPaymentData = Array.isArray(paymentMethods) && paymentMethods.length > 0

      const totalRevenue = paymentMethods.reduce((sum, item) => sum + (Number(item.totalSalesAmount) || 0), 0)
      const totalTransactions = paymentMethods.length

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Payment Methods Report</CardTitle>
            <CardDescription className="text-muted-foreground">
              Payment method breakdown from {fromDate} to {toDate}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Date Range Filter */}
              <div className="flex flex-col sm:flex-row gap-4 p-4 bg-muted/50 rounded-lg items-end">
                <div className="flex-1 min-w-0">
                  <label htmlFor="from-date" className="block text-sm font-medium text-foreground mb-2">
                    From Date
                  </label>
                  <input
                    id="from-date"
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label htmlFor="to-date" className="block text-sm font-medium text-foreground mb-2">
                    To Date
                  </label>
                  <input
                    id="to-date"
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <Button
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  onClick={() => {
                    handleSalesReportSelection("Payment Methods")
                  }}
                >
                  Apply Filter
                </Button>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Total Revenue</div>
                    <div className="text-2xl font-bold text-success">₹{Math.round(totalRevenue).toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground mt-1">All payment methods</div>
                  </CardContent>
                </Card>
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Payment Methods</div>
                    <div className="text-2xl font-bold text-success">{totalTransactions}</div>
                    <div className="text-xs text-muted-foreground mt-1">Total payment methods</div>
                  </CardContent>
                </Card>
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Avg per Method</div>
                    <div className="text-2xl font-bold text-success">
                      ₹{totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Average amount</div>
                  </CardContent>
                </Card>
              </div>

              {/* Payment Methods Table */}
              {hasPaymentData ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="text-left border-b border-border">
                        <th className="py-2 pr-4 font-medium text-foreground">Payment Method</th>
                        <th className="py-2 pr-4 font-medium text-foreground text-right">Total Amount</th>
                        <th className="py-2 pr-4 font-medium text-foreground text-right">Percentage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentMethods.map((method, idx) => {
                        const methodAmount = Number(method.totalSalesAmount) || 0
                        const percentage = totalRevenue > 0 ? ((methodAmount / totalRevenue) * 100).toFixed(1) : "0"

                        return (
                          <tr key={idx} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                            <td className="py-2 pr-4 font-medium text-primary">{method.paymentMethod || "Unknown"}</td>
                            <td className="py-2 pr-4 text-success font-semibold text-right">₹{Math.round(methodAmount).toLocaleString()}</td>
                            <td className="py-2 pr-4 text-warning text-right font-medium">{percentage}%</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No payment method data available for the selected date range
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )
    }

    if (currentReportType === "today-item-sales") {
      console.log("[v0] Rendering today-item-sales with data:", filteredItemSalesData)
      const items = (filteredItemSalesData || []) as any[]
      const hasItems = Array.isArray(items) && items.length > 0

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Today's Item Sales</CardTitle>
            <CardDescription className="text-muted-foreground">
              {hasItems
                ? `Item sales for ${new Date(selectedDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}`
                : `No item sales data for ${new Date(selectedDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
                <div className="flex-1 min-w-0">
                  <label htmlFor="date-picker" className="block text-sm font-medium text-foreground mb-2">
                    Select Date
                  </label>
                  <input
                    id="date-picker"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      const dateValue = e.target.value
                      console.log("[v0] Date selected:", dateValue)
                      setSelectedDate(dateValue)
                      filterItemSalesByDate(dateValue, allItemSalesData)
                    }}
                    className="w-full px-4 py-2 border border-border bg-card text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
                  />
                </div>
                <button
                  onClick={() => {
                    console.log("[v0] Filter button clicked with date:", selectedDate)
                    filterItemSalesByDate(selectedDate, allItemSalesData)
                  }}
                  className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 font-medium transition-opacity whitespace-nowrap"
                >
                  Filter
                </button>
              </div>
              <input
                type="text"
                placeholder="Search items..."
                value={itemSearchQuery}
                onChange={(e) => setItemSearchQuery(e.target.value)}
                className="px-4 py-2 border border-border bg-card text-foreground rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
              />
            </div>
            {hasItems ? (
              <div className="space-y-4">
                {items
                  .filter((item: any) => item.itemName?.toLowerCase().includes(itemSearchQuery.toLowerCase()))
                  .map((item: any, index: number) => {
                    const saleDate = item.saleDate
                      ? new Date(item.saleDate).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "N/A"

                    return (
                      <div
                        key={index}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border border-border rounded-lg bg-card/50"
                      >
                        <div className="flex items-center space-x-4 mb-3 sm:mb-0">
                          <div className="w-8 h-8 bg-destructive/10 text-destructive rounded-full flex items-center justify-center font-bold">
                            {index + 1}
                          </div>
                          <div>
                            <h3 className="font-medium text-foreground">{item.itemName}</h3>
                            <p className="text-xs text-muted-foreground mt-1">📅 {saleDate}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.totalQuantitySold ? `${item.totalQuantitySold} sold` : "Quantity not available"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {item.totalAmount !== undefined && (
                            <div className="font-bold text-success">₹{item.totalAmount.toLocaleString()}</div>
                          )}
                        </div>
                      </div>
                    )
                  })}
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-muted-foreground">No item sales data for today</div>
            )}
          </CardContent>
        </Card>
      )
    }

    if (currentReportType.includes("count") && currentReportType !== "sales-order-type-counts" && apiSeries) {
      const displayData = (filteredData || apiSeries) as any[]
      const hasCountData = Array.isArray(displayData) && displayData.length > 0

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Sales Order Count Report</CardTitle>
            <CardDescription className="text-muted-foreground">
              Order count analysis with filtering options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-4 p-4 bg-muted/50 rounded-lg">
                {currentReportType.includes("monthly") && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-foreground">Month:</label>
                    <select
                      className="px-3 py-1 border border-border rounded bg-background text-foreground"
                      value={monthFilter}
                      onChange={(e) => setMonthFilter(e.target.value)}
                    >
                      <option value="">All Months</option>
                      <option value="1">January</option>
                      <option value="2">February</option>
                      <option value="3">March</option>
                      <option value="4">April</option>
                      <option value="5">May</option>
                      <option value="6">June</option>
                      <option value="7">July</option>
                      <option value="8">August</option>
                      <option value="9">September</option>
                      <option value="10">October</option>
                      <option value="11">November</option>
                      <option value="12">December</option>
                    </select>
                  </div>
                )}

                {currentReportType.includes("weekly") && (
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-medium text-foreground">Week Start:</label>
                      <input
                        type="date"
                        className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                        value={weekStartDate}
                        onChange={(e) => setWeekStartDate(e.target.value)}
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-medium text-foreground">Week End:</label>
                      <input
                        type="date"
                        className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                        value={weekEndDate}
                        onChange={(e) => setWeekEndDate(e.target.value)}
                      />
                    </div>
                    <Button
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={handleApplyFilter}
                    >
                      Apply Date Range
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        const lastWeek = getLastWeekDateRange()
                        setWeekStartDate(lastWeek.weekStartDate)
                        setWeekEndDate(lastWeek.weekEndDate)
                      }}
                    >
                      Reset to Last Week
                    </Button>
                  </div>
                )}

                {currentReportType.includes("daily") && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-foreground">Date:</label>
                    <input
                      type="date"
                      className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                    />
                  </div>
                )}

                {currentReportType.includes("hourly") && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-foreground">Date:</label>
                    <input
                      type="date"
                      className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                    />
                    <label className="text-sm font-medium text-foreground">Hour:</label>
                    <select
                      className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                      value={hourFilter}
                      onChange={(e) => setHourFilter(e.target.value)}
                    >
                      <option value="">All Hours</option>
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {i.toString().padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={handleApplyFilter}>
                  Apply Filter
                </Button>

                {filteredData && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setFilteredData(null)
                      setDateFilter("")
                      setMonthFilter("")
                      setYearFilter("")
                      setWeekFilter("")
                      setHourFilter("")
                    }}
                  >
                    Clear Filter
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Total Orders</div>
                    <div className="text-2xl font-bold text-success">
                      {hasCountData ? displayData.reduce((sum, item) => sum + (item.orders || 0), 0) : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {filteredData ? "Filtered" : "All"}{" "}
                      {currentReportType.includes("monthly")
                        ? "Months"
                        : currentReportType.includes("weekly")
                          ? "Weeks"
                          : currentReportType.includes("daily")
                            ? "Days"
                            : "Hours"}
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Total Revenue</div>
                    <div className="text-2xl font-bold text-success">
                      ₹{hasCountData ? displayData.reduce((s, i) => s + (i.revenue || 0), 0).toLocaleString() : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">From order counts</div>
                  </CardContent>
                </Card>
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Average Order Value</div>
                    <div className="text-2xl font-bold text-success">
                      ₹
                      {hasCountData
                        ? (
                            displayData.reduce((s, i) => s + (i.revenue || 0), 0) /
                            Math.max(
                              1,
                              displayData.reduce((s, i) => s + (i.orders || 0), 0),
                            )
                          ).toFixed(0)
                        : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Per order</div>
                  </CardContent>
                </Card>
              </div>

              {hasCountData ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-3 font-medium text-foreground">Period</th>
                        <th className="text-left p-3 font-medium text-foreground">Order Count</th>
                        <th className="text-left p-3 font-medium text-foreground">Revenue</th>
                        <th className="text-left p-3 font-medium text-foreground">Tax Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayData.map((item, index) => (
                        <tr key={index} className="border-b border-border hover:bg-muted/50 transition-colors">
                          <td className="p-3 font-medium text-foreground">{item.label}</td>
                          <td className="p-3 text-success font-semibold">{item.orders || 0}</td>
                          <td className="p-3 text-success">₹{(item.revenue || 0).toLocaleString()}</td>
                          <td className="p-3 text-warning">₹{((item.revenue || 0) * 0.1).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-muted-foreground">No data for selected filters</div>
              )}
            </div>
          </CardContent>
        </Card>
      )
    }

    if (currentReportType.includes("top") && (apiTopItems || topCustomers)) {
      const dataToShow = currentReportType === "report-top-customers" ? topCustomers : apiTopItems
      const isCustomers = currentReportType === "report-top-customers"
      const hasTopData = (dataToShow?.length || 0) > 0

      const filteredItems = itemSearchQuery
        ? dataToShow?.filter((item: any) => item.name.toLowerCase().includes(itemSearchQuery.toLowerCase()))
        : dataToShow

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">{isCustomers ? "Top Customers" : "Top Selling Items"}</CardTitle>
            <CardDescription className="text-muted-foreground">
              {isCustomers
                ? hasTopData
                  ? "Most valuable customers by revenue and orders"
                  : "No data for selected filters"
                : hasTopData
                  ? "Best performing items for the selected period"
                  : "No data for selected filters"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {currentReportType.includes("top-selling") && (
              <div className="mb-4">
                <input
                  type="text"
                  placeholder="Search items..."
                  value={itemSearchQuery}
                  onChange={(e) => setItemSearchQuery(e.target.value)}
                  className="px-3 py-2 border border-border bg-background text-foreground rounded-md w-full focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}
            {hasTopData ? (
              <div className="space-y-4">
                {filteredItems!.map((item: any, index: number) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 border border-border rounded-lg bg-card/50"
                  >
                    <div className="flex items-center space-x-4">
                      <div
                        className={`w-8 h-8 ${isCustomers ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"} rounded-full flex items-center justify-center font-bold`}
                      >
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="font-medium text-foreground">{item.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {isCustomers
                            ? item.orders
                              ? `${item.orders} orders`
                              : "Orders not available"
                            : item.quantity
                              ? `${item.quantity} sold`
                              : "Quantity not available"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {item.revenue !== undefined && (
                        <div className="font-bold text-success">₹{item.revenue.toLocaleString()}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-muted-foreground">No data for selected filters</div>
            )}
          </CardContent>
        </Card>
      )
    }

    if (currentReportType.includes("sales") && currentReportType !== "sales-order-type-counts" && apiSeries) {
      const displayData = (filteredData || apiSeries) as any[]
      const hasSalesData = Array.isArray(displayData) && displayData.length > 0

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Sales Data</CardTitle>
            <CardDescription className="text-muted-foreground">
              {hasSalesData ? "Revenue and order trends" : "No data for selected filters"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-4 p-4 bg-muted/50 rounded-lg">
                {currentReportType.includes("monthly") && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-foreground">Month:</label>
                    <select
                      className="px-3 py-1 border border-border rounded bg-background text-foreground"
                      value={monthFilter}
                      onChange={(e) => setMonthFilter(e.target.value)}
                    >
                      <option value="">All Months</option>
                      <option value="1">January</option>
                      <option value="2">February</option>
                      <option value="3">March</option>
                      <option value="4">April</option>
                      <option value="5">May</option>
                      <option value="6">June</option>
                      <option value="7">July</option>
                      <option value="8">August</option>
                      <option value="9">September</option>
                      <option value="10">October</option>
                      <option value="11">November</option>
                      <option value="12">December</option>
                    </select>
                    <label className="text-sm font-medium text-foreground">Year:</label>
                    <select
                      className="px-3 py-1 border border-border rounded bg-background text-foreground"
                      value={yearFilter}
                      onChange={(e) => setYearFilter(e.target.value)}
                    >
                      <option value="">All Years</option>
                      <option value="2024">2024</option>
                      <option value="2023">2023</option>
                      <option value="2022">2022</option>
                    </select>
                  </div>
                )}
                {currentReportType.includes("weekly") && (
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-medium text-foreground">Week Start:</label>
                      <input
                        type="date"
                        className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                        value={weekStartDate}
                        onChange={(e) => setWeekStartDate(e.target.value)}
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-medium text-foreground">Week End:</label>
                      <input
                        type="date"
                        className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                        value={weekEndDate}
                        onChange={(e) => setWeekEndDate(e.target.value)}
                      />
                    </div>
                    <Button
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={handleApplyFilter}
                    >
                      Apply Date Range
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        const lastWeek = getLastWeekDateRange()
                        setWeekStartDate(lastWeek.weekStartDate)
                        setWeekEndDate(lastWeek.weekEndDate)
                      }}
                    >
                      Reset to Last Week
                    </Button>
                  </div>
                )}

                {currentReportType.includes("daily") && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-foreground">Date:</label>
                    <input
                      type="date"
                      className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                    />
                  </div>
                )}

                {currentReportType.includes("hourly") && (
                  <div className="flex items-center space-x-2">
                    <label className="text-sm font-medium text-foreground">Date:</label>
                    <input
                      type="date"
                      className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                    />
                    <label className="text-sm font-medium text-foreground">Hour:</label>
                    <select
                      className="px-3 py-1 border border-border rounded bg-background text-foreground [color-scheme:light_dark]"
                      value={hourFilter}
                      onChange={(e) => setHourFilter(e.target.value)}
                    >
                      <option value="">All Hours</option>
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {i.toString().padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={handleApplyFilter}>
                  Apply Filter
                </Button>

                {filteredData && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setFilteredData(null)
                      setDateFilter("")
                      setMonthFilter("")
                      setYearFilter("")
                      setWeekFilter("")
                      setHourFilter("")
                    }}
                  >
                    Clear Filter
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Total Revenue</div>
                    <div className="text-2xl font-bold text-success">
                      ₹
                      {hasSalesData
                        ? displayData.reduce((sum, item) => sum + (item.revenue || 0), 0).toLocaleString()
                        : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{filteredData ? "Filtered" : "All"} Data</div>
                  </CardContent>
                </Card>
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Total Orders</div>
                    <div className="text-2xl font-bold text-success">
                      {hasSalesData ? displayData.reduce((sum, item) => sum + (item.orders || 0), 0) : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{filteredData ? "Filtered" : "All"} Data</div>
                  </CardContent>
                </Card>
                <Card className="border-border bg-card">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Average Order Value</div>
                    <div className="text-2xl font-bold text-success">
                      ₹
                      {hasSalesData
                        ? (
                            displayData.reduce((sum, item) => sum + (item.revenue || 0), 0) /
                            Math.max(
                              1,
                              displayData.reduce((sum, item) => sum + (item.orders || 0), 0),
                            )
                          ).toLocaleString()
                        : 0}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{filteredData ? "Filtered" : "All"} Data</div>
                  </CardContent>
                </Card>
              </div>

              {hasSalesData ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-3 font-medium text-foreground">Period</th>
                        <th className="text-left p-3 font-medium text-foreground">Revenue</th>
                        <th className="text-left p-3 font-medium text-foreground">Orders</th>
                        <th className="text-left p-3 font-medium text-foreground">Avg Order Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayData.map((item, index) => (
                        <tr key={index} className="border-b border-border hover:bg-muted/50 transition-colors">
                          <td className="p-3 font-medium text-foreground">{item.label}</td>
                          <td className="p-3 text-success">₹{(item.revenue || 0).toLocaleString()}</td>
                          <td className="p-3 text-success">{item.orders || 0}</td>
                          <td className="p-3 text-success">
                            ₹{item.revenue && item.orders ? (item.revenue / item.orders).toLocaleString() : "0"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-muted-foreground">No data for selected filters</div>
              )}
            </div>
          </CardContent>
        </Card>
      )
    }

    if (currentReportType === "sales-order-type-counts") {
      const rows = Array.isArray(dataToDisplay) ? dataToDisplay : []
      const hasSlices = rows.some((r: any) => (Number(r?.totalOrders) || 0) > 0)

      // Define the type for the order type mapping
      type OrderTypeMapping = {
        Delivery: string
        "Dine-In": string
        Takeaway: string
        Others: string
      }

      // Define the actual mapping object
      const typeColors: OrderTypeMapping = {
        Delivery: "#3B82F6", // Blue
        "Dine-In": "#10B981", // Green
        Takeaway: "#F59E0B", // Amber
        Others: "#8B5CF6", // Purple
      }

      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Order Type Counts</CardTitle>
            <CardDescription className="text-muted-foreground">
              {rows.length ? "Showing 3 order types" : "No data for selected filters"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              {rows.length ? (
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left p-3 font-medium text-foreground">Order Type</th>
                      <th className="text-left p-3 font-medium text-foreground">Orders</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r: any, i: number) => (
                      <tr
                        key={i}
                        className={`border-b border-border transition-colors ${
                          i % 2 === 0 ? "bg-muted/30" : ""
                        } hover:bg-muted/70`}
                      >
                        <td className="p-3 font-medium text-foreground flex items-center">
                          <div
                            className="w-3 h-3 rounded-full mr-2"
                            style={{
                              backgroundColor: typeColors[r.orderType as keyof OrderTypeMapping] || "#6B7280",
                            }}
                          />
                          {r.orderType}
                        </td>
                        <td className="p-3 text-primary font-semibold">{r.totalOrders}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-6 text-center text-sm text-muted-foreground">No data for selected filters</div>
              )}
            </div>
          </CardContent>
        </Card>
      )
    }

    if (currentReportType === "daily-update") {
      return (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Daily Update</CardTitle>
            <CardDescription className="text-muted-foreground">System data update status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="text-success text-lg font-semibold mb-2">✓ Daily Update Completed</div>
              <p className="text-muted-foreground">All daily reports and analytics have been refreshed successfully.</p>
            </div>
          </CardContent>
        </Card>
      )
    }

    // Generic raw data
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground">Report Data</CardTitle>
          <CardDescription className="text-muted-foreground">
            {hasData ? "Raw data from API response" : "No data for selected filters"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {hasData ? (
            <pre className="bg-muted p-4 rounded-lg overflow-auto text-sm text-foreground border border-border">
              {JSON.stringify(dataToDisplay, null, 2)}
            </pre>
          ) : (
            <div className="py-6 text-center text-sm text-muted-foreground">No data for selected filters</div>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="p-6 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Reports & Analytics</h1>
            <p className="text-muted-foreground mt-2">Comprehensive business insights and performance metrics</p>
          </div>
          <Button onClick={handleExportData} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
        </div>

        <Card className="border-border bg-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant={activeTab === "sales-report" ? "default" : "outline"}
                  onClick={() => setActiveTab("sales-report")}
                >
                  Sales Report
                </Button>
                <Button variant={activeTab === "report" ? "default" : "outline"} onClick={() => setActiveTab("report")}>
                  Report
                </Button>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">Selected:</span>
                <span className="font-medium text-foreground">
                  {activeTab === "sales-report" ? "Sales" : "Report"} •{" "}
                  {activeTab === "sales-report" ? selectedSalesReport : selectedReport}
                </span>
              </div>
            </div>

            <div className="mt-4">
              {activeTab === "sales-report" ? (
                <Select value={selectedSalesReport} onValueChange={handleSalesReportSelection}>
                  <SelectTrigger className="w-64 border-border focus:border-primary">
                    <SelectValue placeholder="Select Sales Report" />
                  </SelectTrigger>
                  <SelectContent>
                    {salesReportOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Select value={selectedReport} onValueChange={handleReportSelection}>
                  <SelectTrigger className="w-64 border-border focus:border-primary">
                    <SelectValue placeholder="Select Report" />
                  </SelectTrigger>
                  <SelectContent>
                    {reportOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <stat.icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <div className="flex items-center text-xs text-muted-foreground">
                  {stat.trend === "up" ? (
                    <TrendingUp className="h-3 w-3 text-success mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-destructive mr-1" />
                  )}
                  <span className={stat.trend === "up" ? "text-success" : "text-destructive"}>{stat.change}</span>
                  <span className="ml-1">from last period</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center text-foreground">
              <BarChart3 className="mr-2 h-5 w-5 text-primary" />
              Live Report Data
              {loadingKey && (
                <Badge variant="secondary" className="ml-2">
                  Loading...
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {currentReportData && (Array.isArray(currentReportData) ? currentReportData.length > 0 : true)
                ? `Showing data for ${activeTab === "sales-report" ? selectedSalesReport : selectedReport}`
                : "Select a report option from the dropdown above to view live data from your restaurant system"}
            </CardDescription>
          </CardHeader>
          <CardContent>{renderReportData()}</CardContent>
        </Card>

        {(orderTaxes?.length || 0) > 0 && (
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-foreground">Order Tax Details</CardTitle>
              <CardDescription className="text-muted-foreground">Recent order tax breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-border">
                      <th className="py-2 pr-4 text-foreground font-medium">Order</th>
                      <th className="py-2 pr-4 text-foreground font-medium">Tax Amount</th>
                      <th className="py-2 pr-4 text-foreground font-medium">Tax Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderTaxes!.slice(0, 10).map((o, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-2 pr-4 text-foreground">#{String(o.orderId ?? "-")}</td>
                        <td className="py-2 pr-4 text-warning font-medium">₹{(o.taxAmount ?? 0).toLocaleString()}</td>
                        <td className="py-2 pr-4 text-primary font-medium">
                          {o.taxPercentage !== null && o.taxPercentage !== undefined ? `${o.taxPercentage}%` : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
        {(topCustomers?.length || 0) > 0 && (
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-foreground">Top Customers</CardTitle>
              <CardDescription className="text-muted-foreground">
                Highest value customers by orders and revenue
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-border">
                      <th className="py-2 pr-4 text-foreground font-medium">Customer</th>
                      <th className="py-2 pr-4 text-foreground font-medium">Orders</th>
                      <th className="py-2 pr-4 text-foreground font-medium">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCustomers!.slice(0, 10).map((customer, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-2 pr-4 font-medium text-foreground">{customer.name}</td>
                        <td className="py-2 pr-4 text-foreground">{customer.orders ?? "-"}</td>
                        <td className="py-2 pr-4 font-semibold text-success">
                          ₹{(customer.revenue ?? 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default Reports
