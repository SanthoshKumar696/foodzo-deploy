"use client"

import { useState, useEffect, useRef } from "react"
import { useStationService } from "../services/stationService"
import type { Station, StationUpdateRequest } from "../services/stationService"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Search, Plus, RefreshCw, AlertCircle, Edit2, Loader2, CheckCircle } from "lucide-react"

const StationManagement = () => {
  const [stations, setStations] = useState<Station[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingStation, setEditingStation] = useState<Station | null>(null)
  const [formData, setFormData] = useState({
    stationName: "",
    stationType: "",
    description: "",
    displayOrder: 0,
  })
  const [submitting, setSubmitting] = useState(false)
  const [togglingStation, setTogglingStation] = useState<number | null>(null)
  const stationService = useStationService()
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const fetchStations = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setLoading(true)
      setError(null)

      const data = await stationService.getAllStations()
      console.log("Fetched stations data:", data)

      // Sort stations by displayOrder
      const sortedStations = data.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))

      setStations(sortedStations)

      if (isManualRefresh && sortedStations.length > 0) {
        setSuccess(`Successfully loaded ${sortedStations.length} stations`)
        setTimeout(() => setSuccess(null), 3000)
      }
    } catch (err: any) {
      console.error("Error fetching stations:", err)
      setError(err.message || "Failed to fetch stations")
      setStations([])
    } finally {
      setLoading(false)
    }
  }

  const handleEditStation = (station: Station) => {
    setEditingStation(station)
    setFormData({
      stationName: station.stationName,
      stationType: station.stationType,
      description: station.description || "",
      displayOrder: station.displayOrder || 0,
    })
    setIsDialogOpen(true)
  }

  useEffect(() => {
    fetchStations(true)

    // Set up auto-refresh every 30 seconds
    refreshIntervalRef.current = setInterval(() => {
      fetchStations(false)
    }, 30000)

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current)
      }
    }
  }, [])

  const handleSubmitForm = async () => {
    if (!formData.stationName.trim() || !formData.stationType.trim()) {
      setError("Station name and type are required")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      if (editingStation) {
        // Update existing station
        const updateData: StationUpdateRequest = {
          stationName: formData.stationName.trim(),
          stationType: formData.stationType.trim(),
          description: formData.description.trim() || undefined,
          displayOrder: formData.displayOrder,
        }
        await stationService.updateStation(editingStation.stationId, updateData)
        setSuccess("Station updated successfully")
      } else {
        // Create new station - remove displayOrder from create request as it's not in StationCreateRequest type
        await stationService.createStation({
          stationName: formData.stationName.trim(),
          stationType: formData.stationType.trim(),
          description: formData.description.trim(),
          assignedMenuItemIds: [],
          // displayOrder is not included here as it's not part of StationCreateRequest
        })
        setSuccess("Station created successfully")
      }

      setFormData({ stationName: "", stationType: "", description: "", displayOrder: 0 })
      setEditingStation(null)
      setIsDialogOpen(false)
      await fetchStations(false)

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      const action = editingStation ? "update" : "create"
      console.error(`Failed to ${action} station:`, err)
      setError(`Failed to ${action} station: ${err.message}`)
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStation = async (stationId: number) => {
    // Find the station to toggle
    const stationToToggle = stations.find((station) => station.stationId === stationId)
    if (!stationToToggle) return

    setTogglingStation(stationId)
    setError(null)

    // Immediately update the UI optimistically
    const newActiveStatus = !stationToToggle.isActive
    setStations((prevStations) =>
      prevStations.map((station) =>
        station.stationId === stationId ? { ...station, isActive: newActiveStatus } : station,
      ),
    )

    try {
      // Make the API call in the background
      await stationService.toggleStationStatus(stationId)

      setSuccess(`Station ${newActiveStatus ? "activated" : "deactivated"} successfully`)
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      console.error(`Failed to toggle station ${stationId}:`, err)

      // Revert the optimistic update if the API call fails
      setStations((prevStations) =>
        prevStations.map((station) =>
          station.stationId === stationId
            ? { ...station, isActive: stationToToggle.isActive } // Revert to original state
            : station,
        ),
      )

      setError(`Failed to toggle station status: ${err.message}`)

      // Refresh stations to ensure UI is in sync
      setTimeout(() => {
        fetchStations(false)
      }, 1000)
    } finally {
      setTogglingStation(null)
    }
  }

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setFormData({ stationName: "", stationType: "", description: "", displayOrder: 0 })
      setEditingStation(null)
      setError(null)
    }
    setIsDialogOpen(open)
  }

  const filteredStations = stations.filter(
    (station) =>
      station.stationName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      station.stationType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (station.description && station.description.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background text-foreground">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground font-medium">Loading stations...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6 text-foreground">
      <div className="max-w-7xl mx-auto">
        {/* Breadcrumb */}
        {/* <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <a href="/" className="text-primary hover:text-primary/80 transition-colors">
                Dashboard
              </a>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-muted-foreground" />
            <BreadcrumbPage className="text-muted-foreground">Station Management</BreadcrumbPage>
          </BreadcrumbList>
        </Breadcrumb> */}

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Station Management</h1>
          <p className="text-muted-foreground">Manage kitchen stations and their assigned menu items</p>
        </div>

        {/* Success Alert */}
        {success && (
          <Card className="mb-6 border-success bg-success/10 text-success">
            <CardContent className="pt-6 flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-success">Success</h3>
                <p className="text-sm">{success}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSuccess(null)}
                className="ml-auto text-success hover:text-success/80 hover:bg-success/20"
              >
                ×
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Error Alert */}
        {error && (
          <Card className="mb-6 border-destructive bg-destructive/10 text-destructive">
            <CardContent className="pt-6 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-destructive">Error</h3>
                <p className="text-sm">{error}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setError(null)}
                className="ml-auto text-destructive hover:text-destructive/80 hover:bg-destructive/20"
              >
                ×
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Controls */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search stations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-border bg-background text-foreground focus:ring-primary"
              />
            </div>
          </div>
          <Button
            onClick={() => fetchStations(true)}
            variant="outline"
            disabled={loading}
            className="border-border text-foreground hover:bg-muted bg-transparent"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Plus className="h-4 w-4 mr-2" />
                New Station
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-background border-border">
              <DialogHeader>
                <DialogTitle className="text-foreground">
                  {editingStation ? "Edit Station" : "Create New Station"}
                </DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  {editingStation ? "Update station details" : "Add a new kitchen station"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Station Name*</label>
                  <Input
                    value={formData.stationName}
                    onChange={(e) => setFormData({ ...formData, stationName: e.target.value })}
                    placeholder="e.g., Tiffin Station"
                    className="mt-1 border-border bg-background text-foreground"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Station Type*</label>
                  <Input
                    value={formData.stationType}
                    onChange={(e) => setFormData({ ...formData, stationType: e.target.value })}
                    placeholder="e.g., Tiffin, Grill, Fryer, Prep"
                    className="mt-1 border-border bg-background text-foreground"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="e.g., Handles morning tiffin items."
                    className="mt-1 border-border bg-background text-foreground"
                    rows={3}
                    disabled={submitting}
                  />
                </div>
                {editingStation && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Display Order</label>
                    <Input
                      type="number"
                      value={formData.displayOrder}
                      onChange={(e) => setFormData({ ...formData, displayOrder: Number.parseInt(e.target.value) || 0 })}
                      placeholder="e.g., 1, 2, 3..."
                      className="mt-1 border-border bg-background text-foreground"
                      disabled={submitting}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Stations are displayed in ascending order (1 = first)
                    </p>
                  </div>
                )}
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => handleDialogClose(false)}
                    disabled={submitting}
                    className="border-border"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmitForm}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                    disabled={submitting}
                  >
                    {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {editingStation ? "Update" : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stations Grid */}
        {filteredStations.length === 0 ? (
          <Card className="border-border bg-card">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-muted-foreground">
                {stations.length === 0 ? "No stations found" : "No stations match your search"}
              </p>
              {stations.length === 0 && (
                <p className="text-sm text-muted-foreground/60 mt-2">Create your first station to get started</p>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStations.map((station) => (
              <Card
                key={station.stationId}
                className="hover:shadow-md transition-shadow bg-card border-border shadow-sm"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2 text-foreground">
                        {station.stationName}
                        <Badge variant="outline" className="text-xs border-muted-foreground/30 text-muted-foreground">
                          Order: {station.displayOrder || 0}
                        </Badge>
                      </CardTitle>
                      {/* <p className="text-sm text-muted-foreground">{station.stationType}</p>
                      <p className="text-xs text-muted-foreground/60">
                        ID: {station.stationId} • Company: {station.companyId}
                      </p> */}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge
                        className={
                          station.isActive
                            ? "bg-green-500 hover:bg-green-600 text-white"
                            : "bg-muted-foreground hover:bg-muted-foreground/80 text-white"
                        }
                      >
                        {station.isActive ? "Active" : "Inactive"}
                      </Badge>
                      {togglingStation === station.stationId && (
                        <span className="text-xs text-primary animate-pulse">Updating...</span>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Description - Always show this section */}
                  <div>
                    <h4 className="font-semibold text-sm mb-1 text-foreground">Description</h4>
                    <div className="text-sm text-foreground bg-muted p-3 rounded min-h-[60px] border border-border">
                      {station.description && station.description.trim() !== "" ? (
                        station.description
                      ) : (
                        <span className="text-muted-foreground italic">No description provided</span>
                      )}
                    </div>
                  </div>

                  {/* Control buttons */}
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-muted-foreground">Active:</span>
                      <div className="relative">
                        {togglingStation === station.stationId && (
                          <Loader2 className="h-4 w-4 animate-spin absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 text-primary" />
                        )}
                        <Switch
                          checked={station.isActive}
                          onCheckedChange={() => handleToggleStation(station.stationId)}
                          className={togglingStation === station.stationId ? "opacity-70 cursor-not-allowed" : ""}
                          disabled={togglingStation === station.stationId}
                        />
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditStation(station)}
                      disabled={togglingStation === station.stationId}
                      className="border-border text-foreground hover:bg-muted"
                    >
                      <Edit2 className="h-3.5 w-3.5 mr-1" />
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default StationManagement
