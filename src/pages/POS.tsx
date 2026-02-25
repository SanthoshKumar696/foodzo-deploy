"use client"

import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import type React from "react"
import axios from "axios"
import { companyService } from "../services/companyService";

import { usePOS, type MenuItem, type Modifier, type SelectedAddOn, type Table } from "../contexts/POSContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "../contexts/AuthContext"
import MenuService, { type MenuItemAPI } from "../services/menuService"
import { getSpiceLevelInfo, getSpiceLevelColorClass } from "../utils/spiceLevelUtils"
import { orderService } from "../services/OrderService"
import { CustomerService } from "../services/customerService"
import {
  Plus,
  Minus,
  Trash2,
  Leaf,
  Drumstick,
  X,
  Users,
  Clock,
  Eye,
  RefreshCw,
  Package,
  Coffee,
  Home,
  Utensils,
  Wine,
  Palmtree,
  MapPin,
  Snowflake,
  Fan,
  Printer,
  MoreVertical,
  ShoppingCart,
  Send,
  CheckCircle,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { useTableService } from "../services/TableService"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTheme } from "../components/theme-provider"
import { Checkbox } from "@/components/ui/checkbox"
import { getCompanyId } from "../api/api";

export default function POSPage() {
  const { state, addToCart, removeFromCart, updateQuantity, clearCart, selectTable, setTables } = usePOS()
  const { theme } = useTheme()
  const { toast } = useToast()
  const { hasPermission, user: _user } = useAuth()

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedType, setSelectedType] = useState("all")
  const [orderType, setOrderType] = useState<"dine-in" | "takeaway" | "delivery">("dine-in")
  const [showTableSelection, setShowTableSelection] = useState(false)
  const [zones, setZones] = useState<any[]>([])
  const [apiTables, setApiTables] = useState<any[]>([])
  const [selectedTableZone, setSelectedTableZone] = useState<string | null>(null)
  const [showCustomerDialog, setShowCustomerDialog] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [, setSelectedOrderId] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState("")
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone: "",
    address: "",
  })
  const [customerPhoneInput, setCustomerPhoneInput] = useState("")
  const [customerNameInput, setCustomerNameInput] = useState("")
  const [searchingCustomer, setSearchingCustomer] = useState(false)
  const [customerNotFound, setCustomerNotFound] = useState(false)
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [customerLookupTab, setCustomerLookupTab] = useState<"phone" | "name">("phone")
  const [showCustomerLookup, setShowCustomerLookup] = useState(false)

  const [apiMenuItems, setApiMenuItems] = useState<MenuItem[]>([])
  const [isLoadingMenu, setIsLoadingMenu] = useState(false)
  const [, setCategories] = useState<string[]>(["All"])
  const [apiCategories, setApiCategories] = useState<any[]>([])
  const [, setApiSpiceLevels] = useState<any[]>([])
  const [isLoadingCategories, setIsLoadingCategories] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showOrderDetails, setShowOrderDetails] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null)
  const [specialInstructions, setSpecialInstructions] = useState("")
  const [paymentMethod] = useState<"Gpay" | "Cash">("Cash")
  const [isProcessingOrder, setIsProcessingOrder] = useState(false)
  const [discountPercentage, setDiscountPercentage] = useState<number>(0)

  // Add payment method state
  const [paymentMethods, setPaymentMethods] = useState({
    cash: false,
    upi: false,
    card: false,
  })

  // Mobile-specific state for Current Order collapse
  const [isCurrentOrderCollapsed, setIsCurrentOrderCollapsed] = useState(false)
  const [showItemAddedNotification, setShowItemAddedNotification] = useState(false)
  const [lastAddedItem, setLastAddedItem] = useState<string | null>(null)

  const tableService = useTableService()
  //Printer settings --------------------------------------------
  const printerName = localStorage.getItem("billPrinterName") || ""
  const printerType = localStorage.getItem("billPrinterType") || "WINDOWS"
  const paperWidth = Number.parseInt(localStorage.getItem("billPaperWidth") || "48")
 const [companyData, setCompanyData] = useState<{
  companyName: string;
  address: string;
  phoneNumber: string;
  companyPrintingName: string;
  gstpercentage?: number;
  cgst?: number;
  sgst?: number;
  gstnumber?: string;
  fssaiNumber?: string;
  logo?: string;
}>({
  companyName: "",
  address: "",
  phoneNumber: "",
  companyPrintingName: "",
});

  const [isLoadingCompanyData, setIsLoadingCompanyData] = useState(false);

  const didInitRef = useRef(false)

   // Update your fetchCompanyData function
    const fetchCompanyData = useCallback(async () => {
    setIsLoadingCompanyData(true);
    try {
      const companyId = getCompanyId();
      if (!companyId) {
        console.warn("Company ID not found in localStorage");
        return;
      }

      const company = await companyService.getCompanyById(companyId);

      // Ensure all required fields are included
      setCompanyData({
        companyName:
          company.companyPrintingName || company.companyName || "FOODZO",
        address:                                                                                                                                                                                                                                      
          company.address ||
          "No. 340/1B,Vel'S, MBT Road Serkadu Katpadi Taluk Vellore District",
        phoneNumber: company.phoneNumber
          ? `Phone: ${company.phoneNumber}`
          : "Phone: 9943778952",
        companyPrintingName:
          company.companyPrintingName || company.companyName || "FOODZO",

        // GST related fields
        gstpercentage: company.gstpercentage || 0,
        cgst: company.cgst || 0,
        sgst: company.sgst || 0,
        gstnumber: company.gstnumber || "",

        // Add these new fields
        fssaiNumber: company.fssaiNo || "",
        logo:
          company.logo || company.companyLogo || "/path/to/default-logo.png",
      });

      console.log("Company data loaded:", company);
    } catch (error) {
      console.error("Error fetching company data:", error);
      toast({
        title: "Warning",
        description:
          "Using default company info. Could not fetch company data.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingCompanyData(false);
    }
  }, [toast]);

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoadingCategories(true)
      const categories = await MenuService.getAllCategories()
      setApiCategories(categories)
      const categoryNames = categories.map((category: any) => category.name)
      setCategories(["All", ...categoryNames])
    } catch (error) {
      console.error("Error fetching categories:", error)
      toast({
        title: "Error",
        description: "Failed to fetch categories.",
        variant: "destructive",
      })
      setCategories(["All"])
      setApiCategories([])
    } finally {
      setIsLoadingCategories(false)
    }
  }, [toast])

  const fetchMenuItems = useCallback(async () => {
    try {
      setIsLoadingMenu(true)
      const items = await MenuService.getAllMenuItems()
      const convertedItems = items.map(convertAPIItemToMenuItem)
      setApiMenuItems(convertedItems)
    } catch (error) {
      console.error("Error fetching menu items:", error)
      toast({
        title: "Error",
        description: "Failed to fetch menu items.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingMenu(false)
    }
  }, [toast])

  const fetchZonesAndTables = useCallback(async () => {
    try {
      const [zonesData, tbls] = await Promise.all([tableService.getTableZones(), tableService.getTables()])

      let normZones: any[] = []
      if (Array.isArray(zonesData)) {
        normZones = zonesData
      } else if (zonesData && typeof zonesData === "object") {
        if (Array.isArray((zonesData as any)?.data)) {
          normZones = (zonesData as any).data
        } else if (Array.isArray((zonesData as any)?.zones)) {
          normZones = (zonesData as any).zones
        } else if (Array.isArray((zonesData as any)?.Data)) {
          normZones = (zonesData as any).Data
        } else if (Array.isArray((zonesData as any)?.items)) {
          normZones = (zonesData as any).items
        } else if ((zonesData as any)?.status === 200 && Array.isArray((zonesData as any)?.data)) {
          normZones = (zonesData as any).data
        }
      }

      let normTbls: any[] = []
      if (Array.isArray(tbls)) {
        normTbls = tbls
      } else if (tbls && typeof tbls === "object") {
        if (Array.isArray((tbls as any)?.data)) {
          normTbls = (tbls as any).data
        } else if (Array.isArray((tbls as any)?.tables)) {
          normTbls = (tbls as any).tables
        } else if (Array.isArray((tbls as any)?.Data)) {
          normTbls = (tbls as any).Data
        } else if (Array.isArray((tbls as any)?.items)) {
          normTbls = (tbls as any).items
        } else if ((tbls as any)?.status === 200 && Array.isArray((tbls as any)?.data)) {
          normTbls = (tbls as any).data
        }
      }

      setZones(normZones)
      setApiTables(normTbls)
      setTables(normTbls as Table[])
    } catch (error) {
      console.error("Error fetching zones and tables:", error)
      toast({
        title: "Error",
        description: "Failed to fetch table data.",
        variant: "destructive",
      })
    }
  }, [tableService, setTables, toast])

  const fetchSpiceLevels = useCallback(async () => {
    try {
      const spiceLevels = await MenuService.getAllSpiceLevels()
      setApiSpiceLevels(spiceLevels)
    } catch (error) {
      console.error("Error fetching spice levels:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch spice levels from API.",
        variant: "destructive",
      })
    }
  }, [toast])

  const handleCustomerPhoneLookup = useCallback(async () => {
    if (!customerPhoneInput.trim()) {
      toast({
        title: "Error",
        description: "Please enter a phone number.",
        variant: "destructive",
      })
      return
    }

    setSearchingCustomer(true)
    setCustomerNotFound(false)

    try {
      const customerService = CustomerService()
      const customer = await customerService.getCustomerByPhone(customerPhoneInput)

      setCustomerId(customer.customerId ?? customer.id ?? null)
      setCustomerInfo({
        name: `${customer.firstName} ${customer.lastName}`,
        phone: customer.phone,
        address: customer.address || "",
      })

      toast({
        title: "Customer Found",
        description: `Welcome ${customer.firstName} ${customer.lastName}!`,
      })
    } catch (error: any) {
      console.error("[v0] Customer lookup error:", error)
      setCustomerNotFound(true)
      setCustomerId(null)
      toast({
        title: "Customer Not Found",
        description: error.message || "No customer found with this phone number.",
        variant: "destructive",
      })
      setCustomerInfo({
        name: "",
        phone: customerPhoneInput,
        address: "",
      })
    } finally {
      setSearchingCustomer(false)
    }
  }, [customerPhoneInput, toast])

  const handleCustomerNameLookup = useCallback(async () => {
    if (!customerNameInput.trim()) {
      toast({
        title: "Error",
        description: "Please enter a customer name.",
        variant: "destructive",
      })
      return
    }

    setSearchingCustomer(true)
    setCustomerNotFound(false)

    try {
      const customerService = CustomerService()
      const customer = await customerService.getCustomerByPhone(customerNameInput)

      setCustomerId(customer.customerId ?? customer.id ?? null)
      setCustomerInfo({
        name: `${customer.firstName} ${customer.lastName}`,
        phone: customer.phone,
        address: customer.address || "",
      })

      toast({
        title: "Customer Found",
        description: `Welcome ${customer.firstName} ${customer.lastName}!`,
      })
    } catch (error: any) {
      console.error("[v0] Customer name lookup error:", error)
      setCustomerNotFound(true)
      setCustomerId(null)
      toast({
        title: "Customer Not Found",
        description: error.message || "No customer found with this name.",
        variant: "destructive",
      })
      setCustomerInfo({
        name: customerNameInput,
        phone: "",
        address: "",
      })
    } finally {
      setSearchingCustomer(false)
    }
  }, [customerNameInput, toast])

  const sortedApiTables = useMemo(() => {
    return [...apiTables].sort((a, b) => {
      const aNum = a.tableNumber || a.number || a.name || ""
      const bNum = b.tableNumber || b.number || b.name || ""

      const aNumeric = Number.parseInt(String(aNum), 10)
      const bNumeric = Number.parseInt(String(bNum), 10)

      if (!isNaN(aNumeric) && !isNaN(bNumeric)) {
        return aNumeric - bNumeric
      }

      return String(aNum).localeCompare(String(bNum), undefined, {
        numeric: true,
      })
    })
  }, [apiTables])

  const filteredItems = apiMenuItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory
    const matchesType = selectedType === "all" || item.type === selectedType

    return matchesSearch && matchesCategory && matchesType && item.available && item.isActive !== false
  })

  useEffect(() => {
    if (didInitRef.current) return
    didInitRef.current = true

    const initializeData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        await Promise.all([fetchMenuItems(), fetchCategories(), fetchSpiceLevels(), fetchZonesAndTables(), fetchCompanyData()])
      } catch (err) {
        console.error("Error initializing data:", err)
        setError("Failed to load data. Please refresh the page.")
      } finally {
        setIsLoading(false)
      }
    }

    initializeData()
  }, [])

  // Check permissions
  useEffect(() => {
    if (!hasPermission("pos.access")) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access POS system",
        variant: "destructive",
      })
    }
  }, [hasPermission, toast])

  // Helper function to get zone ID from table data
  const tableZoneIdOf = (table: any): number | null => {
    if (!table) return null
    return (
      Number(table.zoneId) ||
      Number(table.tableZoneId) ||
      Number(table.zone?.id) ||
      Number(table.zoneID) ||
      Number(table.table_zone_id) ||
      null
    )
  }

  // PrintAgent API integration
  const sendToPrintAgent = async (orderData: any) => {
    try {
      const formattedItems = orderData.items.map((item: any) => {
        const basePrice = item.menuItem?.price || item.price || 0
        const modifiersTotal = (item.modifiers || []).reduce((sum: number, mod: any) => sum + (mod.price || 0), 0)
        const addOnsTotal = (item.addOns || []).reduce((sum: number, addOn: any) => sum + (addOn.price || 0), 0)
        const totalPrice = basePrice + modifiersTotal + addOnsTotal

        return {
          name: item.menuItem?.name || item.name || "Item",
          qty: item.quantity || 1,
          price: totalPrice,
        }
      });
      const restaurantName = companyData.companyPrintingName || "FOODZO";
      const restaurantAddress =
        companyData.address ||
        "No. 340/1B,Vel'S, MBT Road Serkadu Katpadi Taluk Vellore District";
      const restaurantPhone = companyData.phoneNumber || "Phone: 9943778952";

      // Get GST percentages from company data
      const cgstPercentage = companyData.cgst || 0;
      const sgstPercentage = companyData.sgst || 0;
      const gstNumber = companyData.gstnumber || "";
      const fssaiNumber = companyData.fssaiNumber || "";
      const companyLogo = companyData.logo || "/path/to/default-logo.png";

      // Calculate base amounts
      const subtotal = orderData.subtotal || 0;
      const discount = orderData.discount || 0;

      // Calculate taxable amount (subtotal - discount)
      const taxableAmount = subtotal - discount;

      // Calculate GST amounts
      const cgstAmount = (taxableAmount * cgstPercentage) / 100;
      const sgstAmount = (taxableAmount * sgstPercentage) / 100;
      const totalGST = cgstAmount + sgstAmount;

      // Calculate final grand total (taxable amount + GST)
      const grandTotal = taxableAmount + totalGST;

      // Calculate total gst percentage (sum of cgst + sgst)
      const totalGstPercentage = cgstPercentage + sgstPercentage;

      const printPayload = {
        printer: printerName,
        printerType: printerType,
        paperChars: paperWidth,
        encoding: "utf-8",
        order: {
           restaurant: companyData.companyPrintingName || companyData.companyName,
            address: companyData.address,
            mobile: companyData.phoneNumber,

             // Regulatory numbers
          gstNo: gstNumber,
          fssaiNo: fssaiNumber,
          companyLogo: companyLogo,
          gstPercentage: totalGstPercentage, // Send total GST percentage (cgst% + sgst%)
          cgstPercentage: cgstPercentage, // Send individual CGST percentage
          sgstPercentage: sgstPercentage, // Send individual SGST percentage

          orderId: orderData.orderNumber,
          date: new Date()
            .toLocaleString("en-IN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })
            .replace(",", ""),
          items: formattedItems,
           // Taxable amount (for GST calculation)
          taxableAmount: taxableAmount,
          subtotal: orderData.subtotal || 0,
             // GST calculations - Send the ACTUAL ₹ AMOUNTS
          cgst: cgstAmount.toFixed(2),
          sgst: sgstAmount.toFixed(2),
          gstTotal: totalGST.toFixed(2),

          // Final total - MUST include GST
          grandTotal: grandTotal.toFixed(2),
         
          payment: orderData.paymentMethod || "Cash",
          tableNumber: orderData.tableNumber || "",
          customerName: orderData.customerInfo?.name || "Walk-in Customer",
        },
      }

      console.log("Sending to PrintAgent:", printPayload)

      const response = await axios.post("http://127.0.0.1:8001/print", printPayload, {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 5000,
      })

      if (response.status === 200) {
        return { success: true, message: "Order sent to printer successfully" }
      }

      return { success: false, message: "PrintAgent returned non-200 status" }
    } catch (error: any) {
      console.error("PrintAgent API error:", error)
      return {
        success: false,
        message: error.message || "Could not connect to PrintAgent",
      }
    }
  }

  const handleOrderPlacementAndPrint = async (
    saveToDatabase = true,
    orderAction: "PlaceOrder" | "KOT" | "Print&KOT" | "Print" = "PlaceOrder",
  ) => {
    if (state.cart.length === 0) {
      return null
    }

    try {
      const { subtotal, cgst, sgst, total, discount } = calculateDetailedTotals()
      let orderResult: any = null
      let orderNumber: string
      let createdOrderData: any = null

      if (saveToDatabase || orderAction === "Print") {
        orderResult = await handleCheckoutInternal()
        if (!orderResult) {
          toast({
            title: "Order Failed",
            description: "Could not create order in the system. Please try again.",
            variant: "destructive",
          })
          return null
        }
        createdOrderData = orderResult
        orderNumber = orderResult.orderNumber
      } else {
        orderNumber = `TEMP-${Date.now()}`
      }

      const printData = {
        orderNumber,
        items: state.cart,
        subtotal,
        totalAmount: total,
        cgst,
        sgst,
        paymentMethod:
          Object.keys(paymentMethods)
            .filter((key) => paymentMethods[key as keyof typeof paymentMethods])
            .join(", ") || "Cash",
        customerInfo: customerInfo,
        tableNumber: state.selectedTable?.tableNumber || state.selectedTable?.number || "N/A",
        orderType,
        specialInstructions: specialInstructions || "",
        discountAmount: discount,
      }

      let printSuccess = false
      let kotSuccess = false

      if (orderAction === "PlaceOrder" || orderAction === "Print&KOT" || orderAction === "Print") {
        const printResult = await sendToPrintAgent(printData)
        if (printResult.success) {
          printSuccess = true
        } else {
          toast({
            title: "Print Error",
            description: printResult.message || "Failed to print bill.",
            variant: "destructive",
          })
        }
      }
  const getKotNumber = (orderAction: string, orderNumber?: string) => {
  // 👉 If Print & KOT → use order number
  if (orderAction === "Print&KOT" && orderNumber) {
    const digits = orderNumber.replace(/\D/g, "")
    const lastThree = digits.slice(-3)
    if (lastThree) return lastThree
  }

  // 👉 If only KOT → use current time
  const now = new Date()
  return now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
}

      if (orderAction === "KOT" || orderAction === "Print&KOT") {
  const kotPayload = {

    
    printer: localStorage.getItem("kotPrinterName") || "192.168.1.25",
    printerType: localStorage.getItem("kotPrinterType") || "NETWORK",
    paperChars: Number(localStorage.getItem("kotPaperWidth") || 48),
    encoding: "utf-8",
    order: {
      restaurant: companyData.companyPrintingName || "FOODZO",
      kotNumber: getKotNumber(orderAction, orderNumber),
      items: state.cart.map((item) => ({
        name: item.menuItem.name,
        
        qty: item.quantity,
      })),
    },
  }

  console.log("Sending KOT payload:", kotPayload)

  try {
    const kotResult = await axios.post("http://127.0.0.1:8001/kot", kotPayload, {
      headers: { "Content-Type": "application/json" },
      timeout: 5000,
    })

    if (kotResult.status === 200) {
      kotSuccess = true
    } else {
      toast({
        title: "KOT Error",
        description: "Failed to send KOT to kitchen.",
        variant: "destructive",
      })
    }
  } catch (error: any) {
    console.error("KOT API error:", error)
    toast({
      title: "KOT Error",
      description: error.message || "Could not connect to KOT service.",
      variant: "destructive",
    })
  }
}


      if (saveToDatabase || orderAction === "Print") {
        if (orderAction !== "Print") {
          clearCart()
          setSpecialInstructions("")
          setDiscountPercentage(0)
          setPaymentMethods({ cash: false, upi: false, card: false })
          setCustomerId(null)
          setCustomerInfo({ name: "", phone: "", address: "" })
          if (orderType === "dine-in") {
            await fetchZonesAndTables()
          }
        }
      }

      if (orderAction === "PlaceOrder") {
        toast({ title: "Order Placed", description: "Order successfully placed." })
      } else if (orderAction === "Print") {
        if (printSuccess) toast({ title: "Printed", description: "Bill sent to printer." })
      } else if (orderAction === "KOT") {
        if (kotSuccess) toast({ title: "KOT Sent", description: "Order sent to kitchen." })
      } else if (orderAction === "Print&KOT") {
        if (printSuccess && kotSuccess)
          toast({ title: "Bill & KOT Sent", description: "Bill printed and order sent to kitchen." })
        else if (printSuccess) toast({ title: "Print Success", description: "Bill sent to printer, but KOT failed." })
        else if (kotSuccess) toast({ title: "KOT Sent", description: "KOT sent to kitchen, but print failed." })
      }

      return createdOrderData
    } catch (error: any) {
      console.error("Order placement/print error:", error)
      toast({
        title: "Error",
        description: "An error occurred while processing your order.",
        variant: "destructive",
      })
      return null
    } finally {
      setIsProcessingOrder(false)
    }
  }

  const handlePrintKotAndBill = async () => {
    return handleOrderPlacementAndPrint(true, "Print&KOT")
  }

  const refreshTablesImmediately = async () => {
    try {
      const updatedTables = await tableService.getTables()
      setApiTables(updatedTables as any[])
      console.log("[v0] Tables refreshed immediately")
    } catch (error) {
      console.error("[v0] Error refreshing tables:", error)
    }
  }

  const handleCheckoutInternal = async () => {
    try {
      if (orderType === "dine-in") {
        const tableId = resolveTableId(state.selectedTable)
        if (!tableId) {
          toast({
            title: "Select a table",
            description: "Please select a table for Dine-In before placing the order.",
            variant: "destructive",
          })
          setShowTableSelection(true)
          return null
        }

        const { discount } = calculateDetailedTotals()

        const apiTable = apiTables.find((t) => Number(t.id) === Number(tableId))
        const tableZoneId =
          Number(
            apiTable?.zoneId ??
              apiTable?.tableZoneId ??
              apiTable?.zone?.id ??
              apiTable?.zoneID ??
              apiTable?.table_zone_id ??
              0,
          ) || 1

        const items = state.cart.map((ci) => {
          const unit =
            ci.menuItem.price +
            ci.modifiers.reduce((s, m) => s + m.price, 0) +
            ci.addOns.reduce((s, a) => s + a.price, 0)
          const total = unit * ci.quantity

          const parsedMenuItemId = Number(ci.menuItem.id)
          return {
            menuItemId: Number.isFinite(parsedMenuItemId) ? parsedMenuItemId : 0,
            name: ci.menuItem.name,
            quantity: ci.quantity,
            unitPrice: Number(unit.toFixed(2)),
            totalPrice: Number(total.toFixed(2)),
            notes: ci.specialRequests || specialInstructions || "",
            modifiers: ci.modifiers,
            addOns: ci.addOns,
          }
        })

        const currentTableStatus = apiTable?.status || "available"
        const shouldCheckForExistingOrder = currentTableStatus === "occupied"

        try {
          if (shouldCheckForExistingOrder) {
            console.log("[v0] Table is occupied, checking for existing order on table:", tableId)
            const existingOrder = await orderService.getLatestOrderByTableId(tableId)

            if (
              existingOrder &&
              existingOrder.orderStatus !== "Completed" &&
              existingOrder.orderStatus !== "Cancelled"
            ) {
              console.log("[v0] Found existing order:", existingOrder.orderId)
              await tableService.updateTableOrder(Number(existingOrder.orderId), items, existingOrder)

              toast({
                title: "Items added",
                description: `Items added to existing order #${existingOrder.orderNumber}`,
              })

              clearCart()
              setShowTableSelection(false)
              await refreshTablesImmediately()
              return existingOrder
            }
          } else {
            console.log("[v0] Table is available, will create fresh new order (status: " + currentTableStatus + ")")
          }
        } catch (error) {
          console.log(
            "[v0] No existing order found or error occurred, will create new one:",
            error instanceof Error ? error.message : "",
          )
        }

        const apiTableData = apiTables.find((t) => Number(t.id) === Number(tableId))
        const displayTableNumber =
          apiTableData?.tableNumber || apiTableData?.number || state.selectedTable?.number || `${tableId}`

        const payload = {
          tableId: Number(tableId),
          tableNumber: displayTableNumber,
          tableZoneId,
          items,
          specialInstructions: specialInstructions || "",
          kot: { priority: "Normal" },
          customerInfo: customerInfo || undefined,
          totals: { discount: Number(discount.toFixed(2)) },
        }

        console.log("[v0] Creating new table order with payload:", payload)
        const orderResponse = await tableService.createTableOrder(payload)
        console.log("[v0] Order placed:", orderResponse)

        console.log("[v0] Updating table to occupied status")
        await handleUpdateTableStatus(Number(tableId), "occupied")

        clearCart()
        setSpecialInstructions("")
        setDiscountPercentage(0)
        setShowTableSelection(false)
        await refreshTablesImmediately()
        return orderResponse
      }

      const { subtotal, total, discount } = calculateDetailedTotals()

      const items = state.cart.map((ci) => {
        const unit =
          ci.menuItem.price +
          ci.modifiers.reduce((s, m) => s + (m.price || 0), 0) +
          ci.addOns.reduce((s, a) => s + (a.price || 0), 0)
        const itemTotal = unit * ci.quantity
        const menuItemId = Number(ci.menuItem.id) || 0
        return {
          menuItemId: Number.isFinite(menuItemId) ? menuItemId : 0,
          name: ci.menuItem.name,
          itemId: menuItemId,
          quantity: Number(ci.quantity) || 0,
          unitPrice: Number(unit.toFixed(2)),
          totalPrice: Number(itemTotal.toFixed(2)),
          companyId: 1,
          specialInstructions: specialInstructions || "",
          modifiers: ci.modifiers,
          addOns: ci.addOns,
        }
      })

      const generateOrderNumber = () => {
        const lastOrder = Number(localStorage.getItem("lastOrderNumber") || "0")
        const nextOrder = lastOrder + 1

        localStorage.setItem("lastOrderNumber", String(nextOrder))

        return `#${nextOrder.toString().padStart(4, "0")}`
      }

      const resolvedStationId = state.cart[0]?.menuItem?.stationId ?? 6

      const selectedPaymentMethods = Object.entries(paymentMethods)
        .filter(([, isSelected]) => isSelected)
        .map(([method]) => method.charAt(0).toUpperCase() + method.slice(1))
        .join(", ")

      const payload = {
        orderId: 0,
        tableId: 0,
        customerId: customerId || 34,
        restaurantId: 0,
        orderNumber: generateOrderNumber(),
        orderDate: new Date().toISOString(),
        orderType: orderType === "takeaway" ? "Takeaway" : "Delivery",
        orderStatus: "Pending",
        subtotal: Number(subtotal.toFixed(2)),
        taxAmount: 0,
        deliveryCharge: orderType === "delivery" ? 50 : 0,
        discount: Number(discount.toFixed(2)),
        totalAmount: Number(total.toFixed(2)),
        cgst: 0,
        sgst: 0,
        taxPercentage: 0,
        deliveryAddressId: 2,
        tableNumber:
          (orderType as string) === "dine-in" && state.selectedTable
            ? Number(state.selectedTable.tableNumber || state.selectedTable.id)
            : null,
        specialInstructions: specialInstructions || "",
        estimatedDeliveryTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        actualDeliveryTime: null,
        paymentStatus: "Pending",
        paymentMethod: selectedPaymentMethods || "Cash",
        companyId: 2,
        cancelReason: null,
        items: items.map((item: any) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          tableOrderId: 0,
          itemId: item.menuItemId,
          quantity: Number(item.quantity) || 0,
          unitPrice: Number(item.unitPrice || item.price || 0),
          totalPrice: Number(item.totalPrice || 0),
          companyId: 2,
          specialInstructions: specialInstructions || "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          kot: {
            stationId: resolvedStationId,
            kotnumber: `KOT-${Date.now()}`,
            kotType: "Kitchen",
            priority: "Normal",
            companyId: 2,
            actualPreparationTime: 0,
            estimatedCompletionTime: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
          },
        })),
        kot: [
          {
            stationId: resolvedStationId,
            kotnumber: `KOT-${Date.now()}`,
            kotType: "Kitchen",
            priority: "Normal",
            companyId: 2,
            actualPreparationTime: 0,
            estimatedCompletionTime: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
          },
        ],

        kotUpdate: {
          stationId: resolvedStationId,
          kotType: "Kitchen",
          kotStatus: "Pending",
          priority: "Normal",
          estimatedCompletionTime: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
        },
        kotitems: items.map((item: any) => ({
          kotitemId: 0,
          kotid: 0,
          companyId: 0,
          orderItemId: 0,
          menuItemId: Number(item.menuItemId),
          quantity: Number(item.quantity) || 0,
          quantityCompleted: 0,
          quantityServed: 0,
          status: "Pending",
          specialInstructions: specialInstructions || "",
          modificationReason: "",
          startedAt: null,
          completedAt: null,
          estimatedTime: 20,
          actualTime: 0,
        })),
      }

      console.log("Creating order with data:", payload)
      const createdOrder = await orderService.createOrder({
        ...payload,
        orderNumber: payload.orderNumber,
        orderDate: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        orderType: payload.orderType as "Delivery" | "Dine-In" | "Takeaway",
        orderStatus: payload.orderStatus as
          | "Pending"
          | "Preparing"
          | "Ready"
          | "Served"
          | "Cancelled"
          | "Completed"
          | "Confirmed"
          | "InProgress",
        paymentStatus: payload.paymentStatus as "Pending" | "Paid" | "Failed" | "Refunded",
        cancelReason: payload.cancelReason || "",
      })

      console.log("Order created successfully:", createdOrder)
      return createdOrder
    } catch (err: any) {
      console.log("Error creating order:", err)
      throw err
    }
  }

  const handlePrintTableOrderFromModal = async () => {
    if (!selectedOrder) {
      toast({
        title: "No Order Selected",
        description: "Please select an order first",
        variant: "destructive",
      })
      return
    }

    try {
      console.log("[v0] Print handler - Current cart items:", state.cart)
      console.log("[v0] Print handler - Selected order:", selectedOrder)

      let itemsToUse = state.cart && state.cart.length > 0 ? state.cart : null

      if (!itemsToUse || itemsToUse.length === 0) {
        const orderItemsList = Array.isArray(selectedOrder.items)
          ? selectedOrder.items
          : selectedOrder.items?.$values && Array.isArray(selectedOrder.items.$values)
            ? selectedOrder.items.$values
            : []

        if (orderItemsList.length === 0) {
          toast({
            title: "No Items",
            description: "This order has no items. Add items before printing.",
            variant: "destructive",
          })
          return
        }

        itemsToUse = orderItemsList.map((item: any) => ({
          menuItem: {
            id: item.menuItemId,
            name: item.name,
            price: item.unitPrice || item.price || 0,
          },
          quantity: item.quantity || 1,
          subtotal: (item.quantity || 1) * (item.unitPrice || item.price || 0),
          modifiers: item.modifiers || [],
          addOns: item.addOns || [],
          specialInstructions: item.specialInstructions || "",
        }))
      }

      const orderItemsToSave = itemsToUse!.map((item: any) => ({
        orderItemId: 0,
        menuItemId: item.menuItem?.id || item.menuItemId,
        name: item.menuItem?.name || item.name,
        quantity: item.quantity,
        unitPrice: item.menuItem?.price || item.unitPrice || item.price,
        totalPrice: (item.quantity * (item.menuItem?.price || item.unitPrice || item.price || 0)),
        specialRequests: item.specialInstructions || "",
        modifiers: item.modifiers || [],
      }))

      const subtotal = itemsToUse!.reduce((sum: number, item: any) => {
        const itemTotal = item.quantity * (item.menuItem?.price || item.unitPrice || item.price || 0)
        return sum + itemTotal
      }, 0)
      const totalAmount = subtotal + (selectedOrder.taxAmount || 0) - (selectedOrder.discount || 0)

      console.log("[v0] Order items to save:", orderItemsToSave)
      console.log("[v0] Calculated subtotal:", subtotal, "Total:", totalAmount)

      const orderToSave: Partial<any> = {
        orderId: selectedOrder.orderId,
        orderStatus: selectedOrder.orderStatus || "Pending",
        paymentStatus: selectedOrder.paymentStatus || "Pending",
        paymentMethod: selectedOrder.paymentMethod || "cash",
        specialInstructions: selectedOrder.specialInstructions || "",
        orderItems: orderItemsToSave,
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount: selectedOrder.taxAmount || 0,
        discount: selectedOrder.discount || 0,
        totalAmount: Math.round(totalAmount * 100) / 100,
        tableNumber: selectedOrder.tableNumber,
        numberOfGuests: selectedOrder.numberOfGuests || 1,
      }

      console.log("[v0] Saving order to backend:", orderToSave)
      const savedOrder = await orderService.updateOrder(selectedOrder.orderId, orderToSave as any)
      console.log("[v0] Order saved successfully:", savedOrder)

      const printItemsList = Array.isArray(savedOrder.orderItems)
        ? savedOrder.orderItems
        : Array.isArray((savedOrder as any).items)
          ? (savedOrder as any).items
          : []

      const formattedItems = printItemsList.map((item: any) => ({
        name: item.name,
        qty: item.quantity,
        price: item.unitPrice ?? item.price ?? 0,
      }))

      const printData = {
        orderNumber: savedOrder.orderNumber || "N/A",
        items: formattedItems,
        subtotal: savedOrder.subtotal ?? subtotal,
        totalAmount: savedOrder.totalAmount ?? totalAmount,
        cgst: 0,
        sgst: 0,
        tableNumber: selectedOrder.tableNumber || "N/A",
        orderType: "dine-in" as const,
        paymentMethod: savedOrder.paymentMethod || "Cash",
        specialInstructions: savedOrder.specialInstructions || "",
      }

      console.log("[v0] Final print data:", printData)

      const printResult = await sendToPrintAgent(printData)

      if (printResult.success) {
        toast({
          title: "Print Successful",
          description: `Order ${printData.orderNumber} printed with all items updated`,
          variant: "default",
        })
        
        setSelectedOrder(savedOrder)
      } else {
        toast({
          title: "Print Failed",
          description: printResult.message,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Error printing table order:", error)
      toast({
        title: "Print Error",
        description: error instanceof Error ? error.message : "Failed to save and print order",
        variant: "destructive",
      })
    }
  }

  const convertAPIItemToMenuItem = (apiItem: MenuItemAPI): MenuItem => {
    return {
      id: apiItem.id,
      name: apiItem.name,
      price: apiItem.price,
      category: apiItem.category,
      description: apiItem.description,
      available: apiItem.available,
      type: apiItem.type,
      preparationTime: apiItem.preparationTime,
      image: apiItem.image,
      spiceLevelId: apiItem.spiceLevelId,
      stationId: apiItem.stationId,
      isActive: apiItem.available,
    }
  }

  const calculateDetailedTotals = () => {
    const subtotal = state.cart.reduce((sum, item) => sum + item.subtotal, 0)
    const cgst = 0
    const sgst = 0
    const totalTax = 0
    const discount = (subtotal * discountPercentage) / 100
    const total = subtotal - discount

    return { subtotal, cgst, sgst, totalTax, discount, total }
  }

  const renderSpiceLevelIndicator = (item: MenuItem) => {
    const spiceLevelId = item.spiceLevel?.id || item.spiceLevelId
    if (!spiceLevelId) return null

    const levelNum = typeof spiceLevelId === "string" ? Number.parseInt(spiceLevelId) : spiceLevelId

    const twoIcon = levelNum >= 2 ? "🌶️🌶️" : "🌶️"

    return (
      <div className="absolute top-1 right-1 flex items-center space-x-1">
        <div
          className={`px-2 py-1 rounded-full text-xs font-bold border-2 ${getSpiceLevelColorClass(levelNum)} shadow-sm`}
          title={`Spice Level ${levelNum}`}
        >
          <span className="text-sm">{twoIcon}</span>
        </div>
      </div>
    )
  }

  const getZoneIcon = (zone: any) => {
    const zoneName = (zone.name || "").toLowerCase()

    if (zoneName.includes("ac") || zoneName.includes("air conditioned") || zoneName.includes("air-conditioned")) {
      return <Snowflake className="h-6 w-6 text-blue-600" />
    } else if (zoneName.includes("non-ac") || zoneName.includes("non ac") || zoneName.includes("without ac")) {
      return <Fan className="h-6 w-6 text-amber-700" />
    } else if (zoneName.includes("outdoor") || zoneName.includes("patio") || zoneName.includes("garden")) {
      return <Palmtree className="h-6 w-6 text-green-600" />
    } else if (zoneName.includes("bar") || zoneName.includes("lounge")) {
      return <Wine className="h-6 w-6 text-purple-600" />
    } else if (zoneName.includes("private") || zoneName.includes("vip")) {
      return <Users className="h-6 w-6" />
    } else if (zoneName.includes("cafe") || zoneName.includes("coffee")) {
      return <Coffee className="h-6 w-6 text-brown-600" />
    } else if (zoneName.includes("main") || zoneName.includes("dining")) {
      return <Utensils className="h-6 w-6 text-gray-700" />
    } else if (zoneName.includes("room") || zoneName.includes("hall")) {
      return <Home className="h-6 w-6 text-indigo-600" />
    } else {
      return <MapPin className="h-6 w-6 text-red-500" />
    }
  }

  const getZoneTextColor = (zone: any) => {
    const zoneName = (zone.name || "").toLowerCase()

    if (zoneName.includes("ac") || zoneName.includes("air conditioned") || zoneName.includes("air-conditioned")) {
      return "text-blue-700"
    } else if (zoneName.includes("non-ac") || zoneName.includes("non ac") || zoneName.includes("without ac")) {
      return "text-amber-700"
    }

    return ""
  }

  const getZoneCardStyle = (zone: any) => {
    const zoneName = (zone.name || "").toLowerCase()

    if (zoneName.includes("ac") || zoneName.includes("air conditioned") || zoneName.includes("air-conditioned")) {
      return "bg-blue-50 border-blue-300"
    } else if (zoneName.includes("non-ac") || zoneName.includes("non ac") || zoneName.includes("without ac")) {
      return "bg-amber-50 border-amber-300"
    }

    return ""
  }

  const getTableDisplayName = (tableData: any): string => {
    if (tableData.tableNumber) return String(tableData.tableNumber)
    if (tableData.number) return String(tableData.number)
    if (tableData.name) return tableData.name
    return String(tableData.id || "Unknown")
  }

  const handleTableSelect = async (t: any) => {
    if (orderType !== "dine-in") {
      toast({
        title: "Dine-In Only",
        description: "Table selection is only available for dine-in orders.",
        variant: "destructive",
      })
      return
    }

    try {
      const tableId = t.id || t.tableId
      const tableNumber = t.tableNumber || t.number || t.name
      const tableCapacity = t.capacity || 0

      if (!tableId) {
        toast({
          title: "Invalid Table",
          description: "Unable to identify table. Please try again.",
          variant: "destructive",
        })
        return
      }

      selectTable({
        id: tableId,
        number: tableNumber,
        tableNumber: tableNumber,
        capacity: tableCapacity,
        status: t.status,
        currentOrders: [],
        totalAmount: 0,
      } as any)

      setShowTableSelection(false)

      toast({
        title: "Table Selected",
        description: `Table ${tableNumber} selected for order`,
      })
    } catch (error) {
      console.error("[v0] Error selecting table:", error)
      toast({
        title: "Error",
        description: "Failed to select table",
        variant: "destructive",
      })
    }
  }

  const handleMenuItemClick = (menuItem: MenuItem) => {
    handleAddToCart(menuItem, [], [])
  }

  const handleAddToCart = (
    menuItem: MenuItem,
    modifiers: Modifier[] = [],
    addOns: SelectedAddOn[] = [],
    quantity = 1,
  ) => {
    if (orderType === "dine-in" && !state.selectedTable) {
      setShowTableSelection(true)
      return
    }

    addToCart(menuItem, modifiers, addOns, quantity)
    
    setLastAddedItem(menuItem.name)
    setShowItemAddedNotification(true)
    setTimeout(() => setShowItemAddedNotification(false), 2000)
  }

  const resolveTableId = (selectedTable: Table | null): number | undefined => {
    if (!selectedTable) return undefined

    if (selectedTable.tableId && !Number.isNaN(Number(selectedTable.tableId))) {
      return Number(selectedTable.tableId)
    }

    if (selectedTable.id && !Number.isNaN(Number(selectedTable.id))) {
      return Number(selectedTable.id)
    }

    console.warn("[v0] Could not resolve table ID from selected table:", selectedTable)
    return undefined
  }

  const handleUpdateTableStatus = async (tableId: number, status: string) => {
    try {
      console.log("[v0] Updating table status:", tableId, status)
      await tableService.setTableStatus(tableId, status as any)
      await refreshTablesImmediately()
      console.log("[v0] Table status updated and tables refreshed")
      toast({
        title: "Success",
        description: "Table status updated successfully",
      })
    } catch (error) {
      console.error("[v0] Error updating table status:", error)
      toast({
        title: "Error",
        description: "Failed to update table status",
        variant: "destructive",
      })
    }
  }

  const handleChangeTable = () => {
    clearCart()
    selectTable(null as any)
    setShowTableSelection(true)
    setOrderType("dine-in")
    setShowOrderDetails(false)
    setSelectedOrder(null)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "veg":
        return <Leaf className="h-3 w-3 text-green-600" />
      case "non-veg":
        return <Drumstick className="h-3 w-3 text-red-600" />
      default:
        return <Leaf className="h-3 w-3 text-green-600" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "veg":
        return "border-green-500 text-green-700"
      case "non-veg":
        return "border-red-500 text-red-700"
      default:
        return "border-green-500 text-green-700"
    }
  }

  const getZoneColor = (zoneId: number) => {
    const colors = [
      "bg-blue-100 text-blue-800 border-blue-200",
      "bg-green-100 text-green-800 border-green-200",
      "bg-purple-100 text-purple-800 border-purple-200",
      "bg-orange-100 text-orange-800 border-orange-200",
      "bg-red-100 text-red-800 border-red-200",
      "bg-yellow-100 text-yellow-800 border-yellow-200",
    ]
    return colors[zoneId % colors.length]
  }

  const renderTableCard = (t: any) => {
    const tableName = getTableDisplayName(t)
    const posTable = state.tables.find((pt) => String(pt.number) === String(tableName))
    const hasOrders = posTable && posTable.currentOrders && posTable.currentOrders.length > 0

    const isDark = theme === "dark"
    let statusClass = ""
    let statusText = ""

    if (t.status === "occupied" || hasOrders) {
      statusClass = isDark
        ? "bg-orange-950/40 text-orange-400 border-orange-900"
        : "bg-orange-100 text-orange-800 border-orange-300"
      statusText = hasOrders
        ? `${posTable!.currentOrders.reduce((sum, o) => sum + (o.items?.length || 0), 0)} items`
        : "Occupied"
    } else if (t.status === "partially occupied") {
      statusClass = isDark
        ? "bg-yellow-950/40 text-yellow-400 border-yellow-900"
        : "bg-yellow-100 text-yellow-800 border-yellow-300"
      statusText = "Partially Occupied"
    } else if (t.status === "available") {
      statusClass = isDark
        ? "bg-green-950/40 text-green-400 border-green-900"
        : "bg-green-100 text-green-800 border-green-300"
      statusText = "Available"
    } else if (t.status === "reserved") {
      statusClass = isDark
        ? "bg-blue-950/40 text-blue-400 border-blue-900"
        : "bg-blue-100 text-blue-800 border-blue-300"
      statusText = "Reserved"
    } else if (t.status === "cleaning") {
      statusClass = isDark
        ? "bg-slate-800 text-slate-300 border-slate-700"
        : "bg-blue-100 text-blue-800 border-blue-300"
      statusText = "Cleaning"
    } else {
      statusClass = isDark ? "bg-red-950/40 text-red-400 border-red-900" : "bg-red-100 text-red-800 border-red-300"
      statusText = t.status.charAt(0).toUpperCase() + t.status.slice(1)
    }

    const handleViewOrder = (t: any) => {
      return async (e: React.MouseEvent) => {
        e.stopPropagation()

        const tableId = t.id || t.tableId
        const tableNumber = t.tableNumber || t.number || t.name

        if (!tableId) {
          console.log("[v0] Table object:", t)
          toast({
            title: "Invalid Table",
            description: "Unable to identify table ID. Please try again.",
            variant: "destructive",
          })
          return
        }

        try {
          console.log("[v0] View order clicked for table:", tableNumber, "with ID:", tableId)

          const order = await orderService.getLatestOrderByTableId(tableId)

          console.log("[v0] Fetched order:", order)
          setSelectedOrder(order)
          setShowOrderDetails(true)
        } catch (error) {
          console.error("[v0] Error fetching order:", error)
          toast({
            title: "Error",
            description: error instanceof Error ? error.message : "Failed to fetch order. Please try again.",
            variant: "destructive",
          })
        }
      }
    }

    const handlePrintOrder = async (e: React.MouseEvent) => {
      e.stopPropagation()

      if (!t.id && !t.tableId) {
        toast({
          title: "Invalid Table",
          description: "Unable to identify table. Please try again.",
          variant: "destructive",
        })
        return
      }

      try {
        const tableId = t.id || t.tableId
        const tableNumber = t.tableNumber || t.number || t.name
        const tableCapacity = t.capacity || 0

        console.log("[v0] Print clicked for table:", tableNumber, "with ID:", tableId)

        setShowOrderDetails(false)
        setSelectedOrder(null)

        clearCart()

        selectTable({
          id: tableId,
          number: tableNumber,
          tableNumber: tableNumber,
          capacity: tableCapacity,
          status: t.status,
          currentOrders: [],
          totalAmount: 0,
        } as any)

        const order = await orderService.getLatestOrderByTableId(tableId)
        console.log("[v0] Fetched order for print:", order)

        if (order && order.items && Array.isArray(order.items)) {
          order.items.forEach((item: any) => {
            const menuItem = apiMenuItems.find((menuItem) => menuItem.id === item.menuItemId)
            const modifiers = item.modifiers || []
            const addOns = item.addOns || []
            const quantity = Number(item.quantity) || 1

            if (menuItem) {
              addToCart(menuItem, modifiers, addOns, quantity)
            } else {
              console.warn(`[v0] MenuItem not found for ID: ${item.menuItemId}. Using order data.`)

              const tempMenuItem: MenuItem = {
                id: String(item.menuItemId),
                name: item.name || "Unknown Item",
                price: Number(item.unitPrice) || 0,
                category: "Unknown",
                available: true,
                type: "veg",
                isActive: true,
              }

              addToCart(tempMenuItem, modifiers, addOns, quantity)

              toast({
                title: "Warning",
                description: `Menu item "${item.name}" not found in current menu but loaded from order.`,
                variant: "default",
              })
            }
          })
        }

        if (order.discount && order.subtotal) {
          const discountPercentage = (order.discount / order.subtotal) * 100
          setDiscountPercentage(discountPercentage)
        }

        toast({
          title: "Order Loaded",
          description: `Order for table ${tableNumber} loaded successfully`,
        })
      } catch (error) {
        console.error("[v0] Error fetching order for print:", error)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load order. Please try again.",
          variant: "destructive",
        })
      }
    }

    return (
      <Card
        key={t.id || t.number}
        className={`relative overflow-hidden cursor-pointer transition-all hover:ring-2 hover:ring-primary ${
          state.selectedTable?.id === t.id ? "ring-2 ring-primary shadow-lg" : ""
        } ${statusClass} border-2 ${isDark ? "dark:border-slate-800 dark:bg-slate-900/50" : ""}`}
        onClick={() => {
          selectTable(t)
          setShowTableSelection(false)
          setShowOrderDetails(false)
          setSelectedOrder(null)
        }}
      >
        <CardContent className="p-4 flex flex-col items-center justify-center text-center space-y-1 h-full">
          <div className="flex items-center justify-between w-full mb-1">
          </div>

          <Utensils className={`w-8 h-8 ${isDark ? "text-primary/70" : "text-primary"} mb-1`} />
          <h3 className="font-bold text-lg">{tableName}</h3>
          <Badge className={`mt-1 font-semibold ${statusClass} border-0 shadow-none`}>{statusText}</Badge>

          <div className="absolute top-2 right-2 flex gap-1 items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    handleUpdateTableStatus(t.id, "available")
                  }}
                >
                  Set as Available
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    handleUpdateTableStatus(t.id, "occupied")
                  }}
                >
                  Set as Occupied
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    handleUpdateTableStatus(t.id, "reserved")
                  }}
                >
                  Set as Reserved
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    handleUpdateTableStatus(t.id, "cleaning")
                  }}
                >
                  Set as Cleaning
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {(t.status === "occupied" || hasOrders) && (
            <div className="flex gap-2 mt-4 pt-2 border-t border-black/5 dark:border-white/10 w-full justify-center">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                onClick={handleViewOrder(t)}
                title="View Order"
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                onClick={handlePrintOrder}
                title="Print Receipt"
              >
                <Printer className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  const showMenuItems = orderType !== "dine-in" || (orderType === "dine-in" && state.selectedTable)

  const { discount, total, subtotal } = calculateDetailedTotals()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-muted-foreground animate-pulse" />
          <h3 className="mt-2 text-sm font-medium text-foreground">Loading POS system...</h3>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Error</h2>
            <p className="text-muted-foreground">{error}</p>
            <Button onClick={() => window.location.reload()} className="mt-4 bg-red-500 hover:bg-red-600">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!hasPermission("pos.access")) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don't have permission to access the POS system.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handlePlaceOrder = async (_paymentMethod: string, saveToDatabase: boolean) => {
    try {
      await handleOrderPlacementAndPrint(saveToDatabase)
    } catch (e) {
      toast({
        title: "Error placing order",
        description: "There was an error processing your order. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsProcessingOrder(false)
    }
  }

  const handlePaymentMethodChange = (method: keyof typeof paymentMethods) => {
    setPaymentMethods((prev) => ({
      ...prev,
      [method]: !prev[method],
    }))
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen w-full bg-background text-foreground" style={{ height: '100dvh', maxHeight: '100dvh' }}>
      <div className="w-full flex flex-col md:flex-row gap-2 md:gap-3 lg:gap-4 p-2 md:p-3 lg:p-4 min-h-0 overflow-hidden flex-1">
        {/* Left Section */}
        <div className="flex-1 min-w-0 space-y-2 md:space-y-3 overflow-y-auto w-full">
          {/* Order Type Card - Always show */}
          <Card className="border-2 border-red-200 dark:border-red-900/30 bg-card">
            <CardHeader className="bg-gradient-to-r from-red-500 to-yellow-500 text-white py-3">
              <CardTitle className="text-lg flex items-center justify-between">
                Order Type
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.reload()}
                    disabled={isLoading}
                    className="text-white border-white hover:bg-white hover:text-red-500 bg-transparent h-6"
                  >
                    <RefreshCw className={`h-3 w-3 mr-1 ${isLoading ? "animate-spin" : ""}`} />
                    Refresh
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <Tabs
                value={orderType}
                onValueChange={(value: any) => {
                  setOrderType(value)
                  selectTable(null as any)
                  setShowTableSelection(false)
                }}
              >
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger
                    value="dine-in"
                    className="data-[state=active]:bg-red-500 data-[state=active]:text-white"
                  >
                    Dine-in
                  </TabsTrigger>
                  <TabsTrigger
                    value="takeaway"
                    className="data-[state=active]:bg-yellow-500 data-[state=active]:text-white"
                  >
                    Takeaway
                  </TabsTrigger>
                  <TabsTrigger
                    value="delivery"
                    className="data-[state=active]:bg-green-500 data-[state=active]:text-white"
                  >
                    Delivery
                  </TabsTrigger>
                </TabsList>
              </Tabs>
              {error && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400">
                  API Error: {error}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Table Selection for Dine-in */}
          {orderType === "dine-in" && !state.selectedTable && (
            <Card className="border-2 border-blue-200 dark:border-blue-800 bg-card">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                <CardTitle className="text-xl">Select Table</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Table Zones */}
                <div className="grid gap-2 md:gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))' }}>
                  {zones.map((zone) => (
                    <Card
                      key={zone.id}
                      className={`relative overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg border-2 ${
                        selectedTableZone === String(zone.id)
                          ? getZoneColor(zone.id).replace("bg-", "border-").replace("-100", "-300")
                          : "border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700"
                      } ${getZoneCardStyle(zone)}`}
                      onClick={() =>
                        setSelectedTableZone(selectedTableZone === String(zone.id) ? null : String(zone.id))
                      }
                    >
                      <CardContent className="p-4 text-center">
                        <div className="text-3xl mb-2 flex justify-center">{getZoneIcon(zone)}</div>
                        <h3 className={`font-semibold text-sm ${getZoneTextColor(zone)}`}>{zone.name}</h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {apiTables.filter((t) => String(tableZoneIdOf(t) ?? "") === String(zone.id)).length} tables
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                  {apiTables.filter((t) => tableZoneIdOf(t) == null).length > 0 && (
                    <Card
                      className={`relative overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg border-2 ${
                        selectedTableZone === "unzoned"
                          ? "border-gray-400 dark:border-slate-700 bg-gray-200 dark:bg-slate-800"
                          : "border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700"
                      }`}
                      onClick={() => setSelectedTableZone(selectedTableZone === "unzoned" ? null : "unzoned")}
                    >
                      <CardContent className="p-4 text-center">
                        <div className="text-3xl mb-2 flex justify-center">
                          <Utensils className="h-6 w-6 text-gray-700 dark:text-gray-400" />
                        </div>
                        <h3 className="font-semibold text-sm">Unzoned</h3>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Tables - Show all tables if no specific zone is selected */}
                <div className="space-y-4">
                  {!selectedTableZone ? (
                    <>
                      {zones.map((zone) => {
                        const tablesInZone = sortedApiTables.filter(
                          (t) => String(tableZoneIdOf(t) ?? "") === String(zone.id),
                        )
                        if (tablesInZone.length === 0) return null

                        const zoneName = (zone.name || "").toLowerCase()
                        const zoneHeaderClass =
                          zoneName.includes("ac") && !zoneName.includes("non-ac")
                            ? "bg-blue-100 text-blue-800 border-b border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900/50"
                            : zoneName.includes("non-ac")
                              ? "bg-amber-100 text-amber-800 border-b border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900/50"
                              : `${getZoneColor(zone.id)} border-b dark:border-slate-800`

                        return (
                          <Card
                            key={zone.id}
                            className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50"
                          >
                            <CardHeader className={zoneHeaderClass}>
                              <CardTitle className="flex items-center space-x-2 text-sm">
                                <div className="text-lg">{getZoneIcon(zone)}</div>
                                <span className={getZoneTextColor(zone)}>{zone.name}</span>
                                <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                                  {tablesInZone.length} tables
                                </Badge>
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="p-4">
                              <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))' }}>
                                {tablesInZone.map((t) => renderTableCard(t))}
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}

                      {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).length > 0 && (
                        <Card className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50">
                          <CardHeader className="bg-gray-100 border-b py-2 dark:bg-slate-800 dark:border-slate-700">
                            <CardTitle className="flex items-center space-x-2 text-sm">
                              <div className="text-lg">
                                <Utensils className="h-6 w-6 text-gray-700 dark:text-gray-400" />
                              </div>
                              <span>Unzoned</span>
                              <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                                {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).length} tables
                              </Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-4">
                            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))' }}>
                              {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).map((t) => renderTableCard(t))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  ) : selectedTableZone === "unzoned" ? (
                    <Card className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50">
                      <CardHeader className="bg-gray-100 border-b py-2 dark:bg-slate-800 dark:border-slate-700">
                        <CardTitle className="flex items-center space-x-2 text-sm">
                          <div className="text-lg">
                            <Utensils className="h-6 w-6 text-gray-700 dark:text-gray-400" />
                          </div>
                          <span>Unzoned</span>
                          <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                            {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).length} tables
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4">
                        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))' }}>
                          {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).map((t) => renderTableCard(t))}
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    zones
                      .filter((zone) => String(zone.id) === selectedTableZone)
                      .map((zone) => {
                        const tablesInZone = sortedApiTables.filter(
                          (t) => String(tableZoneIdOf(t) ?? "") === String(zone.id),
                        )

                        return (
                          <Card
                            key={zone.id}
                            className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50"
                          >
                            <CardHeader className="bg-gray-100 border-b py-2 dark:bg-slate-800 dark:border-slate-700">
                              <CardTitle className="flex items-center space-x-2 text-sm">
                                <div className="text-lg">{getZoneIcon(zone)}</div>
                                <span>{zone.name}</span>
                                <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                                  {tablesInZone.length} tables
                                </Badge>
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="p-4">
                              <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))' }}>
                                {tablesInZone.map((t) => renderTableCard(t))}
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Menu Section - Show when table is selected (dine-in) or for takeaway/delivery */}
          {showMenuItems && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Menu Selection</h1>
                  {orderType === "dine-in" && state.selectedTable && (
                    <p className="text-gray-600 dark:text-gray-400">
                      Table:{" "}
                      <span className="font-semibold text-red-600 dark:text-red-500">
                        {String(state.selectedTable.tableNumber || state.selectedTable.number || "N/A")}
                      </span>
                      {state.selectedTable.currentOrders && state.selectedTable.currentOrders.length > 0 && (
                        <span className="ml-2 text-sm text-orange-600 dark:text-orange-400">
                          (Active order with{" "}
                          {state.selectedTable.currentOrders.reduce(
                            (sum, order) => sum + (order.items?.length || 0),
                            0,
                          )}{" "}
                          items)
                        </span>
                      )}
                    </p>
                  )}
                  {isLoadingMenu && <p className="text-sm text-blue-600 dark:text-blue-400">Loading menu items...</p>}
                </div>
                <div className="flex flex-wrap items-center space-x-2">
                  {orderType !== "dine-in" && state.selectedTable && (
                    <Button
                      variant="outline"
                      onClick={handleChangeTable}
                      className="border-red-200 dark:border-red-900/30 hover:bg-red-50 dark:hover:bg-red-950/30 bg-transparent"
                    >
                      Change Table
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={fetchMenuItems}
                    disabled={isLoadingMenu}
                    className="border-blue-200 dark:border-blue-900/30 hover:bg-blue-50 dark:hover:bg-blue-950/30 bg-transparent"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingMenu ? "animate-spin" : ""}`} />
                    Reload Menu
                  </Button>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      type="text"
                      placeholder="Search menu items..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-64 border-red-200 dark:border-slate-800 dark:bg-slate-950 focus:border-red-500"
                    />

                    <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={isLoadingCategories}>
                      <SelectTrigger className="w-40 border-red-200 dark:border-slate-800 dark:bg-slate-950">
                        <SelectValue placeholder={isLoadingCategories ? "Loading..." : "Category"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">All Categories</SelectItem>
                        {apiCategories
                          .filter((category) => category && category.name && category.name.trim() !== "")
                          .map((category) => (
                            <SelectItem key={`category-${category.id}`} value={category.name}>
                              {category.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>

                    <Select value={selectedType} onValueChange={setSelectedType}>
                      <SelectTrigger className="w-32 border-red-200 dark:border-slate-800 dark:bg-slate-950">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="veg">🟢 Veg</SelectItem>
                        <SelectItem value="non-veg">🔴 Non-Veg</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Menu Items Grid */}
              {isLoadingMenu ? (
                <div className="grid gap-2 md:gap-3 lg:gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' }}>
                  {[...Array(6)].map((_, index) => (
                    <Card
                      key={`skeleton-${index}`}
                      className="border-2 border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
                    >
                      <CardContent className="p-3">
                        <div className="relative">
                          <div className="w-full h-24 bg-gray-200 dark:bg-slate-700 rounded-lg mb-2"></div>
                          <div className="absolute top-1 left-1 w-3 h-3 border-2 border-gray-300 dark:border-slate-600 rounded-sm bg-gray-100 dark:bg-slate-700"></div>
                        </div>
                        <div className="space-y-2">
                          <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-3/4"></div>
                          <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-1/2"></div>
                          <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-full"></div>
                          <div className="flex justify-between">
                            <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/4"></div>
                            <div className="h-5 bg-gray-200 dark:bg-slate-700 rounded w-1/3"></div>
                          </div>
                        </div>
                        <div className="flex space-x-1 mt-3">
                          <div className="flex-1 h-7 bg-gray-200 dark:bg-slate-700 rounded"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="mx-auto h-12 w-12 text-gray-400 animate-pulse" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No menu items found</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Try adjusting your search or filters</p>
                </div>
              ) : (
                <div className="grid gap-1.5 md:gap-2 lg:gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
                  {filteredItems.map((item) => (
                    <Card
                      key={item.id}
                      className={`border-2 transition-all duration-200 hover:shadow-lg ${
                        item.available
                          ? "border-red-100 hover:border-red-300 bg-white dark:border-red-900/30 dark:bg-slate-900 cursor-pointer"
                          : "border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/50"
                      }`}
                      onClick={() => item.available && handleMenuItemClick(item)}
                    >
                      <CardContent className="p-3">
                        <div className="relative">
                          <img
                            src={
                              item.image ||
                              "/placeholder.svg?height=96&width=128" ||
                              "/placeholder.svg"
                            }
                            alt={item.image ? `${item.name} image` : "Menu item placeholder"}
                            className="w-full h-20 object-cover rounded-lg mb-1"
                            onError={(e) => {
                              ;(e.target as HTMLImageElement).src = "/placeholder.svg?height=96&width=128"
                            }}
                          />
                          <div
                            className={`absolute top-1 left-1 w-2.5 h-2.5 border-2 ${getTypeColor(
                              item.type,
                            )} rounded-sm flex items-center justify-center bg-white dark:bg-slate-800`}
                          >
                            {getTypeIcon(item.type)}
                          </div>

                          {renderSpiceLevelIndicator(item)}

                          {item.preparationTime && (
                            <div className="absolute bottom-0.5 right-0.5 bg-black bg-opacity-70 text-white text-xs px-0.5 py-0 rounded flex items-center">
                              <Clock className="h-2 w-2 mr-0.5" />
                              {item.preparationTime}m
                            </div>
                          )}
                        </div>

                        <div className="space-y-0.5">
                          <h3 className="font-semibold text-xs text-gray-900 dark:text-gray-100 line-clamp-1">
                            {item.name}
                          </h3>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-red-600 dark:text-red-500 text-xs">
                              ₹{item.price.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Current Order sidebar - Always visible when table is selected or for takeaway/delivery */}
        {showMenuItems && (
          <div className="w-full md:w-96 lg:w-[20rem] space-y-2 md:space-y-3 h-auto md:h-[calc(100dvh-2rem)] sticky top-2 z-10 flex-shrink-0 overflow-y-auto">
            <Card className="border-2 border-red-200 dark:border-red-900/30 bg-card h-full flex flex-col">
              <CardHeader className="bg-gradient-to-r from-red-500 to-yellow-500 text-white py-3 flex-shrink-0">
                <CardTitle className="flex items-center justify-between text-lg">
                  <span>Current Order</span>
                  <div className="flex items-center gap-1">
                    {state.cart.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearCart}
                        className="text-white border-white hover:bg-white hover:text-red-500 bg-transparent h-6"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              
              <CardContent className="space-y-0 p-3 flex-1 overflow-hidden flex flex-col min-h-0">
                {/* Selected Table Display for Dine-in - COMPACT */}
                {orderType === "dine-in" && state.selectedTable && (
                  <div className="rounded-lg border border-green-200 dark:border-green-900/30 bg-green-50 dark:bg-green-950/20 p-2 flex-shrink-0 mb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Utensils className="h-3 w-3 text-green-600" />
                        <div>
                          <div className="text-xs font-bold text-green-900 dark:text-green-300">
                            {state.selectedTable?.tableNumber || state.selectedTable?.number || "No table"}
                          </div>
                          <p className="text-xs text-green-700 dark:text-green-500">
                            {state.selectedTable?.capacity} seats
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => selectTable(null)}
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-xs bg-transparent"
                      >
                        Change
                      </Button>
                    </div>
                  </div>
                )}

                {/* Customer Info Display - COMPACT */}
                {customerId && customerInfo.name && (
                  <div className="rounded-lg border border-blue-200 dark:border-blue-900/30 bg-blue-50 dark:bg-blue-950/20 p-2 flex-shrink-0 mb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users className="h-3 w-3 text-blue-600" />
                        <div>
                          <p className="text-xs font-medium text-blue-900 dark:text-blue-300">{customerInfo.name}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setCustomerId(null)
                          setCustomerInfo({ name: "", phone: "", address: "" })
                        }}
                        className="h-5 w-5 p-0 text-red-500"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Customer Lookup - COMPACT */}
                <div className="rounded-lg border border-blue-200 dark:border-blue-900/30 bg-blue-50 dark:bg-blue-950/20 p-2 flex-shrink-0 mb-2">
                  <button
                    onClick={() => setShowCustomerLookup(!showCustomerLookup)}
                    className="w-full flex items-center justify-between"
                  >
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3 text-blue-600" />
                      <h3 className="text-xs font-semibold text-blue-800 dark:text-blue-400">Customer Lookup</h3>
                    </div>
                    <span className="text-xs text-blue-600 dark:text-blue-400">{showCustomerLookup ? "−" : "+"}</span>
                  </button>

                  {showCustomerLookup && (
                    <div className="mt-2">
                      <Tabs value={customerLookupTab} onValueChange={(val) => setCustomerLookupTab(val as "phone" | "name")}>
                        <TabsList className="grid w-full grid-cols-2 mb-2 h-7">
                          <TabsTrigger value="phone" className="text-xs py-1">
                            Phone
                          </TabsTrigger>
                          <TabsTrigger value="name" className="text-xs py-1">
                            Name
                          </TabsTrigger>
                        </TabsList>

                        {customerLookupTab === "phone" && (
                          <div className="flex gap-1">
                            <Input
                              type="text"
                              placeholder="Phone number..."
                              value={customerPhoneInput}
                              onChange={(e) => setCustomerPhoneInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCustomerPhoneLookup()
                              }}
                              className="flex-1 border border-blue-300 dark:border-blue-800 dark:bg-slate-950 focus:border-blue-500 rounded px-2 py-1 text-xs h-7"
                            />
                            <Button
                              onClick={handleCustomerPhoneLookup}
                              disabled={searchingCustomer}
                              size="sm"
                              className="bg-blue-500 hover:bg-blue-600 text-white h-7 px-2"
                            >
                              {searchingCustomer ? "..." : "Find"}
                            </Button>
                          </div>
                        )}

                        {customerLookupTab === "name" && (
                          <div className="flex gap-1">
                            <Input
                              type="text"
                              placeholder="Customer name..."
                              value={customerNameInput}
                              onChange={(e) => setCustomerNameInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCustomerNameLookup()
                              }}
                              className="flex-1 border border-blue-300 dark:border-blue-800 dark:bg-slate-950 focus:border-blue-500 rounded px-2 py-1 text-xs h-7"
                            />
                            <Button
                              onClick={handleCustomerNameLookup}
                              disabled={searchingCustomer}
                              size="sm"
                              className="bg-blue-500 hover:bg-blue-600 text-white h-7 px-2"
                            >
                              {searchingCustomer ? "..." : "Find"}
                            </Button>
                          </div>
                        )}
                      </Tabs>
                    </div>
                  )}
                </div>

                {/* Special Instructions & Discount - COMPACT */}
                {state.cart.length > 0 && (
                  <div className="space-y-1 flex-shrink-0 mt-2 pt-2 border-t dark:border-slate-700">
                    <div>
                      <Textarea
                        placeholder="Special instructions..."
                        value={specialInstructions}
                        onChange={(e) => setSpecialInstructions(e.target.value)}
                        className="w-full border border-red-200 dark:border-slate-800 dark:bg-slate-950 focus:border-red-500 rounded px-2 py-1 text-xs min-h-[1.5rem] h-6"
                        rows={1}
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-2 pb-2">
                      <Input
                        type="number"
                        placeholder="Discount %"
                        value={discountPercentage || ""}
                        onChange={(e) => setDiscountPercentage(Number(e.target.value) || 0)}
                        className="w-full border border-red-200 dark:border-slate-800 dark:bg-slate-950 focus:border-red-500 rounded px-2 py-1 text-xs h-6"
                        min="0"
                        max="100"
                        step="1"
                      />
                    </div>
                  </div>
                )}

                {/* Cart Items with Scroll */}
                <Separator className="my-2" />
                
                <div className="flex-1 overflow-hidden flex flex-col">
                  <div className="space-y-1 overflow-y-auto flex-1 max-h-32 sm:max-h-40 md:max-h-64 lg:max-h-96 min-h-0">
                    {state.cart.length === 0 ? (
                      <div className="text-center py-8">
                        <ShoppingCart className="mx-auto h-8 w-8 text-gray-400" />
                        <p className="mt-1 text-xs text-gray-500">Cart is empty</p>
                      </div>
                    ) : (
                      state.cart.map((item, cartIndex) => (
                        <div
                          key={item.id}
                          className="flex flex-col p-1 bg-gray-50 dark:bg-slate-800/50 rounded border dark:border-slate-700 space-y-0.5"
                        >
                          {/* Main item row */}
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center space-x-1 min-w-0 flex-1">
                              {getTypeIcon(item.menuItem.type)}
                              <h4 className="font-medium text-xs text-gray-900 dark:text-gray-100 truncate">
                                {item.menuItem.name}
                              </h4>
                            </div>
                            
                            {/* Quantity controls */}
                            <div className="flex items-center space-x-0.5 flex-shrink-0">
                              <Button
                                size="icon"
                                variant="outline"
                                onClick={() => {
                                  if (item.quantity > 1) {
                                    updateQuantity(item.id, item.quantity - 1)
                                  } else {
                                    removeFromCart(item.id)
                                  }
                                }}
                                className="h-5 w-5 p-0 border-red-100 dark:border-slate-700"
                              >
                                <Minus className="h-2.5 w-2.5" />
                              </Button>
                              <span className="text-xs font-medium w-4 text-center text-gray-900 dark:text-gray-100">
                                {item.quantity}
                              </span>
                              <Button
                                size="icon"
                                variant="outline"
                                onClick={() => updateQuantity(item.id, Math.min(item.quantity + 1, 999))}
                                className="h-5 w-5 p-0 border-red-100 dark:border-slate-700"
                              >
                                <Plus className="h-2.5 w-2.5" />
                              </Button>
                            </div>

                            {/* Delete button */}
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() => removeFromCart(item.id)}
                              className="h-5 w-5 p-0 text-red-600 hover:text-red-700 border-red-100 dark:border-slate-700 flex-shrink-0 ml-0.5"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </Button>

                            {/* Price */}
                            <p className="text-xs font-semibold text-red-600 dark:text-red-500 flex-shrink-0 ml-1">
                              ₹{item.subtotal}
                            </p>
                          </div>

                          {/* Modifiers and add-ons */}
                          {(item.modifiers.length > 0 || item.addOns.length > 0) && (
                            <div className="flex flex-wrap gap-0.5 text-xs">
                              {item.modifiers.map((modifier) => (
                                <span
                                  key={modifier.id}
                                  className="bg-gray-200 text-gray-700 dark:bg-slate-700 dark:text-gray-300 px-1 py-0 rounded"
                                >
                                  {modifier.name}
                                </span>
                              ))}
                              {item.addOns.map((addon, index) => (
                                <span
                                  key={index}
                                  className="bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 px-1 py-0 rounded border border-blue-200 dark:border-blue-800"
                                >
                                  {addon.optionName}
                                  {addon.price > 0 && ` +${addon.price}`}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Special requests */}
                          {item.specialRequests && (
                            <div className="text-xs bg-yellow-50 text-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-400 px-1 py-0.5 rounded truncate">
                              📝 {item.specialRequests}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Payment Methods */}
                {state.cart.length > 0 && (
                  <div className="space-y-0.5 bg-blue-50 dark:bg-blue-950/30 p-1 rounded-lg border border-blue-200 dark:border-blue-800 flex-shrink-0 mt-2">
                    <p className="text-xs font-medium text-blue-800 dark:text-blue-400">Payment:</p>
                    <div className="flex items-center justify-start gap-1 sm:gap-2">
                      {["cash", "UPI", "card"].map((method) => (
                        <div key={method} className="flex items-center space-x-1">
                          <Checkbox
                            id={method}
                            checked={paymentMethods[method as keyof typeof paymentMethods]}
                            onCheckedChange={() => handlePaymentMethodChange(method as keyof typeof paymentMethods)}
                            className="h-2.5 w-2.5 data-[state=checked]:bg-primary"
                          />
                          <Label 
                            htmlFor={method} 
                            className="text-ms px-3 cursor-pointer dark:text-gray-300 whitespace-nowrap"
                          >
                            {method === "cash" ? "Cash" : method === "UPI" ? "Upi" : "Card"}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Totals */}
                <Separator className="my-2" />
                <div className="space-y-1 bg-gray-50 dark:bg-slate-800/50 p-2 rounded-lg border border-gray-200 dark:border-gray-700 flex-shrink-0">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 dark:text-gray-300">Item Total</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">₹{subtotal.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-700 dark:text-gray-300">
                        Discount ({discountPercentage.toFixed(0)}%)
                      </span>
                      <span className="font-semibold text-green-600 dark:text-green-400">-₹{discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-1 border-t dark:border-slate-700">
                    <span className="text-sm font-bold text-gray-900 dark:text-gray-100">TO PAY</span>
                    <span className="text-lg font-bold text-red-600 dark:text-red-500">₹{total.toFixed(2)}</span>
                  </div>
                </div>

                <br />
                {/* Action Buttons */}
                {state.cart.length > 0 && (
  <div className="flex flex-col gap-1 flex-shrink-0 mt-2">
    {/* First row - 2 buttons */}
    <div className="grid grid-cols-2 gap-1">
      <Button
        className="bg-teal-600 hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-800 h-7 sm:h-6 text-xs px-1"
        onClick={async () => {
          setIsProcessingOrder(true)
          await handleOrderPlacementAndPrint(true, "Print")
          setIsProcessingOrder(false)
        }}
        disabled={state.cart.length === 0 || isProcessingOrder}
      >
        <Printer className="h-2.5 w-2.5 sm:h-2 sm:w-2 mr-0.5" />
        Print
      </Button>
      <Button
        className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 h-7 sm:h-6 text-xs px-1"
        onClick={async () => {
          setIsProcessingOrder(true)
          await handleOrderPlacementAndPrint(false, "KOT")
          setIsProcessingOrder(false)
        }}
        disabled={state.cart.length === 0 || isProcessingOrder}
      >
        <Send className="h-2.5 w-2.5 sm:h-2 sm:w-2 mr-0.5" />
        KOT
      </Button>
    </div>
    
    {/* Second row - 2 buttons */}
    <div className="grid grid-cols-2 gap-1">
      <Button
        className="bg-purple-600 hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-800 h-7 sm:h-6 text-xs px-1"
        onClick={async () => {
          setIsProcessingOrder(true)
          await handlePrintKotAndBill()
          setIsProcessingOrder(false)
        }}
        disabled={state.cart.length === 0 || isProcessingOrder}
      >
        <Printer className="h-2.5 w-2.5 sm:h-2 sm:w-2 mr-0.5" />
        Print & KOT
      </Button>
      <Button
        className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800 h-7 sm:h-6 text-xs px-1"
        onClick={async () => {
          setIsProcessingOrder(true)
          await handleOrderPlacementAndPrint(true, "PlaceOrder")
          setIsProcessingOrder(false)
        }}
        disabled={state.cart.length === 0 || isProcessingOrder}
      >
        <CheckCircle className="h-2.5 w-2.5 sm:h-2 sm:w-2 mr-0.5" />
        Place Order
      </Button>
    </div>
  </div>
)}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Item Added Notification - Mobile only */}
      {showItemAddedNotification && (
        <div className="md:hidden fixed top-4 left-4 right-4 z-50 bg-green-500 text-white p-3 rounded-lg shadow-lg flex items-center gap-2 animate-bounce">
          <CheckCircle className="h-5 w-5" />
          <div className="flex-1">
            <p className="text-sm font-medium">{lastAddedItem}</p>
            <p className="text-xs opacity-90">Added to cart</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowItemAddedNotification(false)}
            className="text-white hover:bg-green-600 h-5 w-5 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Cancel Order Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-[425px] dark:bg-slate-900 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="flex items-center text-red-600">
              <X className="h-5 w-5 mr-2" />
              Cancel Order
            </DialogTitle>
            <DialogDescription className="dark:text-gray-400">
              Please provide a reason for cancelling this order. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="cancelReason" className="dark:text-gray-300">
                Cancellation Reason *
              </Label>
              <Textarea
                id="cancelReason"
                placeholder="e.g., Customer request, Wrong order, Kitchen issue, Out of stock..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="min-h-[100px] border-red-200 dark:border-red-900/30 dark:bg-slate-950 focus:border-red-500"
              />
            </div>
          </div>
          <DialogFooter className="space-x-2">
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialogOpen(false)
                setSelectedOrderId(null)
                setCancelReason("")
              }}
              className="dark:bg-slate-800 dark:border-slate-700 dark:hover:bg-slate-700"
            >
              Keep Order
            </Button>
            <Button
              onClick={() => {
                toast({
                  title: "Info",
                  description: "Cancel order functionality is currently disabled.",
                  variant: "default",
                })
              }}
              className="bg-red-600 hover:bg-red-700"
              disabled={!cancelReason.trim()}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Info Dialog */}
      <Dialog open={showCustomerDialog} onOpenChange={setShowCustomerDialog}>
        <DialogContent className="sm:max-w-[425px] dark:bg-slate-900 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="dark:text-gray-200">Customer Information</DialogTitle>
            <DialogDescription className="dark:text-gray-400">
              Add customer details for this order (optional)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Customer Phone Lookup */}
            <div className="space-y-2">
              <Label htmlFor="customerPhoneInput" className="dark:text-gray-300">
                Phone Number
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="customerPhoneInput"
                  placeholder="Enter phone number"
                  value={customerPhoneInput}
                  onChange={(e) => setCustomerPhoneInput(e.target.value)}
                  className="dark:bg-slate-950 dark:border-slate-800 dark:placeholder-gray-500"
                />
                <Button onClick={handleCustomerPhoneLookup} disabled={searchingCustomer || !customerPhoneInput.trim()}>
                  {searchingCustomer ? "Searching..." : "Lookup"}
                </Button>
              </div>
              {customerNotFound && (
                <p className="text-xs text-red-500">Customer not found. Please fill in the details below.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerNameLookup" className="dark:text-gray-300">
                Or Search by Name
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="customerNameLookup"
                  placeholder="Enter customer name"
                  value={customerNameInput}
                  onChange={(e) => setCustomerNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleCustomerNameLookup()
                    }
                  }}
                  className="dark:bg-slate-950 dark:border-slate-800 dark:placeholder-gray-500"
                />
                <Button onClick={handleCustomerNameLookup} disabled={searchingCustomer || !customerNameInput.trim()}>
                  {searchingCustomer ? "Searching..." : "Lookup"}
                </Button>
              </div>
            </div>

            {/* Customer Details */}
            <div className="space-y-2">
              <Label htmlFor="customerName" className="dark:text-gray-300">
                Name
              </Label>
              <Input
                id="customerName"
                placeholder="Customer name"
                value={customerInfo.name}
                onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                className="dark:bg-slate-950 dark:border-slate-800 dark:placeholder-gray-500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerPhone" className="dark:text-gray-300">
                Phone
              </Label>
              <Input
                id="customerPhone"
                placeholder="Phone number"
                value={customerInfo.phone}
                onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                className="dark:bg-slate-950 dark:border-slate-800 dark:placeholder-gray-500"
              />
            </div>
            {orderType === "delivery" && (
              <div className="space-y-2">
                <Label htmlFor="customerAddress" className="dark:text-gray-300">
                  Delivery Address
                </Label>
                <Textarea
                  id="customerAddress"
                  placeholder="Delivery address"
                  value={customerInfo.address}
                  onChange={(e) =>
                    setCustomerInfo({
                      ...customerInfo,
                      address: e.target.value,
                    })
                  }
                  className="min-h-[80px] dark:bg-slate-950 dark:border-slate-800 dark:placeholder-gray-500"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCustomerDialog(false)
                setCustomerPhoneInput("")
                setCustomerNameInput("")
                setCustomerNotFound(false)
                setCustomerId(null)
                setCustomerInfo({ name: "", phone: "", address: "" })
                setCustomerLookupTab("phone")
              }}
              className="dark:bg-slate-800 dark:border-slate-700 dark:hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowCustomerDialog(false)
                toast({
                  title: "Customer Info Saved",
                  description: "Customer information has been updated",
                })
              }}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Details Modal */}
      <Dialog open={showOrderDetails} onOpenChange={setShowOrderDetails}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto dark:bg-slate-900 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="flex items-center dark:text-gray-200">
              <Eye className="h-5 w-5 mr-2" />
              Order Details
            </DialogTitle>
            <DialogDescription className="dark:text-gray-400">
              Detailed information about the selected order
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium dark:text-gray-300">Order Number</Label>
                  <p className="text-sm dark:text-gray-200">{selectedOrder.orderNumber || selectedOrder.number}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-300">Status</Label>
                  <p className="text-sm dark:text-gray-200">{selectedOrder.orderStatus || selectedOrder.status}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-300">Table Number</Label>
                  <p className="text-sm dark:text-gray-200">{String(selectedOrder.tableNumber || "N/A")}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-300">Order Date</Label>
                  <p className="text-sm dark:text-gray-200">
                    {new Date(selectedOrder.createdAt || selectedOrder.orderDate).toLocaleString()}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-300">Number of Guests</Label>
                  <p className="text-sm dark:text-gray-200">
                    {selectedOrder.numberOfGuests || selectedOrder.numberofguests || "-"}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium dark:text-gray-300">Total Amount</Label>
                  <p className="text-sm font-bold text-green-600 dark:text-green-400">
                    ₹{(selectedOrder.totalAmount ?? selectedOrder.total ?? 0).toFixed(2)}
                  </p>
                </div>
              </div>

              {selectedOrder.specialInstructions && selectedOrder.specialInstructions.trim() !== "" && (
                <div className="p-4 bg-orange-50 border-l-4 border-orange-400 rounded-r-lg dark:bg-orange-950/50 dark:border-orange-800">
                  <div className="flex items-start space-x-3">
                    <div className="text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0">📝</div>
                    <div className="flex-1">
                      <h4 className="font-medium text-orange-800 dark:text-orange-300 mb-2">Special Instructions:</h4>
                      <p className="text-orange-700 dark:text-orange-400 text-sm break-words leading-relaxed">
                        {selectedOrder.specialInstructions}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {selectedOrder.items && (
                <div>
                  <Label className="text-sm font-medium mb-2 block dark:text-gray-300">Order Items</Label>
                  <div className="border rounded-lg overflow-hidden dark:border-slate-700">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100 border-b dark:bg-slate-800 dark:border-slate-700">
                        <tr>
                          <th className="text-left p-2 dark:text-gray-300">Item Name</th>
                          <th className="text-center p-2 dark:text-gray-300">Qty</th>
                          <th className="text-right p-2 dark:text-gray-300">Unit Price</th>
                          <th className="text-right p-2 dark:text-gray-300">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemsList = Array.isArray(selectedOrder.items)
                            ? selectedOrder.items
                            : selectedOrder.items?.$values && Array.isArray(selectedOrder.items.$values)
                              ? selectedOrder.items.$values
                              : []

                          if (itemsList.length === 0) {
                            return (
                              <tr>
                                <td colSpan={4} className="p-4 text-center text-gray-500 dark:text-gray-400">
                                  No items in this order
                                </td>
                              </tr>
                            )
                          }

                          return itemsList.map((item: any, index: number) => (
                            <tr
                              key={index}
                              className="border-b hover:bg-gray-50 dark:hover:bg-slate-800/50 dark:border-slate-700"
                            >
                              <td className="p-2 text-left dark:text-gray-200">
                                {item.name || item.itemName || "Unknown Item"}
                              </td>
                              <td className="p-2 text-center dark:text-gray-200">{item.quantity ?? 1}</td>
                              <td className="p-2 text-right dark:text-gray-200">
                                ₹{(item.unitPrice ?? item.price ?? 0).toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-medium dark:text-gray-200">
                                ₹
                                {(
                                  item.totalPrice ??
                                  item.total ??
                                  (item.quantity ?? 1) * (item.unitPrice ?? item.price ?? 0)
                                ).toFixed(2)}
                              </td>
                            </tr>
                          ))
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="border-t pt-4 dark:border-slate-700">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-700 dark:text-gray-300">Subtotal:</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      ₹{subtotal.toFixed(2)}
                    </span>
                  </div>
                  {(selectedOrder.taxAmount ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300">Tax:</span>
                      <span className="text-sm dark:text-gray-200">₹{(selectedOrder.taxAmount ?? 0).toFixed(2)}</span>
                    </div>
                  )}
                  {(selectedOrder.discount ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm text-green-600 dark:text-green-400">Discount:</span>
                      <span className="text-sm text-green-600 dark:text-green-400">
                        -₹{(selectedOrder.discount ?? 0).toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base border-t pt-2 dark:border-slate-700">
                    <span className="text-gray-900 dark:text-gray-100">Total Amount:</span>
                    <span className="text-green-600 dark:text-green-400">
                      ₹{(selectedOrder.totalAmount ?? selectedOrder.total ?? 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="font-medium dark:text-gray-300">Payment Method</Label>
                  <p className="dark:text-gray-200">{selectedOrder.paymentMethod || "N/A"}</p>
                </div>
                <div>
                  <Label className="font-medium dark:text-gray-300">Payment Status</Label>
                  <p>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        selectedOrder.paymentStatus === "Paid"
                          ? "bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-400"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/50 dark:text-yellow-400"
                      }`}
                    >
                      {selectedOrder.paymentStatus}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              onClick={handlePrintTableOrderFromModal}
              className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
            >
              <Printer className="h-4 w-4 mr-2" />
              Print Order
            </Button>
            <Button
              onClick={() => setShowOrderDetails(false)}
              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update table selection section to use renderTableCard for consistency */}
      {orderType === "dine-in" && showTableSelection && (
        <div className="flex-1 overflow-y-auto space-y-4 p-4">
          {selectedTableZone === "all" ? (
            <>
              {zones.map((zone) => {
                const tablesInZone = sortedApiTables.filter((t) => String(tableZoneIdOf(t) ?? "") === String(zone.id))

                if (tablesInZone.length === 0) return null

                const zoneName = (zone.name || "").toLowerCase()
                const zoneHeaderClass =
                  zoneName.includes("ac") && !zoneName.includes("non-ac")
                    ? "bg-blue-100 text-blue-800 border-b border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900/50"
                    : zoneName.includes("non-ac")
                      ? "bg-amber-100 text-amber-800 border-b border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900/50"
                      : `${getZoneColor(zone.id)} border-b dark:border-slate-800`

                return (
                  <Card key={zone.id} className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50">
                    <CardHeader className={zoneHeaderClass}>
                      <CardTitle className="flex items-center space-x-2 text-sm">
                        <div className="text-lg">{getZoneIcon(zone)}</div>
                        <span className={getZoneTextColor(zone)}>{zone.name}</span>
                        <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                          {tablesInZone.length} tables
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                        {tablesInZone.map((t) => renderTableCard(t))}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}

              {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).length > 0 && (
                <Card className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50">
                  <CardHeader className="bg-gray-100 border-b py-2 dark:bg-slate-800 dark:border-slate-700">
                    <CardTitle className="flex items-center space-x-2 text-sm">
                      <div className="text-lg">
                        <Utensils className="h-6 w-6 text-gray-700 dark:text-gray-400" />
                      </div>
                      <span>Unzoned</span>
                      <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                        {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).length} tables
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                      {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).map((t) => renderTableCard(t))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : selectedTableZone === "unzoned" ? (
            <Card className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50">
              <CardHeader className="bg-gray-100 border-b py-2 dark:bg-slate-800 dark:border-slate-700">
                <CardTitle className="flex items-center space-x-2 text-sm">
                  <div className="text-lg">
                    <Utensils className="h-6 w-6 text-gray-700 dark:text-gray-400" />
                  </div>
                  <span>Unzoned</span>
                  <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                    {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).length} tables
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                  {sortedApiTables.filter((t) => tableZoneIdOf(t) == null).map((t) => renderTableCard(t))}
                </div>
              </CardContent>
            </Card>
          ) : (
            zones
              .filter((zone) => String(zone.id) === selectedTableZone)
              .map((zone) => {
                const tablesInZone = sortedApiTables.filter((t) => String(tableZoneIdOf(t) ?? "") === String(zone.id))

                return (
                  <Card key={zone.id} className="border border-gray-200 dark:border-slate-800 dark:bg-slate-900/50">
                    <CardHeader className="bg-gray-100 border-b py-2 dark:bg-slate-800 dark:border-slate-700">
                      <CardTitle className="flex items-center space-x-2 text-sm">
                        <div className="text-lg">{getZoneIcon(zone)}</div>
                        <span>{zone.name}</span>
                        <Badge variant="outline" className="ml-auto text-xs dark:bg-slate-800/50">
                          {tablesInZone.length} tables
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                        {tablesInZone.map((t) => renderTableCard(t))}
                      </div>
                    </CardContent>
                  </Card>
                )
              })
          )}
        </div>
      )}
    </div>
  )
}
