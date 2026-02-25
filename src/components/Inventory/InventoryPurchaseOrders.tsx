// src/components/inventory/PurchaseOrder.tsx
"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  Package,
  Download,
  ShoppingCart,
  Clock,
  AlertCircle,
  IndianRupee,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  PackageCheck,
  Calendar,
} from "lucide-react"
import {
  purchaseOrderService,
  type PurchaseOrder,
  type PurchaseOrderItem,
  type PurchaseOrderMetrics,
} from "../../services/purchaseOrderService"
import { useToast } from "@/hooks/use-toast"
import * as XLSX from "xlsx"
import { inventoryApi } from "../../api/api"

// Interfaces for API responses
interface Supplier {
  supplierId: number
  supplierCode: string
  name: string
  contactName: string
  pendingAmount: number
  phone: string
  email: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string
  termsInDays: number
  openingPendingAmount: number
  defaultPayment: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  companyId: number
}

interface Ingredient {
  ingredientId: number
  companyId: number
  name: string
  unit: string
  currentStock: number
  minimumStock: number
  maximumStock: number | null
  costPerUnit: number
  expiryDate: string | null
  supplierId: number | null
  isLowStockNotified: boolean
  createdAt: string
  updatedAt: string
  subcatId: number
}

// Custom Switch Component
const Switch = ({ checked, onCheckedChange, disabled }: { 
  checked: boolean 
  onCheckedChange: (checked: boolean) => void 
  disabled?: boolean 
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-state={checked ? "checked" : "unchecked"}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={`
        relative inline-flex h-6 w-11 items-center rounded-full transition-colors 
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        ${checked ? "bg-green-500" : "bg-gray-300"}
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
      `}
    >
      <span
        className={`
          inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform
          ${checked ? "translate-x-6" : "translate-x-0.5"}
        `}
      />
    </button>
  )
}

// Toggle Button Component with ON/OFF text
const ToggleButton = ({ isActive, onToggle, disabled }: { 
  isActive: boolean 
  onToggle: () => void 
  disabled?: boolean 
}) => {
  return (
    <div className="flex items-center gap-3">
      <Switch
        checked={isActive}
        onCheckedChange={onToggle}
        disabled={disabled}
      />
      <span className={`text-sm font-medium min-w-[35px] ${
        isActive ? "text-green-600" : "text-gray-500"
      }`}>
        {isActive ? "ON" : "OFF"}
      </span>
    </div>
  )
}

export const InventoryPurchaseOrders: React.FC = () => {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [filteredOrders, setFilteredOrders] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: "",
    end: "",
  })
  const { toast } = useToast()

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [displayedOrders, setDisplayedOrders] = useState<PurchaseOrder[]>([])

  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isReceiveDialogOpen, setIsReceiveDialogOpen] = useState(false)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState<PurchaseOrder | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null)

  // Metrics state
  const [metrics, setMetrics] = useState<PurchaseOrderMetrics>({
    totalOrders: 0,
    openOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalAmount: 0,
    avgOrderValue: 0,
    topSuppliers: [],
    pendingItems: 0,
    receivedItems: 0,
  })

  // Form state
  const [formData, setFormData] = useState({
    poid: 0,
    supplierId: 0,
    supplierName: "",
    orderDate: new Date().toISOString().split("T")[0],
    expectedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
    totalAmount: 0,
    status: "OPEN",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    companyId: 1,
    isActive: true,
    items: [] as PurchaseOrderItem[],
  })

  // Item form state
  const [itemForm, setItemForm] = useState({
    poiid: 0,
    ingredientId: 0,
    ingredientName: "",
    quantityOrdered: 0,
    quantityReceived: 0,
    unitPrice: 0,
    batchNumber: `BATCH-${Date.now().toString().slice(-6)}`,
    expiryDate: "",
    receivedAt: null as string | null,
    status: "OPEN",
    notes: "",
    companyId: 1,
    isActive: true,
  })

  // Receive items form state
  const [receiveForm, setReceiveForm] = useState<Record<number, number>>({})

  // Form errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({})

  // API Data states
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(false)
  const [loadingIngredients, setLoadingIngredients] = useState(false)

  // Search states for dropdowns
  const [supplierSearch, setSupplierSearch] = useState("")
  const [ingredientSearch, setIngredientSearch] = useState("")

  // Fetch suppliers from API
  const fetchSuppliers = async () => {
    try {
      setLoadingSuppliers(true)
      const response = await inventoryApi.get("Supplier/GetAllSupplier")
      const data = response.data

      if (data && data.$values) {
        setSuppliers(data.$values)
      } else if (Array.isArray(data)) {
        setSuppliers(data)
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error)
      toast({
        title: "Error",
        description: "Failed to load suppliers",
        variant: "destructive",
      })
    } finally {
      setLoadingSuppliers(false)
    }
  }

  // Fetch ingredients from API
  const fetchIngredients = async () => {
    try {
      setLoadingIngredients(true)
      const response = await inventoryApi.get("Ingredient")
      const data = response.data

      if (data && data.$values) {
        setIngredients(data.$values)
      } else if (Array.isArray(data)) {
        setIngredients(data)
      }
    } catch (error) {
      console.error("Error fetching ingredients:", error)
      toast({
        title: "Error",
        description: "Failed to load ingredients",
        variant: "destructive",
      })
    } finally {
      setLoadingIngredients(false)
    }
  }

  // Filtered suppliers and ingredients based on search
  const filteredSuppliers = suppliers.filter(
    (supplier) =>
      supplier.contactName.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      supplier.name.toLowerCase().includes(supplierSearch.toLowerCase()),
  )

  const filteredIngredients = ingredients.filter((ingredient) =>
    ingredient.name.toLowerCase().includes(ingredientSearch.toLowerCase()),
  )

  const fetchPurchaseOrders = async () => {
    try {
      setLoading(true)
      const params: any = {}

      if (searchTerm) params.search = searchTerm
      if (statusFilter !== "all") params.status = statusFilter
      if (dateRange.start) params.startDate = dateRange.start
      if (dateRange.end) params.endDate = dateRange.end
      params.companyId = 1

      const data = await purchaseOrderService.getPurchaseOrders(params)
      setPurchaseOrders(data)
      applyFilters(data, searchTerm, statusFilter, dateRange)

      // Fetch metrics
      const orderMetrics = await purchaseOrderService.getPurchaseOrderMetrics(params)
      setMetrics(orderMetrics)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to load purchase orders",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = (
    data: PurchaseOrder[],
    search: string,
    status: string,
    dateRange: { start: string; end: string },
  ) => {
    let filtered = data

    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (order) =>
          order.supplierName.toLowerCase().includes(searchLower) ||
          order.poid.toString().includes(search) ||
          order.status.toLowerCase().includes(searchLower),
      )
    }

    // Apply status filter
    if (status !== "all") {
      filtered = filtered.filter((order) => order.status === status)
    }

    // Apply date range filter
    if (dateRange.start) {
      const startDate = new Date(dateRange.start)
      filtered = filtered.filter((order) => new Date(order.orderDate) >= startDate)
    }

    if (dateRange.end) {
      const endDate = new Date(dateRange.end)
      filtered = filtered.filter((order) => new Date(order.orderDate) <= endDate)
    }

    setFilteredOrders(filtered)

    // Calculate total pages
    const totalPages = Math.ceil(filtered.length / itemsPerPage)
    setTotalPages(totalPages || 1)

    // Reset to page 1 if current page exceeds total pages
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1)
    }

    // Update displayed orders
    updateDisplayedOrders(filtered, currentPage)
  }

  const updateDisplayedOrders = (data: PurchaseOrder[], page: number) => {
    const startIndex = (page - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    const paginatedData = data.slice(startIndex, endIndex)
    setDisplayedOrders(paginatedData)
  }

  useEffect(() => {
    fetchPurchaseOrders()
    fetchSuppliers()
    fetchIngredients()
  }, [])

  // Update displayed orders when filtered orders or current page changes
  useEffect(() => {
    updateDisplayedOrders(filteredOrders, currentPage)
  }, [filteredOrders, currentPage, itemsPerPage])

  const handleSearch = () => {
    applyFilters(purchaseOrders, searchTerm, statusFilter, dateRange)
    setCurrentPage(1)
  }

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value)
    applyFilters(purchaseOrders, searchTerm, value, dateRange)
    setCurrentPage(1)
  }

  const handleDateChange = (type: "start" | "end", value: string) => {
    const newDateRange = { ...dateRange, [type]: value }
    setDateRange(newDateRange)
    applyFilters(purchaseOrders, searchTerm, statusFilter, newDateRange)
    setCurrentPage(1)
  }

  const handleItemsPerPageChange = (value: string) => {
    const newItemsPerPage = Number.parseInt(value)
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1)

    const totalPages = Math.ceil(filteredOrders.length / newItemsPerPage)
    setTotalPages(totalPages || 1)
  }

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const getPageNumbers = () => {
    const pages = []
    const maxVisiblePages = 5

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages)
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages)
      }
    }

    return pages
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === "totalAmount" || name === "supplierId" ? Number.parseFloat(value) || 0 : value,
    }))

    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }))
    }
  }

  const handleItemInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setItemForm((prev) => ({
      ...prev,
      [name]:
        name === "quantityOrdered" || name === "quantityReceived" || name === "unitPrice" || name === "ingredientId"
          ? Number.parseFloat(value) || 0
          : value,
    }))

    if (itemErrors[name]) {
      setItemErrors((prev) => ({ ...prev, [name]: "" }))
    }
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const validateForm = (): boolean => {
    const validation = purchaseOrderService.validatePurchaseOrderData(formData)
    setFormErrors(validation.errors)
    return validation.isValid
  }

  const validateItemForm = (): boolean => {
    const validation = purchaseOrderService.validatePurchaseOrderItemData(itemForm)
    setItemErrors(validation.errors)
    return validation.isValid
  }

  const handleEdit = (order: PurchaseOrder) => {
    setEditingOrder(order)
    setFormData({
      poid: order.poid,
      supplierId: order.supplierId,
      supplierName: order.supplierName,
      orderDate: order.orderDate,
      expectedDate: order.expectedDate,
      totalAmount: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt,
      updatedAt: new Date().toISOString(),
      companyId: order.companyId,
      isActive: order.isActive,
      items: order.items.$values.map((item) => ({
        ...item,
        expiryDate: item.expiryDate || "",
      })),
    })
    setIsDialogOpen(true)
  }

  const handleView = (order: PurchaseOrder) => {
    setSelectedOrder(order)
    setIsViewDialogOpen(true)
  }

  const handleAddNew = () => {
    setEditingOrder(null)
    setFormData({
      poid: 0,
      supplierId: 0,
      supplierName: "",
      orderDate: new Date().toISOString().split("T")[0],
      expectedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      totalAmount: 0,
      status: "OPEN",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      companyId: 1,
      isActive: true,
      items: [],
    })
    setItemForm({
      poiid: 0,
      ingredientId: 0,
      ingredientName: "",
      quantityOrdered: 0,
      quantityReceived: 0,
      unitPrice: 0,
      batchNumber: `BATCH-${Date.now().toString().slice(-6)}`,
      expiryDate: "",
      receivedAt: null,
      status: "OPEN",
      notes: "",
      companyId: 1,
      isActive: true,
    })
    setFormErrors({})
    setItemErrors({})
    setSupplierSearch("")
    setIngredientSearch("")
    setIsDialogOpen(true)
  }

  // Handle supplier selection
  const handleSupplierSelect = (supplierName: string) => {
    const selectedSupplier = suppliers.find((s) => s.contactName === supplierName || s.name === supplierName)

    if (!selectedSupplier) return

    setFormData((prev) => ({
      ...prev,
      supplierName: selectedSupplier.contactName || selectedSupplier.name,
      supplierId: selectedSupplier.supplierId,
    }))
    setSupplierSearch("")

    // Clear supplier error if any
    if (formErrors.supplierId || formErrors.supplierName) {
      setFormErrors((prev) => ({
        ...prev,
        supplierId: "",
        supplierName: "",
      }))
    }
  }

  // Handle ingredient selection
  const handleIngredientSelect = (ingredientName: string) => {
    const selectedIngredient = ingredients.find((i) => i.name === ingredientName)

    if (!selectedIngredient) return

    // If ingredient has expiry date, use it, otherwise leave empty
    const expiryDate = selectedIngredient.expiryDate
      ? new Date(selectedIngredient.expiryDate).toISOString().split("T")[0]
      : ""

    setItemForm((prev) => ({
      ...prev,
      ingredientName: selectedIngredient.name,
      ingredientId: selectedIngredient.ingredientId,
      unitPrice: selectedIngredient.costPerUnit || 0,
      expiryDate: expiryDate,
    }))
    setIngredientSearch("")

    // Clear ingredient errors if any
    if (itemErrors.ingredientId || itemErrors.ingredientName) {
      setItemErrors((prev) => ({
        ...prev,
        ingredientId: "",
        ingredientName: "",
      }))
    }
  }

  const addItemToForm = () => {
    // Clear previous errors
    setItemErrors({})

    // Validate item form
    const validation = purchaseOrderService.validatePurchaseOrderItemData(itemForm)

    if (!validation.isValid) {
      setItemErrors(validation.errors)
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the item form",
        variant: "destructive",
      })
      return
    }

    // Check if ingredient is already added
    const existingItem = formData.items.find((item) => item.ingredientId === itemForm.ingredientId)

    if (existingItem) {
      toast({
        title: "Duplicate Item",
        description: "This ingredient is already added to the order",
        variant: "destructive",
      })
      return
    }

    const newItem: PurchaseOrderItem = {
      ...itemForm,
      poiid: Date.now(), // Temporary ID for UI
      poid: 0,
      status: "OPEN",
      quantityReceived: 0,
      receivedAt: null,
      isActive: true,
      expiryDate: itemForm.expiryDate || null,
    }

    const updatedItems = [...formData.items, newItem]
    const newTotal = purchaseOrderService.calculateOrderTotal(updatedItems)

    setFormData((prev) => ({
      ...prev,
      items: updatedItems,
      totalAmount: newTotal,
    }))

    // Reset item form
    setItemForm({
      poiid: 0,
      ingredientId: 0,
      ingredientName: "",
      quantityOrdered: 0,
      quantityReceived: 0,
      unitPrice: 0,
      batchNumber: `BATCH-${Date.now().toString().slice(-6)}`,
      expiryDate: "",
      receivedAt: null,
      status: "OPEN",
      notes: "",
      companyId: 1,
      isActive: true,
    })

    setIngredientSearch("")

    toast({
      title: "Item Added",
      description: "Item added to purchase order",
    })
  }

  const removeItemFromForm = (poiid: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.poiid !== poiid),
      totalAmount: purchaseOrderService.calculateOrderTotal(prev.items.filter((item) => item.poiid !== poiid)),
    }))
  }

  const handleSubmit = async () => {
    // Clear previous errors
    setFormErrors({})

    // Validate form
    const validation = purchaseOrderService.validatePurchaseOrderData(formData)

    if (!validation.isValid) {
      setFormErrors(validation.errors)
      toast({
        title: "Validation Error",
        description: "Please check all required fields",
        variant: "destructive",
      })
      return
    }

    if (formData.items.length === 0) {
      toast({
        title: "Validation Error",
        description: "At least one item is required",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      // Prepare data for API
      if (editingOrder) {
        const updateData = {
          poid: editingOrder.poid,
          supplierId: formData.supplierId,
          supplierName: formData.supplierName,
          status: formData.status,
          orderDate: formData.orderDate,
          expectedDate: formData.expectedDate,
          totalAmount: formData.totalAmount,
          companyId: formData.companyId,
          items: formData.items.map((item) => ({
            poiid: item.poiid || 0,
            poid: editingOrder.poid,
            ingredientId: item.ingredientId,
            ingredientName: item.ingredientName,
            quantityOrdered: item.quantityOrdered,
            quantityReceived: item.quantityReceived || 0,
            unitPrice: item.unitPrice,
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate || null,
            receivedAt: item.receivedAt || null,
            status: formData.status,
            notes: item.notes || "",
            companyId: formData.companyId,
            isActive: true,
          })),
        }
        await purchaseOrderService.updatePurchaseOrder(editingOrder.poid, updateData)
        toast({
          title: "Success",
          description: "Purchase order updated successfully",
        })
      } else {
        const createData = {
          supplierId: formData.supplierId,
          supplierName: formData.supplierName,
          status: formData.status,
          orderDate: formData.orderDate,
          expectedDate: formData.expectedDate,
          totalAmount: formData.totalAmount,
          companyId: formData.companyId,
          items: formData.items.map((item) => ({
            poiid: item.poiid || 0,
            poid: 0,
            ingredientId: item.ingredientId,
            ingredientName: item.ingredientName,
            quantityOrdered: item.quantityOrdered,
            quantityReceived: item.quantityReceived || 0,
            unitPrice: item.unitPrice,
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate || null,
            receivedAt: item.receivedAt || null,
            status: formData.status,
            notes: item.notes || "",
            companyId: formData.companyId,
            isActive: true,
          })),
        }
        await purchaseOrderService.createPurchaseOrder(createData)
        toast({
          title: "Success",
          description: "Purchase order created successfully",
        })
      }

      setIsDialogOpen(false)
      await fetchPurchaseOrders()
    } catch (error: any) {
      console.error("Error submitting order:", error)
      toast({
        title: "Error",
        description:
          error.message ||
          error.response?.data?.message ||
          error.userMessage ||
          `Failed to ${editingOrder ? "update" : "create"} purchase order`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitReceive = async () => {
    if (!selectedOrder) return

    try {
      setLoading(true)
      const itemsToReceive = Object.entries(receiveForm).map(([poiid, quantityReceived]) => ({
        poiid: Number.parseInt(poiid),
        quantityReceived: quantityReceived,
        receivedAt: new Date().toISOString(),
      }))

      await purchaseOrderService.receiveItems(selectedOrder.poid, itemsToReceive)

      toast({
        title: "Success",
        description: "Items received successfully",
      })

      setIsReceiveDialogOpen(false)
      await fetchPurchaseOrders()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to receive items",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (poid: number) => {
    if (!confirm("Are you sure you want to delete this purchase order? This action cannot be undone.")) {
      return
    }

    try {
      setLoading(true)
      await purchaseOrderService.deletePurchaseOrder(poid)
      toast({
        title: "Success",
        description: "Purchase order deleted successfully",
      })
      await fetchPurchaseOrders()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to delete purchase order",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleStatus = async (poid: number) => {
    try {
      setLoading(true)
      await purchaseOrderService.togglePurchaseOrderStatus(poid)
      toast({
        title: "Success",
        description: "Purchase order status updated",
      })
      await fetchPurchaseOrders()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to update purchase order status",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    const exportData = filteredOrders.map((order) => ({
      "Order ID": order.poid,
      Supplier: order.supplierName,
      "Order Date": purchaseOrderService.formatDate(order.orderDate),
      "Total Amount": purchaseOrderService.formatCurrency(order.totalAmount),
      "Items Count": order.items.$values.length,
      "Created Date": purchaseOrderService.formatDate(order.createdAt),
      "Active Status": order.isActive ? "ON" : "OFF",
    }))

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportData)
    XLSX.utils.book_append_sheet(wb, ws, "Purchase Orders")

    XLSX.writeFile(wb, `Purchase_Orders_${new Date().toISOString().split("T")[0]}.xlsx`)

    toast({
      title: "Export Started",
      description: "Purchase orders exported successfully",
    })
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setDateRange({ start: "", end: "" })
    applyFilters(purchaseOrders, "", "all", { start: "", end: "" })
    setCurrentPage(1)
  }

  // Format date for display
  const formatDisplayDate = (dateString: string | null) => {
    return purchaseOrderService.formatDate(dateString)
  }

  return (
    <div className="w-full overflow-x-hidden flex flex-col">
      <div className="space-y-6 flex-1 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Purchase Orders</h2>
            <p className="text-gray-600">Manage and track purchase orders from suppliers</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={fetchPurchaseOrders} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={loading}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:opacity-90" onClick={handleAddNew}>
              <Plus className="h-4 w-4 mr-2" />
              New Order
            </Button>
          </div>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Orders</p>
                  <h3 className="text-2xl font-bold">{metrics.totalOrders}</h3>
                </div>
                <ShoppingCart className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Open Orders</p>
                  <h3 className="text-2xl font-bold text-blue-600">{metrics.openOrders}</h3>
                </div>
                <Clock className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <h3 className="text-2xl font-bold">{purchaseOrderService.formatCurrency(metrics.totalAmount)}</h3>
                </div>
                <IndianRupee className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Pending Items</p>
                  <h3 className="text-2xl font-bold text-yellow-600">{metrics.pendingItems}</h3>
                </div>
                <Package className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by order ID or supplier..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10"
                />
              </div>
              <div>
                <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="PROCESSING">Processing</SelectItem>
                    <SelectItem value="PARTIAL">Partial</SelectItem>
                    <SelectItem value="RECEIVED">Received</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => handleDateChange("start", e.target.value)}
                  placeholder="Start Date"
                />
              </div>
              <div>
                <Input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => handleDateChange("end", e.target.value)}
                  placeholder="End Date"
                />
              </div>
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2">
                <Button onClick={handleSearch} disabled={loading}>
                  Apply Filters
                </Button>
                <Button variant="ghost" onClick={clearFilters} disabled={loading}>
                  Clear
                </Button>
              </div>
              <Badge variant="outline">
                {filteredOrders.length} order
                {filteredOrders.length !== 1 ? "s" : ""}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Purchase Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span>Purchase Orders ({filteredOrders.length})</span>
                <Badge variant={loading ? "secondary" : "outline"}>
                  {loading ? "Loading..." : `Showing ${displayedOrders.length} of ${filteredOrders.length}`}
                </Badge>
              </div>
              <div className="flex items-center gap-2 p-3">
                <span className="text-sm text-gray-500">Rows per page:</span>
                <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                  <SelectTrigger className="w-[80px]">
                    <SelectValue placeholder="10" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Order Date</TableHead>
                    <TableHead>Expected Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Active Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading && !displayedOrders.length ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
                          <p className="text-gray-500">Loading purchase orders...</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : displayedOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <ShoppingCart className="h-12 w-12 text-gray-300" />
                          <p>No purchase orders found</p>
                          <Button variant="outline" onClick={handleAddNew} size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            Create First Order
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    displayedOrders.map((order) => (
                      <TableRow key={order.poid} className="hover:bg-gray-50">
                        <TableCell>
                          <div className="font-bold">PO-{order.poid}</div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{order.supplierName}</div>
                        </TableCell>
                        <TableCell>{purchaseOrderService.formatDate(order.orderDate)}</TableCell>
                        <TableCell>{purchaseOrderService.formatDate(order.expectedDate)}</TableCell>
                        <TableCell>
                          <div className="font-bold">{purchaseOrderService.formatCurrency(order.totalAmount)}</div>
                        </TableCell>
                        <TableCell>
                          <Badge className={purchaseOrderService.getStatusColor(order.status)}>{order.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <ToggleButton
                            isActive={order.isActive}
                            onToggle={() => handleToggleStatus(order.poid)}
                            disabled={loading}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => handleView(order)} title="View Details">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(order)}
                              disabled={loading}
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:text-red-700"
                              onClick={() => handleDelete(order.poid)}
                              disabled={loading}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {filteredOrders.length > 0 && (
              <div className="flex items-center justify-center px-2 py-4">
                <div className="flex items-center gap-2">
                  {/* First Page Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(1)}
                    disabled={currentPage === 1 || loading}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>

                  {/* Previous Page Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  {/* Page Numbers */}
                  <div className="flex items-center gap-1">
                    {getPageNumbers().map((page, index) =>
                      page === "..." ? (
                        <span key={`ellipsis-${index}`} className="px-2">
                          ...
                        </span>
                      ) : (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(page as number)}
                          disabled={loading}
                          className="h-8 w-8 p-0"
                        >
                          {page}
                        </Button>
                      ),
                    )}
                  </div>

                  {/* Next Page Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages || loading}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>

                  {/* Last Page Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(totalPages)}
                    disabled={currentPage === totalPages || loading}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Purchase Order Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingOrder ? "Edit Purchase Order" : "Create New Purchase Order"}</DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* Order Details */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Order Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Supplier Dropdown */}
                  <div className="space-y-2">
                    <Label htmlFor="supplierName">Supplier *</Label>
                    <div className="relative">
                      <Input
                        id="supplierName"
                        name="supplierName"
                        value={formData.supplierName}
                        onChange={(e) => {
                          setFormData((prev) => ({
                            ...prev,
                            supplierName: e.target.value,
                          }))
                          setSupplierSearch(e.target.value)
                        }}
                        placeholder="Type to search suppliers..."
                        className={formErrors.supplierName ? "border-red-500" : ""}
                        required
                      />
                      {loadingSuppliers && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                          <div className="px-4 py-2 text-gray-500">Loading suppliers...</div>
                        </div>
                      )}
                      {!loadingSuppliers && supplierSearch && formData.supplierName && filteredSuppliers.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                          {filteredSuppliers.map((supplier) => (
                            <div
                              key={supplier.supplierId}
                              className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                              onClick={() => handleSupplierSelect(supplier.contactName || supplier.name)}
                            >
                              <div className="font-medium">{supplier.contactName || supplier.name}</div>
                              <div className="text-sm text-gray-500">Phone: {supplier.phone}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {formErrors.supplierName && <p className="text-sm text-red-500">{formErrors.supplierName}</p>}
                    {formErrors.supplierId && formData.supplierId === 0 && (
                      <p className="text-sm text-red-500">Please select a supplier from the list</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="orderDate">Order Date *</Label>
                    <Input
                      id="orderDate"
                      name="orderDate"
                      type="date"
                      value={formData.orderDate}
                      onChange={handleInputChange}
                      className={formErrors.orderDate ? "border-red-500" : ""}
                      required
                    />
                    {formErrors.orderDate && <p className="text-sm text-red-500">{formErrors.orderDate}</p>}
                  </div>

                  {/* Expected Date Field */}
                  <div className="space-y-2">
                    <Label htmlFor="expectedDate">Expected Date *</Label>
                    <Input
                      id="expectedDate"
                      name="expectedDate"
                      type="date"
                      value={formData.expectedDate}
                      onChange={handleInputChange}
                      className={formErrors.expectedDate ? "border-red-500" : ""}
                      required
                      min={formData.orderDate}
                    />
                    {formErrors.expectedDate && <p className="text-sm text-red-500">{formErrors.expectedDate}</p>}
                  </div>

                  {/* Status Field */}
                  <div className="space-y-2">
                    <Label htmlFor="status">Status *</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
                    >
                      <SelectTrigger className={formErrors.status ? "border-red-500" : ""}>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OPEN">Open</SelectItem>
                        <SelectItem value="PROCESSING">Processing</SelectItem>
                        <SelectItem value="PARTIAL">Partial</SelectItem>
                        <SelectItem value="RECEIVED">Received</SelectItem>
                        <SelectItem value="CANCELLED">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                    {formErrors.status && <p className="text-sm text-red-500">{formErrors.status}</p>}
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Order Items</h3>
                  <div className="text-lg font-bold">
                    Total: {purchaseOrderService.formatCurrency(formData.totalAmount)}
                  </div>
                </div>

                {/* Add Item Form */}
                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                  <h4 className="font-medium mb-3">Add New Item</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Ingredient Dropdown */}
                    <div className="space-y-2">
                      <Label htmlFor="ingredientName">Ingredient *</Label>
                      <div className="relative">
                        <Input
                          id="ingredientName"
                          name="ingredientName"
                          value={itemForm.ingredientName}
                          onChange={(e) => {
                            setItemForm((prev) => ({
                              ...prev,
                              ingredientName: e.target.value,
                            }))
                            setIngredientSearch(e.target.value)
                          }}
                          placeholder="Type to search ingredients..."
                          className={itemErrors.ingredientName ? "border-red-500" : ""}
                        />
                        {loadingIngredients && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                            <div className="px-4 py-2 text-gray-500">Loading ingredients...</div>
                          </div>
                        )}
                        {!loadingIngredients &&
                          ingredientSearch &&
                          itemForm.ingredientName &&
                          filteredIngredients.length > 0 && (
                            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                              {filteredIngredients.map((ingredient) => (
                                <div
                                  key={ingredient.ingredientId}
                                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                                  onClick={() => handleIngredientSelect(ingredient.name)}
                                >
                                  <div className="font-medium">{ingredient.name}</div>
                                  <div className="text-sm text-gray-500">
                                    Stock: {ingredient.currentStock} {ingredient.unit} | Price: ₹{ingredient.costPerUnit}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                      {itemErrors.ingredientName && <p className="text-sm text-red-500">{itemErrors.ingredientName}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="itemQuantityOrdered">Quantity *</Label>
                      <Input
                        id="itemQuantityOrdered"
                        name="quantityOrdered"
                        type="number"
                        min="1"
                        step="1"
                        value={itemForm.quantityOrdered || ""}
                        onChange={handleItemInputChange}
                        className={itemErrors.quantityOrdered ? "border-red-500" : ""}
                      />
                      {itemErrors.quantityOrdered && <p className="text-sm text-red-500">{itemErrors.quantityOrdered}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="itemUnitPrice">Unit Price (₹) *</Label>
                      <Input
                        id="itemUnitPrice"
                        name="unitPrice"
                        type="number"
                        min="0"
                        step="0.01"
                        value={itemForm.unitPrice || ""}
                        onChange={handleItemInputChange}
                        className={itemErrors.unitPrice ? "border-red-500" : ""}
                      />
                      {itemErrors.unitPrice && <p className="text-sm text-red-500">{itemErrors.unitPrice}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="itemBatchNumber">Batch Number *</Label>
                      <Input
                        id="itemBatchNumber"
                        name="batchNumber"
                        value={itemForm.batchNumber}
                        onChange={handleItemInputChange}
                        className={itemErrors.batchNumber ? "border-red-500" : ""}
                      />
                      {itemErrors.batchNumber && <p className="text-sm text-red-500">{itemErrors.batchNumber}</p>}
                    </div>

                    {/* Expiry Date Field - Optional */}
                    <div className="space-y-2">
                      <Label htmlFor="itemExpiryDate">Expiry Date (Optional)</Label>
                      <Input
                        id="itemExpiryDate"
                        name="expiryDate"
                        type="date"
                        value={itemForm.expiryDate}
                        onChange={handleItemInputChange}
                        min={formData.orderDate}
                      />
                      <p className="text-xs text-gray-500">Leave empty if no expiry date</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="itemNotes">Notes (Optional)</Label>
                      <Input id="itemNotes" name="notes" value={itemForm.notes} onChange={handleItemInputChange} />
                    </div>
                  </div>
                  <Button type="button" onClick={addItemToForm} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>

                {/* Items List */}
                {formData.items.length > 0 ? (
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Ingredient</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Unit Price</TableHead>
                          <TableHead>Batch Number</TableHead>
                          <TableHead>Expiry Date</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead className="w-[80px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {formData.items.map((item) => (
                          <TableRow key={item.poiid}>
                            <TableCell className="font-medium">
                              <div>
                                <div>{item.ingredientName}</div>
                              </div>
                            </TableCell>
                            <TableCell>{item.quantityOrdered}</TableCell>
                            <TableCell>{purchaseOrderService.formatCurrency(item.unitPrice)}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{item.batchNumber}</Badge>
                            </TableCell>
                            <TableCell>
                              {item.expiryDate ? (
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3 text-gray-400" />
                                  {formatDisplayDate(item.expiryDate)}
                                </div>
                              ) : (
                                <span className="text-gray-400">No expiry</span>
                              )}
                            </TableCell>
                            <TableCell className="font-bold">
                              {purchaseOrderService.formatCurrency(item.quantityOrdered * item.unitPrice)}
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => removeItemFromForm(item.poiid)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="p-3 bg-gray-50 border-t text-right">
                      <span className="font-bold">
                        Order Total: {purchaseOrderService.formatCurrency(formData.totalAmount)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 border rounded-lg">
                    <Package className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>No items added to the order</p>
                    <p className="text-sm">Add items using the form above</p>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-3">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={loading || formData.items.length === 0}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:opacity-90"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : editingOrder ? (
                  "Update Order"
                ) : (
                  "Create Order"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Order Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Order Details - PO-{selectedOrder?.poid}
                </div>
              </DialogTitle>
            </DialogHeader>

            {selectedOrder && (
              <div className="space-y-6">
                {/* Order Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm text-gray-500">Supplier</p>
                          <p className="font-bold text-lg">{selectedOrder.supplierName}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">Order Date</p>
                            <p className="font-medium">{purchaseOrderService.formatDate(selectedOrder.orderDate)}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Expected Date</p>
                            <p className="font-medium">{purchaseOrderService.formatDate(selectedOrder.expectedDate)}</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">Order ID</p>
                            <p className="font-bold">PO-{selectedOrder.poid}</p>
                          </div>
                          <Badge className={purchaseOrderService.getStatusColor(selectedOrder.status)}>
                            {selectedOrder.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">Status</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`inline-block w-2 h-2 rounded-full ${selectedOrder.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                              <span className="font-medium">{selectedOrder.isActive ? 'Active' : 'Inactive'}</span>
                            </div>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Total Amount</p>
                            <p className="text-2xl font-bold">
                              {purchaseOrderService.formatCurrency(selectedOrder.totalAmount)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Order Items */}
                <div>
                  <h3 className="font-semibold mb-3">Order Items</h3>
                  {selectedOrder.items.$values.length > 0 ? (
                    <div className="border rounded-lg overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="min-w-max">Ingredient</TableHead>
                            <TableHead className="min-w-max">Quantity</TableHead>
                            <TableHead className="min-w-max">Received</TableHead>
                            <TableHead className="min-w-max">Unit Price</TableHead>
                            <TableHead className="min-w-max">Expiry Date</TableHead>
                            <TableHead className="min-w-max">Batch No.</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedOrder.items.$values.map((item) => (
                            <TableRow key={item.poiid}>
                              <TableCell className="font-medium">
                                <div>
                                  <div>{item.ingredientName}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2 whitespace-nowrap">
                                  <span>{item.quantityOrdered}</span>
                                  {item.quantityReceived > 0 && (
                                    <span className="text-sm text-gray-500">({item.quantityReceived} received)</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>{item.quantityReceived}</TableCell>
                              <TableCell>{purchaseOrderService.formatCurrency(item.unitPrice)}</TableCell>
                              <TableCell className="min-w-max">
                                {item.expiryDate ? (
                                  <div className="flex items-center gap-1 whitespace-nowrap">
                                    <Calendar className="h-3 w-3 text-gray-400" />
                                    {formatDisplayDate(item.expiryDate)}
                                  </div>
                                ) : (
                                  <span className="text-gray-400">No expiry</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="whitespace-nowrap">{item.batchNumber || "N/A"}</Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <div className="p-3 bg-gray-50 border-t text-right">
                        <span className="font-bold">
                          Total: {purchaseOrderService.formatCurrency(selectedOrder.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500 border rounded-lg">
                      <Package className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                      <p>No items in this order</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button onClick={() => setIsViewDialogOpen(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Receive Items Dialog */}
        <Dialog open={isReceiveDialogOpen} onOpenChange={setIsReceiveDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                <div className="flex items-center gap-2">
                  <PackageCheck className="h-5 w-5" />
                  Receive Items - PO-{selectedOrder?.poid}
                </div>
              </DialogTitle>
              <DialogDescription>Update received quantities for order items</DialogDescription>
            </DialogHeader>

            {selectedOrder && (
              <div className="space-y-4">
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ingredient</TableHead>
                        <TableHead>Ordered</TableHead>
                        <TableHead>Already Received</TableHead>
                        <TableHead>Receive Now</TableHead>
                        <TableHead>Total Received</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedOrder.items.$values.map((item) => (
                        <TableRow key={item.poiid}>
                          <TableCell className="font-medium">
                            <div>
                              <div>{item.ingredientName}</div>
                            </div>
                          </TableCell>
                          <TableCell>{item.quantityOrdered}</TableCell>
                          <TableCell>{item.quantityReceived}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              max={item.quantityOrdered - item.quantityReceived}
                              value={receiveForm[item.poiid] || 0}
                              onChange={(e) =>
                                setReceiveForm((prev) => ({
                                  ...prev,
                                  [item.poiid]: Number.parseInt(e.target.value) || 0,
                                }))
                              }
                              className="w-32"
                            />
                          </TableCell>
                          <TableCell className="font-bold">
                            {item.quantityReceived + (receiveForm[item.poiid] || 0)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-800">Note</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        Enter the quantity received for each item. The system will automatically update the order status
                        based on received quantities.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsReceiveDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmitReceive}
                disabled={loading}
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:opacity-90"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Confirm Receipt"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}