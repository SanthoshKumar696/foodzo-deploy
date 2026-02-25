"use client"

import type React from "react"
import { useEffect, useCallback, useState, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { usePOS } from "../contexts/POSContext"
import { Users, Plus, Edit, Trash2, Clock, CheckCircle, AlertCircle, Utensils, MapPin, Grid3X3, Menu, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useTableService } from "../services/TableService"
import type { TableDTO, TableZone, TableStatus } from "../services/TableService"

const TableManagement: React.FC = () => {
  const { updateTableStatus, setTables } = usePOS()
  const { toast } = useToast()
  const svc = useTableService()

  const [loading, setLoading] = useState(false)
  const [zones, setZones] = useState<TableZone[]>([])
  const [tables, setLocalTables] = useState<TableDTO[]>([])
  const [editingTable, setEditingTable] = useState<TableDTO | null>(null)
  const [formData, setFormData] = useState({
    tableNumber: "",
    capacity: "",
    status: "available" as TableStatus,
    tableZoneId: "",
    currentGuests: "0",
  })
  const [isZoneDialogOpen, setIsZoneDialogOpen] = useState(false)
  const [editingZone, setEditingZone] = useState<TableZone | null>(null)
  const [zoneForm, setZoneForm] = useState({
    name: "",
    description: "",
  })
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const isMountedRef = useRef(false)
  const isLoadingRef = useRef(false)

  const fetchAll = useCallback(async () => {
    if (isLoadingRef.current) return

    try {
      isLoadingRef.current = true
      setLoading(true)

      const [zonesData, tablesData] = await Promise.all([svc.getTableZones(), svc.getTables()])

      setZones(zonesData)
      setLocalTables(tablesData)

      const mapped: TableDTO[] = tablesData.map((t) => ({
        id: Number(t.id),
        tableNumber: t.tableNumber,
        capacity: t.capacity,
        status: t.status,
        currentGuests: Number(t.currentGuests) || 0,
      }))
      setTables(mapped as any)
    } catch (e: any) {
      console.error("Error fetching tables:", e)
      toast({
        title: "Failed to load tables",
        description: e?.message || "Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
      isLoadingRef.current = false
    }
  }, [svc, setTables, toast])

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true
      fetchAll()
    }
  }, [])

  const handleZoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingZone) {
        await svc.updateTableZone(editingZone.id, {
          name: zoneForm.name,
          description: zoneForm.description,
        })
        toast({ title: "Zone updated", description: `${zoneForm.name} updated successfully` })
      } else {
        await svc.createTableZone({
          name: zoneForm.name,
          description: zoneForm.description,
        })
        toast({ title: "Zone created", description: `${zoneForm.name} created successfully` })
      }
      setIsZoneDialogOpen(false)
      setEditingZone(null)
      setZoneForm({ name: "", description: "" })
      fetchAll()
    } catch (err: any) {
      toast({ title: "Zone error", description: err?.message || "Failed to save zone", variant: "destructive" })
    }
  }

  const handleEditZone = (zone: TableZone) => {
    setEditingZone(zone)
    setZoneForm({
      name: zone.name,
      description: zone.description || "",
    })
    setIsZoneDialogOpen(true)
  }

  const handleTableSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        tableNumber: formData.tableNumber.trim(),
        capacity: Number(formData.capacity),
        status: formData.status,
        tableZoneId: formData.tableZoneId ? Number(formData.tableZoneId) : undefined,
        currentGuests: Number(formData.currentGuests),
      }

      if (editingTable) {
        await svc.updateTable(Number(editingTable.id), payload)
      } else {
        await svc.createTable(payload)
      }

      toast({
        title: editingTable ? "Table updated" : "Table added",
        description: `Table ${formData.tableNumber} ${editingTable ? "updated" : "created"} successfully`,
      })

      setFormData({ tableNumber: "", capacity: "", status: "available", tableZoneId: "", currentGuests: "0" })
      setIsAddDialogOpen(false)
      setEditingTable(null)
      fetchAll()
    } catch (err: any) {
      toast({ title: "Table error", description: err?.message || "Failed to save table", variant: "destructive" })
    }
  }

  const handleStatusChange = async (tableId: string, newStatus: string) => {
    try {
      const validStatuses = ["available", "occupied", "reserved", "cleaning"]
      if (!validStatuses.includes(newStatus)) {
        toast({
          title: "Invalid status",
          description: "Status must be one of: available, occupied, reserved, cleaning",
          variant: "destructive",
        })
        return
      }
      await svc.setTableStatus(Number(tableId), newStatus as any)
      updateTableStatus(tableId, newStatus as any)
      toast({ title: "Table status updated", description: `Table status changed to ${newStatus}` })
      setLocalTables((prev) => prev.map((t) => (t.id === Number(tableId) ? { ...t, status: newStatus as any } : t)))
    } catch (err: any) {
      toast({ title: "Failed to update", description: err?.message || "Try again", variant: "destructive" })
    }
  }

  const handleDeleteTable = async (id: string) => {
    try {
      await svc.deleteTable(Number(id))
      toast({ title: "Table deleted" })
      fetchAll()
    } catch (err: any) {
      toast({ title: "Delete failed", description: err?.message || "Unable to delete", variant: "destructive" })
    }
  }

  const handleDeleteZone = async (id: number) => {
    try {
      await svc.deleteTableZone(id)
      toast({ title: "Zone deleted" })
      fetchAll()
    } catch (err: any) {
      toast({ title: "Delete failed", description: err?.message || "Unable to delete", variant: "destructive" })
    }
  }

  const getTablesInZone = (zoneId: number) => {
    return tables.filter((t) => t.tableZoneId === zoneId)
  }

  const tableStats = {
    total: tables.length,
    available: tables.filter((t) => t.status === "available").length,
    occupied: tables.filter((t) => t.status === "occupied").length,
    reserved: tables.filter((t) => t.status === "reserved").length,
    cleaning: tables.filter((t) => t.status === "cleaning").length,
  }

  const handleEdit = (table: TableDTO) => {
    setEditingTable(table)
    setFormData({
      tableNumber: table.tableNumber,
      capacity: table.capacity.toString(),
      status: table.status,
      tableZoneId: table.tableZoneId ? String(table.tableZoneId) : "",
      currentGuests: table.currentGuests.toString(),
    })
    setIsAddDialogOpen(true)
  }

  const handleAddNew = () => {
    setEditingTable(null)
    setFormData({ tableNumber: "", capacity: "", status: "available", tableZoneId: "", currentGuests: "0" })
    setIsAddDialogOpen(true)
  }

  if (loading && tables.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground font-medium">Loading tables...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="p-4 md:p-6 space-y-6 md:space-y-8">
        {/* Header Section - Responsive */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center justify-between w-full sm:w-auto">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">Table Management</h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
                Manage restaurant tables, zones, and seating arrangements
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
          
          {/* Action Buttons - Responsive */}
          <div className={`flex flex-col sm:flex-row gap-3 w-full sm:w-auto ${isMobileMenuOpen ? 'flex' : 'hidden sm:flex'}`}>
            <Button
              onClick={fetchAll}
              variant="outline"
              disabled={loading}
              className="w-full sm:w-auto border-border hover:bg-muted text-foreground bg-transparent"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </Button>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    onClick={handleAddNew} 
                    className="w-full sm:w-auto bg-primary text-primary-foreground shadow-lg"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Add Table</span>
                    <span className="sm:hidden">Table</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px] bg-background border-border max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-foreground">
                      {editingTable ? "Edit Table" : "Add New Table"}
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                      {editingTable ? "Update table information" : "Add a new table to your restaurant"}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleTableSubmit}>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="tableNumber" className="sm:text-right text-foreground">
                          Table Number
                        </Label>
                        <Input
                          id="tableNumber"
                          value={formData.tableNumber}
                          onChange={(e) => setFormData((prev) => ({ ...prev, tableNumber: e.target.value }))}
                          className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground"
                          placeholder="e.g., AC1, VIP2"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="capacity" className="sm:text-right text-foreground">
                          Capacity
                        </Label>
                        <Input
                          id="capacity"
                          type="number"
                          value={formData.capacity}
                          onChange={(e) => setFormData((prev) => ({ ...prev, capacity: e.target.value }))}
                          className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground"
                          placeholder="Number of seats"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="currentGuests" className="sm:text-right text-foreground">
                          Current Guests
                        </Label>
                        <Input
                          id="currentGuests"
                          type="number"
                          value={formData.currentGuests}
                          onChange={(e) => setFormData((prev) => ({ ...prev, currentGuests: e.target.value }))}
                          className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground"
                          placeholder="Number of current guests"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="zone" className="sm:text-right text-foreground">
                          Zone
                        </Label>
                        <Select
                          value={formData.tableZoneId}
                          onValueChange={(value) => setFormData((prev) => ({ ...prev, tableZoneId: value }))}
                        >
                          <SelectTrigger className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground">
                            <SelectValue placeholder="Select zone" />
                          </SelectTrigger>
                          <SelectContent className="bg-background border-border max-h-[200px]">
                            {zones.map((zone) => (
                              <SelectItem key={zone.id} value={zone.id.toString()}>
                                <div className="flex items-center space-x-2">
                                  <span>{zone.name}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="status" className="sm:text-right text-foreground">
                          Status
                        </Label>
                        <Select
                          value={formData.status}
                          onValueChange={(value: TableStatus) => setFormData((prev) => ({ ...prev, status: value }))}
                        >
                          <SelectTrigger className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-background border-border">
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="occupied">Occupied</SelectItem>
                            <SelectItem value="reserved">Reserved</SelectItem>
                            <SelectItem value="cleaning">Cleaning</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90">
                        {editingTable ? "Update Table" : "Add Table"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={isZoneDialogOpen} onOpenChange={setIsZoneDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="w-full sm:w-auto border-border text-foreground hover:bg-muted bg-transparent"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Add Zone</span>
                    <span className="sm:hidden">Zone</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px] bg-background border-border max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-foreground">
                      {editingZone ? "Edit Zone" : "Create New Zone"}
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                      {editingZone ? "Update zone information" : "Create a new table zone"}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleZoneSubmit}>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="zoneName" className="sm:text-right text-foreground">
                          Name
                        </Label>
                        <Input
                          id="zoneName"
                          value={zoneForm.name}
                          onChange={(e) => setZoneForm((prev) => ({ ...prev, name: e.target.value }))}
                          className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground"
                          placeholder="e.g., AC Section, Outdoor"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-4">
                        <Label htmlFor="zoneDescription" className="sm:text-right text-foreground">
                          Description
                        </Label>
                        <Input
                          id="zoneDescription"
                          value={zoneForm.description}
                          onChange={(e) => setZoneForm((prev) => ({ ...prev, description: e.target.value }))}
                          className="sm:col-span-3 border-border focus:border-primary bg-background text-foreground"
                          placeholder="Brief description"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90">
                        {editingZone ? "Update Zone" : "Create Zone"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Stats Cards - Responsive Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center">
                <Grid3X3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 text-primary" />
                Total Tables
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">{tableStats.total}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm border-l-4 border-l-success">
            <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-success flex items-center">
                <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                Available
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold text-success">{tableStats.available}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm border-l-4 border-l-destructive">
            <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-destructive flex items-center">
                <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                Occupied
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold text-destructive">{tableStats.occupied}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm border-l-4 border-l-warning">
            <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-warning flex items-center">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                Reserved
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold text-warning">{tableStats.reserved}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm border-l-4 border-l-accent">
            <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center">
                <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                Cleaning
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold text-success">{tableStats.cleaning}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Tables and Zones */}
      <Tabs defaultValue="tables" className="w-full space-y-4 sm:space-y-6">
  <div className="w-full flex items-center">

    <TabsList
      className="
        w-full
        grid grid-cols-2
        bg-muted
        border border-border
        rounded-xl
        overflow-hidden
        p-0
      "
    >
      <TabsTrigger
        value="tables"
        className="
          w-full
          flex items-center justify-center gap-2
          h-9
          text-xs sm:text-sm font-medium
          rounded-none
          border-r border-border
          data-[state=active]:bg-background
          data-[state=active]:text-foreground
          data-[state=active]:shadow-sm
          transition-all
        "
      >
        <Utensils className="h-4 w-4" />
        Tables
      </TabsTrigger>

      <TabsTrigger
        value="zones"
        className="
          w-full
          flex items-center justify-center gap-2
          h-9
          text-xs sm:text-sm font-medium
          rounded-none
          data-[state=active]:bg-background
          data-[state=active]:text-foreground
          data-[state=active]:shadow-sm
          transition-all
        "
      >
        <MapPin className="h-4 w-4" />
        Zones
      </TabsTrigger>

    </TabsList>

  </div>

  <TabsContent value="tables" className="space-y-6">

            {/* Tables by Zone */}
            <div className="space-y-6 md:space-y-8">
              {zones.map((zone) => {
                const tablesInZone = getTablesInZone(zone.id)

                if (tablesInZone.length === 0) return null

                return (
                  <Card key={zone.id} className="border-0 shadow-lg bg-card/80 backdrop-blur-sm">
                    <CardHeader className="bg-muted/50 border-b rounded-t-lg p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex items-center space-x-3">
                          <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                          <CardTitle className="text-lg sm:text-xl text-foreground">{zone.name}</CardTitle>
                        </div>
                        <Badge variant="outline" className="mt-2 sm:mt-0 sm:ml-auto bg-muted/50 border-primary/50 text-xs sm:text-sm">
                          {tablesInZone.length} tables
                        </Badge>
                      </div>
                      <CardDescription className="text-muted-foreground text-sm sm:text-base mt-2">{zone.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 md:p-8">
                      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 sm:gap-6">
                        {tablesInZone.map((t) => {
                          return (
                            <Card
                              key={t.id}
                              className={`cursor-pointer transition-all duration-300 hover:shadow-lg sm:hover:shadow-xl hover:scale-[1.02] sm:hover:scale-105 border-2 ${
                                t.status === "available"
                                  ? "border-success/50 hover:border-success bg-card hover:bg-muted/50"
                                  : t.status === "occupied"
                                    ? "border-destructive/50 hover:border-destructive bg-card hover:bg-muted/50"
                                    : t.status === "reserved"
                                      ? "border-warning/50 hover:border-warning bg-card hover:bg-muted/50"
                                      : "border-info/50 hover:border-info bg-card hover:bg-muted/50"
                              }`}
                            >
                              <CardContent className="p-4 sm:p-6 text-center">
                                <div className="flex flex-col items-center space-y-3 sm:space-y-4">
                                  <div
                                    className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-lg ${
                                      t.status === "available"
                                        ? "bg-gradient-to-br from-green-400 to-emerald-500 text-white"
                                        : t.status === "occupied"
                                          ? "bg-gradient-to-br from-red-400 to-rose-500 text-white"
                                          : t.status === "reserved"
                                            ? "bg-gradient-to-br from-yellow-400 to-amber-500 text-white"
                                            : "bg-gradient-to-br from-blue-400 to-cyan-500 text-white"
                                    }`}
                                  >
                                    <Utensils className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8" />
                                  </div>
                                  <div>
                                    <h3 className="font-bold text-base sm:text-lg md:text-xl text-foreground">{t.tableNumber}</h3>
                                    <p className="text-xs sm:text-sm text-muted-foreground flex items-center justify-center mt-1">
                                      <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                                      {t.currentGuests}/{t.capacity}
                                    </p>
                                  </div>
                                  <Badge className={`${getStatusColor(t.status)} border shadow-sm text-xs sm:text-sm`}>
                                    <div className="flex items-center space-x-1">
                                      {getStatusIcon(t.status)}
                                      <span className="capitalize font-medium">{t.status}</span>
                                    </div>
                                  </Badge>
                                  <div className="w-full space-y-2">
                                    <Select
                                      value={t.status}
                                      onValueChange={(value: TableStatus) => handleStatusChange(String(t.id), value)}
                                    >
                                      <SelectTrigger className="w-full text-xs sm:text-sm border-border focus:border-primary bg-background text-foreground">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent className="bg-background border-border">
                                        <SelectItem value="available">Available</SelectItem>
                                        <SelectItem value="occupied">Occupied</SelectItem>
                                        <SelectItem value="reserved">Reserved</SelectItem>
                                        <SelectItem value="cleaning">Cleaning</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <div className="flex space-x-2">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleEdit(t)}
                                        className="flex-1 text-xs sm:text-sm border-primary/30 hover:bg-primary/10 hover:border-primary h-8 sm:h-9"
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleDeleteTable(String(t.id))}
                                        className="flex-1 text-xs sm:text-sm text-red-600 border-red-300 hover:bg-red-100 hover:border-red-300 bg-transparent h-8 sm:h-9"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}

              {/* Tables without zone */}
              {tables.filter((t) => !t.tableZoneId).length > 0 && (
                <Card className="border-0 shadow-lg bg-card/80 backdrop-blur-sm">
                  <CardHeader className="bg-muted/50 border-b rounded-t-lg p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center space-x-3">
                        <Grid3X3 className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground" />
                        <CardTitle className="text-lg sm:text-xl text-foreground">Unassigned Tables</CardTitle>
                      </div>
                      <Badge variant="outline" className="mt-2 sm:mt-0 sm:ml-auto bg-muted/50 border-primary/50 text-xs sm:text-sm">
                        {tables.filter((t) => !t.tableZoneId).length} tables
                      </Badge>
                    </div>
                    <CardDescription className="text-muted-foreground text-sm sm:text-base mt-2">Tables not assigned to any zone</CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 md:p-8">
                    <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 sm:gap-6">
                      {tables
                        .filter((t) => !t.tableZoneId)
                        .map((t) => {
                          return (
                            <Card
                              key={t.id}
                              className={`cursor-pointer transition-all duration-300 hover:shadow-lg sm:hover:shadow-xl hover:scale-[1.02] sm:hover:scale-105 border-2 ${
                                t.status === "available"
                                  ? "border-success/50 hover:border-success bg-card hover:bg-muted/50"
                                  : t.status === "occupied"
                                    ? "border-destructive/50 hover:border-destructive bg-card hover:bg-muted/50"
                                    : t.status === "reserved"
                                      ? "border-warning/50 hover:border-warning bg-card hover:bg-muted/50"
                                      : "border-info/50 hover:border-info bg-card hover:bg-muted/50"
                              }`}
                            >
                              <CardContent className="p-4 sm:p-6 text-center">
                                <div className="flex flex-col items-center space-y-3 sm:space-y-4">
                                  <div
                                    className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-lg ${
                                      t.status === "available"
                                        ? "bg-gradient-to-br from-green-400 to-emerald-500 text-white"
                                        : t.status === "occupied"
                                          ? "bg-gradient-to-br from-red-400 to-rose-500 text-white"
                                          : t.status === "reserved"
                                            ? "bg-gradient-to-br from-yellow-400 to-amber-500 text-white"
                                            : "bg-gradient-to-br from-blue-400 to-cyan-500 text-white"
                                    }`}
                                  >
                                    <Utensils className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8" />
                                  </div>
                                  <div>
                                    <h3 className="font-bold text-base sm:text-lg md:text-xl text-foreground">{t.tableNumber}</h3>
                                    <p className="text-xs sm:text-sm text-muted-foreground flex items-center justify-center mt-1">
                                      <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                                      {t.currentGuests}/{t.capacity}
                                    </p>
                                  </div>
                                  <Badge className={`${getStatusColor(t.status)} border shadow-sm text-xs sm:text-sm`}>
                                    <div className="flex items-center space-x-1">
                                      {getStatusIcon(t.status)}
                                      <span className="capitalize font-medium">{t.status}</span>
                                    </div>
                                  </Badge>
                                  <div className="w-full space-y-2">
                                    <Select
                                      value={t.status}
                                      onValueChange={(value: TableStatus) => handleStatusChange(String(t.id), value)}
                                    >
                                      <SelectTrigger className="w-full text-xs sm:text-sm border-border focus:border-primary bg-background text-foreground">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent className="bg-background border-border">
                                        <SelectItem value="available">Available</SelectItem>
                                        <SelectItem value="occupied">Occupied</SelectItem>
                                        <SelectItem value="reserved">Reserved</SelectItem>
                                        <SelectItem value="cleaning">Cleaning</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <div className="flex space-x-2">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleEdit(t)}
                                        className="flex-1 text-xs sm:text-sm border-primary/30 hover:bg-primary/10 hover:border-primary h-8 sm:h-9"
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleDeleteTable(String(t.id))}
                                        className="flex-1 text-xs sm:text-sm text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 bg-transparent h-8 sm:h-9"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="zones" className="space-y-6">
            {/* Zones Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {zones.map((zone) => {
                const tablesInZone = getTablesInZone(zone.id)
                const availableTables = tablesInZone.filter((t) => t.status === "available").length
                const occupiedTables = tablesInZone.filter((t) => t.status === "occupied").length

                return (
                  <Card
                    key={zone.id}
                    className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-card/80 backdrop-blur-sm"
                  >
                    <CardHeader className="bg-muted/50 rounded-t-lg p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2 min-w-0 flex-1">
                          <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary flex-shrink-0" />
                          <CardTitle className="text-base sm:text-lg text-foreground truncate">{zone.name}</CardTitle>
                        </div>
                        <Badge className="flex-shrink-0 bg-muted/50 border-primary/50 text-black text-xs px-2 py-1 whitespace-nowrap">
                          {tablesInZone.length}
                        </Badge>
                      </div>
                      <CardDescription className="text-muted-foreground text-xs sm:text-sm mt-1 line-clamp-1">{zone.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="p-3 sm:p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3 sm:gap-4">
                        <div className="text-center p-3 sm:p-4 bg-muted/50 border border-success/30 rounded-lg">
                          <div className="text-xl sm:text-2xl font-bold text-success">{availableTables}</div>
                          <div className="text-xs sm:text-sm text-foreground font-medium">Available</div>
                        </div>
                        <div className="text-center p-3 sm:p-4 bg-muted/50 border border-destructive/30 rounded-lg">
                          <div className="text-xl sm:text-2xl font-bold text-destructive">{occupiedTables}</div>
                          <div className="text-xs sm:text-sm text-foreground font-medium">Occupied</div>
                        </div>
                      </div>
                     <div className="flex gap-2">
  <Button
    size="sm"
    variant="outline"
    onClick={() => handleEditZone(zone)}
    className="flex-[4] text-xs sm:text-sm border-primary/30 hover:bg-primary/10 hover:border-primary h-8 sm:h-9"
  >
    <Edit className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
    Edit
  </Button>

  <Button
    size="sm"
    variant="outline"
    onClick={() => handleDeleteZone(zone.id)}
    className="flex-[1] text-xs sm:text-sm text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 hover:border-red-300 h-8 sm:h-9"
  >
    <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
  </Button>
</div>

                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default TableManagement

const getStatusIcon = (status: TableStatus) => {
  switch (status) {
    case "available":
      return <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" />
    case "occupied":
      return <Users className="h-3 w-3 sm:h-4 sm:w-4" />
    case "reserved":
      return <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
    case "cleaning":
      return <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />
    default:
      return <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" />
  }
}

const getStatusColor = (status: TableStatus) => {
  switch (status) {
    case "available":
      return "bg-success/10 text-success-800 border-success/50"
    case "occupied":
      return "bg-destructive/10 text-destructive-800 border-destructive/50"
    case "reserved":
      return "bg-warning/10 text-warning-800 border-warning/50"
    case "cleaning":
      return "bg-info/10 text-info-800 border-info/50"
    default:
      return "bg-gray-100 text-gray-800 border-gray-200"
  }
}
