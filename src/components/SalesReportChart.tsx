"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Legend } from "recharts"
import { useReportsService } from "../services/reportService"

type Period = "daily" | "weekly" | "monthly"

type SeriesPoint = {
  label: string
  orders?: number
  revenue?: number
}

const formatINR = (value?: number) => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value ?? 0)
  } catch {
    return `₹${(value ?? 0).toLocaleString()}`
  }
}

export default function SalesReportChart({ className }: { className?: string }) {
  const { fetchOrderCounts } = useReportsService()
  const [period, setPeriod] = useState<Period>("daily")
  const [data, setData] = useState<SeriesPoint[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoading(true)
      try {
        const rows = await fetchOrderCounts(period)
        if (!active) return
        // Use raw orders and revenue; visibility handled via separate Y-axes
        setData(rows)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [period, fetchOrderCounts])

  const getChartColors = () => {
    const isDark = document.documentElement.classList.contains("dark")
    if (isDark) {
      return {
        orders: "hsl(var(--chart-1))",
        revenue: "hsl(var(--chart-2))",
        tick: "hsl(var(--foreground))",
        summary: "hsl(var(--foreground))",
      }
    }
    return {
      orders: "hsl(var(--chart-1))",
      revenue: "hsl(var(--chart-2))",
      tick: "hsl(var(--foreground))",
      summary: "hsl(var(--foreground))",
    }
  }

  const colors = getChartColors()

  const chartConfig = useMemo(
    () => ({
      orders: { label: "Orders", color: colors.orders },
      revenue: { label: "Revenue", color: colors.revenue },
    }),
    [colors],
  )

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-foreground">Sales Overview</CardTitle>
          <CardDescription className="text-muted-foreground">Monthly Orders & Revenue</CardDescription>
        </div>
        <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <TabsList>
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barCategoryGap="30%" barGap={12}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" tick={{ fill: colors.tick, fontSize: 12 }} />
              <YAxis
                yAxisId="left"
                orientation="left"
                domain={[0, "auto"]}
                tick={{ fill: colors.tick, fontSize: 12 }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, "auto"]}
                tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                tick={{ fill: colors.tick, fontSize: 12 }}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => {
                      if (name === "revenue") {
                        return (
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Revenue</span>
                            <span className="font-mono">
                              {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
                                Number(value),
                              )}
                            </span>
                          </div>
                        )
                      }
                      if (name === "orders") {
                        return (
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Orders</span>
                            <span className="font-mono">{Number(value)}</span>
                          </div>
                        )
                      }
                      return null
                    }}
                    nameKey="label"
                  />
                }
              />
              <Legend wrapperStyle={{ fontSize: "14px", color: colors.summary }} />
              <Bar
                dataKey="orders"
                name="Orders"
                yAxisId="left"
                fill={colors.orders}
                stroke={colors.orders}
                strokeWidth={1}
                radius={[4, 4, 0, 0]}
                barSize={18}
              />
              <Bar
                dataKey="revenue"
                name="Revenue"
                yAxisId="right"
                fill={colors.revenue}
                stroke={colors.revenue}
                strokeWidth={1}
                radius={[4, 4, 0, 0]}
                barSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        <div className="flex justify-center items-center mt-4 text-xs gap-4">
          <div className="text-foreground">
            Orders: <span className="font-semibold">{data.reduce((sum, item) => sum + (item.orders || 0), 0)}</span>
          </div>
          <span className="text-muted-foreground">|</span>
          <div className="text-foreground">
            Revenue:{" "}
            <span className="font-semibold">{formatINR(data.reduce((sum, item) => sum + (item.revenue || 0), 0))}</span>
          </div>
        </div>

        {loading && <div className="mt-3 text-xs text-muted-foreground">Loading {period} data…</div>}
        {!loading && (!data || data.length === 0) && (
          <div className="mt-3 text-xs text-muted-foreground">No data available.</div>
        )}
      </CardContent>
    </Card>
  )
}
