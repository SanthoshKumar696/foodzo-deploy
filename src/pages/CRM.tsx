"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog"
import {
  Plus,
  Users,
  Star,
  Gift,
  MessageSquare,
  Search,
  RefreshCw,
  Calendar,
  BarChart2,
  Bell,
  CalendarCheck,
  MoreVertical,
  Mail,
  Phone,
  Download,
  Trash2,
  Edit,
  Send,
  ThumbsUp,
  ThumbsDown,
  TrendingUp,
  PieChart,
  Target,
  UserPlus,
  AlertTriangle,
} from "lucide-react"
import { useToast } from "../hooks/use-toast"
import { useLanguage } from "../contexts/LanguageContext"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select"
import { Table as UITable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu"
import { Badge } from "../components/ui/badge"
import { cn } from "../lib/utils"
import {
  CustomerService,
  type Customer,
  type Reservation,
  type Feedback as CustomerFeedback,
  type CreateReservationDto,
  type CreateCustomerDto,
  type UpdateCustomerDto,
} from "../services/customerService"
import { useTableService } from "../services/TableService"
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "../components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, ResponsiveContainer, Line, LineChart, YAxis } from "recharts"

// Define Table interface that matches what TableService returns
interface RestaurantTable {
  id: number
  tableNumber: string
  status: "available" | "occupied" | "reserved" | "cleaning" | "maintenance" | "partially occupied"
  capacity: number
  location?: string
  number?: string
}

interface LoyaltyTransaction {
  loyaltyTransactionId: number
  customerId: number
  companyId: number
  orderId: number
  points: number
  transactionType: "Earned" | "Redeemed"
  createdAt: string | Date
  customerName?: string // Added for display purposes
}

interface LoyaltyEarningRule {
  loyaltyEarningRuleId: number
  companyId: number
  customerSegment: string
  pointsMultiplier: number // Changed from pointsPerDollar
  amountPerPoint: number // Changed from minimumOrderAmount
  createdAt?: string | Date
  updatedAt?: string | Date
}

interface LoyaltyProgram {
  id: string
  name: string
  description: string
  minPoints: number
  benefit: string
  isActive: boolean
}

interface Campaign {
  campaignId: number
  companyId: number
  campaignName: string
  campaignType: string
  description: string
  startDateTime: string
  endDateTime: string
  status: string
  createdBy: number
  isActive: boolean
  events?: any[]
  targetSegments?: any[]
  campaignCustomers?: any[]
  // Keep backward compatibility fields
  id?: string
  title?: string
  type?: string
  audience?: string
  sentDate?: string
  openRate?: string
}

const CampaignDialog: React.FC<{
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: any) => Promise<void>
  initialData: Campaign | null
  isLoading: boolean
}> = ({ isOpen, onClose, onSubmit, initialData, isLoading }) => {
  const [campaignData, setCampaignData] = useState<any>({
    campaignName: "",
    campaignType: "Email",
    description: "",
    startDateTime: new Date().toISOString().slice(0, 16),
    endDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    status: "Scheduled",
    isActive: true,
  })

  useEffect(() => {
    if (initialData) {
      setCampaignData({
        campaignName: initialData.campaignName || initialData.title || "",
        campaignType: initialData.campaignType || initialData.type || "Email",
        description: initialData.description || "",
        startDateTime: initialData.startDateTime ? initialData.startDateTime.slice(0, 16) : campaignData.startDateTime,
        endDateTime: initialData.endDateTime ? initialData.endDateTime.slice(0, 16) : campaignData.endDateTime,
        status: initialData.status || "Scheduled",
        isActive: initialData.isActive !== undefined ? initialData.isActive : true,
        targetSegments: Array.isArray(initialData.targetSegments)
          ? initialData.targetSegments.map((seg: any) => seg.segments || seg).join(", ")
          : typeof initialData.targetSegments === "string"
            ? initialData.targetSegments
            : "",
        events: initialData.events || [],
      })
    } else {
      // Reset to defaults if no initial data
      setCampaignData({
        campaignName: "",
        campaignType: "Email",
        description: "",
        startDateTime: new Date().toISOString().slice(0, 16),
        endDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
        status: "Scheduled",
        isActive: true,
        targetSegments: "",
        events: [],
      })
    }
  }, [initialData])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setCampaignData((prev: any) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }))
  }

  const handleSubmit = async () => {
    await onSubmit(campaignData)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Campaign" : "Create New Campaign"}</DialogTitle>
          <DialogDescription>
            {initialData ? "Update campaign details" : "Create a new marketing campaign"}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="campaignName">Campaign Name *</Label>
            <Input
              id="campaignName"
              name="campaignName"
              value={campaignData.campaignName}
              onChange={handleChange}
              placeholder="e.g., Summer Sale 2024"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="campaignType">Campaign Type *</Label>
            <Select
              name="campaignType"
              value={campaignData.campaignType}
              onValueChange={(v) => setCampaignData((prev: any) => ({ ...prev, campaignType: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Email">Email</SelectItem>
                <SelectItem value="SMS">SMS</SelectItem>
                <SelectItem value="Push">Push Notification</SelectItem>
                <SelectItem value="Social">Social Media</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              name="description"
              value={campaignData.description}
              onChange={handleChange}
              placeholder="Briefly describe the campaign"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="startDateTime">Start Date & Time *</Label>
              <Input
                id="startDateTime"
                name="startDateTime"
                type="datetime-local"
                value={campaignData.startDateTime}
                onChange={handleChange}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="endDateTime">End Date & Time *</Label>
              <Input
                id="endDateTime"
                name="endDateTime"
                type="datetime-local"
                value={campaignData.endDateTime}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="status">Status *</Label>
            <Select
              name="status"
              value={campaignData.status}
              onValueChange={(v) => setCampaignData((prev: any) => ({ ...prev, status: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Scheduled">Scheduled</SelectItem>
                <SelectItem value="Running">Running</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Input
              id="isActive"
              type="checkbox"
              name="isActive"
              checked={campaignData.isActive}
              onChange={handleChange}
              className="h-4 w-4 border-border"
            />
            <Label htmlFor="isActive">Is Active</Label>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="targetSegments">Target Segments</Label>
            <Input
              id="targetSegments"
              name="targetSegments"
              value={campaignData.targetSegments}
              onChange={handleChange}
              placeholder="e.g., VIPs, New Customers (comma-separated)"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading} className="bg-primary hover:bg-primary/90">
            {isLoading ? "Saving..." : initialData ? "Save Changes" : "Create Campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const CRM: React.FC = () => {
  const { toast } = useToast()
  const { t } = useLanguage()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isReservationDialogOpen, setIsReservationDialogOpen] = useState(false)
  const [isAssignTableDialogOpen, setIsAssignTableDialogOpen] = useState(false)
  const [availableTables, setAvailableTables] = useState<RestaurantTable[]>([])
  const [isLoadingTables, setIsLoadingTables] = useState(false)
  const [allTables, setAllTables] = useState<RestaurantTable[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [tierFilter, setTierFilter] = useState<string>("all")
  const [segmentFilter, setSegmentFilter] = useState<string>("all")
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null)
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null)
  const [activeTab, setActiveTab] = useState("customers")

  const [isFeedbackDialogOpen, setIsFeedbackDialogOpen] = useState(false)
  const [feedbackFormData, setFeedbackFormData] = useState({
    companyId: 1,
    customerName: "",
    rating: 5,
    comments: "",
  })
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false)

  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loyaltyPrograms] = useState<LoyaltyProgram[]>([
    {
      id: "lp-1",
      name: "Birthday Bonus",
      description: "Complimentary dessert on your birthday",
      minPoints: 0,
      benefit: "Free Item",
      isActive: true,
    },
    {
      id: "lp-2",
      name: "Frequent Diner",
      description: "Get 10% off after 5 visits",
      minPoints: 500,
      benefit: "10% Discount",
      isActive: true,
    },
    {
      id: "lp-3",
      name: "Gold Member Perks",
      description: "Priority seating and secret menu access",
      minPoints: 1000,
      benefit: "Priority VIP",
      isActive: true,
    },
  ])

  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false)

  const [showCampaignDialog, setShowCampaignDialog] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [campaignLoading, setCampaignLoading] = useState(false)

  const [feedbacks, setFeedbacks] = useState<CustomerFeedback[]>([])
  const [visitHistory, setVisitHistory] = useState<any[]>([])
  const [favoriteDishes, setFavoriteDishes] = useState<any[]>([])

  const [lifetimeValueData, setLifetimeValueData] = useState<any[]>([])
  const [retentionData, setRetentionData] = useState<any[]>([])
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false)

  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>([])
  const [loyaltyEarningRules, setLoyaltyEarningRules] = useState<LoyaltyEarningRule[]>([])
  const [isLoadingLoyalty, setIsLoadingLoyalty] = useState(false)
  const [loyaltyActiveTab, setLoyaltyActiveTab] = useState("transactions")
  const [isNewRuleDialogOpen, setIsNewRuleDialogOpen] = useState(false)
  const [newRuleFormData, setNewRuleFormData] = useState({
    customerSegment: "",
    pointsMultiplier: 0, // Changed from pointsPerDollar
    amountPerPoint: 0, // Changed from minimumOrderAmount
  })
  const [isEditRuleDialogOpen, setIsEditRuleDialogOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<LoyaltyEarningRule | null>(null)
  const [editRuleFormData, setEditRuleFormData] = useState({
    pointsMultiplier: 0,
    amountPerPoint: 0,
  })

  const chartConfig = {
    ltv: {
      label: "Customer Lifetime Value",
      color: "hsl(var(--primary))",
    },
    retention: {
      label: "Retention Rate (%)",
      color: "hsl(success)",
    },
  } satisfies ChartConfig

  // Updated form data structure
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    customerSegment: "Regular",
    preferences: "",
    loyaltyPoints: 0,
    companyId: 1,
  })

  // Updated reservation form data - REMOVED tableId from here since we'll use tableNumber
  const [reservationFormData, setReservationFormData] = useState({
    companyId: 1,
    customerId: undefined as number | undefined,
    customerName: "",
    tableNumber: "", // Changed from tableId to tableNumber string
    reservationFrom: new Date().toISOString(),
    reservationTo: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    status: "pending" as "pending" | "confirmed" | "seated" | "cancelled",
    cancellationPreference: "",
    cancellationReason: "",
    specialRequests: "",
    partySize: 2, // Added default party size
  })

  const customerService = CustomerService()
  const [customers, setCustomers] = useState<Customer[]>([])

  const tableService = useTableService()

  // Helper function to convert TableDTO to RestaurantTable
  const convertToRestaurantTable = (table: any): RestaurantTable => {
    return {
      id: table.id,
      tableNumber: table.tableNumber || table.number || `Table ${table.id}`,
      number: table.number || table.tableNumber,
      location: table.location || "Main Dining",
      status: table.status || "available",
      capacity: table.capacity || 4,
    }
  }

  // Helper function to safely parse dates
  const parseDate = (date: Date | string): Date => {
    if (date instanceof Date) return date
    return new Date(date)
  }

  // Helper function to safely format dates
  const formatDate = (date: Date | string | null | undefined): string => {
    if (!date) return "N/A"
    try {
      const parsedDate = parseDate(date)
      return isNaN(parsedDate.getTime()) ? "Invalid Date" : parsedDate.toLocaleDateString()
    } catch {
      return "Invalid Date"
    }
  }

  // Helper function to format date time for display
  const formatDateTime = (date: Date | string | null | undefined): string => {
    if (!date) return "N/A"
    try {
      const parsedDate = parseDate(date)
      if (isNaN(parsedDate.getTime())) return "Invalid Date"
      return (
        parsedDate.toLocaleDateString() +
        " " +
        parsedDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      )
    } catch {
      return "Invalid Date"
    }
  }

  // Helper to format date for datetime-local input
  const formatDateTimeLocal = (date: Date | string): string => {
    const d = parseDate(date)
    const pad = (n: number) => n.toString().padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  // Function to handle adding a new earning rule
  const handleCreateEarningRule = async () => {
    try {
      if (!newRuleFormData.customerSegment) {
        toast({
          title: "Error",
          description: "Please select a customer segment",
          variant: "destructive",
        })
        return
      }

      if (newRuleFormData.pointsMultiplier <= 0) {
        toast({
          title: "Error",
          description: "Points Multiplier must be greater than 0",
          variant: "destructive",
        })
        return
      }

      if (newRuleFormData.amountPerPoint <= 0) {
        toast({
          title: "Error",
          description: "Amount per Point must be greater than 0",
          variant: "destructive",
        })
        return
      }

      const newRule: Omit<LoyaltyEarningRule, "loyaltyEarningRuleId" | "companyId" | "createdAt" | "updatedAt"> = {
        customerSegment: newRuleFormData.customerSegment.trim(),
        pointsMultiplier: newRuleFormData.pointsMultiplier,
        amountPerPoint: newRuleFormData.amountPerPoint,
      }

      console.log("[v0] Creating new loyalty rule:", newRule)

      const addedRule = await customerService.createLoyaltyEarningRule(newRule)

      setLoyaltyEarningRules((prev) => [...prev, addedRule])

      toast({
        title: "Loyalty Rule Added",
        description: `New earning rule for '${newRuleFormData.customerSegment}' added successfully`,
      })

      // Reset form and close dialog
      setNewRuleFormData({
        customerSegment: "",
        pointsMultiplier: 0,
        amountPerPoint: 0,
      })
      setIsNewRuleDialogOpen(false)
    } catch (error: any) {
      console.error("[v0] Error adding loyalty rule:", error)
      let errorMessage = "Failed to add loyalty rule"
      if (error.message) {
        errorMessage = error.message
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message
      }
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleEditEarningRule = (rule: LoyaltyEarningRule) => {
    setEditingRule(rule)
    setEditRuleFormData({
      pointsMultiplier: rule.pointsMultiplier,
      amountPerPoint: rule.amountPerPoint,
    })
    setIsEditRuleDialogOpen(true)
  }

  const handleUpdateEarningRule = async () => {
    try {
      if (!editingRule) return

      if (editRuleFormData.pointsMultiplier <= 0) {
        toast({
          title: "Error",
          description: "Points Multiplier must be greater than 0",
          variant: "destructive",
        })
        return
      }

      if (editRuleFormData.amountPerPoint <= 0) {
        toast({
          title: "Error",
          description: "Amount per Point must be greater than 0",
          variant: "destructive",
        })
        return
      }

      console.log("[v0] Updating loyalty rule:", editingRule.loyaltyEarningRuleId)

      const updatedRule = await customerService.updateLoyaltyEarningRule(
        editingRule.companyId,
        editingRule.customerSegment,
        {
          pointsMultiplier: editRuleFormData.pointsMultiplier,
          amountPerPoint: editRuleFormData.amountPerPoint,
        },
      )

      setLoyaltyEarningRules((prev) =>
        prev.map((rule) => (rule.loyaltyEarningRuleId === editingRule.loyaltyEarningRuleId ? updatedRule : rule)),
      )

      toast({
        title: "Loyalty Rule Updated",
        description: `Earning rule for '${editingRule.customerSegment}' updated successfully`,
      })

      setIsEditRuleDialogOpen(false)
      setEditingRule(null)
    } catch (error: any) {
      console.error("[v0] Error updating loyalty rule:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update loyalty rule",
        variant: "destructive",
      })
    }
  }

  const handleDeleteEarningRule = async (rule: LoyaltyEarningRule) => {
    try {
      console.log("[v0] Full rule object:", rule)
      console.log("[v0] Rule ID value:", rule.loyaltyEarningRuleId)
      
      if (!rule.loyaltyEarningRuleId) {
        throw new Error("Rule ID is missing. Unable to delete rule.")
      }

      const confirmed = window.confirm(
        `Are you sure you want to delete the earning rule for '${rule.customerSegment}' segment?`,
      )
      if (!confirmed) return

      console.log("[v0] Deleting loyalty rule with ID:", rule.loyaltyEarningRuleId)

      await customerService.deleteLoyaltyEarningRule(rule.loyaltyEarningRuleId)

      setLoyaltyEarningRules((prev) => prev.filter((r) => r.loyaltyEarningRuleId !== rule.loyaltyEarningRuleId))

      toast({
        title: "Loyalty Rule Deleted",
        description: `Earning rule for '${rule.customerSegment}' deleted successfully`,
      })
    } catch (error: any) {
      console.error("[v0] Error deleting loyalty rule:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete loyalty rule",
        variant: "destructive",
      })
    }
  }

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true)
      try {
        await Promise.all([
          fetchCustomers(),
          fetchReservations(),
          fetchFeedback(),
          fetchVisitHistory(),
          fetchAvailableTables(), // fetchAvailableTables() is needed for reservation dialog
          fetchCampaigns(), // Added fetchCampaigns to initial data fetch
        ])
      } catch (error: any) {
        console.error("[v0] Error fetching initial data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchInitialData()
  }, [])

  // This useEffect is a duplicate and should be removed or merged with the one above.
  // Keeping it here for now as per the original code, but it's redundant.
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true)
      try {
        await Promise.all([
          fetchCustomers(),
          fetchReservations(),
          fetchFeedback(),
          fetchVisitHistory(),
          fetchFavoriteDishes(),
          fetchLifetimeValueData(),
          fetchRetentionData(),
          fetchAvailableTablesForReservation(),
          fetchLoyaltyData(), // Fetch loyalty data when component mounts
          fetchCampaigns(), // Fetch campaigns when component mounts
        ])
      } catch (error) {
        console.error("[v0] Error fetching initial CRM data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchInitialData()
  }, [])

  const fetchAllData = async () => {
    setIsLoading(true)
    try {
      await Promise.all([
        fetchAllTables(),
        fetchCustomers(),
        fetchReservations(),
        fetchFeedback(),
        fetchFavoriteDishes(),
        fetchLifetimeValueData(),
        fetchRetentionData(),
        fetchAvailableTablesForReservation(),
        fetchLoyaltyData(), // Fetch loyalty data on refresh
        fetchCampaigns(), // Fetch campaigns on refresh
      ])
    } catch (error) {
      console.error("[v0] Error fetching CRM data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAllTables = async () => {
    try {
      const tables = await tableService.getTables()
      const convertedTables = tables.map(convertToRestaurantTable)
      setAllTables(convertedTables)
    } catch (error) {
      console.error("[v0] Error fetching tables:", error)
    }
  }

  const fetchAvailableTablesForReservation = async () => {
    try {
      setIsLoadingTables(true)
      const tables = await tableService.getTables()
      const convertedTables = tables.map(convertToRestaurantTable)

      // Filter for available tables only (not occupied, cleaning, or maintenance)
      const available = convertedTables.filter(
        (table) => table.status === "available" || table.status === "reserved" || table.status === "partially occupied",
      )

      setAvailableTables(available)
      console.log("[v0] Available tables for reservation:", available)
    } catch (error: any) {
      console.error("[v0] Error fetching available tables:", error)
      setAvailableTables([])
      toast({
        title: "Error",
        description: error.message || "Failed to fetch available tables",
        variant: "destructive",
      })
    } finally {
      setIsLoadingTables(false)
    }
  }

  const fetchCustomers = async () => {
    try {
      const data = await customerService.getAllCustomers()
      const customersWithParsedDates = data.map((customer) => ({
        ...customer,
        createdAt: customer.createdAt ? parseDate(customer.createdAt) : new Date(),
        lastOrderDate: customer.lastOrderDate ? parseDate(customer.lastOrderDate) : null,
        name: `${customer.firstName} ${customer.lastName}`,
        totalOrders: customer.totalOrders || 0,
        totalSpent: customer.totalSpent || 0,
        tier: calculateTier(customer.loyaltyPoints),
        status: calculateStatus(customer.lastOrderDate),
        customerSegment: customer.customerSegment || "regular",
      }))
      setCustomers(customersWithParsedDates)
    } catch (error: any) {
      console.error("[v0] Error fetching customers:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch customers",
        variant: "destructive",
      })
    }
  }

  const fetchReservations = async () => {
    try {
      const data = await customerService.getAllReservations()
      const enrichedReservations = data.map((res: any) => {
        const table = allTables.find((t) => t.tableNumber === res.tableNumber)
        return {
          ...res,
          tableNumber: res.tableNumber || "Unassigned",
          reservationFrom: res.reservationFrom || res.reservationDate,
          reservationTo: res.reservationTo || new Date(new Date(res.reservationDate).getTime() + 2 * 60 * 60 * 1000),
        }
      })
      setReservations(enrichedReservations)
    } catch (error: any) {
      console.error("[v0] Reservations failed:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch reservations",
        variant: "destructive",
      })
    }
  }

  const fetchFeedback = async () => {
    try {
      const data = await customerService.getAllFeedback()
      setFeedbacks(data)
    } catch (error: any) {
      console.error("[v0] Feedback failed:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch feedback",
        variant: "destructive",
      })
    }
  }

  const fetchAvailableTables = async () => {
    try {
      setIsLoadingTables(true)
      const tables = await tableService.getTables()
      const convertedTables = tables.map(convertToRestaurantTable)
      const assignableTables = convertedTables.filter(
        (table) => table.status === "available" || table.status === "reserved" || table.status === "partially occupied",
      )
      setAvailableTables(assignableTables)
    } catch (error: any) {
      console.error("[v0] Error fetching available tables:", error)
      setAvailableTables([])
      toast({
        title: "Error",
        description: error.message || "Failed to fetch available tables",
        variant: "destructive",
      })
    } finally {
      setIsLoadingTables(false)
    }
  }

  const handleAssignTable = async (reservationId: number, tableNumber: string) => {
    try {
      console.log(`[v0] Assigning table ${tableNumber} to reservation ${reservationId}`)

      // Ensure allTables is populated
      let tablesList = allTables
      if (tablesList.length === 0) {
        console.log("[v0] allTables empty, fetching now...")
        const tables = await tableService.getTables()
        const convertedTables = tables.map(convertToRestaurantTable)
        tablesList = convertedTables
        setAllTables(convertedTables)
      }

      // Find table ID from table number
      const table = tablesList.find(
        (t) => String(t.tableNumber) === String(tableNumber) || String(t.number) === String(tableNumber),
      )

      if (!table) {
        console.error(
          "[v0] Table list available:",
          tablesList.map((t) => t.tableNumber),
        )
        throw new Error(`Table ${tableNumber} not found in the system.`)
      }

      console.log(`[v0] Found table ID ${table.id} for table number ${tableNumber}`)

      // Use the API endpoint with table ID: PUT /api/reservations/{id}/assign-table/{tableId}
      await customerService.assignTableToReservation(reservationId, table.id)

      toast({
        title: "Table Assigned",
        description: `Table ${tableNumber} has been assigned to reservation #${reservationId}`,
      })

      fetchReservations()
      setIsAssignTableDialogOpen(false)
    } catch (error: any) {
      console.error("[v0] Error in handleAssignTable:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to assign table",
        variant: "destructive",
      })
    }
  }

  const handleCancelReservation = async (id: number) => {
    try {
      await customerService.cancelReservation(id, "Cancelled by admin")
      toast({
        title: "Reservation Cancelled",
        description: "The reservation has been successfully cancelled",
      })
      fetchReservations()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel reservation",
        variant: "destructive",
      })
    }
  }

  // Handle Confirm Reservation
  const handleConfirmReservation = async (id: number) => {
    try {
      await customerService.confirmReservation(id)
      toast({
        title: "Reservation Confirmed",
        description: "The reservation has been successfully confirmed",
      })
      fetchReservations()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to confirm reservation",
        variant: "destructive",
      })
    }
  }

  // Handle Complete Reservation
  const handleCompleteReservation = async (id: number) => {
    try {
      await customerService.completeReservation(id)
      toast({
        title: "Reservation Completed",
        description: "The reservation has been successfully marked as completed",
      })
      fetchReservations()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to complete reservation",
        variant: "destructive",
      })
    }
  }

  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!reservationFormData.customerId && !reservationFormData.customerName?.trim()) {
      toast({
        title: "Validation Error",
        description: "Please select or enter a customer",
        variant: "destructive",
      })
      return
    }

    if (!reservationFormData.reservationFrom || !reservationFormData.reservationTo) {
      toast({
        title: "Validation Error",
        description: "Please select reservation dates",
        variant: "destructive",
      })
      return
    }

    // Validate that a table is selected
    if (!reservationFormData.tableNumber?.trim()) {
      toast({
        title: "Validation Error",
        description: "Please select a table for the reservation",
        variant: "destructive",
      })
      return
    }

    const fromDate = new Date(reservationFormData.reservationFrom)
    const toDate = new Date(reservationFormData.reservationTo)

    if (fromDate >= toDate) {
      toast({
        title: "Validation Error",
        description: "End time must be after start time",
        variant: "destructive",
      })
      return
    }

    try {
      // Ensure customerId is a number
      const customerId = reservationFormData.customerId || 0

      // Get the table ID from the selected table number
      const selectedTable = availableTables.find((table) => table.tableNumber === reservationFormData.tableNumber)
      if (!selectedTable) {
        toast({
          title: "Validation Error",
          description: "Selected table not found",
          variant: "destructive",
        })
        return
      }

      const reservationData: CreateReservationDto = {
        customerId: customerId,
        tableId: selectedTable.id,
        reservationDate: new Date(reservationFormData.reservationFrom).toISOString(),
        reservationTime: new Date(reservationFormData.reservationFrom).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        reservationFrom: new Date(reservationFormData.reservationFrom).toISOString(),
        reservationTo: new Date(reservationFormData.reservationTo).toISOString(),
        specialRequests: reservationFormData.specialRequests || "",
      }

      console.log("[v0] Creating reservation with data:", reservationData)

      // Try to create reservation with proper error handling
      await customerService.createReservation(reservationData)
      toast({
        title: "Reservation Created",
        description: "New reservation has been added successfully",
      })
      fetchReservations()
      setIsReservationDialogOpen(false)

      // Reset form
      setReservationFormData({
        companyId: 1,
        customerId: undefined,
        customerName: "",
        tableNumber: "",
        reservationFrom: new Date().toISOString(),
        reservationTo: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        status: "pending",
        cancellationPreference: "",
        cancellationReason: "",
        specialRequests: "",
        partySize: 2,
      })
    } catch (error: any) {
      console.error("[v0] Error creating reservation:", error)

      // Check for CORS error specifically
      if (error.message?.includes("Network Error") || error.message?.includes("CORS")) {
        toast({
          title: "Network Error",
          description:
            "Cannot connect to the reservation service. Please check if the service is running and CORS is configured.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to create reservation",
          variant: "destructive",
        })
      }
    }
  }

  const fetchVisitHistory = async () => {
    // Placeholder for fetching visit history
    console.log("Fetching visit history...")
    setVisitHistory([])
  }

  const fetchFavoriteDishes = async () => {
    try {
      const data = await customerService.getCustomerFavoriteDishes()
      setFavoriteDishes(data)
    } catch (error: any) {
      console.error("[v0] Favorite dishes failed:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch favorite dishes",
        variant: "destructive",
      })
    }
  }

  const fetchLifetimeValueData = async () => {
    try {
      setIsLoadingAnalytics(true)
      const data = await customerService.getCustomerLifetimeValue()
      setLifetimeValueData(data)
      console.log("[v0] Lifetime value data fetched:", data)
    } catch (error: any) {
      console.error("[v0] Error fetching lifetime value data:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to fetch customer lifetime value data",
      })
    } finally {
      setIsLoadingAnalytics(false)
    }
  }

  const fetchRetentionData = async () => {
    try {
      const data = await customerService.getCustomerRetention()
      setRetentionData(data)
      console.log("[v0] Retention data fetched:", data)
    } catch (error: any) {
      console.error("[v0] Error fetching retention data:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to fetch customer retention data",
      })
    }
  }

  const fetchLoyaltyData = async () => {
    try {
      setIsLoadingLoyalty(true)
      console.log("[v0] 📊 Fetching loyalty data...")
      
      const [transactionsData, earningRulesData] = await Promise.all([
        customerService.getAllLoyaltyTransactions(),
        customerService.getLoyaltyEarningRules(),
      ])
      
      setLoyaltyTransactions(transactionsData)
      setLoyaltyEarningRules(earningRulesData)
      
      console.log("[v0] Loyalty transactions fetched:", transactionsData)
      console.log("[v0] Loyalty earning rules fetched:", earningRulesData)
    } catch (error: any) {
      console.error("[v0] Error fetching loyalty data:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to fetch loyalty data",
      })
    } finally {
      setIsLoadingLoyalty(false)
    }
  }

  const calculateTier = (points: number): "Bronze" | "Silver" | "Gold" | "Platinum" => {
    if (points >= 2000) return "Platinum"
    if (points >= 1000) return "Gold"
    if (points >= 500) return "Silver"
    return "Bronze"
  }

  const calculateStatus = (lastOrderDate: Date | string | null | undefined): "active" | "inactive" | "new" => {
    if (!lastOrderDate) return "new"
    const date = parseDate(lastOrderDate)
    const diffInDays = (new Date().getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    if (diffInDays < 30) return "active"
    return "inactive"
  }

  const calculateLoyaltyMetrics = () => {
    const totalEarned = loyaltyTransactions
      .filter((t) => t.transactionType === "Earned")
      .reduce((sum, t) => sum + t.points, 0)

    const totalRedeemed = loyaltyTransactions
      .filter((t) => t.transactionType === "Redeemed")
      .reduce((sum, t) => sum + t.points, 0)

    const currentBalance = totalEarned - totalRedeemed
    const redemptionRate = totalEarned > 0 ? ((totalRedeemed / totalEarned) * 100).toFixed(1) : "0"

    return {
      totalEarned,
      totalRedeemed,
      currentBalance,
      redemptionRate,
      transactionCount: loyaltyTransactions.length,
    }
  }

  const formatTimeAgo = (date: string | Date): string => {
    const d = new Date(date)
    const now = new Date()
    const seconds = Math.floor((now.getTime() - d.getTime()) / 1000)

    if (seconds < 60) return "just now"
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
    return d.toLocaleDateString()
  }

  const getTierColor = (tier: Customer["tier"]) => {
    switch (tier) {
      case "Bronze":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20"
      case "Silver":
        return "bg-slate-500/10 text-slate-500 border-slate-500/20"
      case "Gold":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
      case "Platinum":
        return "bg-primary/10 text-primary border-primary/20"
      default:
        return "bg-muted text-muted-foreground border-border"
    }
  }

  const getStatusColor = (status: Customer["status"]) => {
    switch (status) {
      case "active":
        return "bg-success/10 text-success border-success/20"
      case "inactive":
        return "bg-destructive/10 text-destructive border-destructive/20"
      case "new":
        return "bg-info/10 text-info border-info/20"
      default:
        return "bg-muted text-muted-foreground border-border"
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate required fields
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields (First Name, Last Name, Email, Phone)",
        variant: "destructive",
      })
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid email address",
        variant: "destructive",
      })
      return
    }

    try {
      // Prepare customer data for API
      const customerData: CreateCustomerDto = {
        customerId: 0,
        companyId: formData.companyId,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        dateOfBirth: formData.dateOfBirth || new Date().toISOString().split("T")[0],
        customerSegment: formData.customerSegment,
        preferences: formData.preferences,
        createdAt: new Date().toISOString(),
        loyaltyPoints: formData.loyaltyPoints || 0,
        lastOrderDate: new Date().toISOString(),
      }

      console.log("[v0] Creating customer with data:", customerData)

      const newCustomer = await customerService.createCustomer(customerData)

      const customerToAdd: Customer = {
        ...newCustomer,
        loyaltyPoints: newCustomer.loyaltyPoints || formData.loyaltyPoints || 0,
        createdAt: newCustomer.createdAt ? parseDate(newCustomer.createdAt) : new Date(),
        lastOrderDate: null,
        totalOrders: newCustomer.totalOrders || 0,
        totalSpent: newCustomer.totalSpent || 0,
        tier: calculateTier(newCustomer.loyaltyPoints || formData.loyaltyPoints || 0),
        status: "new",
        preferences: Array.isArray(newCustomer.preferences) ? newCustomer.preferences : [],
        customerSegment: newCustomer.customerSegment || "regular",
      }

      setCustomers((prev) => [...prev, customerToAdd])

      toast({
        title: "Customer added",
        description: `${formData.firstName} ${formData.lastName} has been added to your customer database`,
      })

      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        customerSegment: "Regular",
        preferences: "",
        loyaltyPoints: 0,
        companyId: 1,
      })
      setIsAddDialogOpen(false)
    } catch (error: any) {
      console.error("[v0] Error creating customer:", error)

      let errorMessage = "Failed to add customer"
      if (error.message) {
        errorMessage = error.message
      } else if (error.response?.data) {
        // Log full error response for debugging
        console.error("[v0] Full error response:", error.response.data)

        if (typeof error.response.data === "string") {
          errorMessage = error.response.data
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message
        } else if (error.response.data.errors) {
          const errors = error.response.data.errors
          if (typeof errors === "object") {
            errorMessage = Object.entries(errors)
              .map(([field, errorArray]) => {
                if (Array.isArray(errorArray)) {
                  return `${field}: ${errorArray.join(", ")}`
                }
                return `${field}: ${errorArray}`
              })
              .join("\n")
          } else {
            errorMessage = String(errors)
          }
        }
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleEditCustomer = (customer: Customer) => {
    setCurrentCustomer(customer)
    setFormData({
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      dateOfBirth: customer.dateOfBirth ? new Date(customer.dateOfBirth).toISOString().split("T")[0] : "",
      customerSegment: customer.customerSegment || "Regular",
      preferences: Array.isArray(customer.preferences) ? customer.preferences.join(", ") : customer.preferences || "",
      loyaltyPoints: customer.loyaltyPoints || 0,
      companyId: customer.companyId || 1,
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCustomer) return

    // Validate required fields
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields (First Name, Last Name, Email, Phone)",
        variant: "destructive",
      })
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid email address",
        variant: "destructive",
      })
      return
    }

    try {
      // Only send fields that have changed from the original
      const updateData: UpdateCustomerDto = {}

      // Check and add only changed fields
      if (formData.firstName.trim() !== currentCustomer.firstName) {
        updateData.firstName = formData.firstName.trim()
      }
      if (formData.lastName.trim() !== currentCustomer.lastName) {
        updateData.lastName = formData.lastName.trim()
      }
      if (formData.email.trim() !== currentCustomer.email) {
        updateData.email = formData.email.trim()
      }
      if (formData.phone.trim() !== currentCustomer.phone) {
        updateData.phone = formData.phone.trim()
      }
      if (formData.loyaltyPoints !== currentCustomer.loyaltyPoints) {
        updateData.loyaltyPoints = formData.loyaltyPoints
      }

      // Handle date of birth
      const currentDob = currentCustomer.dateOfBirth
        ? new Date(currentCustomer.dateOfBirth).toISOString().split("T")[0]
        : ""
      if (formData.dateOfBirth !== currentDob) {
        if (formData.dateOfBirth) {
          const dobDate = new Date(formData.dateOfBirth)
          if (!isNaN(dobDate.getTime())) {
            updateData.dateOfBirth = dobDate.toISOString().split("T")[0]
          }
        } else {
          updateData.dateOfBirth = null
        }
      }

      // Handle customer segment
      const currentSegment = currentCustomer.customerSegment || "Regular"
      if (formData.customerSegment?.trim() !== currentSegment) {
        updateData.customerSegment = formData.customerSegment?.trim() || "Regular"
      }

      // Handle preferences
      const currentPrefs = Array.isArray(currentCustomer.preferences)
        ? currentCustomer.preferences.join(", ")
        : currentCustomer.preferences || ""
      if (formData.preferences?.trim() !== currentPrefs) {
        if (formData.preferences?.trim()) {
          updateData.preferences = formData.preferences
            .split(",")
            .map((p) => p.trim())
            .filter((p) => p)
            .join(", ")
        } else {
          updateData.preferences = ""
        }
      }

      // Add companyId if it has changed
      const currentCompanyId = currentCustomer.companyId || 1
      if (formData.companyId !== currentCompanyId) {
        updateData.companyId = formData.companyId
      }

      console.log("[v0] Updating customer with data (changed fields only):", updateData)

      // If nothing changed, just close the dialog
      if (Object.keys(updateData).length === 0) {
        toast({
          title: "No changes",
          description: "No changes were made to the customer",
        })
        setCurrentCustomer(null)
        setIsEditDialogOpen(false)
        return
      }

      const updatedCustomer = await customerService.updateCustomer(currentCustomer.customerId, updateData)

      // Update the customer in state
      setCustomers((prev) =>
        prev.map((c) =>
          c.customerId === currentCustomer.customerId
            ? {
                ...updatedCustomer,
                name: `${updatedCustomer.firstName} ${updatedCustomer.lastName}`,
                createdAt: updatedCustomer.createdAt || c.createdAt,
                lastOrderDate: updatedCustomer.lastOrderDate || c.lastOrderDate,
                totalOrders: updatedCustomer.totalOrders || c.totalOrders,
                totalSpent: updatedCustomer.totalSpent || c.totalSpent,
                tier: calculateTier(updatedCustomer.loyaltyPoints || 0),
                status: calculateStatus(updatedCustomer.lastOrderDate || c.lastOrderDate),
                preferences: Array.isArray(updatedCustomer.preferences) ? updatedCustomer.preferences : [],
                customerSegment: updatedCustomer.customerSegment || "regular",
              }
            : c,
        ),
      )

      toast({
        title: "Customer updated",
        description: `${formData.firstName} ${formData.lastName} has been updated`,
      })

      setCurrentCustomer(null)
      setIsEditDialogOpen(false)
    } catch (error: any) {
      console.error("[v0] Error updating customer:", error)

      let errorMessage = "Failed to update customer"
      if (error.message) {
        errorMessage = error.message
      } else if (error.response?.data) {
        console.error("[v0] Full error response:", error.response.data)

        if (typeof error.response.data === "string") {
          errorMessage = error.response.data
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message
        } else if (error.response.data.errors) {
          const errors = error.response.data.errors
          if (typeof errors === "object") {
            errorMessage = Object.entries(errors)
              .map(([field, errorArray]) => {
                if (Array.isArray(errorArray)) {
                  return `${field}: ${errorArray.join(", ")}`
                }
                return `${field}: ${errorArray}`
              })
              .join("\n")
          } else {
            errorMessage = String(errors)
          }
        }
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleDeleteCustomer = async (customerId: number) => {
    if (!confirm("Are you sure you want to delete this customer?")) {
      return
    }

    try {
      await customerService.deleteCustomer(customerId)
      setCustomers((prev) => prev.filter((c) => c.customerId !== customerId))
      toast({
        title: "Customer deleted",
        description: "Customer has been removed from your database",
      })
    } catch (error: any) {
      console.error("[v0] Error deleting customer:", error)

      let errorMessage = "Failed to delete customer"
      if (error.message) {
        errorMessage = error.message
      } else if (error.response?.data) {
        errorMessage = error.response.data.message || JSON.stringify(error.response.data)
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleSendPromotion = (customer: Customer) => {
    toast({
      title: "Promotion sent",
      description: `Promotional message sent to ${customer.firstName} ${customer.lastName}`,
    })
  }

  const handleSendWhatsApp = async () => {
    try {
      const result = await customerService.sendOffersToAllWhatsApp()
      toast({ title: "Success", description: result.message })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send WhatsApp offers",
        variant: "destructive",
      })
    }
  }

  // Update the handleRefreshCustomerData function to also refresh analytics
  const handleRefreshCustomerData = async () => {
    try {
      setIsLoading(true)
      await fetchCustomers()
      await fetchLifetimeValueData()
      await fetchRetentionData()
      await fetchLoyaltyData() // Refresh loyalty data as well
      await fetchCampaigns() // Refresh campaigns as well
      toast({
        title: "Success",
        description: "Customer, loyalty, and campaign data have been refreshed",
      })
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to refresh customer data",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Add this function to export reservations as CSV
  const handleExportReservations = () => {
    if (reservations.length === 0) {
      toast({
        title: "No data",
        description: "There are no reservations to export",
        variant: "destructive",
      })
      return
    }

    try {
      // Create CSV header
      const headers = [
        "Reservation ID",
        "Customer Name",
        "Customer Phone",
        "From",
        "To",
        "Table",
        "Status",
        "Special Requests",
        "Created At",
      ]

      // Create CSV rows
      const rows = reservations.map((res) => [
        res.reservationId.toString(),
        `"${res.customerName || "N/A"}"`,
        `"${res.customerPhone || "N/A"}"`,
        formatDateTime(res.reservationFrom || res.reservationDate),
        formatDateTime(res.reservationTo || res.reservationDate),
        res.tableNumber || "Unassigned",
        res.status,
        `"${res.specialRequests || ""}"`,
        formatDateTime(res.createdAt),
      ])

      // Combine header and rows
      const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n")

      // Create a blob and download link
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.setAttribute("href", url)
      link.setAttribute("download", `reservations_${new Date().toISOString().split("T")[0]}.csv`)
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast({
        title: "Export successful",
        description: `Exported ${reservations.length} reservations to CSV`,
      })
    } catch (error) {
      console.error("[v0] Error exporting reservations:", error)
      toast({
        title: "Export failed",
        description: "Failed to export reservations",
        variant: "destructive",
      })
    }
  }

  const fetchCampaigns = async () => {
    try {
      setIsLoadingCampaigns(true)
      const campaignsData = await customerService.getAllCampaigns()

      // Map API response to Campaign interface
      const mappedCampaigns = campaignsData.map((campaignData: any) => {
        return {
          campaignId: campaignData.campaignId,
          companyId: campaignData.companyId || 1,
          campaignName: campaignData.campaignName || "",
          campaignType: campaignData.campaignType || "",
          description: campaignData.description || "",
          startDateTime: campaignData.startDateTime ? String(campaignData.startDateTime) : new Date().toISOString(),
          endDateTime: campaignData.endDateTime ? String(campaignData.endDateTime) : new Date().toISOString(),
          status: campaignData.status || "Scheduled",
          createdBy: campaignData.createdBy || 1,
          isActive: campaignData.isActive !== undefined ? campaignData.isActive : true,
          events: campaignData.events || [],
          targetSegments: campaignData.targetSegments || [],
          campaignCustomers: campaignData.campaignCustomers || [],
          // Backward compatibility mapping
          id: `c${campaignData.campaignId}`,
          title: campaignData.campaignName || "",
          type: campaignData.campaignType || "",
          audience: campaignData.targetSegments?.[0]?.segments || "All Customers",
        }
      })

      setCampaigns(mappedCampaigns)
      console.log("[v0] Campaigns fetched successfully:", mappedCampaigns)
    } catch (error: any) {
      console.error("[v0] Error fetching campaigns:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch campaigns",
        variant: "destructive",
      })
      // Keep empty array on error
      setCampaigns([])
    } finally {
      setIsLoadingCampaigns(false)
    }
  }

  // Function to load campaigns after an update or on initial load
  const loadCampaigns = async () => {
    try {
      setIsLoadingCampaigns(true)
      const campaignsData = await customerService.getAllCampaigns()
      const mappedCampaigns = campaignsData.map((campaignData: any) => ({
        campaignId: campaignData.campaignId,
        companyId: campaignData.companyId || 1,
        campaignName: campaignData.campaignName || "",
        campaignType: campaignData.campaignType || "",
        description: campaignData.description || "",
        startDateTime: campaignData.startDateTime ? String(campaignData.startDateTime) : new Date().toISOString(),
        endDateTime: campaignData.endDateTime ? String(campaignData.endDateTime) : new Date().toISOString(),
        status: campaignData.status || "Scheduled",
        createdBy: campaignData.createdBy || 1,
        isActive: campaignData.isActive !== undefined ? campaignData.isActive : true,
        events: campaignData.events || [],
        targetSegments: campaignData.targetSegments || [],
        campaignCustomers: campaignData.campaignCustomers || [],
        id: `c${campaignData.campaignId}`,
        title: campaignData.campaignName || "",
        type: campaignData.campaignType || "",
        audience: campaignData.targetSegments?.[0]?.segments || "All Customers",
      }))
      setCampaigns(mappedCampaigns)
    } catch (error: any) {
      console.error("[v0] Error refreshing campaigns:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to refresh campaigns",
        variant: "destructive",
      })
    } finally {
      setIsLoadingCampaigns(false)
    }
  }

  const handleCreateCampaign = async (campaignData: any) => {
    try {
      setCampaignLoading(true)
      const service = CustomerService()

      const payload = {
        companyId: 1,
        campaignName: campaignData.campaignName,
        campaignType: campaignData.campaignType,
        description: campaignData.description,
        startDateTime: new Date(campaignData.startDateTime).toISOString(),
        endDateTime: new Date(campaignData.endDateTime).toISOString(),
        status: campaignData.status || "Scheduled",
        isActive: campaignData.isActive !== undefined ? campaignData.isActive : true,
        createdBy: 1, // Assuming a default creator ID, adjust if needed
        targetSegments:
          campaignData.targetSegments && campaignData.targetSegments.length > 0
            ? campaignData.targetSegments.split(",").map((segment: string) => ({
                segments: segment.trim(),
              }))
            : [],
        events: campaignData.events || [],
        campaignCustomers: [],
      }

      console.log("[v0] Creating campaign with payload:", payload)

      const newCampaign = await service.createCampaign(payload as any)

      // Map the returned campaign to our Campaign interface with proper type handling
      const mappedCampaign: Campaign = {
        campaignId: newCampaign.campaignId,
        companyId: newCampaign.companyId || 1,
        campaignName: newCampaign.campaignName || "",
        campaignType: newCampaign.campaignType || "",
        description: newCampaign.description || "",
        startDateTime: newCampaign.startDateTime ? String(newCampaign.startDateTime) : new Date().toISOString(),
        endDateTime: newCampaign.endDateTime ? String(newCampaign.endDateTime) : new Date().toISOString(),
        status: newCampaign.status || "Scheduled",
        createdBy: newCampaign.createdBy || 1,
        isActive: newCampaign.isActive !== undefined ? newCampaign.isActive : true,
        events: newCampaign.events || [],
        targetSegments: newCampaign.targetSegments || [],
        campaignCustomers: newCampaign.campaignCustomers || [],
        id: `c${newCampaign.campaignId}`,
        title: newCampaign.campaignName || "",
        type: newCampaign.campaignType || "",
        audience: newCampaign.targetSegments?.[0]?.segments || "All Customers",
      }

      setCampaigns([...campaigns, mappedCampaign])
      setShowCampaignDialog(false)
      setSelectedCampaign(null)

      toast({
        title: "Success",
        description: "Campaign created successfully",
      })
    } catch (error: any) {
      console.error("[v0] Error creating campaign:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to create campaign",
        variant: "destructive",
      })
    } finally {
      setCampaignLoading(false)
    }
  }

  const handleUpdateCampaign = async (campaignData: any) => {
    try {
      if (!selectedCampaign) return

      setCampaignLoading(true)
      const service = CustomerService()

      const payload = {
        campaignName: campaignData.campaignName,
        campaignType: campaignData.campaignType,
        description: campaignData.description,
        startDateTime: new Date(campaignData.startDateTime).toISOString(),
        endDateTime: new Date(campaignData.endDateTime).toISOString(),
        status: campaignData.status,
        isActive: campaignData.isActive,
        companyId: selectedCampaign.companyId || 1,
        createdBy: selectedCampaign.createdBy || 1,
        // Format targetSegments as array of objects
        targetSegments:
          campaignData.targetSegments && campaignData.targetSegments.length > 0
            ? campaignData.targetSegments.split(",").map((segment: string) => ({
                segments: segment.trim(),
              }))
            : [],
        // Format events as array (empty if not provided)
        events: Array.isArray(campaignData.events) ? campaignData.events : [],
        // Format campaignCustomers as array (empty if not provided)
        campaignCustomers: Array.isArray(campaignData.campaignCustomers) ? campaignData.campaignCustomers : [],
      }

      const campaignId = selectedCampaign.campaignId || Number.parseInt(selectedCampaign.id?.replace("c", "") || "0")
      const response = await service.updateCampaign(campaignId, payload)

      setCampaignLoading(false)
      setShowCampaignDialog(false)
      setSelectedCampaign(null)

      // Refresh campaigns list
      await loadCampaigns()

      toast({
        title: "Success",
        description: "Campaign updated successfully",
        variant: "default",
      })
    } catch (error: any) {
      setCampaignLoading(false)
      console.error("[v0] Error updating campaign:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update campaign",
        variant: "destructive",
      })
    }
  }

  const handleDeleteCampaign = async (campaignId: number) => {
    try {
      if (!confirm("Are you sure you want to delete this campaign?")) return

      setCampaignLoading(true)
      const service = CustomerService()

      console.log("[v0] Deleting campaign:", campaignId)

      await service.deleteCampaign(campaignId)

      setCampaigns(campaigns.filter((c) => c.campaignId !== campaignId))

      toast({
        title: "Success",
        description: "Campaign deleted successfully",
      })
    } catch (error: any) {
      console.error("[v0] Error deleting campaign:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete campaign",
        variant: "destructive",
      })
    } finally {
      setCampaignLoading(false)
    }
  }

  const filteredCustomers = customers.filter((customer) => {
    const name = `${customer.firstName} ${customer.lastName}`.toLowerCase()
    const email = customer.email?.toLowerCase() || ""
    const phone = customer.phone || ""

    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase()) || phone.includes(searchTerm)

    const matchesStatus = statusFilter === "all" || customer.status === statusFilter
    const matchesTier = tierFilter === "all" || customer.tier === tierFilter

    let matchesSegment = true
    if (segmentFilter !== "all") {
      if (segmentFilter === "vip") {
        matchesSegment =
          customer.customerSegment?.toLowerCase() === "vip" || customer.tier === "Platinum" || customer.tier === "Gold"
      } else if (segmentFilter === "regular") {
        matchesSegment = customer.customerSegment?.toLowerCase() === "regular" || customer.tier === "Silver"
      } else if (segmentFilter === "new") {
        matchesSegment = customer.customerSegment?.toLowerCase() === "new" || customer.status === "new"
      } else if (segmentFilter === "inactive") {
        matchesSegment = customer.customerSegment?.toLowerCase() === "inactive" || customer.status === "inactive"
      }
    }

    return matchesSearch && matchesStatus && matchesTier && matchesSegment
  })

  const totalCustomers = customers.length
  const activeCustomers = customers.filter((c) => c.status === "active").length
  const totalLoyaltyPoints = customers.reduce((sum, customer) => sum + (customer.loyaltyPoints || 0), 0)
  const averageSpent =
    customers.reduce((sum, customer) => sum + (customer.totalSpent || 0), 0) / (customers.length || 1)

  const getReservationStatusColor = (status: Reservation["status"]) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "bg-success/10 text-success border-success/20"
      case "pending":
        return "bg-warning/10 text-warning border-warning/20"
      case "seated":
        return "bg-primary/10 text-primary border-primary/20"
      case "cancelled":
        return "bg-destructive/10 text-destructive border-destructive/20"
      default:
        return "bg-muted text-muted-foreground border-border"
    }
  }

  const customerSegments = [
    {
      name: "VIP",
      slug: "vip",
      count: customers.filter(
        (c) => c.customerSegment?.toLowerCase() === "vip" || c.tier === "Platinum" || c.tier === "Gold",
      ).length,
      color: "bg-primary",
    },
    {
      name: "Regulars",
      slug: "regular",
      count: customers.filter((c) => c.customerSegment?.toLowerCase() === "regular" || c.tier === "Silver").length,
      color: "bg-success",
    },
    {
      name: "New",
      slug: "new",
      count: customers.filter((c) => c.customerSegment?.toLowerCase() === "new" || c.status === "new").length,
      color: "bg-info",
    },
    {
      name: "At Risk",
      slug: "inactive",
      count: customers.filter((c) => c.customerSegment?.toLowerCase() === "inactive" || c.status === "inactive").length,
      color: "bg-destructive",
    },
  ]

  // Function to handle submitting feedback
  const handleFeedbackFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target
    setFeedbackFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // Handler for changes in the feedback form
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingFeedback(true)
    try {
      const companyId = localStorage.getItem("companyId")

      const feedbackPayload = {
        companyId: Number.parseInt(companyId || "1"),
        customerName: feedbackFormData.customerName.trim(),
        rating: feedbackFormData.rating,
        comments: feedbackFormData.comments.trim(),
      }

      console.log("[v0] Submitting feedback:", feedbackPayload)

      // Use customerService to create feedback
      const response = await customerService.createFeedback(feedbackPayload as any)

      console.log("[v0] Feedback response:", response)

      // Add the new feedback to the list
      const newFeedback: CustomerFeedback = {
        feedbackId: response.feedbackId || Date.now(),
        customerId: response.customerId || 0,
        customerName: feedbackFormData.customerName,
        rating: feedbackFormData.rating,
        comments: feedbackFormData.comments,
        sentiment: feedbackFormData.rating >= 4 ? "Positive" : feedbackFormData.rating === 3 ? "Neutral" : "Negative",
        category: "General",
        createdAt: new Date(),
        status: "New",
      }

      setFeedbacks((prev) => [newFeedback, ...prev])

      toast({
        title: "Success",
        description: "Feedback submitted successfully",
      })

      // Reset form and close dialog
      setFeedbackFormData({
        companyId: Number.parseInt(companyId || "1"),
        customerName: "",
        rating: 5,
        comments: "",
      })
      setIsFeedbackDialogOpen(false)
    } catch (error: any) {
      console.error("[v0] Error submitting feedback:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      })
    } finally {
      setIsSubmittingFeedback(false)
    }
  }

  // Handler for adding a new feedback entry (This seems to be a duplicate or refined version of the above)
  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingFeedback(true)
    try {
      // Ensure rating is an integer
      const rating = Number.parseInt(feedbackFormData.rating.toString(), 10)
      if (isNaN(rating) || rating < 1 || rating > 5) {
        toast({
          title: "Validation Error",
          description: "Rating must be between 1 and 5.",
          variant: "destructive",
        })
        setIsSubmittingFeedback(false)
        return
      }

      const companyId = localStorage.getItem("companyId")

      const feedbackPayload = {
        companyId: Number.parseInt(companyId || "1"),
        customerName: feedbackFormData.customerName.trim(),
        rating: rating,
        comments: feedbackFormData.comments.trim(),
      }

      console.log("[v0] Submitting feedback (handleAddFeedback):", feedbackPayload)

      const response = await customerService.createFeedback(feedbackPayload as any)

      // Add the new feedback to the list
      const newFeedback: CustomerFeedback = {
        feedbackId: response.feedbackId || Date.now(),
        customerId: response.customerId || 0,
        customerName: feedbackFormData.customerName,
        rating: rating,
        comment: feedbackFormData.comments.trim(),
        comments: feedbackFormData.comments.trim(),
        sentiment: rating >= 4 ? "Positive" : rating === 3 ? "Neutral" : "Negative",
        category: "General",
        createdAt: new Date(),
        status: "New",
      }

      setFeedbacks((prev) => [newFeedback, ...prev])

      toast({
        title: "Feedback Added",
        description: `Feedback from ${feedbackFormData.customerName} has been recorded.`,
      })

      // Reset form and close dialog
      setFeedbackFormData({
        companyId: Number.parseInt(companyId || "1"),
        customerName: "",
        rating: 5,
        comments: "",
      })
      setIsFeedbackDialogOpen(false)
    } catch (error: any) {
      console.error("Error adding feedback:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to add feedback",
        variant: "destructive",
      })
    } finally {
      setIsSubmittingFeedback(false)
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-12">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{t("crmTitle")}</h1>
            <p className="text-muted-foreground">{t("crmSubtitle")}</p>
          </div>
          <div className="flex space-x-2">
            <div className="flex flex-wrap gap-2 md:gap-3">
              <Button
                variant="outline"
                onClick={handleRefreshCustomerData}
                disabled={isLoading || isLoadingAnalytics || isLoadingCampaigns || isLoadingLoyalty}
                className="border-border bg-transparent text-xs md:text-sm whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-1 md:mr-2 ${isLoading || isLoadingAnalytics || isLoadingCampaigns || isLoadingLoyalty ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              <Button
                variant="outline"
                onClick={handleSendWhatsApp}
                className="border-border bg-transparent text-xs md:text-sm whitespace-nowrap"
              >
                <Send className="h-4 w-4 mr-1 md:mr-2" />
                <span className="hidden sm:inline">Send Offers via WhatsApp</span>
                <span className="sm:hidden">WhatsApp</span>
              </Button>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-red-500 hover:bg-red-600 text-xs md:text-sm ml-auto">
                    <Plus className="mr-1 md:mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">{t("addCustomer")}</span>
                    <span className="sm:hidden">Add</span>
                  </Button>
                </DialogTrigger>
              <DialogContent className="sm:max-w-[525px]">
                <DialogHeader>
                  <DialogTitle>Add New Customer</DialogTitle>
                  <DialogDescription>Add a new customer to your database</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="firstName" className="text-right">
                        First Name *
                      </Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => setFormData((prev) => ({ ...prev, firstName: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="lastName" className="text-right">
                        Last Name *
                      </Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => setFormData((prev) => ({ ...prev, lastName: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="email" className="text-right">
                        {t("email")} *
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="phone" className="text-right">
                        {t("phone")} *
                      </Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="dateOfBirth" className="text-right">
                        Date of Birth
                      </Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        max={new Date().toISOString().split("T")[0]}
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="customerSegment" className="text-right">
                        Customer Segment
                      </Label>
                      <select
                        id="customerSegment"
                        value={formData.customerSegment}
                        onChange={(e) => setFormData((prev) => ({ ...prev, customerSegment: e.target.value }))}
                        className="col-span-3 border border-red-200 rounded px-2 py-2 focus:border-red-500"
                      >
                        <option value="Regular">Regular</option>
                        <option value="Premium">Premium</option>
                        <option value="VIP">VIP</option>
                        <option value="Corporate">Corporate</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="preferences" className="text-right">
                        Preferences
                      </Label>
                      <Input
                        id="preferences"
                        value={formData.preferences}
                        onChange={(e) => setFormData((prev) => ({ ...prev, preferences: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        placeholder="e.g., Window seating, No spicy food"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="loyaltyPoints" className="text-right">
                        Loyalty Points
                      </Label>
                      <Input
                        id="loyaltyPoints"
                        type="number"
                        value={formData.loyaltyPoints === 0 ? '' : formData.loyaltyPoints}
                        onChange={(e) => {
                          const value = e.target.value;
                          setFormData((prev) => ({ 
                            ...prev, 
                            loyaltyPoints: value === '' ? 0 : Number(value)
                          }))
                        }}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        min="0"
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="bg-red-500 hover:bg-red-600">
                      {t("addCustomer")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* CRM Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-2 border-primary/30 bg-card hover:shadow-lg transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">{t("totalCustomers")}</CardTitle>
              <div className="p-2 rounded-full bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{totalCustomers}</div>
              <p className="text-xs text-muted-foreground">+12% {t("fromLastMonth")}</p>
            </CardContent>
          </Card>
          <Card className="border-2 border-success/30 bg-card hover:shadow-lg transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Active Customers</CardTitle>
              <div className="p-2 rounded-full bg-success/10">
                <Users className="h-5 w-5 text-success" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{activeCustomers}</div>
              <p className="text-xs text-muted-foreground">
                {Math.round((activeCustomers / totalCustomers) * 100)}% of total
              </p>
            </CardContent>
          </Card>
          <Card className="border-2 border-warning/30 bg-card hover:shadow-lg transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">{t("loyaltyPointsIssued")}</CardTitle>
              <div className="p-2 rounded-full bg-warning/10">
                <Star className="h-5 w-5 text-warning" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{totalLoyaltyPoints.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">+8% {t("fromLastMonth")}</p>
            </CardContent>
          </Card>
          <Card className="border-2 border-destructive/30 bg-card hover:shadow-lg transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">{t("averageSpent")}</CardTitle>
              <div className="p-2 rounded-full bg-destructive/10">
                <Gift className="h-5 w-5 text-destructive" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{averageSpent.toFixed(0)}</div>
              <p className="text-xs text-muted-foreground">+15% {t("fromLastMonth")}</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue={activeTab} className="w-full space-y-6" onValueChange={(value) => setActiveTab(value)}>
          <TabsList className="bg-card border border-border p-1 h-auto flex-wrap justify-start">
            <TabsTrigger value="customers" className="flex items-center gap-2 px-4 py-2">
              <Users className="h-4 w-4" />
              Customers
            </TabsTrigger>
            <TabsTrigger value="reservations" className="flex items-center gap-2 px-4 py-2">
              <Calendar className="h-4 w-4" />
              Reservations
            </TabsTrigger>
            <TabsTrigger value="loyalty" className="flex items-center gap-2 px-4 py-2">
              <Gift className="h-4 w-4" />
              Loyalty & Rewards
            </TabsTrigger>
            <TabsTrigger value="marketing" className="flex items-center gap-2 px-4 py-2">
              <Bell className="h-4 w-4" />
              Marketing
            </TabsTrigger>
            <TabsTrigger value="feedback" className="flex items-center gap-2 px-4 py-2">
              <MessageSquare className="h-4 w-4" />
              Feedback
            </TabsTrigger>
            <TabsTrigger value="reporting" className="flex items-center gap-2 px-4 py-2">
              <BarChart2 className="h-4 w-4" />
              Reporting
            </TabsTrigger>
          </TabsList>

          <TabsContent value="customers" className="space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle>Customer Directory</CardTitle>
                    <CardDescription>Manage your customer database and segments</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative w-full md:w-64">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="search"
                        placeholder="Search customers..."
                        className="pl-8 bg-background border-border"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-[130px] bg-background border-border">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="new">New</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={tierFilter} onValueChange={setTierFilter}>
                      <SelectTrigger className="w-[100px] bg-background border-border">
                        <SelectValue placeholder="Tier" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Tiers</SelectItem>
                        <SelectItem value="Bronze">Bronze</SelectItem>
                        <SelectItem value="Silver">Silver</SelectItem>
                        <SelectItem value="Gold">Gold</SelectItem>
                        <SelectItem value="Platinum">Platinum</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  {customerSegments.map((segment) => (
                    <Card
                      key={segment.name}
                      className={`p-4 border-border bg-card/50 hover:bg-card transition-colors cursor-pointer ${segmentFilter === segment.slug ? "ring-2 ring-primary" : ""}`}
                      onClick={() => setSegmentFilter(segmentFilter === segment.slug ? "all" : segment.slug)}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-10 h-10 rounded-full ${segment.color} flex items-center justify-center text-white`}
                        >
                          {segment.name === "VIP" && <Star className="h-5 w-5" />}
                          {segment.name === "Regulars" && <Users className="h-5 w-5" />}
                          {segment.name === "New" && <UserPlus className="h-5 w-5" />}
                          {segment.name === "At Risk" && <AlertTriangle className="h-5 w-5" />}
                        </div>
                        <div>
                          <div className="font-bold text-lg">{segment.count}</div>
                          <div className="text-sm text-muted-foreground capitalize">{segment.name}</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>

                <div className="rounded-md border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <UITable>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Customer</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Tier & Points</TableHead>
                          <TableHead>Activity</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {isLoading ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-10">
                              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary/50" />
                              <p className="mt-2 text-muted-foreground">Loading customers...</p>
                            </TableCell>
                          </TableRow>
                        ) : filteredCustomers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-10">
                              <Users className="h-8 w-8 mx-auto text-muted-foreground/50" />
                              <p className="mt-2 text-muted-foreground">No customers found</p>
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredCustomers.map((customer) => (
                            <TableRow key={customer.customerId} className="hover:bg-muted/30">
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center font-bold text-xs">
                                    {customer.firstName[0]}
                                    {customer.lastName[0]}
                                  </div>
                                  <div>
                                    <div className="font-medium">
                                      {customer.firstName} {customer.lastName}
                                    </div>
                                    <Badge
                                      variant="outline"
                                      className={cn("mt-1 text-[10px]", getStatusColor(customer.status))}
                                    >
                                      {customer.status?.toUpperCase()}
                                    </Badge>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1 text-xs">
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Mail className="h-3 w-3" /> {customer.email}
                                  </div>
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Phone className="h-3 w-3" /> {customer.phone}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <Badge variant="outline" className={cn("w-fit", getTierColor(customer.tier))}>
                                    {customer.tier}
                                  </Badge>
                                  <span className="text-xs font-medium">{customer.loyaltyPoints} pts</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1 text-xs">
                                  <span className="text-muted-foreground">
                                    Last: {formatDate(customer.lastOrderDate)}
                                  </span>
                                  <span className="text-muted-foreground">Orders: {customer.totalOrders}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => handleEditCustomer(customer)}>
                                      <Edit className="mr-2 h-4 w-4" /> Edit Profile
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleSendPromotion(customer)}>
                                      <Gift className="mr-2 h-4 w-4" /> Send Reward
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={() => handleDeleteCustomer(customer.customerId)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </UITable>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reservations" className="space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle>Reservations & Bookings</CardTitle>
                    <CardDescription>Track table bookings and seating preferences</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-border bg-transparent"
                      onClick={handleExportReservations}
                      disabled={reservations.length === 0}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export CSV
                    </Button>
                    <Dialog open={isReservationDialogOpen} onOpenChange={setIsReservationDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary hover:bg-primary/90">
                          <CalendarCheck className="mr-2 h-4 w-4" />
                          New Reservation
                        </Button>
                      </DialogTrigger>
                    <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
  <DialogHeader className="pb-2">
    <DialogTitle className="text-lg">Create New Reservation</DialogTitle>
    <DialogDescription className="text-sm">
      Create a new reservation. All fields marked with * are required.
    </DialogDescription>
  </DialogHeader>
  <form onSubmit={handleCreateReservation} className="space-y-3">
    <div className="space-y-1.5">
      <Label className="text-xs">Select Customer *</Label>
      <Select
        value={reservationFormData.customerId?.toString() || "new"}
        onValueChange={(value) => {
          if (value === "new") {
            setReservationFormData((prev) => ({
              ...prev,
              customerId: undefined,
              customerName: "",
            }))
          } else {
            const customer = customers.find((c) => c.customerId.toString() === value)
            setReservationFormData((prev) => ({
              ...prev,
              customerId: Number.parseInt(value),
              customerName: customer ? `${customer.firstName} ${customer.lastName}` : "",
            }))
          }
        }}
      >
        <SelectTrigger className="h-8">
          <SelectValue placeholder="Search or select customer" />
        </SelectTrigger>
        <SelectContent className="max-h-[200px]">
          <div className="p-1.5 border-b border-border bg-muted/20">
            <div className="relative">
              <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Filter customers..."
                className="pl-7 h-7 text-xs"
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <SelectItem value="new">New Customer / Guest</SelectItem>
          {customers
            .filter(
              (c) =>
                `${c.firstName} ${c.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.phone.includes(searchTerm),
            )
            .slice(0, 8) // Reduced from 10 to 8
            .map((customer) => (
              <SelectItem key={customer.customerId} value={customer.customerId.toString()}>
                {customer.firstName} {customer.lastName} ({customer.phone})
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </div>

    {!reservationFormData.customerId && (
      <div className="space-y-1.5">
        <Label className="text-xs">Guest Name *</Label>
        <Input
          value={reservationFormData.customerName}
          onChange={(e) =>
            setReservationFormData((prev) => ({ ...prev, customerName: e.target.value }))
          }
          required
          placeholder="Enter guest name"
          className="h-8"
        />
      </div>
    )}

    <div className="space-y-1.5">
      <Label className="text-xs">Select Table *</Label>
      <Select
        value={reservationFormData.tableNumber || "none"}
        onValueChange={(value) => {
          if (value === "none") {
            setReservationFormData((prev) => ({
              ...prev,
              tableNumber: "",
            }))
          } else {
            setReservationFormData((prev) => ({
              ...prev,
              tableNumber: value,
            }))
          }
        }}
        disabled={isLoadingTables}
      >
        <SelectTrigger className="h-8">
          <SelectValue placeholder={isLoadingTables ? "Loading tables..." : "Select a table"} />
        </SelectTrigger>
        <SelectContent className="max-h-[200px]">
          <SelectItem value="none">No table (Walk-in)</SelectItem>
          {availableTables.map((table) => (
            <SelectItem key={table.id} value={table.tableNumber}>
              {table.tableNumber} - {table.capacity} seats ({table.status})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>

    <div className="space-y-1.5">
      <Label className="text-xs">Party Size *</Label>
      <Input
        type="number"
        value={reservationFormData.partySize}
        onChange={(e) =>
          setReservationFormData((prev) => ({
            ...prev,
            partySize: Number(e.target.value) || 2,
          }))
        }
        min="1"
        max="20"
        required
        className="h-8"
      />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label className="text-xs">Reservation From *</Label>
        <Input
          type="datetime-local"
          value={formatDateTimeLocal(reservationFormData.reservationFrom)}
          onChange={(e) =>
            setReservationFormData((prev) => ({ ...prev, reservationFrom: e.target.value }))
          }
          required
          className="h-8"
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Reservation To *</Label>
        <Input
          type="datetime-local"
          value={formatDateTimeLocal(reservationFormData.reservationTo)}
          onChange={(e) =>
            setReservationFormData((prev) => ({ ...prev, reservationTo: e.target.value }))
          }
          required
          className="h-8"
        />
      </div>
    </div>
    
    <div className="space-y-1.5">
      <Label className="text-xs">Status</Label>
      <Select
        value={reservationFormData.status}
        onValueChange={(value) =>
          setReservationFormData((prev) => ({ ...prev, status: value as any }))
        }
      >
        <SelectTrigger className="h-8">
          <SelectValue placeholder="Select status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="pending">Pending</SelectItem>
          <SelectItem value="confirmed">Confirmed</SelectItem>
          <SelectItem value="seated">Seated</SelectItem>
          <SelectItem value="cancelled">Cancelled</SelectItem>
        </SelectContent>
      </Select>
    </div>
    
    <div className="space-y-1.5">
      <Label className="text-xs">Special Requests</Label>
      <Input
        value={reservationFormData.specialRequests || ""}
        onChange={(e) =>
          setReservationFormData((prev) => ({ ...prev, specialRequests: e.target.value }))
        }
        placeholder="Any special requests or notes"
        className="h-8"
      />
    </div>
    
    <div className="space-y-1.5">
      <Label className="text-xs">Cancellation Preference (Optional)</Label>
      <Input
        value={reservationFormData.cancellationPreference || ""}
        onChange={(e) =>
          setReservationFormData((prev) => ({ ...prev, cancellationPreference: e.target.value }))
        }
        placeholder="e.g., 24 hours notice required"
        className="h-8"
      />
    </div>
    
    <DialogFooter className="pt-2">
      <Button type="submit" disabled={isLoadingTables} className="h-8 px-4 text-sm">
        Create Reservation
      </Button>
    </DialogFooter>
  </form>
</DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <UITable>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Customer</TableHead>
                          <TableHead>Date & Time</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Table</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Notes</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reservations.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-10">
                              <Calendar className="h-8 w-8 mx-auto text-muted-foreground/50" />
                              <p className="mt-2 text-muted-foreground">No reservations found</p>
                            </TableCell>
                          </TableRow>
                        ) : (
                          reservations.map((res) => (
                            <TableRow key={res.reservationId} className="hover:bg-muted/30">
                              <TableCell className="font-medium">
                                {res.customerName}
                                <div className="text-[10px] text-muted-foreground">{res.customerPhone}</div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span>{formatDateTime(res.reservationFrom || res.reservationDate)}</span>
                                  <span className="text-xs text-muted-foreground">
                                    to {formatDateTime(res.reservationTo || res.reservationDate)}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {(() => {
                                  const from = new Date(res.reservationFrom || res.reservationDate)
                                  const to = new Date(res.reservationTo || res.reservationDate)
                                  const diffHours = (to.getTime() - from.getTime()) / (1000 * 60 * 60)
                                  return `${diffHours.toFixed(1)}h`
                                })()}
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary" className="font-mono bg-muted border-border">
                                  {res.tableNumber || "Unassigned"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={cn("capitalize", getReservationStatusColor(res.status))}
                                >
                                  {res.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <span className="text-xs text-muted-foreground truncate max-w-[150px] inline-block">
                                  {res.specialRequests || "-"}
                                </span>
                              </TableCell>
                              <TableCell className="text-right">
                                {/* Only show dropdown menu for non-cancelled reservations */}
                                {res.status.toLowerCase() !== "cancelled" ? (
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      {/* Only show Assign Table button for non-cancelled reservations */}
                                      <DropdownMenuItem
                                        onClick={() => {
                                          setSelectedReservation(res)
                                          setIsAssignTableDialogOpen(true)
                                          fetchAvailableTables()
                                        }}
                                      >
                                        Assign Table
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      
                                      {/* Show Confirm Reservation only for pending reservations */}
                                      {res.status.toLowerCase() === "pending" && (
                                        <DropdownMenuItem onClick={() => handleConfirmReservation(res.reservationId)}>
                                          Confirm Reservation
                                        </DropdownMenuItem>
                                      )}
                                      
                                      {/* Show Complete Reservation only for confirmed reservations */}
                                      {res.status.toLowerCase() === "confirmed" && (
                                        <DropdownMenuItem onClick={() => handleCompleteReservation(res.reservationId)}>
                                          Complete Reservation
                                        </DropdownMenuItem>
                                      )}
                                      
                                      {/* Only show separator if there are conditional items above */}
                                      {(res.status.toLowerCase() === "pending" || res.status.toLowerCase() === "confirmed") && (
                                        <DropdownMenuSeparator />
                                      )}
                                      
                                      {/* Cancel button - always show for non-cancelled reservations */}
                                      <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onClick={() => handleCancelReservation(res.reservationId)}
                                      >
                                        Cancel Reservation
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                ) : (
                                  // For cancelled reservations, show a disabled button or nothing
                                  <Button variant="ghost" size="icon" disabled className="opacity-50 cursor-not-allowed">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </UITable>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="loyalty" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {/* Loyalty Metrics */}
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Earned</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{calculateLoyaltyMetrics().totalEarned.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground mt-1">points</p>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Redeemed</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    {calculateLoyaltyMetrics().totalRedeemed.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">points</p>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Current Balance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {calculateLoyaltyMetrics().currentBalance.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">points</p>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Redemption Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{calculateLoyaltyMetrics().redemptionRate}%</div>
                  <p className="text-xs text-muted-foreground mt-1">utilization</p>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{calculateLoyaltyMetrics().transactionCount}</div>
                  <p className="text-xs text-muted-foreground mt-1">recorded</p>
                </CardContent>
              </Card>
            </div>

            {/* Loyalty Tabs - Transactions and Earning Rules */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle>Loyalty Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-end mb-4">
                  <Dialog open={isNewRuleDialogOpen} onOpenChange={setIsNewRuleDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="bg-primary hover:bg-primary/90">
                        <Plus className="h-3 w-3 mr-1" /> Add Earning Rule
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px]">
                      <DialogHeader>
                        <DialogTitle>Create New Earning Rule</DialogTitle>
                        <DialogDescription>Add a new loyalty earning rule for a customer segment</DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="segment">Customer Segment *</Label>
                          <Input
                            id="segment"
                            type="text"
                            placeholder="e.g., Regular, VIP, Premium"
                            value={newRuleFormData.customerSegment}
                            onChange={(e) =>
                              setNewRuleFormData({ ...newRuleFormData, customerSegment: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="points-multiplier">Points Multiplier</Label>
                          <Input
                            id="points-multiplier"
                            type="number"
                            placeholder="e.g., 1.5"
                            value={newRuleFormData.pointsMultiplier}
                            onChange={(e) =>
                              setNewRuleFormData({
                                ...newRuleFormData,
                                pointsMultiplier: Number.parseFloat(e.target.value) || 0,
                              })
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="amount-per-point">Amount per Point ($)</Label>
                          <Input
                            id="amount-per-point"
                            type="number"
                            placeholder="e.g., 0.01"
                            value={newRuleFormData.amountPerPoint}
                            onChange={(e) =>
                              setNewRuleFormData({
                                ...newRuleFormData,
                                amountPerPoint: Number.parseFloat(e.target.value) || 0,
                              })
                            }
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsNewRuleDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleCreateEarningRule} className="bg-primary hover:bg-primary/90">
                          Create Rule
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                <Tabs value={loyaltyActiveTab} onValueChange={setLoyaltyActiveTab} className="space-y-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="transactions">Transactions</TabsTrigger>
                    <TabsTrigger value="rules">Earning Rules</TabsTrigger>
                  </TabsList>

                  {/* Transactions Tab */}
                  <TabsContent value="transactions" className="space-y-4">
                    {isLoadingLoyalty ? (
                      <div className="flex justify-center py-8">
                        <div className="text-muted-foreground">Loading transactions...</div>
                      </div>
                    ) : loyaltyTransactions.length === 0 ? (
                      <div className="flex justify-center py-8">
                        <div className="text-muted-foreground">No loyalty transactions yet</div>
                      </div>
                    ) : (
                      <div className="rounded-md border border-border overflow-hidden">
                        <UITable>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Customer Name</TableHead>
                              <TableHead>Customer ID</TableHead>
                              <TableHead>Order ID</TableHead>
                              <TableHead>Points</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Date</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {loyaltyTransactions.map((txn) => (
                              <TableRow key={txn.loyaltyTransactionId}>
                                <TableCell className="font-medium">{txn.customerName}</TableCell>
                                <TableCell>{txn.customerId}</TableCell>
                                <TableCell>{txn.orderId}</TableCell>
                                <TableCell>
                                  <Badge
                                    variant={txn.transactionType === "Earned" ? "default" : "secondary"}
                                    className={
                                      txn.transactionType === "Earned"
                                        ? "bg-green-500 hover:bg-green-600 text-white"
                                        : "bg-orange-500 hover:bg-orange-600 text-white"
                                    }
                                  >
                                    {txn.points} pts
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span
                                    className={
                                      txn.transactionType === "Earned"
                                        ? "text-green-600 font-medium"
                                        : "text-orange-600 font-medium"
                                    }
                                  >
                                    {txn.transactionType}
                                  </span>
                                </TableCell>
                                <TableCell>{formatDate(txn.createdAt)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </UITable>
                      </div>
                    )}
                  </TabsContent>

                  {/* Earning Rules Tab */}
                  <TabsContent value="rules" className="space-y-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold">Earning Rules</h3>
                    </div>

                    {isLoadingLoyalty ? (
                      <div className="flex justify-center py-8">
                        <div className="text-muted-foreground">Loading rules...</div>
                      </div>
                    ) : loyaltyEarningRules.length === 0 ? (
                      <div className="flex justify-center py-8">
                        <div className="text-muted-foreground">No earning rules configured</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {loyaltyEarningRules.map((rule) => (
                          <Card
                            key={rule.loyaltyEarningRuleId}
                            className="bg-gradient-to-br from-orange-50 to-amber-50 border-border"
                          >
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-base">{rule.customerSegment}</CardTitle>
                                <div className="flex gap-1">
                                  <Button
                                    size="icon"
                                    variant="outline"
                                    className="h-7 w-7 bg-transparent"
                                    onClick={() => handleEditEarningRule(rule)}
                                  >
                                    <Edit className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="destructive"
                                    className="h-7 w-7"
                                    onClick={() => handleDeleteEarningRule(rule)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Points Multiplier:</span>
                                <Badge className="bg-orange-600">
                                  {rule.pointsMultiplier !== undefined && rule.pointsMultiplier !== null
                                    ? rule.pointsMultiplier
                                    : "N/A"}
                                </Badge>
                              </div>
                              {rule.amountPerPoint ? (
                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-muted-foreground">Amount per Point:</span>
                                  <span className="text-sm font-medium">${rule.amountPerPoint.toFixed(2)}</span>
                                </div>
                              ) : null}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="marketing" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <Card className="lg:col-span-1 border-border">
                <CardHeader>
                  <CardTitle>Channels</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start border-border bg-transparent">
                    <Mail className="mr-2 h-4 w-4 text-primary" /> Email Marketing
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-border bg-transparent">
                    <MessageSquare className="mr-2 h-4 w-4 text-success" /> SMS Campaigns
                  </Button>
                  <Button variant="outline" className="w-full justify-start border-border bg-transparent">
                    <Bell className="mr-2 h-4 w-4 text-warning" /> Push Notifications
                  </Button>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3 border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Campaign Management</CardTitle>
                      <CardDescription>Create and track your marketing efforts</CardDescription>
                    </div>
                    <Button
                      className="bg-primary hover:bg-primary/90"
                      onClick={() => {
                        setSelectedCampaign(null)
                        setShowCampaignDialog(true)
                      }}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Create Campaign
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border border-border overflow-hidden">
                    <UITable>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Campaign Name</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Target Audience</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Performance</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {isLoadingCampaigns ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-10">
                              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary/50" />
                              <p className="mt-2 text-muted-foreground">Loading campaigns...</p>
                            </TableCell>
                          </TableRow>
                        ) : campaigns.length > 0 ? (
                          campaigns.map((row) => (
                            <TableRow key={row.campaignId || row.id} className="hover:bg-muted/30">
                              <TableCell className="font-medium text-sm">{row.campaignName || row.title}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="font-normal text-[10px]">
                                  {row.campaignType || row.type}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {row.audience || "All Customers"}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  className={cn(
                                    "text-[10px] font-normal text-primary",
                                    row.status === "Running" || row.status === "Scheduled"
                                      ? "bg-success"
                                      : "bg-muted text-muted-foreground",
                                  )}
                                >
                                  {row.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-xs">
                                {row.openRate ? (
                                  <div className="flex items-center gap-1">
                                    <BarChart2 className="h-3 w-3 text-primary" /> {row.openRate} open rate
                                  </div>
                                ) : (
                                  "-"
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedCampaign(row)
                                      setShowCampaignDialog(true)
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-destructive bg-transparent"
                                    onClick={() => handleDeleteCampaign(row.campaignId)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                              {isLoadingCampaigns ? "Loading campaigns..." : "No campaigns found"}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </UITable>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="feedback" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">Average Rating</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold flex items-center gap-2">
                    4.8 <Star className="h-5 w-5 fill-yellow-500 text-yellow-500" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">Positive Sentiment</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-success">92%</div>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">Negative Sentiment</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-destructive">8%</div>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardContent className="col-span-1 md:col-span-2 p-0">
                  <div className="bg-primary/5 rounded-lg border border-primary/10 p-4 h-full flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-sm">Automated Surveys</h4>
                      <p className="text-xs text-muted-foreground">Send feedback request after every order.</p>
                    </div>
                    <Button size="sm" variant="outline" className="bg-background border-border">
                      Configure
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Customer Reviews & Feedback</CardTitle>
                  <CardDescription>Monitor and respond to customer sentiment</CardDescription>
                </div>
                <Dialog open={isFeedbackDialogOpen} onOpenChange={setIsFeedbackDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-primary/90">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Feedback
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Add Customer Feedback</DialogTitle>
                      <DialogDescription>
                        Record new customer feedback to help improve service quality.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddFeedback} className="space-y-4">
                      <div className="grid gap-2">
                        <Label htmlFor="customerName">Customer Name *</Label>
                        <Input
                          id="customerName"
                          name="customerName"
                          value={feedbackFormData.customerName}
                          onChange={handleFeedbackFormChange}
                          placeholder="Enter customer name"
                          required
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="rating">Rating (1-5) *</Label>
                        <div className="flex gap-2 items-center">
                          <div className="w-full sm:w-auto">
                            <Select
                              value={feedbackFormData.rating.toString()}
                              onValueChange={(v) =>
                                setFeedbackFormData((prev) => ({
                                  ...prev,
                                  rating: Number.parseInt(v),
                                }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select rating" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">1 - Poor</SelectItem>
                                <SelectItem value="2">2 - Fair</SelectItem>
                                <SelectItem value="3">3 - Good</SelectItem>
                                <SelectItem value="4">4 - Very Good</SelectItem>
                                <SelectItem value="5">5 - Excellent</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={cn(
                                  "h-5 w-5 cursor-pointer transition-colors",
                                  i < feedbackFormData.rating
                                    ? "fill-yellow-500 text-yellow-500"
                                    : "text-muted hover:text-yellow-500",
                                )}
                                onClick={() =>
                                  setFeedbackFormData((prev) => ({
                                    ...prev,
                                    rating: i + 1,
                                  }))
                                }
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="comments">Comments *</Label>
                        <textarea
                          id="comments"
                          name="comments"
                          value={feedbackFormData.comments}
                          onChange={handleFeedbackFormChange}
                          placeholder="Enter customer comments..."
                          required
                          className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                        />
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsFeedbackDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={isSubmittingFeedback}
                          className="bg-primary hover:bg-primary/90"
                        >
                          {isSubmittingFeedback ? "Submitting..." : "Submit Feedback"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {feedbacks.map((item) => (
                    <div
                      key={item.feedbackId}
                      className="p-4 rounded-lg border border-border hover:bg-muted/30 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center font-bold text-xs">
                            {item.customerName[0]}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{item.customerName}</p>
                            <div className="flex gap-0.5">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={cn(
                                    "h-3 w-3",
                                    i < item.rating ? "fill-yellow-500 text-yellow-500" : "text-muted",
                                  )}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] flex items-center gap-1 px-2",
                            item.sentiment === "Positive"
                              ? "border-success/20 text-success bg-success/5"
                              : item.sentiment === "Negative"
                                ? "border-destructive/20 text-destructive bg-destructive/5"
                                : "border-border text-muted-foreground bg-muted/5",
                          )}
                        >
                          {item.sentiment === "Positive" ? (
                            <ThumbsUp className="h-2 w-2" />
                          ) : item.sentiment === "Negative" ? (
                            <ThumbsDown className="h-2 w-2" />
                          ) : null}
                          {item.sentiment}
                        </Badge>
                      </div>
                      <div className="bg-card/50 rounded-md p-3 my-3 border border-border/50">
                        <p className="text-sm text-foreground">
                          {item.comment || item.comments || "No comment provided"}
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">{formatDate(item.createdAt)}</span>
                        <div className="flex gap-2">
                          <Badge variant="outline" className="text-[10px] bg-muted">
                            {item.category || "General"}
                          </Badge>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-primary hover:text-primary/80">
                            Respond
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reporting" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Customer Lifetime Value (LTV)
                  </CardTitle>
                  <CardDescription>Average revenue generated per customer over time</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] mt-4">
                  {isLoadingAnalytics ? (
                    <div className="flex items-center justify-center h-full">
                      <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : lifetimeValueData.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No lifetime value data available
                    </div>
                  ) : (
                    <ChartContainer
                      config={{
                        ...chartConfig,
                        ltv: {
                          label: "Lifetime Value",
                          color: "hsl(var(--chart-1))",
                        },
                      }}
                      className="h-full w-full"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={lifetimeValueData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                          <XAxis
                            dataKey="customerName"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                          />
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              borderColor: "hsl(var(--border))",
                              borderRadius: "6px",
                              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
                            }}
                          />
                          <Bar
                            dataKey="lifetimeValue"
                            fill="hsl(var(--primary))"
                            radius={[4, 4, 0, 0]}
                            activeBar={{
                              fill: "hsl(var(--primary))",
                              stroke: "hsl(var(--primary))",
                              strokeWidth: 2,
                            }}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5 text-success" />
                    Retention Analytics
                  </CardTitle>
                  <CardDescription>Percentage of customers returning after their first visit</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] mt-4">
                  {retentionData.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No retention data available
                    </div>
                  ) : (
                    <ChartContainer
                      config={{
                        ...chartConfig,
                        retention: {
                          label: "Retention Rate",
                          color: "hsl(var(--chart-2))",
                        },
                      }}
                      className="h-full w-full"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={retentionData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                          <XAxis
                            dataKey="customerName"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                          />
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              borderColor: "hsl(var(--border))",
                              borderRadius: "6px",
                              boxShadow: "0 4px 12px rgba(19, 19, 221, 0.91)",
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="orderCount"
                            stroke="hsl(var(--primary))"
                            strokeWidth={3}
                            dot={{
                              r: 5,
                              fill: "hsl(var(--primary))",
                              stroke: "hsl(var(--background))",
                              strokeWidth: 2,
                            }}
                            activeDot={{
                              r: 7,
                              fill: "hsl(var(--primary))",
                              stroke: "hsl(var(--background))",
                              strokeWidth: 3,
                            }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Churn Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-destructive">12.5%</div>
                  <p className="text-xs text-muted-foreground">-2.1% from last month</p>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Acquisition Cost</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">₹145.00</div>
                  <p className="text-xs text-muted-foreground">+₹12.00 from last month</p>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Campaign ROI</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold text-success">4.2x</div>
                    <p className="text-xs text-muted-foreground">Average across 3 campaigns</p>
                  </div>
                  <Target className="h-8 w-8 text-primary/20" />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={isAssignTableDialogOpen} onOpenChange={setIsAssignTableDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Table</DialogTitle>
            <DialogDescription>Select a table for {selectedReservation?.customerName}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2 py-4">
            {isLoadingTables ? (
              <div className="col-span-4 text-center py-4">Loading available tables...</div>
            ) : availableTables.length > 0 ? (
              availableTables.map((table) => (
                <Button
                  key={table.id}
                  variant={selectedReservation?.tableNumber === table.tableNumber ? "default" : "outline"}
                  onClick={() =>
                    selectedReservation && handleAssignTable(selectedReservation.reservationId, table.tableNumber)
                  }
                  className="flex flex-col items-center gap-1"
                >
                  <span>{table.tableNumber}</span>
                  <span className="text-xs opacity-70">{table.status}</span>
                </Button>
              ))
            ) : (
              <div className="col-span-4 text-center py-4 text-muted-foreground">No tables available</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle>Edit Customer Profile</DialogTitle>
            <DialogDescription>
              Update the details for {formData.firstName} {formData.lastName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateCustomer}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-firstName" className="text-right">
                  First Name *
                </Label>
                <Input
                  id="edit-firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, firstName: e.target.value }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-lastName" className="text-right">
                  Last Name *
                </Label>
                <Input
                  id="edit-lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, lastName: e.target.value }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-email" className="text-right">
                  {t("email")} *
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-phone" className="text-right">
                  {t("phone")} *
                </Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  required
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-dateOfBirth" className="text-right">
                  Date of Birth
                </Label>
                <Input
                  id="edit-dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-customerSegment" className="text-right">
                  Customer Segment
                </Label>
                <select
                  id="edit-customerSegment"
                  value={formData.customerSegment}
                  onChange={(e) => setFormData((prev) => ({ ...prev, customerSegment: e.target.value }))}
                  className="col-span-3 border border-red-200 rounded px-2 py-2 focus:border-red-500"
                >
                  <option value="Regular">Regular</option>
                  <option value="Premium">Premium</option>
                  <option value="VIP">VIP</option>
                  <option value="Corporate">Corporate</option>
                </select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-preferences" className="text-right">
                  Preferences
                </Label>
                <Input
                  id="edit-preferences"
                  value={formData.preferences}
                  onChange={(e) => setFormData((prev) => ({ ...prev, preferences: e.target.value }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  placeholder="e.g., Window seating, No spicy food"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-loyaltyPoints" className="text-right">
                  Loyalty Points
                </Label>
                <Input
                  id="edit-loyaltyPoints"
                  type="number"
                  value={formData.loyaltyPoints}
                  onChange={(e) => setFormData((prev) => ({ ...prev, loyaltyPoints: Number(e.target.value) || 0 }))}
                  className="col-span-3 border-red-200 focus:border-red-500"
                  min="0"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-red-500 hover:bg-red-600">
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Earning Rule Dialog */}
      <Dialog open={isEditRuleDialogOpen} onOpenChange={setIsEditRuleDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Earning Rule</DialogTitle>
            <DialogDescription>Update the earning rule for '{editingRule?.customerSegment}' segment</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-points-multiplier">Points Multiplier</Label>
              <Input
                id="edit-points-multiplier"
                type="number"
                value={editRuleFormData.pointsMultiplier}
                onChange={(e) =>
                  setEditRuleFormData({
                    ...editRuleFormData,
                    pointsMultiplier: Number.parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-amount-per-point">Amount per Point ($)</Label>
              <Input
                id="edit-amount-per-point"
                type="number"
                value={editRuleFormData.amountPerPoint}
                onChange={(e) =>
                  setEditRuleFormData({
                    ...editRuleFormData,
                    amountPerPoint: Number.parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditRuleDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateEarningRule} className="bg-primary hover:bg-primary/90">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Campaign Dialog */}
      <CampaignDialog
        isOpen={showCampaignDialog}
        onClose={() => {
          setShowCampaignDialog(false)
          setSelectedCampaign(null)
        }}
        onSubmit={selectedCampaign ? handleUpdateCampaign : handleCreateCampaign}
        initialData={selectedCampaign}
        isLoading={campaignLoading}
      />

      {/* Feedback Dialog (This is the dialog that was moved and updated) */}
      <Dialog open={isFeedbackDialogOpen} onOpenChange={setIsFeedbackDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Customer Feedback</DialogTitle>
            <DialogDescription>Record new customer feedback to help improve service quality.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddFeedback} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="customerName">Customer Name *</Label>
              <Input
                id="customerName"
                name="customerName"
                value={feedbackFormData.customerName}
                onChange={handleFeedbackFormChange}
                placeholder="Enter customer name"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rating">Rating (1-5) *</Label>
              <div className="flex gap-2 items-center">
                <div className="w-full sm:w-auto">
                  <Select
                    value={feedbackFormData.rating.toString()}
                    onValueChange={(v) =>
                      setFeedbackFormData((prev) => ({
                        ...prev,
                        rating: Number.parseInt(v),
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select rating" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - Poor</SelectItem>
                      <SelectItem value="2">2 - Fair</SelectItem>
                      <SelectItem value="3">3 - Good</SelectItem>
                      <SelectItem value="4">4 - Very Good</SelectItem>
                      <SelectItem value="5">5 - Excellent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "h-5 w-5 cursor-pointer transition-colors",
                        i < feedbackFormData.rating
                          ? "fill-yellow-500 text-yellow-500"
                          : "text-muted hover:text-yellow-500",
                      )}
                      onClick={() =>
                        setFeedbackFormData((prev) => ({
                          ...prev,
                          rating: i + 1,
                        }))
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="comments">Comments *</Label>
              <textarea
                id="comments"
                name="comments"
                value={feedbackFormData.comments}
                onChange={handleFeedbackFormChange}
                placeholder="Enter customer comments..."
                required
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFeedbackDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmittingFeedback} className="bg-primary hover:bg-primary/90">
                {isSubmittingFeedback ? "Submitting..." : "Submit Feedback"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CRM