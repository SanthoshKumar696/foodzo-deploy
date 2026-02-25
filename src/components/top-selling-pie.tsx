"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts"
import { useReportsService, type TopItem } from "../services/reportService"

function toISODateOnly(d: Date) {
  return d.toISOString().split("T")[0]
}

const COLORS = [
  "#ef4444",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#06b6d4",
  "#64748b",
  "#22c55e",
  "#eab308",
  "#f97316",
]

const formatINR = (value?: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value ?? 0)

export default function TopSellingPie() {
  const { fetchTopSellingByRange } = useReportsService()

  const today = useMemo(() => new Date(), [])
  const monthStart = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today])

  const [fromDate, setFromDate] = useState<string>(toISODateOnly(monthStart))
  const [toDate, setToDate] = useState<string>(toISODateOnly(today))
  const [count, setCount] = useState<number>(10)

  const [items, setItems] = useState<TopItem[]>([])
  const [loading, setLoading] = useState<boolean>(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = await fetchTopSellingByRange(fromDate, toDate, count)
      setItems(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    console.log("[v0] TopSellingPie items received:", items)
  }, [items])

  const chartData = useMemo(() => {
    const enriched = items
      .map((it, idx) => {
        const quantity = typeof it.quantity === "number" ? it.quantity : 0
        const revenue = typeof it.revenue === "number" ? it.revenue : 0
        const value = quantity > 0 ? quantity : revenue > 0 ? revenue : 0
        return {
          name: it.name,
          value,
          revenue,
          quantity,
          color: COLORS[idx % COLORS.length],
        }
      })
      .filter((d) => d.value > 0)

    const total = enriched.reduce((s, d) => s + d.value, 0) || 1
    return {
      enriched,
      total,
      withPercent: enriched.map((d) => ({
        ...d,
        percent: Math.round((d.value / total) * 100),
      })),
    }
  }, [items])

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Top Selling Items</CardTitle>
          <CardDescription>
            Based on {fromDate} to {toDate} · top {count}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs text-foreground/70 block mb-1">From</label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-40 bg-background text-foreground border-border [color-scheme:light_dark]"
              />
            </div>
            <div>
              <label className="text-xs text-foreground/70 block mb-1">To</label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-40 bg-background text-foreground border-border [color-scheme:light_dark]"
              />
            </div>
            <div>
              <label className="text-xs text-foreground/70 block mb-1">Count</label>
              <Input
                type="number"
                min={1}
                max={20}
                value={count}
                onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value))))}
                className="w-24"
              />
            </div>
            <Button onClick={load} disabled={loading} className="bg-red-500 hover:bg-red-600">
              {loading ? "Loading..." : "Refresh"}
            </Button>
          </div>

          <ChartContainer
            config={{ value: { label: "Share", color: "hsl(var(--chart-1))" } }}
            className="h-[320px] w-full min-h-[320px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.withPercent}
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  innerRadius={50}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                >
                  {chartData.withPercent.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value, _name, item) => {
                        const payload = (item?.payload || {}) as any
                        return (
                          <div className="space-y-1">
                            <div className="font-medium">{payload.name}</div>
                            <div className="text-xs text-muted-foreground">
                              Share: {Math.round(((value as number) / chartData.total) * 100)}%
                            </div>
                            <div className="text-xs">Qty: {payload.quantity}</div>
                            <div className="text-xs">Revenue: {formatINR(payload.revenue)}</div>
                          </div>
                        )
                      }}
                      nameKey="name"
                    />
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
          {!loading && chartData.withPercent.length === 0 && (
            <div className="text-sm text-muted-foreground">No data for selected range.</div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Item Performance</CardTitle>
          <CardDescription className="text-muted-foreground">Share by top items</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {chartData.withPercent.map((d, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-lg border bg-muted/50 border-border hover:bg-muted/70 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="font-medium text-foreground">{d.name}</span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-foreground">{formatINR(d.revenue)}</div>
                  <div className="text-xs text-muted-foreground">{d.percent}%</div>
                </div>
              </div>
            ))}
            {chartData.withPercent.length === 0 && (
              <div className="text-sm text-muted-foreground">No items to display.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  )
}
