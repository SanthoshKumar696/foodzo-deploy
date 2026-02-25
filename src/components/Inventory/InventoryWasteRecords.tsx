"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Loader2, Trash2 } from "lucide-react"
import WasteRecordsService, { type WasteRecord } from "../../services/wasteRecordsService"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useTheme } from "../theme-provider"

// ================= COMPONENT =================

const InventoryWasteRecords = () => {
  const [records, setRecords] = useState<WasteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const { theme } = useTheme()
  const isDark = theme === "dark"

  const fetchWasteRecords = async () => {
    setLoading(true)
    console.log("[v0] Fetching waste records...")
    const data = await WasteRecordsService.getExpiredWasteRecords()
    console.log("[v0] Waste records loaded:", data.length)
    setRecords(data)
    setLoading(false)
  }

  useEffect(() => {
    console.log("[v0] InventoryWasteRecords component mounted")
    fetchWasteRecords()
  }, [])

  // ================= UI =================

  if (loading) {
    return (
      <div
        className={`flex justify-center items-center min-h-[300px] ${isDark ? "bg-slate-900" : "bg-white"} rounded-lg`}
      >
        <Loader2 className={`h-10 w-10 animate-spin ${isDark ? "text-slate-400" : "text-gray-400"}`} />
      </div>
    )
  }

  return (
    <div className="w-full overflow-x-hidden flex flex-col">

      <div className={`p-6 space-y-6 flex-1 ${isDark ? "bg-slate-900 rounded-lg" : ""}`}>
        <div className="flex items-center justify-between">
          <h1 className={`text-2xl font-bold ${isDark ? "text-slate-100" : "text-gray-900"}`}>Inventory Waste Records</h1>
          <Button
            variant="outline"
            onClick={fetchWasteRecords}
            className={isDark ? "bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700" : ""}
          >
            Refresh
          </Button>
        </div>

        <Card className={isDark ? "bg-slate-800 border-slate-700" : ""}>
          <CardContent className="p-0">
            {records.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className={isDark ? "border-slate-700 hover:bg-slate-700/50" : ""}>
                    <TableHead className={isDark ? "text-slate-300" : ""}>Ingredient</TableHead>
                    <TableHead className={isDark ? "text-slate-300" : ""}>Quantity</TableHead>
                    <TableHead className={isDark ? "text-slate-300" : ""}>Waste Type</TableHead>
                    <TableHead className={isDark ? "text-slate-300" : ""}>Reason</TableHead>
                    <TableHead className={isDark ? "text-slate-300" : ""}>Date</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.wasteId} className={isDark ? "border-slate-700 hover:bg-slate-700/30" : ""}>
                      <TableCell className={`font-medium ${isDark ? "text-slate-100" : ""}`}>
                        {record.ingredientName}
                      </TableCell>

                      <TableCell className={isDark ? "text-slate-200" : ""}>{record.quantity}</TableCell>

                      <TableCell>
                        <Badge variant="destructive" className={isDark ? "bg-red-900 text-red-100" : ""}>
                          {record.wasteType}
                        </Badge>
                      </TableCell>

                      <TableCell className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>
                        {record.reasonText}
                      </TableCell>

                      <TableCell className={`text-sm ${isDark ? "text-slate-300" : ""}`}>
                        {new Date(record.recordedAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className={`text-center py-10 ${isDark ? "text-slate-500" : "text-gray-500"}`}>
                <Trash2 className="mx-auto h-10 w-10 mb-2" />
                <p>No waste records found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default InventoryWasteRecords
