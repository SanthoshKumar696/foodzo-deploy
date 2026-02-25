"use client"

import { DialogTrigger } from "../components/ui/dialog"
import type React from "react"
import { useState, useEffect, useCallback, useMemo } from "react"
import { Card, CardContent } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Textarea } from "../components/ui/textarea"
import { Switch } from "../components/ui/switch"
import { Badge } from "../components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select"
import { usePOS, type MenuItem, type SpiceLevel } from "../contexts/POSContext"
import { useToast } from "../hooks/use-toast"
import { useAuth } from "../contexts/AuthContext"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Leaf,
  Drumstick,
  Clock,
  Package,
  EyeOff,
  Settings,
  Upload,
  ImageIcon,
  Loader2,
  Folder,
  LayoutGrid,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/ui/breadcrumb"
import { Home } from "lucide-react"
import MenuService, {
  type Category,
  getAllMenuItems,
  getAllCategories,
  getAllSpiceLevels,
  createCategory,
  updateCategory,
  changeCategoryStatus,
  createMenuItem,
  toggleMenuItemStatus,
} from "../services/menuService"
import { useStationService } from "../services/stationService"
import { getSpiceLevelInfo, getSpiceLevelColorClass } from "../utils/spiceLevelUtils"
import { useTranslation } from "react-i18next"

const MenuManagement: React.FC = () => {
  const { state, addMenuItem, updateMenuItem, deleteMenuItem, addSpiceLevel, updateSpiceLevel } = usePOS()
  const { toast } = useToast()
  const { hasPermission } = useAuth()
  const { t } = useTranslation()
  const stationService = useStationService()

  // Initial form state for adding/editing items
  const initialFormState = {
    name: "",
    price: "",
    category: "",
    categoryId: 0,
    type: "veg" as "veg" | "non-veg" | "vegan",
    preparationTime: "",
    available: true,
    spiceLevelActive: true,
    image: "",
    spiceLevelId: "none",
    stationId: undefined as number | undefined,
  }

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedType, setSelectedType] = useState("all")
  const [selectedSpiceLevel, setSelectedSpiceLevel] = useState("all")
  const [selectedStation, setSelectedStation] = useState("all")

  // Data states
  const [apiMenuItems, setApiMenuItems] = useState<MenuItem[]>([])
  const [apiCategories, setApiCategories] = useState<Category[]>([])
  const [apiSpiceLevels, setApiSpiceLevels] = useState<SpiceLevel[]>([])
  const [isLoadingMenuItems, setIsLoadingMenuItems] = useState(false)
  const [isLoadingCategories, setIsLoadingCategories] = useState(false)
  const [isLoadingStations, setIsLoadingStations] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isLoadingSpiceLevel, setIsLoadingSpiceLevel] = useState(false)

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false) // Renamed from isAddDialogOpen
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [showSpiceLevelDialog, setShowSpiceLevelDialog] = useState(false) // Renamed from isSpiceLevelDialogOpen
  const [showCategoryDialog, setShowCategoryDialog] = useState(false) // Renamed from isCategoryDialogOpen
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null)

  // Form states
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [editingSpiceLevel, setEditingSpiceLevel] = useState<SpiceLevel | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [imagePreview, setImagePreview] = useState<string>("")
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)

  // Form data states
  const [spiceLevelFormData, setSpiceLevelFormData] = useState({
    name: "",
    level: "1",
    color: "green",
    description: "",
    isActive: true,
  })

  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
    description: "",
    displayOrder: "0",
    isActive: true,
  })

  const [formData, setFormData] = useState(initialFormState) // Use initialFormState

  const [stations, setStations] = useState<any[]>([])

  // Memoized categories list to prevent unnecessary re-renders
  const categories = useMemo(() => {
    const categoryNames = apiCategories.map((cat) => cat.name)
    return ["All", ...categoryNames]
  }, [apiCategories])

  // Fetch functions with proper error handling
  const fetchStations = useCallback(async () => {
    try {
      setIsLoadingStations(true)
      const stationList = await stationService.getAllStations()
      setStations(stationList || [])
    } catch (error) {
      console.error("Error fetching stations:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch stations from API.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingStations(false)
    }
  }, [stationService, toast])

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoadingCategories(true)
      const categories = await getAllCategories()
      setApiCategories(categories)
    } catch (error) {
      console.error("Error fetching categories:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch categories from API.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingCategories(false)
    }
  }, [toast])

  const fetchMenuItems = useCallback(async () => {
    try {
      setIsLoadingMenuItems(true)
      const items = await getAllMenuItems()
      setApiMenuItems(items)
    } catch (error) {
      console.error("Error fetching menu items:", error)
      setApiMenuItems([])
      toast({
        title: "Warning",
        description: "Failed to fetch menu items from API.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingMenuItems(false)
    }
  }, [toast])

  const fetchSpiceLevels = useCallback(async () => {
    try {
      const spiceLevels = await getAllSpiceLevels()
      setApiSpiceLevels(spiceLevels)
    } catch (error) {
      console.error("Error fetching spice levels:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch spice levels from API. Using local data.",
        variant: "destructive",
      })
    }
  }, [toast])

  // Initial data fetch
  useEffect(() => {
    const loadAllData = async () => {
      try {
        setIsLoading(true)
        setError(null)
        await Promise.all([fetchStations(), fetchCategories(), fetchMenuItems(), fetchSpiceLevels()])
      } catch (err) {
        console.error("Failed to load data:", err)
        setError("Failed to load menu data. Please try again.")
        toast({
          title: "Error",
          description: "Failed to load menu data",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadAllData()
  }, [])

  // Handle image file selection
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"]
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a valid image file (JPEG, PNG, GIF, or WebP)",
        variant: "destructive",
      })
      return
    }

    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      })
      return
    }

    setIsUploadingImage(true)
    try {
      setImageFile(file)

      // Create preview URL for display only
      const previewUrl = URL.createObjectURL(file)
      setImagePreview(previewUrl)

      setFormData((prev) => ({ ...prev, image: "" }))

      toast({
        title: "Image selected",
        description: `${file.name} ready for upload`,
      })
    } catch (error) {
      console.error("Image processing failed:", error)
      toast({
        title: "Image processing failed",
        description: "Could not process the selected image",
        variant: "destructive",
      })
    } finally {
      setIsUploadingImage(false)
    }
  }

  // Handle image URL input manually
  const handleImageUrlChange = (url: string) => {
    if (url === "") {
      setImageFile(null)
      setFormData((prev) => ({ ...prev, image: "" }))
      setImagePreview("")
      return
    }

    if (url && !url.startsWith("http") && !url.startsWith("data:") && url.trim() !== "") {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid image URL starting with http:// or https://",
        variant: "destructive",
      })
      return
    }

    setImageFile(null)
    setFormData((prev) => ({ ...prev, image: url }))
    setImagePreview(url)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400 animate-pulse" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Loading menu...</h3>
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
            <p className="text-gray-600">{error}</p>
            <Button onClick={fetchStations} className="mt-4 bg-red-500 hover:bg-red-600">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!hasPermission("menu_management")) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-gray-600">You don't have permission to manage menu items.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const allItems = [...apiMenuItems]

  const filteredItems = allItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory =
      selectedCategory === "All" || String(item.category).toLowerCase() === String(selectedCategory).toLowerCase()
    const matchesType = selectedType === "all" || item.type === selectedType

    const matchesSpiceLevel =
      selectedSpiceLevel === "all" ||
      (selectedSpiceLevel === "none" && !item.spiceLevel?.id && !item.spiceLevelId) ||
      (item.spiceLevel?.id && item.spiceLevel.id === selectedSpiceLevel) ||
      (item.spiceLevelId && item.spiceLevelId === selectedSpiceLevel)

    const matchesStation =
      selectedStation === "all" ||
      (selectedStation === "none" && !item.stationId) ||
      (item.stationId && item.stationId.toString() === selectedStation)

    return matchesSearch && matchesCategory && matchesType && matchesSpiceLevel && matchesStation
  })

  const resetForm = () => {
    setFormData(initialFormState)
    setImagePreview("")
    setImageFile(null) // Reset file state
  }

  const resetCategoryForm = () => {
    setCategoryFormData({
      name: "",
      description: "",
      displayOrder: "0",
      isActive: true,
    })
  }

  // Category management functions
  const handleAddCategory = async () => {
    if (!categoryFormData.name) {
      toast({
        title: "Missing fields",
        description: "Please fill in the category name",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const newCategory = await createCategory({
        name: categoryFormData.name.trim(),
        description: categoryFormData.description.trim(),
        displayOrder: Number.parseInt(categoryFormData.displayOrder) || 0,
        isActive: categoryFormData.isActive,
      })

      setApiCategories((prev) => [...prev, newCategory])
      toast({
        title: "Success!",
        description: `Category "${categoryFormData.name}" has been created`,
      })
      setShowCategoryDialog(false)
      resetCategoryForm()
    } catch (error: unknown) {
      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? (error as { message: string }).message
          : "Unknown error"

      toast({
        title: "Error",
        description: `Failed to add category: ${errorMessage}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditCategory = async () => {
    if (!editingCategory || !categoryFormData.name) {
      toast({
        title: "Missing fields",
        description: "Please fill in the category name",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const updatedCategory = await updateCategory(editingCategory.id, {
        ...editingCategory,
        name: categoryFormData.name.trim(),
        description: categoryFormData.description.trim(),
        displayOrder: Number.parseInt(categoryFormData.displayOrder) || 0,
        isActive: categoryFormData.isActive,
      })

      setApiCategories((prev) => prev.map((cat) => (cat.id === updatedCategory.id ? updatedCategory : cat)))
      toast({
        title: "Success!",
        description: `Category "${categoryFormData.name}" has been updated`,
      })
      setShowCategoryDialog(false)
      setEditingCategory(null)
      resetCategoryForm()
    } catch (error: unknown) {
      console.error("Error updating category:", error)
      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? (error as { message: string }).message
          : "Unknown error"
      toast({
        title: "Error",
        description: `Failed to update category: ${errorMessage}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChangeCategoryStatus = async (id: number, isActive: boolean, name: string) => {
    try {
      const updatedCategory = await changeCategoryStatus(id, isActive)
      setApiCategories((prev) => prev.map((cat) => (cat.id === updatedCategory.id ? updatedCategory : cat)))
      toast({
        title: "Success!",
        description: `Category "${name}" has been ${isActive ? "activated" : "deactivated"}`,
      })
    } catch (error: unknown) {
      console.error("Error changing category status:", error)
      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? (error as { message: string }).message
          : "Unknown error"
      toast({
        title: "Error",
        description: `Failed to change category status: ${errorMessage}`,
        variant: "destructive",
      })
    }
  }

  const openEditCategoryDialog = (category: Category) => {
    setEditingCategory(category)
    setCategoryFormData({
      name: category.name,
      description: category.description || "",
      displayOrder: category.displayOrder?.toString() || "0",
      isActive: category.isActive !== undefined ? category.isActive : true,
    })
    setShowCategoryDialog(true)
  }

  const handleAddItem = async () => {
    if (!formData.name || !formData.price || !formData.category) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields (Name, Price, Category)",
        variant: "destructive",
      })
      return
    }

    const price = Number.parseFloat(formData.price)
    if (isNaN(price) || price <= 0) {
      toast({
        title: "Invalid price",
        description: "Please enter a valid price greater than 0",
        variant: "destructive",
      })
      return
    }

    if (!formData.categoryId || formData.categoryId === 0) {
      toast({
        title: "Missing category",
        description: "Please select a valid category",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const selectedSpiceLevel =
        formData.spiceLevelId && formData.spiceLevelId !== "none"
          ? state.spiceLevels.find((level) => level.id === formData.spiceLevelId)
          : undefined

      let cleanImage = formData.image
      if (cleanImage) {
        if (cleanImage.startsWith("file://")) {
          console.warn("Removing local file path from image:", cleanImage)
          cleanImage = ""
        }
        if (cleanImage && cleanImage.startsWith("file:") && !cleanImage.startsWith("file://")) {
          // This is just a marker like "file:image.png", clear it silently
          cleanImage = ""
        }
        if (
          cleanImage &&
          !cleanImage.startsWith("data:") &&
          !cleanImage.startsWith("http") &&
          !cleanImage.startsWith("file:")
        ) {
          console.warn("Invalid image format, clearing:", cleanImage)
          cleanImage = ""
        }
      }

      const newItemData: Omit<MenuItem, "id"> = {
        name: formData.name.trim(),
        price: price,
        category: formData.category.trim(),
        categoryId: formData.categoryId,
        type: formData.type,
        preparationTime: formData.preparationTime ? Number.parseInt(formData.preparationTime) : 0,
        available: formData.available,
        isPopular: false,
        isChefSpecial: false,
        isActive: true,
        containsGluten: false,
        containsDairy: false,
        containsNuts: false,
        image: cleanImage || undefined,
        spiceLevel: selectedSpiceLevel,
        spiceLevelId: formData.spiceLevelId !== "none" ? formData.spiceLevelId : undefined,
        stationId: formData.stationId || 0,
      }

      console.log("[v0] Attempting to create menu item:", newItemData)

      try {
        const savedItem = await createMenuItem({ ...newItemData, imageFile })
        setApiMenuItems((prev) => [...prev, savedItem])

        toast({
          title: "Success!",
          description: `${formData.name} has been added to the menu and saved to database`,
          duration: 2000,
        })
      } catch (apiError) {
        console.error("Failed to save to API:", apiError)

        const localItem: MenuItem = {
          id: Date.now().toString(),
          ...newItemData,
          spiceLevel: selectedSpiceLevel,
        }
        addMenuItem(localItem)

        toast({
          title: "Added locally",
          description: `${formData.name} has been added locally. Database sync failed: ${
            apiError && typeof apiError === "object" && "message" in apiError
              ? (apiError as any).message
              : "Unknown error"
          }`,
          variant: "destructive",
          duration: 2000,
        })
      }

      setImageFile(null)
      resetForm()
      setShowAddDialog(false)
    } catch (error: unknown) {
      console.error("Error adding menu item:", error)
      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? (error as { message: string }).message
          : "Unknown error"
      toast({
        title: "Error",
        description: `Failed to add menu item: ${errorMessage}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateItem = async () => {
    if (!editingItem || !formData.name || !formData.price || !formData.category) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields (Name, Price, Category)",
        variant: "destructive",
      })
      return
    }

    const price = Number.parseFloat(formData.price)
    if (isNaN(price) || price <= 0) {
      toast({
        title: "Invalid price",
        description: "Please enter a valid price greater than 0",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const selectedSpiceLevel =
        formData.spiceLevelId && formData.spiceLevelId !== "none"
          ? state.spiceLevels.find((level) => level.id === formData.spiceLevelId)
          : undefined

      let cleanImage = formData.image
      if (cleanImage && cleanImage.startsWith("data:")) {
      } else if (cleanImage) {
        if (cleanImage.startsWith("file://")) {
          console.warn("Removing local file path from image:", cleanImage)
          cleanImage = ""
        }
        if (cleanImage && !cleanImage.startsWith("http")) {
          console.warn("Invalid image URL format, clearing:", cleanImage)
          cleanImage = ""
        }
      }

      const updatedData: MenuItem = {
        ...editingItem,
        name: formData.name.trim(),
        price: price,
        category: formData.category.trim(),
        categoryId: formData.categoryId || 0,
        type: formData.type,
        preparationTime: formData.preparationTime ? Number.parseInt(formData.preparationTime) : 0,
        available: formData.available,
        image: cleanImage || undefined,
        spiceLevel: selectedSpiceLevel,
        spiceLevelId: formData.spiceLevelId !== "none" ? formData.spiceLevelId : undefined,
        stationId: formData.stationId,
      }

      try {
        const savedItem = await MenuService.updateMenuItem(Number(updatedData.id), updatedData)
        setApiMenuItems((prev) => prev.map((item) => (item.id === savedItem.id ? savedItem : item)))

        toast({
          title: "Success!",
          description: `${formData.name} has been updated in database`,
        })
      } catch (apiError: unknown) {
        console.error("Failed to update in API:", apiError)

        updateMenuItem(updatedData)

        toast({
          title: "Updated locally",
          description: `${formData.name} has been updated locally. Database sync failed: ${
            apiError instanceof Error ? apiError.message : "Unknown error"
          }`,
          variant: "destructive",
        })
      }

      setIsEditDialogOpen(false)
      setEditingItem(null)
      resetForm()
    } catch (error: unknown) {
      console.error("Error updating menu item:", error)
      toast({
        title: "Error",
        description: `Failed to update menu item: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteItem = async (id: string, name: string) => {
    try {
      // Call the API delete endpoint directly
      await MenuService.deleteMenuItem(id)

      // Only update local state if API call succeeded
      setApiMenuItems((prev) => prev.filter((item) => item.id !== id))
      deleteMenuItem(id) // Update POSContext state

      toast({
        title: "Success!",
        description: `${name} has been successfully deleted`,
      })
    } catch (error: unknown) {
      console.error("Error deleting menu item:", error)
      toast({
        title: "Error",
        description: `Failed to delete menu item: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
    }
    setIsDeleteConfirmOpen(false)
    setItemToDelete(null)
  }

  const openEditDialog = (item: MenuItem) => {
    setFormData({
      name: item.name,
      price: item.price.toString(),
      category: item.category,
      categoryId: item.categoryId || 0,
      type: item.type,
      preparationTime: item.preparationTime?.toString() || "",
      available: item.available,
      spiceLevelActive: item.spiceLevel?.isActive ?? true,
      image: item.image || "",
      spiceLevelId: item.spiceLevel?.id?.toString() || item.spiceLevelId?.toString() || "none",
      stationId: item.stationId || undefined,
    })
    setImagePreview(item.image || "")
    setEditingItem(item)
    setIsEditDialogOpen(true)
  }

  const openDeleteConfirm = (item: MenuItem) => {
    setItemToDelete(item)
    setIsDeleteConfirmOpen(true)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "veg":
        return <Leaf className="h-3 w-3 text-green-600 bg-white" />
      case "non-veg":
        return <Drumstick className="h-3 w-3 text-red-600 bg-white" />
      default:
        return <Leaf className="h-3 w-3 text-green-600 bg-white" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "veg":
        return "border-green-500 text-green-700 bg-white"
      case "non-veg":
        return "border-red-500 text-red-700 bg-white"
      default:
        return "border-green-500 text-green-700"
    }
  }

  const renderSpiceLevelIndicator = (item: MenuItem) => {
    const spiceLevelId = item.spiceLevel?.id || item.spiceLevelId
    const isSpiceLevelActive =
      item.id === editingItem?.id ? formData.spiceLevelActive : (item.spiceLevel?.isActive ?? false)

    if (!spiceLevelId || !isSpiceLevelActive) return null

    const levelNum = Number.parseInt(spiceLevelId)
    const spiceInfo = getSpiceLevelInfo(levelNum)
    if (!spiceInfo) return null

    return (
      <div className="absolute top-1 right-1 flex items-center space-x-1">
        <div
          className={`px-2 py-1 rounded-full text-xs font-bold border-2 ${getSpiceLevelColorClass(levelNum)} shadow-sm`}
          title={`${spiceInfo.name} - Level ${levelNum}`}
        >
          <span className="text-sm">{spiceInfo.icon}</span>
        </div>
      </div>
    )
  }

  const handleAddSpiceLevel = async () => {
    if (!spiceLevelFormData.name) {
      toast({
        title: "Missing fields",
        description: "Please fill in the spice level name",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const newSpiceLevel: Omit<SpiceLevel, "id" | "levelId"> = {
        name: spiceLevelFormData.name,
        level: Number.parseInt(spiceLevelFormData.level),
        color: spiceLevelFormData.color,
        description: spiceLevelFormData.description || "",
        isActive: spiceLevelFormData.isActive,
      }

      try {
        // Since the method doesn't exist in MenuService, we'll handle this locally
        const localSpiceLevel: SpiceLevel = {
          id: Date.now().toString(),
          level: newSpiceLevel.level,
          name: newSpiceLevel.name,
          color: newSpiceLevel.color,
          description: newSpiceLevel.description,
          isActive: true,
        }
        addSpiceLevel(localSpiceLevel)
        setApiSpiceLevels((prev) => [...prev, localSpiceLevel])
        toast({
          title: "Success!",
          description: `${spiceLevelFormData.name} has been added locally`,
        })
      } catch (apiError) {
        console.error("Failed to save spice level:", apiError)
        // Fallback if addSpiceLevel itself fails (though unlikely for local function)
        toast({
          title: "Error",
          description: `Failed to add spice level: ${apiError instanceof Error ? apiError.message : "Unknown error"}`,
          variant: "destructive",
        })
      }

      setShowSpiceLevelDialog(false)
      resetSpiceLevelForm()
    } catch (error: unknown) {
      console.error("Error adding spice level:", error)
      toast({
        title: "Error",
        description: `Failed to add spice level: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditSpiceLevel = async () => {
    if (!editingSpiceLevel || !spiceLevelFormData.name) {
      toast({
        title: "Missing fields",
        description: "Please fill in the spice level name",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const updatedSpiceLevel: SpiceLevel = {
        ...editingSpiceLevel,
        name: spiceLevelFormData.name,
        level: Number.parseInt(spiceLevelFormData.level),
        color: spiceLevelFormData.color,
        description: spiceLevelFormData.description,
        isActive: spiceLevelFormData.isActive,
      }

      try {
        const updatedLevel = { ...editingSpiceLevel, ...updatedSpiceLevel }
        updateSpiceLevel(updatedLevel)
        setApiSpiceLevels((prev) => prev.map((level) => (level.id === editingSpiceLevel.id ? updatedLevel : level)))
        toast({
          title: "Success!",
          description: `${spiceLevelFormData.name} has been updated locally`,
        })
      } catch (apiError) {
        console.error("Failed to update in API:", apiError)
        // Fallback if updateSpiceLevel itself fails
        toast({
          title: "Error",
          description: `Failed to update spice level: ${
            apiError instanceof Error ? apiError.message : "Unknown error"
          }`,
          variant: "destructive",
        })
      }

      setShowSpiceLevelDialog(false)
      setEditingSpiceLevel(null)
      resetSpiceLevelForm()
    } catch (error: unknown) {
      console.error("Error updating spice level:", error)
      toast({
        title: "Error",
        description: `Failed to update spice level: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleToggleSpiceLevelStatus = async (spiceLevel: SpiceLevel) => {
    try {
      if (!spiceLevel.id) {
        toast({
          title: "Error",
          description: "Invalid spice level ID",
          variant: "destructive",
        })
        return
      }
      setIsLoadingSpiceLevel(true)
      const updatedSpiceLevel = { ...spiceLevel, isActive: !spiceLevel.isActive }
      updateSpiceLevel(updatedSpiceLevel)
      setApiSpiceLevels((prev) => prev.map((level) => (level.id === spiceLevel.id ? updatedSpiceLevel : level)))

      const message = updatedSpiceLevel.isActive
        ? `Spice level "${updatedSpiceLevel.name}" has been activated`
        : `Spice level "${updatedSpiceLevel.name}" has been deactivated`
      toast({
        title: "Success",
        description: message,
      })
    } catch (error: unknown) {
      console.error("Error toggling spice level status:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to toggle spice level",
        variant: "destructive",
      })
    } finally {
      setIsLoadingSpiceLevel(false)
    }
  }

  const openEditSpiceLevelDialog = (spiceLevel: SpiceLevel) => {
    setEditingSpiceLevel(spiceLevel)
    setSpiceLevelFormData({
      name: spiceLevel.name,
      level: spiceLevel.level.toString(),
      color: spiceLevel.color,
      description: spiceLevel.description || "",
      isActive: spiceLevel.isActive,
    })
    setShowSpiceLevelDialog(true)
  }

  const resetSpiceLevelForm = () => {
    setSpiceLevelFormData({
      name: "",
      level: "1",
      color: "green",
      description: "",
      isActive: true,
    })
  }

  const uniqueSpiceLevels = [...apiSpiceLevels]

  const handleToggleStatus = async (item: MenuItem) => {
    try {
      console.log("[v0] Before toggle - item:", item.name, "available:", item.available)
      const updatedItem = await toggleMenuItemStatus(item.id)
      console.log("[v0] After toggle - updatedItem:", updatedItem.name, "available:", updatedItem.available)

      setApiMenuItems((prev) =>
        prev.map((menuItem) =>
          menuItem.id === updatedItem.id
            ? {
                ...updatedItem,
                available: Boolean(updatedItem.available),
              }
            : menuItem,
        ),
      )

      toast({
        title: "Success!",
        description: `${item.name} is now ${updatedItem.available ? "available" : "unavailable"}`,
        duration: 2000,
      })
    } catch (error: unknown) {
      console.error("Error toggling menu item status:", error)
      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? (error as { message: string }).message
          : "Unknown error"
      toast({
        title: "Error",
        description: `Failed to toggle status: ${errorMessage}`,
        variant: "destructive",
        duration: 2000,
      })
    }
  }

  // Use the new dialog state variables
  const searchQuery = searchTerm // Alias for clarity in this scope
  const setIsAddDialogOpen = setShowAddDialog // Alias for consistency with update

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Breadcrumb */}
      {/* <div className="p-4 bg-card border-b border-border">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="flex items-center text-muted-foreground hover:text-foreground">
                <Home className="h-4 w-4 mr-1" />
                {t("Home")}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Menu Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div> */}

      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Menu Management</h1>
            <p className="text-muted-foreground">Manage your restaurant menu items and categories</p>
          </div>
          <div className="flex flex-wrap gap-3">
           {/* Category Management Dialog */}
<Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
  <DialogTrigger asChild>
    <Button
      variant="outline"
      onClick={() => {
        setEditingCategory(null)
        resetCategoryForm()
      }}
      className="flex items-center gap-2 border-border text-foreground hover:bg-muted"
    >
      <LayoutGrid className="h-4 w-4" />
      Manage Categories
    </Button>
  </DialogTrigger>

  <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
    <DialogHeader>
      <DialogTitle>
        {editingCategory ? "Edit Category" : "Add New Category"}
      </DialogTitle>

      <DialogDescription>
        {editingCategory
          ? "Update the category details"
          : "Create a new category for menu items"}
      </DialogDescription>
    </DialogHeader>

    {/* FORM */}
    <div className="grid gap-4 py-4">
      <div className="grid grid-cols-4 items-center gap-4">
        <Label htmlFor="category-name" className="text-right">
          Name *
        </Label>

        <Input
          id="category-name"
          value={categoryFormData.name}
          onChange={(e) =>
            setCategoryFormData((prev) => ({
              ...prev,
              name: e.target.value,
            }))
          }
          className="col-span-3"
          placeholder="Enter category name"
        />
      </div>

      <div className="grid grid-cols-4 items-center gap-4">
        <Label htmlFor="category-description" className="text-right">
          Description
        </Label>

        <Textarea
          id="category-description"
          value={categoryFormData.description}
          onChange={(e) =>
            setCategoryFormData((prev) => ({
              ...prev,
              description: e.target.value,
            }))
          }
          className="col-span-3"
          placeholder="Enter category description"
        />
      </div>

      <div className="grid grid-cols-4 items-center gap-4">
        <Label htmlFor="category-order" className="text-right">
          Display Order
        </Label>

        <Input
          id="category-order"
          type="number"
          min="0"
          value={categoryFormData.displayOrder}
          onChange={(e) =>
            setCategoryFormData((prev) => ({
              ...prev,
              displayOrder: e.target.value,
            }))
          }
          className="col-span-3"
          placeholder="0"
        />
      </div>
    </div>

    {/* Existing Categories List */}
    <div className="mt-6">
      <h3 className="text-lg font-semibold mb-4">
        Existing Categories
      </h3>

      <div className="max-h-[280px] overflow-y-auto space-y-2">
        {apiCategories.map((category) => (
          <div
            key={`category-${category.id}`}
            className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/40 transition-colors"
          >
            {/* LEFT SIDE */}
            <div className="flex items-center gap-3 min-w-0">
              <Folder className="h-4 w-4 text-blue-500 shrink-0" />

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium truncate">
                    {category.name}
                  </p>

                  <Badge
                    variant={
                      category.isActive !== false
                        ? "default"
                        : "secondary"
                    }
                    className={
                      category.isActive !== false
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-600"
                    }
                  >
                    {category.isActive !== false
                      ? "Active"
                      : "Inactive"}
                  </Badge>
                </div>

                {category.description && (
                  <p className="text-sm text-gray-500 truncate">
                    {category.description}
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT SIDE */}
            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
              <Badge
                variant="outline"
                className="whitespace-nowrap"
              >
                Order: {category.displayOrder || 0}
              </Badge>

              <Switch
                checked={category.isActive !== false}
                onCheckedChange={(checked) =>
                  handleChangeCategoryStatus(
                    category.id,
                    checked,
                    category.name
                  )
                }
              />

              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  openEditCategoryDialog(category)
                }
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>

    <DialogFooter>
      <Button
        type="submit"
        onClick={
          editingCategory
            ? handleEditCategory
            : handleAddCategory
        }
        className="bg-blue-500 hover:bg-blue-600"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {editingCategory ? "Updating..." : "Adding..."}
          </>
        ) : (
          <>
            {editingCategory ? "Update" : "Add"} Category
          </>
        )}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>


            <Dialog open={showSpiceLevelDialog} onOpenChange={setShowSpiceLevelDialog}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingSpiceLevel(null)
                    resetSpiceLevelForm()
                  }}
                  className="flex items-center gap-2 border-border text-foreground hover:bg-muted"
                >
                  <Settings className="h-4 w-4" />
                  Manage Spice Levels
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
                <DialogHeader className="flex-shrink-0">
                  <DialogTitle className="text-xl font-semibold">
                    {editingSpiceLevel ? "Edit Spice Level" : "Add New Spice Level"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingSpiceLevel ? "Update the spice level details" : "Create a new spice level for menu items"}
                  </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto py-4">
                  <div className="grid gap-6">
                    <div className="grid grid-cols-4 items-center px-4 gap-4">
                      <Label htmlFor="spice-name" className="text-right font-medium">
                        Name *
                      </Label>
                      <Input
                        id="spice-name"
                        value={spiceLevelFormData.name}
                        onChange={(e) =>
                          setSpiceLevelFormData((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        className="col-span-3"
                        placeholder="Enter spice level name"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center px-4 gap-4">
                      <Label htmlFor="spice-level" className="text-right font-medium">
                        Level *
                      </Label>
                      <Input
                        id="spice-level"
                        type="number"
                        min="1"
                        max="10"
                        value={spiceLevelFormData.level}
                        onChange={(e) =>
                          setSpiceLevelFormData((prev) => ({
                            ...prev,
                            level: e.target.value,
                          }))
                        }
                        className="col-span-3"
                        placeholder="Enter level (1-10)"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center px-4 gap-4">
                      <Label htmlFor="spice-color" className="text-right font-medium">
                        Color *
                      </Label>
                      <Select
                        value={spiceLevelFormData.color}
                        onValueChange={(value) =>
                          setSpiceLevelFormData((prev) => ({
                            ...prev,
                            color: value,
                          }))
                        }
                      >
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select color" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="green">🟢 Green</SelectItem>
                          <SelectItem value="yellow">🟡 Yellow</SelectItem>
                          <SelectItem value="orange">🟠 Orange</SelectItem>
                          <SelectItem value="red">🔴 Red</SelectItem>
                          <SelectItem value="purple">🟣 Purple</SelectItem>
                          <SelectItem value="black">⚫ Black</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-4 items-center px-4 gap-4">
                      <Label htmlFor="spice-description" className="text-right font-medium">
                        Description
                      </Label>
                      <Textarea
                        id="spice-description"
                        value={spiceLevelFormData.description}
                        onChange={(e) =>
                          setSpiceLevelFormData((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        className="col-span-3"
                        placeholder="Describe the spice level"
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center px-4 gap-4">
                      <Label htmlFor="spice-active" className="text-right font-medium">
                        Active
                      </Label>
                      <div className="col-span-3">
                        <Switch
                          id="spice-active"
                          checked={spiceLevelFormData.isActive}
                          onCheckedChange={(checked) =>
                            setSpiceLevelFormData((prev) => ({
                              ...prev,
                              isActive: checked,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t">
                    <h3 className="text-lg font-semibold mb-4">Existing Spice Levels</h3>
                    <div className="max-h-48 overflow-y-auto space-y-3">
                      {uniqueSpiceLevels.map((spiceLevel) => (
                        <div
                          key={`spice-level-${spiceLevel.id}`}
                          className="flex items-center justify-between p-4 border rounded-lg bg-gray-50"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className={`px-3 py-1 rounded-full text-xs font-bold border-2 ${getSpiceLevelColorClass(
                                spiceLevel.level,
                              )}`}
                            >
                              <span className="text-sm">{getSpiceLevelInfo(spiceLevel.level)?.icon}</span>
                            </div>
                            <div>
                              <p className="font-medium">{spiceLevel.name}</p>
                              <p className="text-sm text-gray-500">Level {spiceLevel.level}</p>
                              {spiceLevel.description && (
                                <p className="text-sm text-gray-500">{spiceLevel.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={spiceLevel.isActive ? "default" : "secondary"}>
                              {spiceLevel.isActive ? "Active" : "Inactive"}
                            </Badge>
                            <Switch
                              checked={spiceLevel.isActive}
                              onCheckedChange={() => handleToggleSpiceLevelStatus(spiceLevel)}
                              disabled={isLoadingSpiceLevel}
                            />
                            <Button size="sm" variant="outline" onClick={() => openEditSpiceLevelDialog(spiceLevel)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {uniqueSpiceLevels.length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                          <p>No spice levels created yet</p>
                          <p className="text-sm">Add your first spice level above</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <DialogFooter className="flex-shrink-0 mt-6 pt-4 border-t bg-white">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowSpiceLevelDialog(false)
                      setEditingSpiceLevel(null)
                      resetSpiceLevelForm()
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    onClick={editingSpiceLevel ? handleEditSpiceLevel : handleAddSpiceLevel}
                    className="bg-orange-500 hover:bg-orange-600"
                    disabled={isSubmitting || !spiceLevelFormData.name || !spiceLevelFormData.level}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {editingSpiceLevel ? "Updating..." : "Adding..."}
                      </>
                    ) : (
                      <>{editingSpiceLevel ? "Update" : "Add"} Spice Level</>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button
                  onClick={() => {
                    setEditingItem(null) // Ensure we are adding a new item
                    resetForm()
                  }}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add New Item
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Menu Item</DialogTitle>
                  <DialogDescription>Create a new menu item for your restaurant</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right  px-2">
                      {t("Name")} *
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      className="col-span-3 "
                      placeholder="Enter item name"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="price" className="text-right">
                      Price * (₹)
                    </Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          price: e.target.value,
                        }))
                      }
                      className="col-span-3"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="category" className="text-right">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => {
                        const selectedCategory = apiCategories.find((cat) => cat.name === value)
                        let autoType: "veg" | "non-veg" | "vegan" = "veg"
                        const lowerValue = value.toLowerCase()
                        if (
                          lowerValue.includes("non") ||
                          lowerValue.includes("meat") ||
                          lowerValue.includes("chicken") ||
                          lowerValue.includes("fish") ||
                          lowerValue.includes("egg")
                        ) {
                          autoType = "non-veg"
                        } else if (lowerValue.includes("vegan")) {
                          autoType = "vegan"
                        }

                        setFormData((prev) => ({
                          ...prev,
                          category: value,
                          categoryId: selectedCategory?.id || 0,
                          type: autoType, // Auto-set type based on category
                        }))
                      }}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {apiCategories
                          .filter((category) => category.name && category.name.trim() !== "")
                          .map((category) => (
                            <SelectItem key={`add-category-${category.id}`} value={category.name}>
                              {category.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="px-12">Type</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: any) => setFormData((prev) => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="veg">🟢 Vegetarian</SelectItem>
                        <SelectItem value="non-veg">🔴 Non-Vegetarian</SelectItem>
                        <SelectItem value="vegan">🌱 Vegan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="spiceLevel" className="text-right">
                      Spice Level
                    </Label>
                    <Select
                      value={formData.spiceLevelId}
                      onValueChange={(value) =>
                        setFormData((prev) => ({
                          ...prev,
                          spiceLevelId: value,
                        }))
                      }
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select spice level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Spice Level</SelectItem>
                        {uniqueSpiceLevels
                          .filter((level) => level.isActive && level.id && level.id.trim() !== "")
                          .map((level) => (
                            <SelectItem key={`form-spice-${level.id}`} value={level.id}>
                              {getSpiceLevelInfo(level.level)?.icon} {level.name} (Level {level.level})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="station" className="text-right">
                      Station
                    </Label>
                    <Select
                      value={formData.stationId ? formData.stationId.toString() : "none"}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          stationId: value === "none" ? undefined : Number(value),
                        })
                      }
                      disabled={isLoadingStations}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue
                          placeholder={isLoadingStations ? "Loading stations..." : "Select station (optional)"}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Station</SelectItem>
                        {stations && stations.length > 0
                          ? stations.map((station) => {
                              if (!station || !station.stationId) return null
                              return (
                                <SelectItem
                                  key={`filter-station-${station.stationId}`}
                                  value={station.stationId.toString()}
                                >
                                  {station.stationName || "Unnamed"}
                                </SelectItem>
                              )
                            })
                          : null}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="prepTime">Preparation Time</Label>
                    <Input
                      id="prepTime"
                      type="number"
                      min="0"
                      value={formData.preparationTime}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          preparationTime: e.target.value,
                        }))
                      }
                      className="col-span-3"
                      placeholder="Minutes"
                    />
                  </div>

                  {/* Image Upload Section */}
                  <div className="grid grid-cols-4 items-start gap-4">
                    <Label className="text-right pt-2">Image</Label>
                    <div className="col-span-3 space-y-4">
                      {/* Image Preview */}
                      {imagePreview && (
                        <div className="relative w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden">
                          <img
                            src={imagePreview || "/placeholder.svg"}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              ;(e.target as HTMLImageElement).src = "/placeholder.svg?height=128&width=128"
                            }}
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="absolute top-1 right-1 h-6 w-6 p-0"
                            onClick={() => {
                              setImagePreview("")
                              setImageFile(null)
                              setFormData((prev) => ({ ...prev, image: "" }))
                            }}
                          >
                            ×
                          </Button>
                        </div>
                      )}

                      {/* File Upload */}
                      <div className="space-y-2">
                        <Label htmlFor="image-file" className="text-sm font-medium">
                          Upload Image File
                        </Label>
                        <div className="flex items-center space-x-2">
                          <Input
                            id="image-file"
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="flex-1"
                            disabled={isUploadingImage}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => document.getElementById("image-file")?.click()}
                            disabled={isUploadingImage}
                          >
                            {isUploadingImage ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4 mr-1" />
                            )}
                            {isUploadingImage ? "Uploading..." : "Browse"}
                          </Button>
                        </div>
                      </div>

                      {/* URL Input */}
                      <div className="space-y-2">
                        <Label htmlFor="image-url" className="text-sm font-medium">
                          Or Enter Image URL
                        </Label>
                        <div className="flex items-center space-x-2">
                          <Input
                            id="image-url"
                            type="url"
                            placeholder="https://example.com/image.jpg"
                            value={formData.image.startsWith("data:") ? "" : formData.image}
                            onChange={(e) => handleImageUrlChange(e.target.value)}
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleImageUrlChange(formData.image)}
                          >
                            <ImageIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="available" className="text-right">
                      {t("Available")}
                    </Label>
                    <Switch
                      id="available"
                      checked={formData.available}
                      onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, available: checked }))}
                    />
                  </div>
                  {formData.spiceLevelId !== "none" && (
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="spiceLevelActive" className="text-right">
                        Spice Level Active
                      </Label>
                      <Switch
                        id="spiceLevelActive"
                        checked={formData.spiceLevelActive}
                        onCheckedChange={(checked) =>
                          setFormData((prev) => ({
                            ...prev,
                            spiceLevelActive: checked,
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowAddDialog(false)
                      resetForm()
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    onClick={handleAddItem}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      t("Add Item")
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Menu Item</DialogTitle>
              <DialogDescription>Update the menu item details</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-name" className="text-right">
                  {t("Name")} *
                </Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className="col-span-3"
                  placeholder="Enter item name"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-price" className="text-right">
                  Price * (₹)
                </Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      price: e.target.value,
                    }))
                  }
                  className="col-span-3"
                  placeholder="0.00"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-category" className="text-right">
                  Category *
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => {
                    const selectedCategory = apiCategories.find((cat) => cat.name === value)
                    let autoType: "veg" | "non-veg" | "vegan" = "veg"
                    const lowerValue = value.toLowerCase()
                    if (
                      lowerValue.includes("non") ||
                      lowerValue.includes("meat") ||
                      lowerValue.includes("chicken") ||
                      lowerValue.includes("fish") ||
                      lowerValue.includes("egg")
                    ) {
                      autoType = "non-veg"
                    } else if (lowerValue.includes("vegan")) {
                      autoType = "vegan"
                    }

                    setFormData((prev) => ({
                      ...prev,
                      category: value,
                      categoryId: selectedCategory?.id || 0,
                      type: autoType, // Auto-set type based on category
                    }))
                  }}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {apiCategories
                      .filter((category) => category.name && category.name.trim() !== "")
                      .map((category) => (
                        <SelectItem key={`edit-category-${category.id}`} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-type" className="px-12">Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: any) => setFormData((prev) => ({ ...prev, type: value }))}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="veg">🟢 Vegetarian</SelectItem>
                    <SelectItem value="non-veg">🔴 Non-Vegetarian</SelectItem>
                    <SelectItem value="vegan">🌱 Vegan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-spiceLevel" className="text-right">
                  Spice Level
                </Label>
                <Select
                  value={formData.spiceLevelId}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, spiceLevelId: value }))}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select spice level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Spice Level</SelectItem>
                    {uniqueSpiceLevels
                      .filter((level) => level.isActive && level.id && level.id.trim() !== "")
                      .map((level) => (
                        <SelectItem key={`edit-form-spice-${level.id}`} value={level.id}>
                          {getSpiceLevelInfo(level.level)?.icon} {level.name} (Level {level.level})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Add Station Selector to Edit Dialog */}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-station" className="text-right">
                  Station
                </Label>
                <Select
                  value={formData.stationId ? formData.stationId.toString() : "none"}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      stationId: value === "none" ? undefined : Number(value),
                    })
                  }
                  disabled={isLoadingStations}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue
                      placeholder={isLoadingStations ? "Loading stations..." : "Select station (optional)"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Station</SelectItem>
                    {stations && stations.length > 0
                      ? stations.map((station) => {
                          if (!station || !station.stationId) return null
                          return (
                            <SelectItem key={`edit-station-${station.stationId}`} value={station.stationId.toString()}>
                              {station.stationName || "Unnamed"}
                            </SelectItem>
                          )
                        })
                      : null}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-prepTime">Preparation Time</Label>
                <Input
                  id="edit-prepTime"
                  type="number"
                  min="0"
                  value={formData.preparationTime}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      preparationTime: e.target.value,
                    }))
                  }
                  className="col-span-3"
                  placeholder="Minutes"
                />
              </div>

              {/* Image Upload Section */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label className="text-right pt-2">Image</Label>
                <div className="col-span-3 space-y-4">
                  {/* Image Preview */}
                  {imagePreview && (
                    <div className="relative w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden">
                      <img
                        src={imagePreview || "/placeholder.svg"}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          ;(e.target as HTMLImageElement).src = "/placeholder.svg?height=128&width=128"
                        }}
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => {
                          setImagePreview("")
                          setFormData((prev) => ({ ...prev, image: "" }))
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  )}

                  {/* File Upload */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-image-file" className="text-sm font-medium">
                      Upload Image File
                    </Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="edit-image-file"
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="flex-1"
                        disabled={isUploadingImage}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById("edit-image-file")?.click()}
                        disabled={isUploadingImage}
                      >
                        {isUploadingImage ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-1" />
                        )}
                        {isUploadingImage ? "Uploading..." : "Browse"}
                      </Button>
                    </div>
                  </div>

                  {/* URL Input */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-image-url" className="text-sm font-medium">
                      Or Enter Image URL
                    </Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="edit-image-url"
                        type="url"
                        placeholder="https://example.com/image.jpg"
                        value={formData.image.startsWith("data:") ? "" : formData.image}
                        onChange={(e) => handleImageUrlChange(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleImageUrlChange(formData.image)}
                      >
                        <ImageIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-available" className="text-right">
                  {t("available")}
                </Label>
                <Switch
                  id="edit-available"
                  checked={formData.available}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, available: checked }))}
                />
              </div>
              {formData.spiceLevelId !== "none" && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="spiceLevelActive" className="text-right">
                    Spice Level Active
                  </Label>
                  <Switch
                    id="spiceLevelActive"
                    checked={formData.spiceLevelActive}
                    onCheckedChange={(checked) =>
                      setFormData((prev) => ({
                        ...prev,
                        spiceLevelActive: checked,
                      }))
                    }
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false)
                  setEditingItem(null)
                  resetForm()
                }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                onClick={handleUpdateItem}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Item"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Menu Item?</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete <strong>{itemToDelete?.name}</strong>? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteConfirmOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => itemToDelete && handleDeleteItem(itemToDelete.id, itemToDelete.name)}
              >
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Search and Filters */}
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4 items-center">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search menu items..."
                  className="pl-9 bg-background border-border text-foreground w-full focus-visible:ring-primary"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3 w-full lg:w-auto">
                <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={isLoadingCategories}>
                  <SelectTrigger className="w-full sm:w-40 border-border text-foreground">
                    <SelectValue placeholder={isLoadingCategories ? "Loading categories..." : "Category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories
                      .filter((category) => category && category.trim() !== "")
                      .map((category) => (
                        <SelectItem key={`filter-category-${category}`} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>

                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="w-full sm:w-32 border-border text-foreground">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="veg">🟢 Veg</SelectItem>
                    <SelectItem value="non-veg">🔴 Non-Veg</SelectItem>
                    <SelectItem value="vegan">🌱 Vegan</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedSpiceLevel} onValueChange={setSelectedSpiceLevel}>
                  <SelectTrigger className="w-full sm:w-48 border-border text-foreground">
                    <SelectValue placeholder="Spice Level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Spice Levels</SelectItem>
                    <SelectItem value="none">No Spice Level</SelectItem>
                    {uniqueSpiceLevels
                      .filter((level) => level.isActive && level.id && level.id.trim() !== "")
                      .map((level) => (
                        <SelectItem key={`filter-spice-${level.id}`} value={level.id}>
                          {getSpiceLevelInfo(level.level)?.icon} {level.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {/* Add Station Filter */}
                <Select value={selectedStation} onValueChange={setSelectedStation} disabled={isLoadingStations}>
                  <SelectTrigger className="w-full sm:w-40 border-border text-foreground">
                    <SelectValue placeholder={isLoadingStations ? "Loading stations..." : "Station"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Stations</SelectItem>
                    <SelectItem value="none">No Station</SelectItem>
                    {stations && stations.length > 0
                      ? stations.map((station) => {
                          if (!station || !station.stationId) return null
                          return (
                            <SelectItem
                              key={`filter-station-${station.stationId}`}
                              value={station.stationId.toString()}
                            >
                              {station.stationName || "Unnamed"}
                            </SelectItem>
                          )
                        })
                      : null}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Loading indicator */}
        {isLoadingMenuItems && (
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400 animate-pulse" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Loading menu items...</h3>
          </div>
        )}

        {/* Menu Items Grid */}
        {isLoadingMenuItems ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {[...Array(6)].map((_, index) => (
              <Card key={`skeleton-${index}`} className="animate-pulse border-border bg-card shadow-sm">
                <CardContent className="p-3">
                  <div className="relative">
                    <div className="w-full h-24 bg-muted rounded-lg mb-2"></div>
                    <div className="absolute top-1 left-1 w-3 h-3 border-2 border-gray-300 rounded-sm bg-gray-100"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                    <div className="h-3 bg-muted rounded w-full"></div>
                    <div className="flex justify-between">
                      <div className="h-4 bg-muted rounded w-1/4"></div>
                      <div className="h-5 bg-muted rounded w-1/3"></div>
                    </div>
                  </div>
                  <div className="flex space-x-1 mt-3">
                    <div className="flex-1 h-7 bg-muted rounded"></div>
                    <div className="flex-1 h-7 bg-muted rounded"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 md:gap-4">
            {filteredItems.map((item) => (
              <Card key={item.id} className="border-border bg-card shadow-sm">
                <CardContent className="p-3">
                  <div className="relative">
                    {item.image ? (
                      <img
                        src={item.image || "/placeholder.svg"}
                        alt={item.name}
                        className="w-full h-24 object-cover rounded-lg mb-2"
                        onError={(e) => {
                          ;(e.target as HTMLImageElement).src = "/placeholder.svg?height=96&width=128"
                        }}
                      />
                    ) : (
                      <div className="w-full h-24 bg-muted rounded-lg mb-2 flex items-center justify-center">
                        <ImageIcon className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    {/* Render spice level indicator only if it's active */}
                    {item.spiceLevel?.isActive && renderSpiceLevelIndicator(item)}
                    <Badge variant="outline" className={`absolute top-1 left-1 ${getTypeColor(item.type)}`}>
                      {getTypeIcon(item.type)} {item.type}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">{item.name}</h3>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-primary font-bold text-sm">₹{item.price}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {item.preparationTime && (
                          <div className="flex items-center space-x-1 text-muted-foreground text-xs hidden sm:flex">
                            <Clock className="h-3 w-3" />
                            <span>{item.preparationTime} min</span>
                          </div>
                        )}
                        <button
                          onClick={() => handleToggleStatus(item)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            item.available
                              ? "bg-blue-500 hover:bg-blue-600"
                              : "bg-gray-300 hover:bg-gray-400 dark:bg-gray-600"
                          }`}
                          title={item.available ? "Available" : "Unavailable"}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              item.available ? "translate-x-5" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation()
                        openEditDialog(item)
                      }}
                      className="border-primary text-primary hover:bg-primary/10"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        openDeleteConfirm(item)
                      }}
                      variant="destructive"
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {filteredItems.length === 0 && !isLoadingMenuItems && (
          <div className="text-center py-12">
            <EyeOff className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-2 text-sm font-medium text-foreground">No menu items found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your search or filter to see more results.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default MenuManagement
