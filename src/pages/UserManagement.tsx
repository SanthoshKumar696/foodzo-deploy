"use client"

import type React from "react"
import { useState, useEffect, useCallback, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import {
  Plus,
  Edit,
  Trash2,
  Users,
  Shield,
  Key,
  UserCheck,
  Search,
  Filter,
  Loader2,
  AlertCircle,
  Home,
  Save,
  X,
  Eye,
  EyeOff,
  ChevronDown,
} from "lucide-react"
import UserService from "../services/userService"
import RoleService, { type Role } from "../services/RoleService"
import PermissionService, { type Permission } from "../services/PermissionService"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "../contexts/AuthContext"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface User {
  id: number
  organizationId: number
  username: string
  email: string
  emailVerifiedAt: string | null
  firstName: string
  lastName: string
  phone: string
  avatarUrl: string
  roleIds: number[]
  roles: string[]
  permissionIds: number[]
  permissions: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
  lastLogin?: Date
  gender?: string
  dateOfBirth?: string
  address?: string
  postalCode?: string
  country?: string
  state?: string
  city?: string
  roleId?: number // Added for role filtering in filteredUsers
  isPasswordResetRequired?: boolean // Added field
}

const UserManagement: React.FC = () => {
  const { toast } = useToast()
  const { hasPermission } = useAuth()
  const [activeTab, setActiveTab] = useState("users")
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false)
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false)
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all")
  const [roleFilter, setRoleFilter] = useState<number[]>([])
  const [roleSearchTerm, setRoleSearchTerm] = useState("")
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({})
  const [expandedRoles, setExpandedRoles] = useState<Set<number>>(new Set())
  const [expandedPermissions, setExpandedPermissions] = useState<Set<number>>(new Set())

  const countries = [
    { code: "US", name: "United States" },
    { code: "CA", name: "Canada" },
    { code: "GB", name: "United Kingdom" },
    { code: "AU", name: "Australia" },
    { code: "DE", name: "Germany" },
    { code: "FR", name: "France" },
    { code: "IN", name: "India" },
    { code: "JP", name: "Japan" },
    { code: "CN", name: "China" },
    { code: "BR", name: "Brazil" },
  ]

  const statesByCountry: Record<string, Array<{ code: string; name: string }>> = {
    US: [
      { code: "CA", name: "California" },
      { code: "NY", name: "New York" },
      { code: "TX", name: "Texas" },
      { code: "FL", name: "Florida" },
      { code: "IL", name: "Illinois" },
    ],
    CA: [
      { code: "ON", name: "Ontario" },
      { code: "BC", name: "British Columbia" },
      { code: "AB", name: "Alberta" },
      { code: "QC", name: "Quebec" },
    ],
    GB: [
      { code: "ENG", name: "England" },
      { code: "SCT", name: "Scotland" },
      { code: "WLS", name: "Wales" },
      { code: "NIR", name: "Northern Ireland" },
    ],
    IN: [
      { code: "AP", name: "Andhra Pradesh" },
      { code: "AR", name: "Arunachal Pradesh" },
      { code: "AS", name: "Assam" },
      { code: "BR", name: "Bihar" },
      { code: "CT", name: "Chhattisgarh" },
      { code: "GA", name: "Goa" },
      { code: "GJ", name: "Gujarat" },
      { code: "HR", name: "Haryana" },
      { code: "HP", name: "Himachal Pradesh" },
      { code: "JH", name: "Jharkhand" },
      { code: "KA", name: "Karnataka" },
      { code: "KL", name: "Kerala" },
      { code: "MP", name: "Madhya Pradesh" },
      { code: "MH", name: "Maharashtra" },
      { code: "MN", name: "Manipur" },
      { code: "ML", name: "Meghalaya" },
      { code: "MZ", name: "Mizoram" },
      { code: "NL", name: "Nagaland" },
      { code: "OR", name: "Odisha" },
      { code: "PB", name: "Punjab" },
      { code: "RJ", name: "Rajasthan" },
      { code: "SK", name: "Sikkim" },
      { code: "TN", name: "Tamil Nadu" },
      { code: "TG", name: "Telangana" },
      { code: "TR", name: "Tripura" },
      { code: "UP", name: "Uttar Pradesh" },
      { code: "UT", name: "Uttarakhand" },
      { code: "WB", name: "West Bengal" },
      { code: "AN", name: "Andaman and Nicobar Islands" },
      { code: "CH", name: "Chandigarh" },
      { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu" },
      { code: "DL", name: "Delhi" },
      { code: "JK", name: "Jammu and Kashmir" },
      { code: "LA", name: "Ladakh" },
      { code: "LD", name: "Lakshadweep" },
      { code: "PY", name: "Puducherry" },
    ],
  }

  const citiesByState: Record<string, Array<string>> = {
    CA: ["Los Angeles", "San Francisco", "San Diego", "Sacramento"],
    NY: ["New York City", "Buffalo", "Rochester", "Syracuse"],
    TX: ["Houston", "Dallas", "Austin", "San Antonio"],
    ON: ["Toronto", "Ottawa", "Hamilton", "London"],
    BC: ["Vancouver", "Victoria", "Surrey", "Burnaby"],
    ENG: ["London", "Manchester", "Birmingham", "Liverpool"],
    // Indian states cities
    AP: [
      "Visakhapatnam",
      "Vijayawada",
      "Guntur",
      "Nellore",
      "Kurnool",
      "Rajahmundry",
      "Tirupati",
      "Kadapa",
      "Anantapur",
      "Eluru",
    ],
    AR: ["Itanagar", "Naharlagun", "Pasighat", "Tezpur", "Bomdila", "Ziro", "Along", "Changlang", "Tezu", "Khonsa"],
    AS: [
      "Guwahati",
      "Silchar",
      "Dibrugarh",
      "Jorhat",
      "Nagaon",
      "Tinsukia",
      "Tezpur",
      "Bongaigaon",
      "Karimganj",
      "Sivasagar",
    ],
    BR: [
      "Patna",
      "Gaya",
      "Bhagalpur",
      "Muzaffarpur",
      "Purnia",
      "Darbhanga",
      "Bihar Sharif",
      "Arrah",
      "Begusarai",
      "Katihar",
    ],
    CT: [
      "Raipur",
      "Bhilai",
      "Korba",
      "Bilaspur",
      "Durg",
      "Rajnandgaon",
      "Jagdalpur",
      "Raigarh",
      "Ambikapur",
      "Mahasamund",
    ],
    GA: [
      "Panaji",
      "Vasco da Gama",
      "Margao",
      "Mapusa",
      "Ponda",
      "Bicholim",
      "Curchorem",
      "Sanquelim",
      "Valpoi",
      "Quepem",
    ],
    GJ: [
      "Ahmedabad",
      "Surat",
      "Vadodara",
      "Rajkot",
      "Bhavnagar",
      "Jamnagar",
      "Junagadh",
      "Gandhinagar",
      "Anand",
      "Navsari",
    ],
    HR: [
      "Gurugram",
      "Faridabad",
      "Panipat",
      "Ambala",
      "Yamunanagar",
      "Rohtak",
      "Hisar",
      "Karnal",
      "Sonipat",
      "Panchkula",
    ],
    HP: ["Shimla", "Dharamshala", "Solan", "Mandi", "Kullu", "Hamirpur", "Una", "Bilaspur", "Chamba", "Kangra"],
    JH: [
      "Ranchi",
      "Jamshedpur",
      "Dhanbad",
      "Bokaro",
      "Deoghar",
      "Phusro",
      "Hazaribagh",
      "Giridih",
      "Ramgarh",
      "Medininagar",
    ],
    KA: [
      "Bangalore",
      "Mysore",
      "Hubli",
      "Mangalore",
      "Belgaum",
      "Gulbarga",
      "Davanagere",
      "Bellary",
      "Bijapur",
      "Shimoga",
    ],
    KL: [
      "Thiruvananthapuram",
      "Kochi",
      "Kozhikode",
      "Thrissur",
      "Kollam",
      "Palakkad",
      "Alappuzha",
      "Malappuram",
      "Kannur",
      "Kasaragod",
    ],
    MP: ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain", "Sagar", "Dewas", "Satna", "Ratlam", "Rewa"],
    MH: ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad", "Solapur", "Amravati", "Kolhapur", "Sangli", "Jalgaon"],
    MN: [
      "Imphal",
      "Thoubal",
      "Bishnupur",
      "Churachandpur",
      "Kakching",
      "Ukhrul",
      "Senapati",
      "Tamenglong",
      "Jiribam",
      "Pherzawl",
    ],
    ML: [
      "Shillong",
      "Tura",
      "Jowai",
      "Nongpoh",
      "Baghmara",
      "Williamnagar",
      "Resubelpara",
      "Mawkyrwat",
      "Ampati",
      "Mairang",
    ],
    MZ: [
      "Aizawl",
      "Lunglei",
      "Saiha",
      "Champhai",
      "Kolasib",
      "Serchhip",
      "Lawngtlai",
      "Mamit",
      "Khawzawl",
      "Hnahthial",
    ],
    NL: ["Kohima", "Dimapur", "Mokokchung", "Tuensang", "Wokha", "Zunheboto", "Phek", "Kiphire", "Longleng", "Peren"],
    OR: [
      "Bhubaneswar",
      "Cuttack",
      "Rourkela",
      "Berhampur",
      "Sambalpur",
      "Puri",
      "Balasore",
      "Bhadrak",
      "Baripada",
      "Jharsuguda",
    ],
    PB: [
      "Chandigarh",
      "Ludhiana",
      "Amritsar",
      "Jalandhar",
      "Patiala",
      "Bathinda",
      "Mohali",
      "Firozpur",
      "Batala",
      "Pathankot",
    ],
    RJ: ["Jaipur", "Jodhpur", "Kota", "Bikaner", "Ajmer", "Udaipur", "Bhilwara", "Alwar", "Bharatpur", "Sikar"],
    SK: [
      "Gangtok",
      "Namchi",
      "Geyzing",
      "Mangan",
      "Jorethang",
      "Nayabazar",
      "Rangpo",
      "Singtam",
      "Pakyong",
      "Ravangla",
    ],
    TN: [
      "Ariyalur",
      "Chengalpattu",
      "Chennai",
      "Coimbatore",
      "Cuddalore",
      "Dharmapuri",
      "Dindigul",
      "Erode",
      "Kallakurichi",
      "Kanchipuram",
      "Kanyakumari",
      "Karur",
      "Krishnagiri",
      "Madurai",
      "Mayiladuthurai",
      "Nagapattinam",
      "Namakkal",
      "Nilgiris",
      "Perambalur",
      "Pudukkottai",
      "Ramanathapuram",
      "Ranipet",
      "Salem",
      "Sivaganga",
      "Tenkasi",
      "Thanjavur",
      "Theni",
      "Thoothukkudi",
      "Tiruchirappalli",
      "Tirunelveli",
      "Tirupathur",
      "Tiruppur",
      "Tiruvallur",
      "Tiruvannamalai",
      "Tiruvarur",
      "Vellore",
      "Viluppuram",
      "Virudhunagar",
    ],
    TG: [
      "Hyderabad",
      "Warangal",
      "Nizamabad",
      "Khammam",
      "Karimnagar",
      "Ramagundam",
      "Mahbubnagar",
      "Nalgonda",
      "Adilabad",
      "Suryapet",
    ],
    TR: [
      "Agartala",
      "Dharmanagar",
      "Udaipur",
      "Kailasahar",
      "Belonia",
      "Khowai",
      "Ambassa",
      "Ranir Bazar",
      "Sonamura",
      "Kumarghat",
    ],
    UP: [
      "Lucknow",
      "Kanpur",
      "Ghaziabad",
      "Agra",
      "Varanasi",
      "Meerut",
      "Allahabad",
      "Bareilly",
      "Aligarh",
      "Moradabad",
    ],
    UT: [
      "Dehradun",
      "Haridwar",
      "Roorkee",
      "Haldwani",
      "Rudrapur",
      "Kashipur",
      "Rishikesh",
      "Kotdwar",
      "Pithoragarh",
      "Almora",
    ],
    WB: [
      "Kolkata",
      "Howrah",
      "Durgapur",
      "Asansol",
      "Siliguri",
      "Bardhaman",
      "Malda",
      "Baharampur",
      "Habra",
      "Kharagpur",
    ],
    AN: [
      "Port Blair",
      "Diglipur",
      "Mayabunder",
      "Rangat",
      "Car Nicobar",
      "Nancowry",
      "Campbell Bay",
      "Hut Bay",
      "Long Island",
      "Neil Island",
    ],
    CH: [
      "Chandigarh",
      "Mani Majra",
      "Dhanas",
      "Maloya",
      "Raipur Kalan",
      "Burail",
      "Hallomajra",
      "Khuda Lahora",
      "Khuda Jassu",
      "Mauli Jagran",
    ],
    DN: ["Silvassa", "Vapi", "Daman", "Diu", "Dadra", "Naroli", "Khanvel", "Samarvarni", "Dudhani", "Kilvani"],
    DL: [
      "New Delhi",
      "Delhi",
      "Gurgaon",
      "Noida",
      "Faridabad",
      "Ghaziabad",
      "Greater Noida",
      "Dwarka",
      "Rohini",
      "Janakpuri",
    ],
    JK: ["Srinagar", "Jammu", "Anantnag", "Baramulla", "Kupwara", "Pulwama", "Rajouri", "Kathua", "Udhampur", "Doda"],
    LA: ["Leh", "Kargil", "Nubra", "Zanskar", "Drass", "Sankoo", "Padum", "Diskit", "Hunder", "Turtuk"],
    LD: ["Kavaratti", "Agatti", "Minicoy", "Amini", "Andrott", "Kalpeni", "Kadmat", "Kiltan", "Chetlat", "Bitra"],
    PY: [
      "Puducherry",
      "Karaikal",
      "Mahe",
      "Yanam",
      "Villianur",
      "Ariyankuppam",
      "Bahour",
      "Nettapakkam",
      "Mannadipet",
      "Ozhukarai",
    ],
  }

  const initialUserForm = {
    username: "",
    email: "",
    phone: "",
    firstName: "",
    lastName: "",
    roleIds: [] as number[],
    permissionIds: [] as number[],
    isActive: true,
    organizationId: 1,
    gender: "",
    dateOfBirth: "",
    address: "",
    postalCode: "",
    country: "IN",
    state: "",
    city: "",
    isPasswordResetRequired: false,
  }

  const [userForm, setUserForm] = useState(initialUserForm)

  const [roleForm, setRoleForm] = useState({
    name: "",
    description: "",
    color: "var(--primary)",
    level: 1,
    permissionIds: [] as number[],
  })

  const [permissionForm, setPermissionForm] = useState({
    name: "",
    description: "",
    category: "",
    module: "",
    action: "",
    resource: "",
  })

  // Helper function to validate and normalize hex color
  const normalizeHexColor = (color: string): string => {
    let hex = color.replace("#", "")
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((char) => char + char)
        .join("")
    }
    if (hex.length !== 6) {
      return "var(--primary)"
    }
    return "#" + hex
  }

  // Load data functions with debouncing to prevent excessive calls
  const loadUsers = useCallback(async () => {
    try {
      setError(null)
      console.log("Loading users from API...")

      const fetchedUsers = await UserService.getAllUsers()
      console.log("Fetched users:", fetchedUsers)

      if (Array.isArray(fetchedUsers)) {
        const mappedUsers = fetchedUsers.map((user: any) => ({
          ...user,
          firstName: user.firstName || "",
          lastName: user.lastName || "",
          phone: user.phone || "",
          avatarUrl: user.avatarUrl || "",
          status: user.status || "active",
          organizationId: user.organizationId || 1,
          createdAt: user.createdAt || new Date().toISOString(),
          updatedAt: user.updatedAt || new Date().toISOString(),
          roleIds: user.roleIds || [],
          roles: user.roles || [],
          permissionIds: user.permissionIds || [],
          permissions: Array.isArray(user.permissions) ? user.permissions : [], // Ensure permissions is an array
          // Map primary role ID for filtering
          roleId: Array.isArray(user.roleIds) && user.roleIds.length > 0 ? user.roleIds[0] : undefined,
          // Ensure isPasswordResetRequired is present and defaults to false if not provided
          isPasswordResetRequired: user.isPasswordResetRequired ?? false,
        }))
        setUsers(mappedUsers)
        console.log("Users set successfully:", mappedUsers.length, "users")
      } else {
        console.warn("Fetched users is not an array:", fetchedUsers)
        setUsers([])
        setError("Invalid data format received from server")
      }
    } catch (error: any) {
      console.error("Error loading users:", error)
      setError(error.message || "Failed to load users")
      setUsers([])

      toast({
        title: "Error",
        description: error.message || "Failed to load users. Please try again.",
        variant: "destructive",
      })
    }
  }, [toast])

  const loadRoles = useCallback(async () => {
    try {
      console.log("UserManagement: Loading roles from API...")
      setActionLoading((prev) => ({ ...prev, loadingRoles: true }))

      const fetchedRoles = await RoleService.getAllRoles()
      console.log("UserManagement: Fetched roles with permissions:", fetchedRoles)

      // Validate and process roles
      const processedRoles = fetchedRoles.map((role: any) => ({
        ...role,
        permissionIds: Array.isArray(role.permissionIds) ? [...new Set(role.permissionIds)] : [], // Remove duplicates
        permissions: Array.isArray(role.permissions) ? role.permissions : [],
      }))

      setRoles(processedRoles)
      console.log("UserManagement: Roles set successfully:", processedRoles.length, "roles")

      // Log each role's permissions for debugging (only once)
      processedRoles.forEach((role: Role) => {
        console.log(
          `UserManagement: Role "${role.name}" (ID: ${role.id}) has ${role.permissionIds.length} unique permissions:`,
          role.permissionIds,
        )
      })
    } catch (error: any) {
      console.error("UserManagement: Error loading roles:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load roles. Please try again.",
        variant: "destructive",
      })
    } finally {
      setActionLoading((prev) => ({ ...prev, loadingRoles: false }))
    }
  }, [toast])

  const loadPermissions = useCallback(async () => {
    try {
      console.log("Loading permissions from API...")
      setError(null)
      const fetchedPermissions = await PermissionService.getAllPermissions()
      console.log("Fetched permissions:", fetchedPermissions)

      if (Array.isArray(fetchedPermissions)) {
        setPermissions(fetchedPermissions)
        console.log("Permissions set successfully:", fetchedPermissions.length, "permissions")
      } else {
        console.warn("Fetched permissions is not an array:", fetchedPermissions)
        setPermissions([])
      }
    } catch (error: any) {
      console.error("Error loading permissions:", error)
      setPermissions([])
      console.warn("Failed to load permissions:", error.message || "Unknown error")
    }
  }, [])

  // Reset form function
  const resetUserForm = useCallback(() => {
    setUserForm({ ...initialUserForm })
    setEditingUser(null)
  }, [])

  // User operations
  const handleUserSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!userForm.username || !userForm.email) {
        toast({
          title: "Validation Error",
          description: "Username and email are required.",
          variant: "destructive",
        })
        return
      }

      try {
        setActionLoading((prev) => ({ ...prev, create: true }))
        console.log("Submitting user form:", userForm)

        if (editingUser) {
          const updateData = {
            username: userForm.username,
            email: userForm.email,
            phone: userForm.phone,
            firstName: userForm.firstName,
            lastName: userForm.lastName,
            roleIds: userForm.roleIds,
            permissionIds: userForm.permissionIds, // Include permissionIds
            isActive: userForm.isActive,
            organizationId: userForm.organizationId,
            gender: userForm.gender,
            dateOfBirth: userForm.dateOfBirth,
            address: userForm.address,
            postalCode: userForm.postalCode,
            country: userForm.country,
            state: userForm.state,
            city: userForm.city,
          }

          const updatedUser = await UserService.updateUser(editingUser.id, updateData)

          setUsers((prev) => prev.map((user) => (user.id === editingUser.id ? updatedUser : user)))

          toast({
            title: "Success",
            description: "User updated successfully.",
          })

          setIsUserDialogOpen(false)
          resetUserForm()
        } else {
          const createData = {
            username: userForm.username,
            email: userForm.email,
            phone: userForm.phone,
            firstName: userForm.firstName,
            lastName: userForm.lastName,
            roleIds: userForm.roleIds,
            permissionIds: userForm.permissionIds, // Include permissionIds
            isActive: userForm.isActive,
            organizationId: userForm.organizationId,
            gender: userForm.gender,
            dateOfBirth: userForm.dateOfBirth,
            address: userForm.address,
            postalCode: userForm.postalCode,
            country: userForm.country,
            state: userForm.state,
            city: userForm.city,
            isPasswordResetRequired: userForm.isPasswordResetRequired,
          }

          const newUser = await UserService.createUser(createData)
          setUsers((prev) => [...prev, newUser])

          toast({
            title: "Success",
            description: userForm.isPasswordResetRequired
              ? "User created successfully. Password reset email has been sent."
              : "User created successfully with default password: Welcome@123",
          })

          setIsUserDialogOpen(false)
          resetUserForm()
        }
      } catch (error: any) {
        console.error("Error creating/updating user:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to save user.",
          variant: "destructive",
        })
      } finally {
        setActionLoading((prev) => ({ ...prev, create: false }))
      }
    },
    [userForm, editingUser, toast, resetUserForm],
  )

  const handleDeleteUser = useCallback(
    async (userId: number) => {
      try {
        setActionLoading((prev) => ({ ...prev, [`delete_${userId}`]: true }))
        console.log("Deleting user:", userId)

        await UserService.deleteUser(userId)
        console.log("User deleted successfully")

        setUsers((prev) => prev.filter((user) => user.id !== userId))

        toast({
          title: "Success",
          description: "User deleted successfully.",
        })
      } catch (error: any) {
        console.error("Error deleting user:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to delete user. Please try again.",
          variant: "destructive",
        })
      } finally {
        setActionLoading((prev) => ({ ...prev, [`delete_${userId}`]: false }))
      }
    },
    [toast],
  )

  const handleToggleStatus = async (userId: number, currentStatus: boolean) => {
    try {
      setActionLoading((prev) => ({ ...prev, [`status_${userId}`]: true }))

      const response = await UserService.updateUserStatus(userId)
      console.log("[v0] Toggle response:", response)

      const newStatus = !currentStatus // Always invert the current status instead of relying on API response

      setUsers((prevUsers) => {
        const updatedUsers = prevUsers.map((user) => {
          if (user.id === userId) {
            // Create completely new user object to force re-render
            const updatedUser = {
              ...user,
              isActive: newStatus, // Use manually inverted status
            }
            console.log("[v0] Updating user:", user.id, "from", user.isActive, "to", updatedUser.isActive)
            return updatedUser
          }
          return user
        })
        console.log(
          "[v0] Updated users state:",
          updatedUsers.find((u) => u.id === userId),
        )
        return updatedUsers
      })

      setLastUpdated(Date.now())

      // Force immediate re-render with correct status
      setTimeout(() => {
        setUsers((prevUsers) => {
          // Create completely new array reference to force re-render
          return prevUsers.map((user) =>
            user.id === userId
              ? { ...user, isActive: newStatus } // Use manually inverted status
              : user,
          )
        })
        setLastUpdated(Date.now() + 1)
      }, 10)

      // Additional safety re-render
      setTimeout(() => {
        setLastUpdated(Date.now() + 2)
      }, 100)

      toast({
        title: "Success",
        description: `User status updated to ${newStatus ? "active" : "inactive"}`,
      })
    } catch (error) {
      console.error("[v0] Toggle status error:", error)
      toast({
        title: "Error",
        description: "Failed to update user status",
        variant: "destructive",
      })
    } finally {
      setActionLoading((prev) => ({ ...prev, [`status_${userId}`]: false }))
    }
  }

  const handleRoleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      try {
        setActionLoading((prev) => ({ ...prev, createRole: true }))
        console.log("UserManagement: Creating/updating role:", roleForm)
        console.log("UserManagement: Selected permission IDs:", roleForm.permissionIds)

        const normalizedColor = normalizeHexColor(roleForm.color)

        // Remove duplicates from permission IDs
        const uniquePermissionIds = [...new Set(roleForm.permissionIds)]

        if (editingRole) {
          console.log("UserManagement: Updating existing role:", editingRole.id)
          await RoleService.updateRole(editingRole.id, {
            id: editingRole.id,
            name: roleForm.name,
            description: roleForm.description,
            color: normalizedColor,
            level: roleForm.level,
            permissionIds: uniquePermissionIds,
          })

          console.log("UserManagement: Role updated successfully, refreshing roles...")
          RoleService.clearPermissionCache()
          await loadRoles()

          toast({
            title: "Success",
            description: "Role updated successfully.",
          })
        } else {
          console.log("UserManagement: Creating new role")
          await RoleService.createRole({
            name: roleForm.name,
            description: roleForm.description,
            color: normalizedColor,
            level: roleForm.level,
            permissionIds: uniquePermissionIds,
          })

          console.log("UserManagement: Role created successfully, refreshing roles...")
          RoleService.clearPermissionCache()
          await loadRoles()

          toast({
            title: "Success",
            description: "Role created successfully.",
          })
        }

        setRoleForm({
          name: "",
          description: "",
          color: "var(--primary)",
          level: 1,
          permissionIds: [],
        })
        setIsRoleDialogOpen(false)
        setEditingRole(null)
      } catch (error: any) {
        console.error("UserManagement: Error creating/updating role:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to save role. Please try again.",
          variant: "destructive",
        })
      } finally {
        setActionLoading((prev) => ({ ...prev, createRole: false }))
      }
    },
    [roleForm, editingRole, toast, loadRoles],
  )

  const handleDeleteRole = useCallback(
    async (roleId: number) => {
      try {
        const role = roles.find((r) => r.id === roleId)
        if (role?.isSystemRole) {
          toast({
            title: "Cannot delete system role",
            description: "System roles cannot be deleted",
            variant: "destructive",
          })
          return
        }

        setActionLoading((prev) => ({ ...prev, [`deleteRole_${roleId}`]: true }))
        console.log("Deleting role:", roleId)

        setRoles((prev) => prev.filter((role) => role.id !== roleId))

        try {
          await RoleService.deleteRole(roleId)
          console.log("Role deleted successfully")

          toast({
            title: "Success",
            description: "Role deleted successfully.",
          })
        } catch (error: any) {
          console.error("Error deleting role:", error)

          const deletedRole = roles.find((r) => r.id === roleId)
          if (deletedRole) {
            setRoles((prev) => [...prev, deletedRole])
          }

          toast({
            title: "Error",
            description: error.message || "Failed to delete role. Please try again.",
            variant: "destructive",
          })
        }
      } catch (error: any) {
        console.error("Error in handleDeleteRole:", error)
        toast({
          title: "Error",
          description: "An unexpected error occurred. Please try again.",
          variant: "destructive",
        })
      } finally {
        setActionLoading((prev) => ({ ...prev, [`deleteRole_${roleId}`]: false }))
      }
    },
    [roles, toast],
  )

  // Permission operations
  const handlePermissionSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      try {
        const errors = []
        if (!permissionForm.name?.trim()) errors.push("Permission name is required")
        if (!permissionForm.description?.trim()) errors.push("Description is required")
        if (!permissionForm.category?.trim()) errors.push("Category is required")
        if (!permissionForm.module?.trim()) errors.push("Module is required")
        if (!permissionForm.action?.trim()) errors.push("Action is required")

        if (errors.length > 0) {
          toast({
            title: "Validation Error",
            description: errors.join(", "),
            variant: "destructive",
          })
          return
        }

        setActionLoading((prev) => ({ ...prev, createPermission: true }))
        console.log("Creating/updating permission:", permissionForm)

        if (editingPermission) {
          if (!editingPermission.id || editingPermission.id === 0) {
            toast({
              title: "Error",
              description: "Invalid permission ID. Cannot update permission.",
              variant: "destructive",
            })
            return
          }

          console.log("Updating permission with ID:", editingPermission.id)

          const updatedPermission = await PermissionService.updatePermission(editingPermission.id, {
            name: permissionForm.name.trim(),
            description: permissionForm.description.trim(),
            category: permissionForm.category.trim(),
            module: permissionForm.module.trim(),
            action: permissionForm.action.trim(),
            resource: permissionForm.resource?.trim() || null,
          })
          setPermissions((prev) => prev.map((perm) => (perm.id === editingPermission.id ? updatedPermission : perm)))

          // Clear role cache and reload roles
          RoleService.clearPermissionCache()
          await loadRoles()

          toast({
            title: "Success",
            description: "Permission updated successfully.",
          })
        } else {
          const createdPermission = await PermissionService.createPermission({
            name: permissionForm.name.trim(),
            description: permissionForm.description.trim(),
            category: permissionForm.category.trim(),
            module: permissionForm.module.trim(),
            action: permissionForm.action.trim(),
            resource: permissionForm.resource?.trim() || undefined,
          })
          setPermissions((prev) => [...prev, createdPermission])
          toast({
            title: "Success",
            description: "Permission created successfully.",
          })
        }

        setPermissionForm({
          name: "",
          description: "",
          category: "",
          module: "",
          action: "",
          resource: "",
        })
        setIsPermissionDialogOpen(false)
        setEditingPermission(null)
      } catch (error: any) {
        console.error("Error creating/updating permission:", error)

        let errorMessage = "Failed to save permission. Please try again."

        if (error.message.includes("Validation failed:")) {
          errorMessage = error.message
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message
        } else if (error.response?.data?.error) {
          errorMessage = error.response.data.error
        } else if (error.message) {
          errorMessage = error.message
        }

        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      } finally {
        setActionLoading((prev) => ({ ...prev, createPermission: false }))
      }
    },
    [permissionForm, editingPermission, toast, loadRoles],
  )

  const handleDeletePermission = useCallback(
    async (permissionId: number) => {
      try {
        const permission = permissions.find((p) => p.id === permissionId)
        if (permission?.isSystemPermission) {
          toast({
            title: "Cannot delete system permission",
            description: "System permissions cannot be deleted",
            variant: "destructive",
          })
          return
        }

        setActionLoading((prev) => ({ ...prev, [`deletePermission_${permissionId}`]: true }))
        console.log("Deleting permission:", permissionId)

        await PermissionService.deletePermission(permissionId)
        console.log("Permission deleted successfully")

        setPermissions((prev) => prev.filter((perm) => perm.id !== permissionId))

        // Clear role cache and reload roles
        RoleService.clearPermissionCache()
        await loadRoles()

        toast({
          title: "Success",
          description: "Permission deleted successfully.",
        })
      } catch (error: any) {
        console.error("Error deleting permission:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to delete permission. Please try again.",
          variant: "destructive",
        })
      } finally {
        setActionLoading((prev) => ({ ...prev, [`deletePermission_${permissionId}`]: false }))
      }
    },
    [permissions, toast, loadRoles],
  )

  // Load data on component mount
  useEffect(() => {
    console.log("UserManagement component mounted, loading data...")
    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)

        await loadUsers()

        // Load roles and permissions in parallel after users are loaded
        Promise.allSettled([loadRoles(), loadPermissions()]).catch((error) =>
          console.error("Error loading roles/permissions:", error),
        )
      } catch (error: any) {
        console.error("Error loading initial data:", error)
        setError(error.message || "Failed to load data")
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [loadUsers, loadRoles, loadPermissions])

  // Helper functions
  const handleEditUser = (user: User) => {
    console.log("Editing user:", user)
    console.log("[v0] Permission IDs from user:", user.permissionIds, "Type:", typeof user.permissionIds?.[0])
    setEditingUser(user)
    // Normalize permission IDs to numbers for comparison
    const normalizedPermissionIds = (user.permissionIds || []).map((id) => {
      return typeof id === "string" ? parseInt(id, 10) : Number(id)
    })
    setUserForm({
      username: user.username,
      email: user.email,
      phone: user.phone || "",
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      roleIds: user.roleIds || [],
      permissionIds: normalizedPermissionIds,
      isActive: user.isActive,
      organizationId: user.organizationId || 1,
      gender: user.gender || "",
      dateOfBirth: user.dateOfBirth || "",
      address: user.address || "",
      postalCode: user.postalCode || "",
      country: user.country || "IN",
      state: user.state || "",
      city: user.city || "",
      isPasswordResetRequired: user.isPasswordResetRequired ?? false,
    })
    setIsUserDialogOpen(true)
  }

  const handleEditRole = (role: Role) => {
    console.log("UserManagement: Editing role with permissions:", role.permissionIds)
    setEditingRole(role)
    setRoleForm({
      name: role.name,
      description: role.description,
      color: role.color,
      level: role.level,
      permissionIds: Array.isArray(role.permissionIds) ? [...role.permissionIds] : [],
    })
    setIsRoleDialogOpen(true)
  }

  const handleEditPermission = (permission: Permission) => {
    console.log("Editing permission:", permission)
    setEditingPermission(permission)
    setPermissionForm({
      name: permission.name,
      description: permission.description,
      category: permission.category,
      module: permission.module,
      action: permission.action,
      resource: permission.resource || "",
    })
    setIsPermissionDialogOpen(true)
  }

  const toggleRoleExpansion = (roleId: number) => {
    setExpandedRoles((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(roleId)) {
        newSet.delete(roleId)
      } else {
        newSet.add(roleId)
      }
      return newSet
    })
  }

  const togglePermissionExpansion = (permissionId: number) => {
    setExpandedPermissions((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(permissionId)) {
        newSet.delete(permissionId)
      } else {
        newSet.add(permissionId)
      }
      return newSet
    })
  }

  const getRolesUsingPermission = (permissionId: number): Role[] => {
    return roles.filter((role) => role.permissionIds?.includes(permissionId))
  }

  // Memoized filtered data to prevent unnecessary re-renders
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.lastName.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && user.isActive) ||
        (statusFilter === "inactive" && !user.isActive)

      const matchesRole =
        roleFilter.length === 0 || (user.roleIds && user.roleIds.some((roleId) => roleFilter.includes(roleId)))

      return matchesSearch && matchesStatus && matchesRole
    })
  }, [users, searchTerm, statusFilter, roleFilter])

  const filteredRoles = useMemo(() => {
    return roles.filter(
      (role) =>
        (role.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (role.description || "").toLowerCase().includes(searchTerm.toLowerCase()),
    )
  }, [roles, searchTerm])

  const filteredPermissions = useMemo(() => {
    return permissions.filter(
      (permission) =>
        (permission.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (permission.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (permission.category || "").toLowerCase().includes(searchTerm.toLowerCase()),
    )
  }, [permissions, searchTerm])

  // Filter roles for the role filter popover
  const searchFilteredRoles = useMemo(() => {
    return roles.filter((role) => (role.name || "").toLowerCase().includes(roleSearchTerm.toLowerCase()))
  }, [roles, roleSearchTerm])

  // Function to clear role filters
  const clearRoleFilters = () => {
    setRoleFilter([])
  }

  // Function to toggle role filter
  const toggleRoleFilter = (roleId: number) => {
    setRoleFilter((prev) => (prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]))
  }

  const getStatusBadge = (isActive: boolean) => {
    return <Badge variant={isActive ? "default" : "secondary"}>{isActive ? "Active" : "Inactive"}</Badge>
  }

  const getRoleBadge = (roleIds?: number[]) => {
    if (!roleIds || roleIds.length === 0) {
      return (
        <Badge variant="outline" className="text-muted-foreground border-muted">
          No Role
        </Badge>
      )
    }

    const userRoles = roles.filter((r) => roleIds.includes(r.id))
    if (userRoles.length === 0) {
      return (
        <Badge variant="outline" className="text-muted-foreground border-muted">
          Unknown Role
        </Badge>
      )
    }

    return (
      <div className="flex flex-wrap gap-1">
        {userRoles.map((role) => (
          <Badge key={role.id} variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            {role.name}
          </Badge>
        ))}
      </div>
    )
  }

  const permissionCategories = useMemo(() => {
    return Array.from(
      new Set(permissions.map((p) => p.category).filter((category) => category && category.trim() !== "")),
    )
  }, [permissions])

  const [, setLastUpdated] = useState(Date.now())

  // Check permissions
  if (!hasPermission("user_management")) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don't have permission to manage users.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  /* Replaced complex blue gradients with themed background */
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground">Loading data...</h3>
          <p className="text-muted-foreground mt-2">Please wait while we fetch the data.</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Error Loading Data</h2>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => window.location.reload()} className="bg-primary hover:bg-primary/90">
              <Loader2 className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : "hidden"}`} />
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* <div className="p-6 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="text-muted-foreground hover:text-foreground flex items-center">
                <Home className="h-4 w-4 mr-2" />
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="text-foreground font-semibold">User Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div> */}

      <div className="p-6 space-y-8">
        {/* Updated header layout and refresh button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground">User Management</h1>
            <p className="text-muted-foreground mt-2">Manage users, roles, and system permissions</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={loadUsers}
              variant="outline"
              size="sm"
              className="border-border text-foreground hover:bg-muted bg-transparent"
            >
              <Loader2 className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            {hasPermission("USER_CREATE") && (
              <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetUserForm} className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <Plus className="mr-2 h-4 w-4" /> Add User
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingUser ? "Edit User" : "Add New User"}</DialogTitle>
                    <DialogDescription>
                      {editingUser ? "Update user information and permissions" : "Create a new user account"}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleUserSubmit}>
                    <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto px-1">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="username" className="text-foreground">
                            Username*
                          </Label>
                          <Input
                            id="username"
                            value={userForm.username}
                            onChange={(e) => setUserForm((prev) => ({ ...prev, username: e.target.value }))}
                            className="border-border focus-visible:ring-primary bg-background text-foreground"
                            placeholder="jdoe"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="firstName" className="text-foreground">
                            First Name
                          </Label>
                          <Input
                            id="firstName"
                            value={userForm.firstName}
                            onChange={(e) =>
                              setUserForm((prev) => ({
                                ...prev,
                                firstName: e.target.value,
                              }))
                            }
                            className="border-border focus-visible:ring-primary bg-background text-foreground"
                            placeholder="John"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="lastName" className="text-foreground">
                            Last Name
                          </Label>
                          <Input
                            id="lastName"
                            value={userForm.lastName}
                            onChange={(e) =>
                              setUserForm((prev) => ({
                                ...prev,
                                lastName: e.target.value,
                              }))
                            }
                            className="border-border focus-visible:ring-primary bg-background text-foreground"
                            placeholder="Doe"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="userEmail" className="text-foreground">
                            Email *
                          </Label>
                          <Input
                            id="userEmail"
                            type="email"
                            value={userForm.email}
                            onChange={(e) =>
                              setUserForm((prev) => ({
                                ...prev,
                                email: e.target.value,
                              }))
                            }
                            className="border-border focus-visible:ring-primary bg-background text-foreground"
                            required
                            placeholder="john@example.com"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="userPhone" className="text-foreground">
                            Phone
                          </Label>
                          <Input
                            id="userPhone"
                            value={userForm.phone}
                            onChange={(e) =>
                              setUserForm((prev) => ({
                                ...prev,
                                phone: e.target.value,
                              }))
                            }
                            className="border-border focus-visible:ring-primary bg-background text-foreground"
                            placeholder="+1 (555) 123-4567"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="gender" className="text-foreground">
                            Gender
                          </Label>
                          <Select
                            value={userForm.gender}
                            onValueChange={(value) =>
                              setUserForm((prev) => ({
                                ...prev,
                                gender: value,
                              }))
                            }
                          >
                            <SelectTrigger className="border-border focus-visible:ring-primary bg-background text-foreground">
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Male">Male</SelectItem>
                              <SelectItem value="Female">Female</SelectItem>
                              <SelectItem value="Others">Others</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="dateOfBirth" className="text-foreground">
                          Date of Birth
                        </Label>
                        <Input
                          id="dateOfBirth"
                          type="date"
                          value={userForm.dateOfBirth}
                          onChange={(e) =>
                            setUserForm((prev) => ({
                              ...prev,
                              dateOfBirth: e.target.value,
                            }))
                          }
                          className="border-border focus-visible:ring-primary bg-background text-foreground"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address" className="text-foreground">
                          Address
                        </Label>
                        <Input
                          id="address"
                          value={userForm.address}
                          onChange={(e) =>
                            setUserForm((prev) => ({
                              ...prev,
                              address: e.target.value,
                            }))
                          }
                          className="border-border focus-visible:ring-primary bg-background text-foreground"
                          placeholder="123 Main Street"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="postalCode" className="text-foreground">
                            Postal Code
                          </Label>
                          <Input
                            id="postalCode"
                            value={userForm.postalCode}
                            onChange={(e) =>
                              setUserForm((prev) => ({
                                ...prev,
                                postalCode: e.target.value,
                              }))
                            }
                            className="border-border focus-visible:ring-primary bg-background text-foreground"
                            placeholder="12345"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="country" className="text-foreground">
                            Country
                          </Label>
                          <Select
                            value={userForm.country}
                            onValueChange={(value) => {
                              setUserForm((prev) => ({
                                ...prev,
                                country: value,
                                state: "", // Reset state when country changes
                                city: "", // Reset city when country changes
                              }))
                            }}
                          >
                            <SelectTrigger className="border-border focus-visible:ring-primary bg-background text-foreground">
                              <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                            <SelectContent>
                              {countries.map((country) => (
                                <SelectItem key={country.code} value={country.code}>
                                  {country.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="state" className="text-foreground">
                            State/Province
                          </Label>
                          <Select
                            value={userForm.state}
                            onValueChange={(value) => {
                              setUserForm((prev) => ({
                                ...prev,
                                state: value,
                                city: "", // Reset city when state changes
                              }))
                            }}
                            disabled={!userForm.country || !statesByCountry[userForm.country]}
                          >
                            <SelectTrigger className="border-border focus-visible:ring-primary bg-background text-foreground">
                              <SelectValue placeholder="Select state" />
                            </SelectTrigger>
                            <SelectContent>
                              {userForm.country &&
                                statesByCountry[userForm.country]?.map((state) => (
                                  <SelectItem key={state.code} value={state.code}>
                                    {state.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="city" className="text-foreground">
                            City
                          </Label>
                          <Select
                            value={userForm.city}
                            onValueChange={(value) =>
                              setUserForm((prev) => ({
                                ...prev,
                                city: value,
                              }))
                            }
                            disabled={!userForm.state || !citiesByState[userForm.state]}
                          >
                            <SelectTrigger className="border-border focus-visible:ring-primary bg-background text-foreground">
                              <SelectValue placeholder="Select city" />
                            </SelectTrigger>
                            <SelectContent>
                              {userForm.state &&
                                citiesByState[userForm.state]?.map((city) => (
                                  <SelectItem key={city} value={city}>
                                    {city}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="roles" className="text-foreground">
                          Role
                        </Label>
                        <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-2 border-border bg-background">
                          {roles.map((role) => (
                            <div key={role.id} className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id={`role-${role.id}`}
                                name="userRole"
                                checked={userForm.roleIds.includes(role.id)}
                                onChange={() => {
                                  setUserForm((prev) => ({
                                    ...prev,
                                    roleIds: [role.id],
                                  }))
                                }}
                                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                              />
                              <Label htmlFor={`role-${role.id}`} className="text-sm text-foreground cursor-pointer">
                                {role.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-foreground">Permissions</Label>
                        <div className="text-xs text-muted-foreground mb-2">
                          Selected: {userForm.permissionIds.length} permissions
                          {editingUser && userForm.permissionIds.length > 0 && (
                            <span className="ml-2 text-green-600 dark:text-green-400">
                              (Already assigned: {userForm.permissionIds.length})
                            </span>
                          )}
                        </div>
                        <div className="max-h-64 overflow-y-auto border rounded-md p-3 bg-background">
                          {permissionCategories.length > 0 ? (
                            permissionCategories.map((category) => {
                              const categoryPermissions = permissions.filter((p) => p.category === category)
                              if (categoryPermissions.length === 0) return null

                              return (
                                <div key={category} className="mb-4 last:mb-0">
                                  <h4 className="font-semibold text-sm text-foreground mb-3 pb-2 border-b border-border/50">
                                    {category}
                                  </h4>
                                  <div className="space-y-2 ml-4">
                                    {categoryPermissions.map((permission) => {
                                      const normalizedPermId = typeof permission.id === "string" ? parseInt(permission.id, 10) : Number(permission.id)
                                      const isChecked = userForm.permissionIds.some((id) => {
                                        const normalizedId = typeof id === "string" ? parseInt(id, 10) : Number(id)
                                        return normalizedId === normalizedPermId
                                      })
                                      return (
                                        <div
                                          key={permission.id}
                                          className={`flex items-start space-x-2 p-2 rounded transition-colors ${
                                            isChecked ? "bg-primary/10 dark:bg-primary/20" : ""
                                          }`}
                                        >
                                          <Checkbox
                                            checked={isChecked}
                                            onCheckedChange={(checked) => {
                                              const normalizedPermId = typeof permission.id === "string" ? parseInt(permission.id, 10) : Number(permission.id)
                                              if (checked) {
                                                setUserForm((prev) => ({
                                                  ...prev,
                                                  permissionIds: [...prev.permissionIds, normalizedPermId],
                                                }))
                                              } else {
                                                setUserForm((prev) => ({
                                                  ...prev,
                                                  permissionIds: prev.permissionIds.filter((id) => {
                                                    const normalizedId = typeof id === "string" ? parseInt(id, 10) : Number(id)
                                                    return normalizedId !== normalizedPermId
                                                  }),
                                                }))
                                              }
                                            }}
                                            id={`permission-${permission.id}`}
                                            className="border-border text-primary focus:ring-primary mt-0.5"
                                          />
                                          <div className="flex-1 min-w-0">
                                            <div className={`text-sm font-medium ${isChecked ? "text-primary dark:text-primary" : "text-foreground"}`}>
                                              {permission.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground line-clamp-2">
                                              {permission.description}
                                            </div>
                                          </div>
                                          {isChecked && (
                                            <div className="text-green-600 dark:text-green-400 flex-shrink-0">
                                              ✓
                                            </div>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                </div>
                              )
                            })
                          ) : (
                            <div className="text-center py-4 text-muted-foreground">No permissions available</div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="isActive" className="text-foreground">
                          Status
                        </Label>
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="isActive"
                            checked={userForm.isActive}
                            onCheckedChange={(checked) =>
                              setUserForm((prev) => ({
                                ...prev,
                                isActive: checked,
                              }))
                            }
                          />
                          <span className="text-sm text-foreground">{userForm.isActive ? "Active" : "Inactive"}</span>
                        </div>
                      </div>
                      {!editingUser && (
                        <div className="space-y-2">
                          <Label htmlFor="isPasswordResetRequired" className="text-foreground">
                            Password Setup
                          </Label>
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="isPasswordResetRequired"
                              checked={userForm.isPasswordResetRequired}
                              onCheckedChange={(checked) =>
                                setUserForm((prev) => ({
                                  ...prev,
                                  isPasswordResetRequired: checked,
                                }))
                              }
                            />
                            <div className="flex-1">
                              <span className="text-sm font-medium text-foreground">
                                {userForm.isPasswordResetRequired ? "Send Password Reset Link" : "Use Default Password"}
                              </span>
                              <p className="text-xs text-muted-foreground mt-1">
                                {userForm.isPasswordResetRequired
                                  ? "User will receive an email to set their own password"
                                  : "Default password 'Welcome@123' will be set"}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="organizationId" className="text-foreground">
                          Organization ID
                        </Label>
                        <Input
                          id="organizationId"
                          type="number"
                          value={userForm.organizationId}
                          onChange={(e) =>
                            setUserForm((prev) => ({
                              ...prev,
                              organizationId: Number.parseInt(e.target.value) || 1,
                            }))
                          }
                          className="border-border focus-visible:ring-primary bg-background text-foreground"
                          placeholder="1"
                          min="1"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsUserDialogOpen(false)
                          setEditingUser(null)
                          setUserForm({ ...initialUserForm })
                        }}
                        className="border-border hover:bg-muted"
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="bg-primary text-primary-foreground hover:bg-primary/90"
                        disabled={actionLoading.create}
                      >
                        {actionLoading.create ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {editingUser ? "Updating..." : "Creating..."}
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            {editingUser ? "Update User" : "Create User"}
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                <Users className="h-4 w-4 mr-2 text-primary" />
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{users.length}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-success flex items-center">
                <UserCheck className="h-4 w-4 mr-2" />
                Active Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">{users.filter((u) => u.isActive).length}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-success flex items-center">
                <Shield className="h-4 w-4 mr-2" />
                Total Roles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">{roles.length}</div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-orange-500 flex items-center">
                <Key className="h-4 w-4 mr-2" />
                Permissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-500">{permissions.length}</div>
            </CardContent>
          </Card>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
          {/* TabsList and TabsTrigger styling updated */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="bg-muted border border-border p-1">
              <TabsTrigger
                value="users"
                className="data-[state=active]:bg-background data-[state=active]:text-foreground text-muted-foreground"
              >
                <Users className="h-4 w-4 mr-2" />
                Users
              </TabsTrigger>
              <TabsTrigger
                value="roles"
                className="data-[state=active]:bg-background data-[state=active]:text-foreground text-muted-foreground"
              >
                <Shield className="h-4 w-4 mr-2" />
                Roles
              </TabsTrigger>
              <TabsTrigger
                value="permissions"
                className="data-[state=active]:bg-background data-[state=active]:text-foreground text-muted-foreground"
              >
                <Key className="h-4 w-4 mr-2" />
                Permissions
              </TabsTrigger>
            </TabsList>

            <TabsContent value="users" className="space-y-6 outline-none">
              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="border-b border-border bg-muted/30">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1 max-w-sm relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search users..."
                        className="pl-9 border-border bg-background text-foreground focus-visible:ring-primary"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-border text-foreground hover:bg-muted bg-transparent"
                        >
                          <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                          {roleFilter.length === 0 ? "All Roles" : `${roleFilter.length} Role(s)`}
                          <ChevronDown className="h-4 w-4 ml-2 text-muted-foreground" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-0" align="start">
                        <div className="p-3 border-b border-border bg-muted/10">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input
                              placeholder="Search roles..."
                              className="pl-10 border-border bg-background text-foreground focus-visible:ring-primary"
                              value={roleSearchTerm}
                              onChange={(e) => setRoleSearchTerm(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="max-h-64 overflow-y-auto">
                          {roleFilter.length > 0 && (
                            <div className="p-2 border-b border-border">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearRoleFilters}
                                className="w-full text-sm text-primary hover:text-primary/90 hover:bg-primary/10"
                              >
                                Clear all filters
                              </Button>
                            </div>
                          )}
                          {searchFilteredRoles.length > 0 ? (
                            <div className="p-2 space-y-2">
                              {searchFilteredRoles.map((role) => (
                                <div
                                  key={role.id}
                                  className="flex items-center space-x-3 p-2 hover:bg-accent/50 rounded-md cursor-pointer"
                                  onClick={() => toggleRoleFilter(role.id)}
                                >
                                  <input
                                    type="checkbox"
                                    checked={roleFilter.includes(role.id)}
                                    onChange={() => toggleRoleFilter(role.id)}
                                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                                  />
                                  <label className="flex-1 text-sm cursor-pointer text-foreground">{role.name}</label>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-4 text-center text-sm text-muted-foreground italic">
                              {roleSearchTerm ? "No roles found" : "No roles available"}
                            </div>
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <Select
                      value={statusFilter}
                      onValueChange={(value: "all" | "active" | "inactive") => setStatusFilter(value)}
                    >
                      <SelectTrigger className="w-40 border-border text-foreground focus-visible:ring-primary bg-background">
                        <SelectValue placeholder="Filter by status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow className="border-border hover:bg-transparent">
                          <TableHead className="text-muted-foreground font-semibold">User</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Roles</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
                          <TableHead className="text-muted-foreground font-semibold">Last Login</TableHead>
                          <TableHead className="text-muted-foreground font-semibold text-right pr-6">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredUsers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                              No users found matching your criteria
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredUsers.map((user) => (
                            <TableRow key={user.id} className="border-border hover:bg-muted/50 transition-colors">
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-9 w-9 border border-border">
                                    <AvatarImage src={user.avatarUrl || "/placeholder.svg"} alt={user.username} />
                                    <AvatarFallback className="bg-primary/10 text-primary">
                                      {user.firstName[0]}
                                      {user.lastName[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex flex-col">
                                    <span className="font-medium text-foreground">
                                      {user.firstName} {user.lastName}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{user.email}</span>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>{getRoleBadge(user.roleIds)}</TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {getStatusBadge(user.isActive)}
                                  <Switch
                                    checked={user.isActive}
                                    onCheckedChange={() => handleToggleStatus(user.id, user.isActive)}
                                    disabled={actionLoading[`status_${user.id}`]}
                                    className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-input"
                                  />
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm text-muted-foreground">
                                  {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : "Never"}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => handleEditUser(user)}
                                    className="text-muted-foreground hover:text-foreground hover:bg-muted/30"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => handleDeleteUser(user.id)}
                                    disabled={actionLoading[`delete_${user.id}`]}
                                    className="text-destructive hover:bg-destructive/10"
                                  >
                                    {actionLoading[`delete_${user.id}`] ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="roles" className="space-y-6">
              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="border-b border-border bg-muted/30">
                  <div className="flex items-center space-x-4">
                    <div className="flex-1 max-w-sm relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search roles..."
                        className="pl-9 border-border bg-background text-foreground focus-visible:ring-primary"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Dialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                          <Plus className="mr-2 h-4 w-4" /> Add Role
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
                        <DialogHeader className="flex-shrink-0 pb-4">
                          <DialogTitle className="text-lg font-semibold text-foreground">
                            {editingRole ? "Edit Role" : "Create New Role"}
                          </DialogTitle>
                          <DialogDescription className="text-sm text-muted-foreground">
                            {editingRole
                              ? "Update role information and permissions"
                              : "Create a new role with specific permissions"}
                          </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleRoleSubmit} className="flex flex-col flex-1 min-h-0">
                          <div className="flex-1 overflow-y-auto pr-2">
                            <div className="grid gap-4 py-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="roleName" className="text-foreground">
                                    Role Name *
                                  </Label>
                                  <Input
                                    id="roleName"
                                    value={roleForm.name}
                                    onChange={(e) =>
                                      setRoleForm((prev) => ({
                                        ...prev,
                                        name: e.target.value,
                                      }))
                                    }
                                    className="border-border focus-visible:ring-primary bg-background text-foreground"
                                    placeholder="e.g., Manager, Supervisor"
                                    required
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="roleLevel" className="text-foreground">
                                    Level
                                  </Label>
                                  <Input
                                    id="roleLevel"
                                    type="number"
                                    min="1"
                                    max="10"
                                    value={roleForm.level}
                                    onChange={(e) =>
                                      setRoleForm((prev) => ({
                                        ...prev,
                                        level: Number.parseInt(e.target.value) || 1,
                                      }))
                                    }
                                    className="border-border focus-visible:ring-primary bg-background text-foreground"
                                  />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="roleDescription" className="text-foreground">
                                  Description *
                                </Label>
                                <Textarea
                                  id="roleDescription"
                                  value={roleForm.description}
                                  onChange={(e) =>
                                    setRoleForm((prev) => ({
                                      ...prev,
                                      description: e.target.value,
                                    }))
                                  }
                                  className="border-border focus-visible:ring-primary bg-background text-foreground"
                                  placeholder="Brief description of the role"
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="roleColor" className="text-foreground">
                                  Color
                                </Label>
                                <div className="flex items-center space-x-2">
                                  <Input
                                    id="roleColor"
                                    type="color"
                                    value={normalizeHexColor(roleForm.color)}
                                    onChange={(e) =>
                                      setRoleForm((prev) => ({
                                        ...prev,
                                        color: e.target.value,
                                      }))
                                    }
                                    className="h-10 w-20 p-0 border-border focus-visible:ring-primary bg-background"
                                  />
                                  <Input
                                    type="text"
                                    value={roleForm.color}
                                    onChange={(e) =>
                                      setRoleForm((prev) => ({
                                        ...prev,
                                        color: e.target.value,
                                      }))
                                    }
                                    className="border-border focus-visible:ring-primary bg-background text-foreground flex-1"
                                    placeholder="#6366f1"
                                  />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label className="text-foreground">Permissions</Label>
                                <div className="text-xs text-muted-foreground mb-2">
                                  Selected: {roleForm.permissionIds.length} permissions
                                </div>
                                <div className="max-h-48 overflow-y-auto border rounded-md p-3 bg-background">
                                  {permissionCategories.map((category) => (
                                    <div key={category} className="mb-4">
                                      <h4 className="font-semibold text-sm text-foreground mb-2">{category}</h4>
                                      <div className="space-y-2 ml-4">
                                        {permissions
                                          .filter((p) => p.category === category)
                                          .map((permission) => {
                                            const isChecked = roleForm.permissionIds.includes(permission.id)
                                            const isAlreadyAssigned =
                                              editingRole && editingRole.permissionIds.includes(permission.id)

                                            return (
                                              <div key={permission.id} className="flex items-center space-x-2">
                                                <Checkbox
                                                  checked={isChecked}
                                                  onCheckedChange={(checked) => {
                                                    console.log(
                                                      `UserManagement: Permission ${permission.name} (${permission.id}) ${checked ? "checked" : "unchecked"}`,
                                                    )
                                                    if (checked) {
                                                      setRoleForm((prev) => ({
                                                        ...prev,
                                                        permissionIds: [...prev.permissionIds, permission.id],
                                                      }))
                                                    } else {
                                                      setRoleForm((prev) => ({
                                                        ...prev,
                                                        permissionIds: prev.permissionIds.filter(
                                                          (id) => id !== permission.id,
                                                        ),
                                                      }))
                                                    }
                                                  }}
                                                  id={`role-permission-${permission.id}`}
                                                  className="border-border text-primary focus:ring-primary"
                                                />
                                                <div className="flex-1">
                                                  <div className="text-sm font-medium text-foreground flex items-center">
                                                    {permission.name}
                                                    {isChecked && isAlreadyAssigned && (
                                                      <Badge variant="secondary" className="ml-2 text-xs">
                                                        Already Assigned
                                                      </Badge>
                                                    )}
                                                    {isChecked && !isAlreadyAssigned && (
                                                      <Badge variant="secondary" className="ml-2 text-xs">
                                                        Selected
                                                      </Badge>
                                                    )}
                                                  </div>
                                                  <div className="text-xs text-muted-foreground">
                                                    {permission.description}
                                                  </div>
                                                </div>
                                              </div>
                                            )
                                          })}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          <DialogFooter className="flex-shrink-0 mt-4 pt-4 border-t bg-card">
                            <div className="flex justify-end space-x-3 w-full">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setIsRoleDialogOpen(false)
                                  setEditingRole(null)
                                  setRoleForm({
                                    name: "",
                                    description: "",
                                    color: "var(--primary)",
                                    level: 1,
                                    permissionIds: [],
                                  })
                                }}
                                className="border-border hover:bg-muted"
                              >
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                              </Button>
                              <Button
                                type="submit"
                                className="bg-primary text-primary-foreground hover:bg-primary/90"
                                disabled={actionLoading.createRole}
                              >
                                {actionLoading.createRole ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {editingRole ? "Updating..." : "Creating..."}
                                  </>
                                ) : (
                                  <>
                                    <Save className="mr-2 h-4 w-4" />
                                    {editingRole ? "Update Role" : "Create Role"}
                                  </>
                                )}
                              </Button>
                            </div>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRoles.map((role) => {
                  const rolePermissions = permissions.filter((p) => role.permissionIds?.includes(p.id))

                  return (
                    <Card key={`role-${role.id}`} className="bg-card rounded-lg border border-border shadow-lg">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="flex items-center space-x-2 text-foreground">
                            <Shield className="h-5 w-5 text-primary" />
                            <span className="capitalize">{role.name}</span>
                          </CardTitle>
                          <div className="flex items-center space-x-2">
                            {role.isSystemRole && (
                              <Badge variant="outline" className="text-xs text-muted-foreground">
                                System
                              </Badge>
                            )}
                            <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: role.color }} />
                          </div>
                        </div>
                        <CardDescription className="text-muted-foreground">{role.description}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center justify-between">
                            <span>
                              Level: {role.level} | Permissions ({role.permissionIds?.length || 0})
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => toggleRoleExpansion(role.id)}
                              className="text-muted-foreground hover:text-foreground hover:bg-muted/30 h-7 w-7 p-0"
                            >
                              {expandedRoles.has(role.id) ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>

                          {expandedRoles.has(role.id) ? (
                            <div className="space-y-2">
                              <div className="text-xs font-medium text-muted-foreground mb-1">
                                Assigned Permissions:
                              </div>
                              <div className="max-h-32 overflow-y-auto space-y-1">
                                {rolePermissions.length === 0 ? (
                                  <div className="text-xs text-muted-foreground italic">No permissions assigned</div>
                                ) : (
                                  rolePermissions.map((permission) => (
                                    <div
                                      key={`role-${role.id}-permission-${permission.id}`}
                                      className="p-2 bg-background rounded border border-border text-xs"
                                    >
                                      <div className="font-medium text-foreground">{permission.name}</div>
                                      <div className="text-muted-foreground">{permission.description}</div>
                                      <div className="flex gap-1 mt-1">
                                        <Badge variant="secondary" className="text-xs bg-accent/10 text-accent">
                                          {permission.category}
                                        </Badge>
                                        <Badge variant="secondary" className="text-xs bg-accent/10 text-accent">
                                          {permission.action}
                                        </Badge>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {rolePermissions.length === 0 ? (
                                <Badge variant="outline" className="text-xs text-muted-foreground">
                                  No permissions
                                </Badge>
                              ) : (
                                <>
                                  {rolePermissions.slice(0, 3).map((permission) => (
                                    <Badge
                                      key={`role-${role.id}-permission-${permission.id}`}
                                      variant="outline"
                                      className="text-xs text-muted-foreground"
                                    >
                                      {permission.name}
                                    </Badge>
                                  ))}
                                  {rolePermissions.length > 3 && (
                                    <Badge variant="outline" className="text-xs text-muted-foreground">
                                      +{rolePermissions.length - 3} more
                                    </Badge>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                       <div className="flex gap-2">
  <Button
    size="sm"
    variant="outline"
    onClick={() => handleEditRole(role)}
    className="flex-[4] border-primary/20 hover:bg-primary/10 text-primary"
  >
    <Edit className="h-4 w-4 mr-1" />
    Edit
  </Button>

  {!role.isSystemRole && (
    <Button
      size="sm"
      variant="destructive"
      onClick={() => handleDeleteRole(role.id)}
      disabled={actionLoading[`deleteRole_${role.id}`]}
      className="flex-[1]"
    >
      {actionLoading[`deleteRole_${role.id}`] ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </Button>
  )}
</div>

                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>

            <TabsContent value="permissions" className="space-y-6">
              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="border-b border-border bg-muted/30">
                  <div className="flex items-center space-x-4">
                    <div className="flex-1 max-w-sm relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search permissions..."
                        className="pl-9 border-border bg-background text-foreground focus-visible:ring-primary"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Dialog open={isPermissionDialogOpen} onOpenChange={setIsPermissionDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                          <Plus className="mr-2 h-4 w-4" /> Add Permission
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px]">
                        <DialogHeader>
                          <DialogTitle className="text-lg font-semibold text-foreground">
                            {editingPermission ? "Edit Permission" : "Create New Permission"}
                          </DialogTitle>
                          <DialogDescription className="text-sm text-muted-foreground">
                            {editingPermission
                              ? "Update permission information"
                              : "Create a new permission for the system"}
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handlePermissionSubmit}>
                          <div className="grid gap-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="permissionName" className="text-foreground">
                                Permission Name *
                              </Label>
                              <Input
                                id="permissionName"
                                value={permissionForm.name}
                                onChange={(e) =>
                                  setPermissionForm((prev) => ({
                                    ...prev,
                                    name: e.target.value,
                                  }))
                                }
                                className="border-border focus-visible:ring-primary bg-background text-foreground"
                                placeholder="e.g., View Users, Manage Orders"
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="permissionDescription" className="text-foreground">
                                Description *
                              </Label>
                              <Textarea
                                id="permissionDescription"
                                value={permissionForm.description}
                                onChange={(e) =>
                                  setPermissionForm((prev) => ({
                                    ...prev,
                                    description: e.target.value,
                                  }))
                                }
                                className="border-border focus-visible:ring-primary bg-background text-foreground"
                                placeholder="Brief description of what this permission allows"
                                required
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="permissionCategory" className="text-foreground">
                                  Category *
                                </Label>
                                <Input
                                  id="permissionCategory"
                                  value={permissionForm.category}
                                  onChange={(e) =>
                                    setPermissionForm((prev) => ({
                                      ...prev,
                                      category: e.target.value,
                                    }))
                                  }
                                  className="border-border focus-visible:ring-primary bg-background text-foreground"
                                  placeholder="e.g., User Management, POS"
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="permissionModule" className="text-foreground">
                                  Module *
                                </Label>
                                <Input
                                  id="permissionModule"
                                  value={permissionForm.module}
                                  onChange={(e) =>
                                    setPermissionForm((prev) => ({
                                      ...prev,
                                      module: e.target.value,
                                    }))
                                  }
                                  className="border-border focus-visible:ring-primary bg-background text-foreground"
                                  placeholder="e.g., Users, Orders, Inventory"
                                  required
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="permissionAction" className="text-foreground">
                                  Action *
                                </Label>
                                <Select
                                  value={permissionForm.action}
                                  onValueChange={(value: string) =>
                                    setPermissionForm((prev) => ({
                                      ...prev,
                                      action: value,
                                    }))
                                  }
                                >
                                  <SelectTrigger className="border-border focus-visible:ring-primary bg-background text-foreground">
                                    <SelectValue placeholder="Select action" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Create">Create</SelectItem>
                                    <SelectItem value="Read">Read</SelectItem>
                                    <SelectItem value="Update">Update</SelectItem>
                                    <SelectItem value="Delete">Delete</SelectItem>
                                    <SelectItem value="All">All</SelectItem>
                                    <SelectItem value="Access">Access</SelectItem>
                                    <SelectItem value="Manage">Manage</SelectItem>
                                    <SelectItem value="View">View</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="permissionResource" className="text-foreground">
                                  Resource
                                </Label>
                                <Input
                                  id="permissionResource"
                                  value={permissionForm.resource}
                                  onChange={(e) =>
                                    setPermissionForm((prev) => ({
                                      ...prev,
                                      resource: e.target.value,
                                    }))
                                  }
                                  className="border-border focus-visible:ring-primary bg-background text-foreground"
                                  placeholder="Optional resource identifier"
                                />
                              </div>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setIsPermissionDialogOpen(false)
                                setEditingPermission(null)
                                setPermissionForm({
                                  name: "",
                                  description: "",
                                  category: "",
                                  module: "",
                                  action: "",
                                  resource: "",
                                })
                              }}
                              className="border-border hover:bg-muted"
                            >
                              <X className="mr-2 h-4 w-4" />
                              Cancel
                            </Button>
                            <Button
                              type="submit"
                              className="bg-primary text-primary-foreground hover:bg-primary/90"
                              disabled={actionLoading.createPermission}
                            >
                              {actionLoading.createPermission ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  {editingPermission ? "Updating..." : "Creating..."}
                                </>
                              ) : (
                                <>
                                  <Save className="mr-2 h-4 w-4" />
                                  {editingPermission ? "Update Permission" : "Create Permission"}
                                </>
                              )}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
              </Card>

              <div className="space-y-6">
                {permissionCategories.length > 0 ? (
                  permissionCategories.map((category) => (
                    <Card key={`category-${category}`} className="bg-card rounded-lg border border-border shadow-lg">
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2 text-foreground">
                          <Key className="h-5 w-5 text-orange-500" />
                          <span>{category} Permissions</span>
                        </CardTitle>
                        <CardDescription className="text-muted-foreground">
                          Permissions related to {category.toLowerCase()} functionality
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredPermissions
                            .filter((p) => p.category === category)
                            .map((permission) => (
                              <div
                                key={`permission-${permission.id}`}
                                className="p-4 bg-background rounded-lg border border-border hover:bg-accent/50 transition-colors"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="font-medium text-foreground">{permission.name}</div>
                                  <div className="flex space-x-1">
                                    {permission.isSystemPermission && (
                                      <Badge variant="outline" className="text-xs text-muted-foreground">
                                        System
                                      </Badge>
                                    )}
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => togglePermissionExpansion(permission.id)}
                                      className="text-muted-foreground hover:text-foreground hover:bg-muted/30 h-7 w-7 p-0"
                                    >
                                      {expandedPermissions.has(permission.id) ? (
                                        <EyeOff className="h-4 w-4" />
                                      ) : (
                                        <Eye className="h-4 w-4" />
                                      )}
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => handleEditPermission(permission)}
                                      className="text-primary hover:bg-primary/10 h-7 w-7 p-0"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    {!permission.isSystemPermission && (
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={() => handleDeletePermission(permission.id)}
                                        disabled={actionLoading[`deletePermission_${permission.id}`]}
                                        className="text-destructive hover:bg-destructive/10 h-7 w-7 p-0"
                                      >
                                        {actionLoading[`deletePermission_${permission.id}`] ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <Trash2 className="h-4 w-4" />
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                </div>
                                <div className="text-sm text-muted-foreground mb-2">{permission.description}</div>
                                <div className="flex flex-wrap gap-1 mb-2">
                                  <Badge variant="secondary" className="text-xs bg-accent/10 text-accent">
                                    {permission.module}
                                  </Badge>
                                  <Badge variant="secondary" className="text-xs bg-accent/10 text-accent">
                                    {permission.action}
                                  </Badge>
                                  {permission.resource && (
                                    <Badge variant="secondary" className="text-xs bg-accent/10 text-accent">
                                      {permission.resource}
                                    </Badge>
                                  )}
                                </div>

                                {expandedPermissions.has(permission.id) && (
                                  <div className="mt-3 pt-3 border-t border-border">
                                    <div className="text-xs font-medium text-muted-foreground mb-2">Used by Roles:</div>
                                    <div className="space-y-1">
                                      {getRolesUsingPermission(permission.id).map((role) => (
                                        <div
                                          key={`permission-${permission.id}-role-${role.id}`}
                                          className="flex items-center justify-between p-2 bg-background rounded border border-border text-xs"
                                        >
                                          <div className="flex items-center space-x-2">
                                            <div
                                              className="w-3 h-3 rounded-full border"
                                              style={{ backgroundColor: role.color }}
                                            />
                                            <span className="font-medium text-foreground">{role.name}</span>
                                            {role.isSystemRole && (
                                              <Badge variant="outline" className="text-xs text-muted-foreground">
                                                System
                                              </Badge>
                                            )}
                                          </div>
                                          <Badge variant="secondary" className="text-xs bg-accent/10 text-accent">
                                            Level {role.level}
                                          </Badge>
                                        </div>
                                      ))}
                                      {getRolesUsingPermission(permission.id).length === 0 && (
                                        <div className="text-xs text-muted-foreground italic">
                                          Not used by any roles
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card className="bg-card rounded-lg border border-border shadow-lg">
                    <CardContent className="p-8 text-center">
                      <Key className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-foreground mb-2">No Permissions Found</h3>
                      <p className="text-muted-foreground mb-4">
                        {permissions.length === 0
                          ? "No permissions are available in the system."
                          : "No permissions match your search criteria."}
                      </p>
                      {permissions.length === 0 && (
                        <Button
                          onClick={() => setIsPermissionDialogOpen(true)}
                          className="bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Create First Permission
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}

export default UserManagement
