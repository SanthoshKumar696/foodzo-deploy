"use client"

import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useKotService } from "../services/kotService"
import { useStationService } from "../services/stationService"
import { Card, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "../components/ui/button"

// --- KotItem type ---
interface KotItem {
  kotItemId: number
  orderId?: number
  menuItemId?: number
  kotId?: number
  menuItemName: string
  name?: string
  quantity: number
  status: "pending" | "preparing" | "ready" | "served" | "completed" | "delayed" | "cancelled"
  specialInstructions: string | null
  stationId: number
  stationName: string
  orderType?: string
  tableNumber?: string | number
  createdAt?: string
  remark?: string | null
  priority?: "low" | "medium" | "high" | "urgent" // Keep in interface but don't display
}

// All possible statuses
const ALL_STATUSES = ["pending", "preparing", "ready", "served", "completed", "delayed", "cancelled"]

const KitchenDisplay = () => {
  // States
  const [items, setItems] = useState<KotItem[]>([])
  const [allKotItems, setAllKotItems] = useState<KotItem[]>([])
  const [stations, setStations] = useState<Array<{ stationId: number; stationName: string; isActive: boolean }>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState("all")
  const [stationFilter, setStationFilter] = useState("all")
  const [refreshing, setRefreshing] = useState(false)
  const [selectedItem, setSelectedItem] = useState<KotItem | null>(null)
  const [updating, setUpdating] = useState(new Set<number>())
  const [delayModal, setDelayModal] = useState(false)
  const [cancelModal, setCancelModal] = useState(false)
  const [delayReason, setDelayReason] = useState("")
  const [cancelReason, setCancelReason] = useState("")
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean
    title: string
    action: (() => void) | null
  }>({
    show: false,
    title: "",
    action: null,
  })

  // Services
  const kotService = useKotService()
  const stationService = useStationService()

  // Refs
  const isInitialized = useRef(false)

  // Order type badge colors
  const getOrderTypeBadge = (type: string | undefined): { bg: string; text: string; border: string } => {
    switch (type?.toLowerCase()) {
      case "dine in":
        return { bg: "#e0f2fe", text: "#0369a1", border: "#7dd3fc" }
      case "takeaway":
        return { bg: "#f0fdf4", text: "#166534", border: "#86efac" }
      case "delivery":
        return { bg: "#fef9c3", text: "#854d0e", border: "#fde047" }
      default:
        return { bg: "#f3f4f6", text: "#4b5563", border: "#d1d5db" }
    }
  }

  // Function to normalize KOT items from the API response
  const normalizeKotItem = useCallback((item: any): KotItem => {
    return {
      kotItemId: item.kotItemId,
      kotId: item.kotId,
      orderId: item.orderId,
      menuItemId: item.menuItemId,
      menuItemName: item.menuItemName || item.name || `Item ${item.menuItemId || ""}`,
      name: item.name,
      quantity: item.quantity || 1,
      status: (item.status || "pending").toLowerCase() as KotItem["status"],
      specialInstructions: item.specialInstructions || null,
      stationId: item.stationId || 0,
      stationName: item.stationName || "Unknown Station",
      orderType: item.orderType,
      tableNumber: item.tableNumber,
      createdAt: item.createdAt,
      remark: item.remark,
      priority: item.priority || "medium", // Still store but won't display
    }
  }, [])

  // Fetch stations from API
  const fetchStations = useCallback(async () => {
    try {
      const fetchedStations = await stationService.getAllStations()
      if (Array.isArray(fetchedStations) && fetchedStations.length > 0) {
        setStations(fetchedStations)
      } else {
        setStations([])
      }
    } catch (error) {
      console.error("Error fetching stations:", error)
      setStations([])
    }
  }, [stationService])

  // Fetch KOT items from the API
  const fetchKotItems = useCallback(async () => {
    try {
      setLoading(true)

      const pendingItems = await kotService.getAllPendingKotItems()

      if (!pendingItems || !Array.isArray(pendingItems)) {
        setItems([])
        setAllKotItems([])
        return
      }

      const normalizedItems = pendingItems.map(normalizeKotItem)
      setAllKotItems(normalizedItems)

      if (stationFilter !== "all") {
        const stationId = Number(stationFilter)
        const filteredItems = normalizedItems.filter((item) => item.stationId === stationId)
        setItems(filteredItems)
      } else {
        setItems(normalizedItems)
      }

      setError(null)
    } catch (error) {
      console.error("Error fetching KOT items:", error)
      setError("Failed to load orders. Please try refreshing.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [kotService, normalizeKotItem, stationFilter])

  // Initial data load
  useEffect(() => {
    const initialize = async () => {
      if (!isInitialized.current) {
        await fetchStations()
        await fetchKotItems()
        isInitialized.current = true
      }
    }

    initialize()
  }, [fetchStations, fetchKotItems])

  // Fetch items whenever station filter changes
  useEffect(() => {
    if (isInitialized.current) {
      if (stationFilter === "all") {
        setItems(allKotItems)
      } else {
        const stationId = Number(stationFilter)
        const filteredItems = allKotItems.filter((item) => item.stationId === stationId)
        setItems(filteredItems)
      }
    }
  }, [stationFilter, allKotItems])

  // Setup auto-refresh interval
  useEffect(() => {
    const interval = setInterval(() => {
      fetchKotItems()
    }, 5000)

    return () => clearInterval(interval)
  }, [fetchKotItems])

  // Handler for manual refresh
  const handleRefresh = useCallback(() => {
    setRefreshing(true)
    fetchKotItems()
  }, [fetchKotItems])

  // Get available actions for a status - FIXED VERSION
  const getAvailableActions = (
    status: "pending" | "preparing" | "ready" | "served" | "completed" | "delayed" | "cancelled",
  ): string[] => {
    const actionMap: { [key: string]: string[] } = {
      pending: ["preparing", "cancelled", "delayed"],
      preparing: ["ready", "delayed", "cancelled"],
      ready: ["served", "cancelled"],
      served: ["completed"],
      completed: [],
      delayed: ["preparing", "ready", "cancelled"],
      cancelled: [],
    }
    return actionMap[status] || []
  }

  // Get status badge styling
  const getStatusBadge = (
    status: "pending" | "preparing" | "ready" | "served" | "completed" | "delayed" | "cancelled",
  ): { bg: string; text: string; border: string } => {
    const badgeStyles: {
      [key: string]: { bg: string; text: string; border: string }
    } = {
      pending: { bg: "#fef3c7", text: "#d97706", border: "#fcd34d" },
      preparing: { bg: "#dbeafe", text: "#1e40af", border: "#93c5fd" },
      ready: { bg: "#d1fae5", text: "#065f46", border: "#6ee7b7" },
      served: { bg: "#e9d5ff", text: "#6b21a8", border: "#d8b4fe" },
      completed: { bg: "#dcfce7", text: "#166534", border: "#86efac" },
      delayed: { bg: "#fee2e2", text: "#991b1b", border: "#fca5a5" },
      cancelled: { bg: "#f3f4f6", text: "#374151", border: "#d1d5db" },
    }
    return (
      badgeStyles[status] || {
        bg: "#f3f4f6",
        text: "#374151",
        border: "#d1d5db",
      }
    )
  }

  // Get action button styling
  const getActionStyle = (action: string): { bg: string; text: string } => {
    const styles: { [key: string]: { bg: string; text: string } } = {
      preparing: { bg: "bg-primary", text: "#fff" },
      ready: { bg: "bg-success", text: "#fff" },
      served: { bg: "bg-warning", text: "#fff" },
      completed: { bg: "bg-success", text: "#fff" },
      delayed: { bg: "bg-warning", text: "#fff" },
      cancelled: { bg: "bg-danger", text: "#fff" },
    }
    return styles[action] || { bg: "bg-primary", text: "#fff" }
  }

  // Handle status update
  const updateStatus = async (item: KotItem, newStatus: string) => {
    const validStatus = newStatus as
      | "cancelled"
      | "pending"
      | "preparing"
      | "ready"
      | "served"
      | "delayed"
      | "completed"

    setUpdating((prev) => new Set(prev).add(item.kotItemId))

    setItems((prevItems) => prevItems.map((i) => (i.kotItemId === item.kotItemId ? { ...i, status: validStatus } : i)))

    setAllKotItems((prevItems) =>
      prevItems.map((i) => (i.kotItemId === item.kotItemId ? { ...i, status: validStatus } : i)),
    )

    try {
      let success = false

      switch (validStatus) {
        case "preparing":
          success = await kotService.setKotItemPreparing(item.kotItemId)
          break
        case "ready":
          success = await kotService.setKotItemReady(item.kotItemId)
          break
        case "served":
          success = await kotService.setKotItemServed(item.kotItemId)
          break
        case "completed":
          success = await kotService.setKotItemCompleted(item.kotItemId)
          break
        case "delayed":
          success = await kotService.setKotItemDelayed(item.kotItemId, delayReason)
          break
        case "cancelled":
          success = await kotService.setKotItemCancelled(item.kotItemId, cancelReason)
          break
      }

      if (!success) {
        setError(`Failed to update item status to ${validStatus}`)
        setItems((prevItems) =>
          prevItems.map((i) => (i.kotItemId === item.kotItemId ? { ...i, status: item.status } : i)),
        )
        setAllKotItems((prevItems) =>
          prevItems.map((i) => (i.kotItemId === item.kotItemId ? { ...i, status: item.status } : i)),
        )
      } else {
        setTimeout(fetchKotItems, 1000)
      }
    } catch (error) {
      console.error("Update failed:", error)
      setError(`Failed to update item status to ${validStatus}. Please try again.`)
      setItems((prevItems) =>
        prevItems.map((i) => (i.kotItemId === item.kotItemId ? { ...i, status: item.status } : i)),
      )
      setAllKotItems((prevItems) =>
        prevItems.map((i) => (i.kotItemId === item.kotItemId ? { ...i, status: item.status } : i)),
      )
    } finally {
      setUpdating((prev) => {
        const newSet = new Set(prev)
        newSet.delete(item.kotItemId)
        return newSet
      })
    }
  }

  // Show confirm dialog
  const confirmAction = (title: string, action: () => void) => {
    setConfirmModal({ show: true, title, action })
  }

  const getSortedItems = useCallback((itemsToSort: KotItem[]): KotItem[] => {
    const sorted = [...itemsToSort]
    // Sort by creation time only (newest first)
    sorted.sort((a, b) => {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    })
    return sorted
  }, [])

  // Filter by status only
  const filteredItems = useMemo(() => {
    const statusFiltered = statusFilter === "all" ? items : items.filter((item) => item.status === statusFilter)
    return getSortedItems(statusFiltered)
  }, [items, statusFilter, getSortedItems])

  // Count items by status for filter badges
  const statusCounts = useMemo(() => {
    const counts: { [key: string]: number } = { all: 0 }
    ALL_STATUSES.forEach((status) => {
      counts[status] = 0
    })

    items.forEach((item) => {
      counts.all++
      if (item.status) {
        counts[item.status] = (counts[item.status] || 0) + 1
      }
    })

    return counts
  }, [items])

  // Generate station tabs with correct counts
  const stationTabs = useMemo(() => {
    const tabs = [{ key: "all", label: "All Stations", count: allKotItems.length }]

    const stationCounts: { [key: number]: number } = {}
    allKotItems.forEach((item) => {
      if (item.stationId) {
        stationCounts[item.stationId] = (stationCounts[item.stationId] || 0) + 1
      }
    })

    stations
      .filter((s) => s.isActive)
      .forEach((station) => {
        tabs.push({
          key: station.stationId.toString(),
          label: station.stationName,
          count: stationCounts[station.stationId] || 0,
        })
      })

    return tabs
  }, [allKotItems, stations])

  // Loading state
  if (loading && items.length === 0 && allKotItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-b-2 border-primary rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground text-xl">Loading Kitchen Display System…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="p-4 bg-card border-b border-border sticky top-0 z-10 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Order Management</h1>
            <p className="text-sm text-muted-foreground">Today's Orders - {new Date().toLocaleDateString()}</p>
          </div>

          <Button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2 bg-primary text-white rounded disabled:opacity-50 text-base"
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-destructive/5 text-destructive rounded border border-destructive/10 flex justify-between">
            <div className="text-lg">{error}</div>
            <button onClick={() => setError(null)} className="ml-2 font-bold" aria-label="Dismiss">
              ×
            </button>
          </div>
        )}

        <div className="flex flex-col gap-4">
          {/* Station Filter */}
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <div className="flex gap-2 overflow-x-auto pb-1 flex-wrap">
              {stationTabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setStationFilter(tab.key)}
                  className={`px-3 py-2 rounded whitespace-nowrap font-medium transition-all text-base ${
                    stationFilter === tab.key
                      ? "bg-primary text-white shadow-md"
                      : "bg-muted text-foreground hover:bg-muted/80"
                  }`}
                >
                  {tab.label} <span className="ml-1">({tab.count})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <div className="grid grid-cols-4 md:grid-cols-4 lg:grid-cols-8 gap-2">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-2 rounded font-medium transition-all text-base ${
                  statusFilter === "all"
                    ? "bg-primary text-white shadow-md"
                    : "bg-muted text-foreground hover:bg-muted/80"
                }`}
              >
                All ({statusCounts.all})
              </button>

              {ALL_STATUSES.map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-2 rounded font-medium transition-all text-base ${
                    statusFilter === status
                      ? "bg-primary text-white shadow-md"
                      : "bg-muted text-foreground hover:bg-muted/80"
                  }`}
                >
                  <span className="font-medium capitalize">
                    {status.charAt(0).toUpperCase() + status.slice(1)} ({statusCounts[status] || 0})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="p-4">
        {stationFilter !== "all" && (
          <div className="mb-4 p-4 bg-card border border-border rounded flex justify-between items-center">
            <div>
              <span className="font-semibold text-foreground text-lg">
                Showing items for: {stationTabs.find((t) => t.key === stationFilter)?.label}
              </span>
            </div>
            <button
              onClick={() => setStationFilter("all")}
              className="text-primary hover:text-primary/80 text-lg font-medium"
            >
              View All Stations
            </button>
          </div>
        )}

        {/* Loading indicator when refreshing */}
        {refreshing && (
          <div className="mb-4 p-4 bg-card border border-border rounded flex items-center justify-center">
            <div className="animate-spin h-5 w-5 border-b-2 border-primary rounded-full mr-2" />
            <span className="text-foreground">Refreshing data...</span>
          </div>
        )}

        {/* Station/Status heading */}
        <h2 className="text-xl font-bold mb-4 text-foreground">
          {stationFilter === "all"
            ? "All Stations"
            : stationTabs.find((t) => t.key === stationFilter)?.label || "Station"}
          {statusFilter === "all" ? "" : ` / ${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}`}
        </h2>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.length === 0 ? (
            <div className="col-span-full text-center p-8 bg-card rounded shadow">
              <p className="text-foreground mb-3 text-xl">
                {statusFilter !== "all"
                  ? `No items with status "${statusFilter}"`
                  : stationFilter !== "all"
                    ? `No items for ${stationTabs.find((t) => t.key === stationFilter)?.label}`
                    : "No items found"}
              </p>
              <Button
                onClick={handleRefresh}
                className="text-success hover:underline text-lg px-4 py-2 border border-primary/30 rounded"
              >
                Refresh data
              </Button>

              <div className="mt-4 text-center">
                <p className="text-muted-foreground">
                  {stationFilter === "all"
                    ? `Total items available: ${allKotItems.length}`
                    : `Total items in ${stationTabs.find((t) => t.key === stationFilter)?.label}: ${items.length}`}
                </p>
              </div>
            </div>
          ) : (
            filteredItems.map((item) => {
              const badge = getStatusBadge(item.status)
              const orderTypeBadge = getOrderTypeBadge(item.orderType)
              const actions = getAvailableActions(item.status)
              const isUpdating = updating.has(item.kotItemId)
              const isTakeaway = item.orderType?.toLowerCase() === "takeaway"

              return (
                <Card
                  key={item.kotItemId}
                  className="bg-card border-border shadow-none hover:border-primary/50 transition-colors"
                >
                  <CardHeader className="pb-2 border-b border-border/50 flex flex-row justify-between items-center">
                    <div className="font-bold text-xl text-foreground pr-15">Order#{item.orderId}</div>
                  </CardHeader>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-xl text-foreground pl-3">{item.menuItemName}</h3>
                      <div className="flex flex-wrap gap-2 mt-2 items-center">
                        {/* Only show table number if NOT takeaway */}
                        {item.tableNumber && !isTakeaway && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-background text-foreground border border-border">
                            Table {item.tableNumber.toString()}
                          </span>
                        )}
                        {item.orderType && (
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium"
                            style={{
                              backgroundColor: "var(--card)",
                              color: orderTypeBadge.text,
                              border: `1px solid var(--border)`,
                            }}
                          >
                            {item.orderType}
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className="px-3 py-1.5 rounded-lg text-base font-semibold uppercase "
                      style={{
                        backgroundColor: "var(--card)",
                        color: badge.text,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {item.status}
                    </div>
                  </div>

                  <div className="mt-3 flex justify-between items-center">
                    <div>
                      <p className="text-foreground font-medium pl-3">
                        Quantity: <span className="font-bold text-lg">{item.quantity}</span>
                      </p>
                      <p className="text-sm text-foreground pl-3">{item.stationName}</p>
                      {item.orderId && <p className="text-sm text-foreground pl-3">Order #{item.orderId}</p>}
                    </div>
                  </div>

                  {/* Show Special Instructions - check for both null and empty string */}
                  {item.specialInstructions !== null && item.specialInstructions !== "" && (
                    <div className="mt-3 p-3 bg-warning/5 rounded-lg border border-warning/10">
                      <div className="flex items-start">
                        <span className="font-semibold text-warning mr-2">Special Instructions:</span>
                        <p className="italic text-foreground">{item.specialInstructions}</p>
                      </div>
                    </div>
                  )}

                  {/* Show Remark if exists */}
                  {item.remark && (
                    <div className="mt-2 p-2 bg-primary/5 rounded-lg border border-primary/10">
                      <div className="flex items-start">
                        <span className="font-semibold text-primary mr-2">Remark:</span>
                        <p className="text-foreground">{item.remark}</p>
                      </div>
                    </div>
                  )}

                  {/* ITEM ACTION BUTTONS */}
                  {actions.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      {actions.map((action: string) => {
                        const style = getActionStyle(action)

                        return (
                          <Button
                            key={action}
                            disabled={isUpdating}
                            className="py-2 rounded-md text-base font-medium disabled:opacity-50 transition-all hover:shadow-md"
                            style={{
                              backgroundColor: style.bg,
                              color: style.text,
                            }}
                            onClick={() => {
                              if (action === "delayed") {
                                setSelectedItem(item)
                                setDelayModal(true)
                              } else if (action === "cancelled") {
                                setSelectedItem(item)
                                setCancelModal(true)
                              } else {
                                confirmAction(`Mark item "${item.menuItemName}" as ${action}?`, () =>
                                  updateStatus(item, action),
                                )
                              }
                            }}
                          >
                            {isUpdating ? "..." : action.charAt(0).toUpperCase() + action.slice(1)}
                          </Button>
                        )
                      })}
                    </div>
                  )}
                </Card>
              )
            })
          )}
        </div>
      </main>

      {/* Delay Modal */}
      {delayModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg max-w-md w-full shadow-xl">
            <h2 className="text-2xl font-bold mb-4 text-foreground">Delay Item</h2>
            <textarea
              rows={3}
              className="w-full p-3 border rounded-md mb-4 text-lg bg-background text-foreground border-border"
              placeholder="Reason…"
              value={delayReason}
              onChange={(e) => setDelayReason(e.target.value)}
            />
            <div className="flex gap-3">
              <Button
                className="flex-1 p-2 rounded-md bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                onClick={() => {
                  setDelayModal(false)
                  setDelayReason("")
                  setSelectedItem(null)
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 p-2 rounded-md bg-orange-500 text-white font-medium hover:bg-orange-600 transition-colors disabled:opacity-50"
                onClick={() => {
                  updateStatus(selectedItem, "delayed")
                  setDelayModal(false)
                  setDelayReason("")
                  setSelectedItem(null)
                }}
                disabled={!delayReason.trim()}
              >
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg max-w-md w-full shadow-xl">
            <h2 className="text-2xl font-bold mb-4 text-foreground">Cancel Item</h2>
            <textarea
              rows={3}
              className="w-full p-3 border rounded-md mb-4 text-lg bg-background text-foreground border-border"
              placeholder="Reason…"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-3">
              <Button
                className="flex-1 p-2 rounded-md bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                onClick={() => {
                  setCancelModal(false)
                  setCancelReason("")
                  setSelectedItem(null)
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 p-2 rounded-md bg-destructive text-white font-medium hover:bg-destructive/80 transition-colors disabled:opacity-50"
                onClick={() => {
                  updateStatus(selectedItem, "cancelled")
                  setCancelModal(false)
                  setCancelReason("")
                  setSelectedItem(null)
                }}
                disabled={!cancelReason.trim()}
              >
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg max-w-md w-full shadow-xl">
            <h2 className="text-2xl font-bold mb-4 text-foreground">Confirm</h2>
            <p className="mb-6 text-xl text-foreground">{confirmModal.title}</p>
            <div className="flex gap-4">
              <Button
                className="flex-1 p-3 rounded-md bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                onClick={() => setConfirmModal({ show: false, title: "", action: null })}
              >
                No
              </Button>
              <Button
                className="flex-1 p-3 rounded-md bg-primary text-white font-medium hover:bg-primary/80 transition-colors"
                onClick={() => {
                  confirmModal.action?.()
                  setConfirmModal({ show: false, title: "", action: null })
                }}
              >
                Yes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default KitchenDisplay
