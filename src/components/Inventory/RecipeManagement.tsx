// src/components/Inventory/RecipeManagement.tsx
"use client"

import type React from "react"
import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "../../contexts/AuthContext"
import { Plus, Search, Loader2, Eye, Home, ShoppingCart, Scale, Save, Trash2, X, Check, Package } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import RecipeService, {
  type MenuItem,
  type RecipeIngredient,
  type AvailableIngredient,
} from "../../services/recipeService"
import { useTranslation } from "react-i18next"
import { useTheme } from "../../components/theme-provider"

const RecipeManagement: React.FC = () => {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { hasPermission } = useAuth()
  const { theme } = useTheme()

  const isDark = theme === "dark"

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [isLoadingMenuItems, setIsLoadingMenuItems] = useState(false)
  const [isLoadingIngredients, setIsLoadingIngredients] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialog states
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isIngredientsDialogOpen, setIsIngredientsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Data states
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [inventoryItems, setInventoryItems] = useState<any[]>([])
  const [availableIngredients, setAvailableIngredients] = useState<AvailableIngredient[]>([])
  const [isLoadingAvailableIngredients, setIsLoadingAvailableIngredients] = useState(false)

  // Current selected item
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null)
  const [selectedMenuItemIngredients, setSelectedMenuItemIngredients] = useState<RecipeIngredient[]>([])
  const [viewIngredients, setViewIngredients] = useState<RecipeIngredient[]>([])

  // Per-ingredient search state
  const [ingredientSearchTerms, setIngredientSearchTerms] = useState<{
    [key: number]: string
  }>({})
  const [showSuggestions, setShowSuggestions] = useState<{
    [key: number]: boolean
  }>({})

  // Refs for handling outside clicks
  const suggestionRefs = useRef<{ [key: number]: HTMLDivElement | null }>({})

  // Fetch functions
  const fetchMenuItems = useCallback(async () => {
    try {
      setIsLoadingMenuItems(true)
      console.log("🍽️ Fetching menu items...")
      const menuList = await RecipeService.getAllMenuItems()
      console.log("✅ Menu items fetched:", menuList?.length || 0)
      setMenuItems(menuList || [])
    } catch (error) {
      console.error("Error fetching menu items:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch menu items from API.",
        variant: "destructive",
      })
      setMenuItems([])
    } finally {
      setIsLoadingMenuItems(false)
    }
  }, [toast])

  const fetchInventoryItems = useCallback(async () => {
    try {
      console.log("📊 Fetching inventory items...")
      const inventoryList = await RecipeService.getInventoryItems()
      console.log("✅ Inventory items fetched:", inventoryList?.length || 0)
      setInventoryItems(inventoryList || [])
    } catch (error) {
      console.error("Error fetching inventory items:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch inventory items.",
        variant: "destructive",
      })
      setInventoryItems([])
    }
  }, [toast])

  // Fetch available ingredients
  const fetchAvailableIngredients = useCallback(
    async (search?: string) => {
      try {
        setIsLoadingAvailableIngredients(true)
        console.log("🔍 Fetching available ingredients...")

        const ingredients = await RecipeService.getAvailableIngredients(search ? { search } : undefined)

        console.log("✅ Available ingredients fetched:", ingredients?.length || 0)
        setAvailableIngredients(ingredients || [])
      } catch (error: any) {
        console.error("Error fetching available ingredients:", error)
        toast({
          title: "Warning",
          description: "Failed to fetch available ingredients.",
          variant: "destructive",
        })
        setAvailableIngredients([])
      } finally {
        setIsLoadingAvailableIngredients(false)
      }
    },
    [toast],
  )

  // Fetch recipe ingredients for a specific menu item
  const fetchRecipeIngredients = useCallback(async (menuItemId: string) => {
    try {
      setIsLoadingIngredients(true)
      console.log(`🔍 Fetching recipe ingredients for menu item: ${menuItemId}`)
      const ingredients = await RecipeService.getRecipeIngredientsByMenuItem(menuItemId)
      console.log(`✅ Recipe ingredients fetched:`, ingredients?.length || 0)

      // If no ingredients exist, show one empty row
      if (!ingredients || ingredients.length === 0) {
        return [
          {
            recipeIngredientId: 0,
            companyId: 1,
            menuItemId: Number.parseInt(menuItemId),
            ingredientId: 0,
            quantity: 0,
            unit: "g",
            isOptional: false,
            preparationNote: "",
            ingredientName: "",
          },
        ]
      }
      return ingredients
    } catch (error) {
      console.error("Error fetching recipe ingredients:", error)
      toast({
        title: "Error",
        description: "Failed to fetch recipe ingredients.",
        variant: "destructive",
      })
      return [
        {
          recipeIngredientId: 0,
          companyId: 1,
          menuItemId: Number.parseInt(menuItemId),
          ingredientId: 0,
          quantity: 0,
          unit: "g",
          isOptional: false,
          preparationNote: "",
          ingredientName: "",
        },
      ]
    } finally {
      setIsLoadingIngredients(false)
    }
  }, [])

  // Initial data fetch
  useEffect(() => {
    const loadAllData = async () => {
      try {
        setIsLoading(true)
        setError(null)
        // Load all data in parallel
        await Promise.all([fetchMenuItems(), fetchInventoryItems(), fetchAvailableIngredients()])
      } catch (err) {
        console.error("Failed to load data:", err)
        setError("Failed to load data. Please try again.")
        toast({
          title: "Error",
          description: "Failed to load data",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadAllData()
  }, [fetchMenuItems, fetchInventoryItems, fetchAvailableIngredients, toast])

  // Handle click outside suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      Object.keys(suggestionRefs.current).forEach((key) => {
        const index = Number.parseInt(key)
        const ref = suggestionRefs.current[index]
        if (ref && !ref.contains(event.target as Node)) {
          setShowSuggestions((prev) => ({
            ...prev,
            [index]: false,
          }))
        }
      })
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  // Memoized categories for filter dropdown
  const categoryOptions = useMemo(() => {
    const validCategories = menuItems
      .map((item) => item.category)
      .filter((category): category is string => category !== undefined && category !== null && category.trim() !== "")

    const uniqueCategories = Array.from(new Set(validCategories))
    return ["All", ...uniqueCategories]
  }, [menuItems])

  // Get filtered ingredients for specific row
  const getFilteredIngredientsForRow = useCallback(
    (index: number) => {
      const searchTerm = ingredientSearchTerms[index] || ""

      if (!searchTerm.trim()) {
        return availableIngredients
      }

      const term = searchTerm.toLowerCase()
      return availableIngredients.filter(
        (ingredient) =>
          ingredient.name.toLowerCase().includes(term) ||
          ingredient.unit.toLowerCase().includes(term) ||
          (ingredient.ingredientId?.toString() || "").includes(term),
      )
    },
    [availableIngredients, ingredientSearchTerms],
  )

  // Open ingredients dialog for a menu item
  const openIngredientsDialog = async (menuItem: MenuItem) => {
    setSelectedMenuItem(menuItem)
    const ingredients = await fetchRecipeIngredients(menuItem.id)
    setSelectedMenuItemIngredients(ingredients)

    // Initialize search terms for each ingredient row
    const initialSearchTerms: { [key: number]: string } = {}
    const initialSuggestions: { [key: number]: boolean } = {}
    ingredients.forEach((_, index) => {
      initialSearchTerms[index] = ""
      initialSuggestions[index] = false
    })
    setIngredientSearchTerms(initialSearchTerms)
    setShowSuggestions(initialSuggestions)

    setIsIngredientsDialogOpen(true)
  }

  // Open view dialog for a menu item (shows entered ingredients)

  // Update the openViewDialog function
  const openViewDialog = async (menuItem: MenuItem) => {
    setSelectedMenuItem(menuItem)

    try {
      // Fetch ingredients from the recipe API
      const recipeIngredients = await RecipeService.getIngredientsByRecipeMenuItem(menuItem.id)
      console.log("✅ Raw recipe ingredients from API:", recipeIngredients)

      if (recipeIngredients && recipeIngredients.length > 0) {
        // Convert to RecipeIngredient format for display
        const convertedIngredients: RecipeIngredient[] = recipeIngredients.map((ing, index) => ({
          recipeIngredientId: index + 1,
          companyId: 1,
          menuItemId: Number.parseInt(menuItem.id),
          ingredientId: ing.ingredientId,
          quantity: ing.quantity,
          unit: ing.unit,
          isOptional: false,
          preparationNote: "",
          ingredientName: ing.name, // IMPORTANT: Map 'name' to 'ingredientName'
        }))

        console.log("✅ Converted ingredients:", convertedIngredients)
        setViewIngredients(convertedIngredients)
      } else {
        console.log("⚠️ No ingredients found from recipe API")
        setViewIngredients([])
      }
    } catch (error) {
      console.error("❌ Error fetching from recipe API:", error)
      setViewIngredients([])
    }

    setIsViewDialogOpen(true)
  }
  // Add new empty ingredient row
  const addIngredientRow = () => {
    const newIndex = selectedMenuItemIngredients.length
    setSelectedMenuItemIngredients([
      ...selectedMenuItemIngredients,
      {
        recipeIngredientId: 0,
        companyId: 1,
        menuItemId: selectedMenuItem ? Number.parseInt(selectedMenuItem.id) : 0,
        ingredientId: 0,
        quantity: 0,
        unit: "g",
        isOptional: false,
        preparationNote: "",
        ingredientName: "",
      },
    ])

    // Initialize search term for new row
    setIngredientSearchTerms((prev) => ({
      ...prev,
      [newIndex]: "",
    }))
    setShowSuggestions((prev) => ({
      ...prev,
      [newIndex]: false,
    }))
  }

  // Update ingredient field
  const updateIngredient = useCallback(
    (index: number, field: keyof RecipeIngredient, value: any) => {
      setSelectedMenuItemIngredients((prev) => {
        const updatedIngredients = [...prev]
        const currentIngredient = updatedIngredients[index]

        updatedIngredients[index] = {
          ...currentIngredient,
          [field]: value,
        }

        // Special handling for ingredientId changes
        if (field === "ingredientId" && value && value !== 0) {
          const selectedIngredient = availableIngredients.find((ing) => ing.ingredientId === value)
          if (selectedIngredient) {
            updatedIngredients[index].ingredientName = selectedIngredient.name
            // Also set the unit from the selected ingredient as default
            if (!updatedIngredients[index].unit || updatedIngredients[index].unit === "g") {
              updatedIngredients[index].unit = selectedIngredient.unit || "g"
            }
          }
        }

        // If manually setting ingredientName, also try to find the ingredient
        if (field === "ingredientName" && value) {
          const selectedIngredient = availableIngredients.find((ing) => ing.name.toLowerCase() === value.toLowerCase())
          if (selectedIngredient) {
            updatedIngredients[index].ingredientId = selectedIngredient.ingredientId
            updatedIngredients[index].unit = selectedIngredient.unit || "g"
          }
        }

        return updatedIngredients
      })
    },
    [availableIngredients],
  )

  // Handle ingredient selection from search
  const handleIngredientSelect = useCallback((index: number, ingredient: AvailableIngredient) => {
    setSelectedMenuItemIngredients((prev) => {
      const updatedIngredients = [...prev]
      updatedIngredients[index] = {
        ...updatedIngredients[index],
        ingredientId: ingredient.ingredientId,
        ingredientName: ingredient.name,
        unit: ingredient.unit || "g",
      }
      return updatedIngredients
    })

    // Clear search and hide suggestions
    setIngredientSearchTerms((prev) => ({
      ...prev,
      [index]: "",
    }))
    setShowSuggestions((prev) => ({
      ...prev,
      [index]: false,
    }))
  }, [])

  // Clear ingredient selection
  const clearIngredientSelection = useCallback((index: number) => {
    setSelectedMenuItemIngredients((prev) => {
      const updatedIngredients = [...prev]
      updatedIngredients[index] = {
        ...updatedIngredients[index],
        ingredientId: 0,
        ingredientName: "",
        quantity: 0,
        unit: "g",
      }
      return updatedIngredients
    })

    // Clear search term
    setIngredientSearchTerms((prev) => ({
      ...prev,
      [index]: "",
    }))
    setShowSuggestions((prev) => ({
      ...prev,
      [index]: false,
    }))
  }, [])

  // Remove ingredient row
  const removeIngredientRow = useCallback(
    (index: number) => {
      if (selectedMenuItemIngredients.length > 1) {
        setSelectedMenuItemIngredients((prev) => {
          const updatedIngredients = [...prev]
          updatedIngredients.splice(index, 1)
          return updatedIngredients
        })

        // Remove the search term for this row
        setIngredientSearchTerms((prev) => {
          const updatedSearchTerms = { ...prev }
          delete updatedSearchTerms[index]

          // Reindex remaining search terms
          const reindexedSearchTerms: { [key: number]: string } = {}
          Object.entries(updatedSearchTerms).forEach(([key, value], newIndex) => {
            reindexedSearchTerms[newIndex] = value
          })

          return reindexedSearchTerms
        })

        setShowSuggestions((prev) => {
          const updatedSuggestions = { ...prev }
          delete updatedSuggestions[index]

          // Reindex remaining suggestions
          const reindexedSuggestions: { [key: number]: boolean } = {}
          Object.entries(updatedSuggestions).forEach(([key, value], newIndex) => {
            reindexedSuggestions[newIndex] = value
          })

          return reindexedSuggestions
        })
      }
    },
    [selectedMenuItemIngredients.length],
  )

  // Save all ingredients
  const handleSaveIngredients = async () => {
    if (!selectedMenuItem) return

    setIsSubmitting(true)
    try {
      // Filter out empty rows
      const validIngredients = selectedMenuItemIngredients.filter(
        (ing) => ing.ingredientName.trim() && ing.quantity > 0,
      )

      if (validIngredients.length === 0) {
        toast({
          title: "Error",
          description: "Please add at least one ingredient with name and quantity",
          variant: "destructive",
        })
        setIsSubmitting(false)
        return
      }

      // Prepare ingredients for saving
      const ingredientsToSave: Omit<RecipeIngredient, "recipeIngredientId">[] = validIngredients.map((ing) => ({
        recipeIngredientId: 0,
        companyId: ing.companyId || 1,
        menuItemId: Number.parseInt(selectedMenuItem.id),
        ingredientId: ing.ingredientId || 0,
        quantity: ing.quantity || 0,
        unit: ing.unit || "g",
        isOptional: ing.isOptional || false,
        preparationNote: ing.preparationNote || "",
        ingredientName: ing.ingredientName || "",
      }))

      // First, delete existing ingredients for this menu item
      const existingIngredients = await RecipeService.getRecipeIngredientsByMenuItem(selectedMenuItem.id)
      for (const existingIng of existingIngredients) {
        try {
          await RecipeService.deleteRecipeIngredient(existingIng.recipeIngredientId)
        } catch (error) {
          console.error("Error deleting existing ingredient:", error)
        }
      }

      // Then, create new ingredients
      if (ingredientsToSave.length > 0) {
        await RecipeService.createRecipeIngredientsBulk(ingredientsToSave)
      }

      toast({
        title: "Success",
        description: `Saved ${validIngredients.length} ingredients for ${selectedMenuItem.name}`,
        variant: "default",
      })

      setIsIngredientsDialogOpen(false)

      // Refresh data
      fetchAvailableIngredients()
      fetchInventoryItems()
    } catch (error: any) {
      console.error("Error saving ingredients:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save ingredients",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Filter menu items based on search and category
  const filteredMenuItems = useMemo(() => {
    const filtered = menuItems.filter((item) => {
      const matchesSearch = item.name?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory
      return matchesSearch && matchesCategory
    })

    return filtered
  }, [menuItems, searchTerm, selectedCategory])

  // Handle ingredient search term change
  const handleIngredientSearchChange = useCallback((index: number, value: string) => {
    setIngredientSearchTerms((prev) => ({
      ...prev,
      [index]: value,
    }))

    // Show suggestions if there's text, hide if empty
    setShowSuggestions((prev) => ({
      ...prev,
      [index]: value.trim().length > 0,
    }))
  }, [])

  // Clear ingredient search for a row
  const clearIngredientSearch = useCallback(
    (index: number) => {
      handleIngredientSearchChange(index, "")
    },
    [handleIngredientSearchChange],
  )

  // Handle suggestion item click
  const handleSuggestionClick = useCallback(
    (index: number, ingredient: AvailableIngredient) => {
      handleIngredientSelect(index, ingredient)
    },
    [handleIngredientSelect],
  )

  // Fix for loading state
  if (isLoading) {
    return (
      <div
        className={`min-h-screen ${isDark ? "bg-slate-950" : "bg-gradient-to-br from-white-50 to-white"} flex items-center justify-center`}
      >
        <div className="text-center">
          <Loader2 className={`mx-auto h-12 w-12 ${isDark ? "text-slate-500" : "text-gray-400"} animate-spin`} />
          <h3 className={`mt-2 text-sm font-medium ${isDark ? "text-slate-200" : "text-gray-900"}`}>
            Loading recipe management...
          </h3>
        </div>
      </div>
    )
  }

  if (!hasPermission("inventory.manage")) {
    return (
      <div
        className={`min-h-screen ${isDark ? "bg-slate-950" : "bg-gradient-to-br from-blue-50 to-white"} flex items-center justify-center`}
      >
        <Card className={isDark ? "bg-slate-900 border-slate-800" : ""}>
          <CardContent className="p-6 text-center">
            <h2 className={`text-xl font-semibold mb-2 ${isDark ? "text-slate-100" : ""}`}>Access Denied</h2>
            <p className={isDark ? "text-slate-400" : "text-gray-600"}>
              You don't have permission to manage inventory.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div
        className={`min-h-screen ${isDark ? "bg-slate-950" : "bg-gradient-to-br from-blue-50 to-white"} flex items-center justify-center`}
      >
        <Card className={isDark ? "bg-slate-900 border-slate-800" : ""}>
          <CardContent className="p-6 text-center">
            <h2 className={`text-xl font-semibold mb-2 ${isDark ? "text-slate-100" : ""}`}>Error</h2>
            <p className={isDark ? "text-slate-400" : "text-gray-600"}>{error}</p>
            <Button
              onClick={() => {
                setIsLoading(true)
                setError(null)
                fetchMenuItems().finally(() => setIsLoading(false))
              }}
              className={`mt-4 ${isDark ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-500 hover:bg-blue-600"}`}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${isDark ? "bg-slate-950" : "bg-gradient-to-br from-white-50 to-white"}`}>
      {/* Breadcrumb */}
      <div className={`p-4 ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-200"} border-b`}>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="flex items-center">
                <Home className="h-4 w-4 mr-1" />
                {t("home")}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/inventory/dashboard" className="flex items-center">
                Inventory
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Recipe & Inventory Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

<div className="w-full overflow-x-hidden flex flex-col">

        <div className="p-6 space-y-6 flex-1">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className={`text-3xl font-bold tracking-tight ${isDark ? "text-slate-100" : ""}`}>
                Recipe & Inventory Management
              </h1>
              <p className={isDark ? "text-slate-400" : "text-gray-600"}>
                Manage ingredients for menu items and track inventory usage
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={() => {
                  fetchMenuItems()
                  fetchAvailableIngredients()
                  fetchInventoryItems()
                }}
                className={isDark ? "border-slate-700 text-slate-200 hover:bg-slate-800" : "border-blue-200"}
              >
                Refresh Data
              </Button>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className={isDark ? "border-slate-800 bg-slate-900" : "border-blue-200"}>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Scale className="h-8 w-8 text-blue-500 mr-3" />
                  <div>
                    <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>Menu Items</p>
                    <p className={`text-2xl font-bold ${isDark ? "text-slate-100" : ""}`}>{menuItems.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className={isDark ? "border-slate-800 bg-slate-900" : "border-green-200"}>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <ShoppingCart className="h-8 w-8 text-green-500 mr-3" />
                  <div>
                    <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>Inventory Items</p>
                    <p className={`text-2xl font-bold ${isDark ? "text-slate-100" : ""}`}>{inventoryItems.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className={isDark ? "border-slate-800 bg-slate-900" : "border-purple-200"}>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Scale className="h-8 w-8 text-purple-500 mr-3" />
                  <div>
                    <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>Available Ingredients</p>
                    <p className={`text-2xl font-bold ${isDark ? "text-slate-100" : ""}`}>
                      {availableIngredients.length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className={isDark ? "border-slate-800 bg-slate-900" : "border-amber-200"}>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <ShoppingCart className="h-8 w-8 text-amber-500 mr-3" />
                  <div>
                    <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>Items with Recipes</p>
                    <p className={`text-2xl font-bold ${isDark ? "text-slate-100" : ""}`}>
                      {menuItems.filter((item) => item.id).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card className={`border-2 ${isDark ? "border-slate-800 bg-slate-900" : "border-blue-200 bg-white"}`}>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4 items-center">
                <div className="relative flex-1">
                  <Search
                    className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${isDark ? "text-slate-500" : "text-gray-400"} h-4 w-4`}
                  />
                  <Input
                    placeholder="Search menu items by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={
                      isDark
                        ? "pl-10 border-slate-700 bg-slate-800 text-slate-100 focus:border-blue-500"
                        : "pl-10 border-blue-200 focus:border-blue-500"
                    }
                  />
                </div>
                <div className="flex gap-4">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger
                      className={isDark ? "w-48 border-slate-700 bg-slate-800 text-slate-100" : "w-48 border-blue-200"}
                    >
                      <SelectValue placeholder=" Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    onClick={() => {
                      fetchMenuItems()
                      fetchAvailableIngredients()
                    }}
                    className={isDark ? "border-slate-700 text-slate-200 hover:bg-slate-800" : "border-blue-200"}
                    disabled={isLoadingMenuItems}
                  >
                    {isLoadingMenuItems ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Menu Items Grid */}
          {isLoadingMenuItems ? (
            <div className="text-center py-12">
              <Loader2 className={`mx-auto h-12 w-12 ${isDark ? "text-slate-500" : "text-gray-400"} animate-spin`} />
              <h3 className={`mt-2 text-sm font-medium ${isDark ? "text-slate-200" : "text-gray-900"}`}>
                Loading menu items...
              </h3>
            </div>
          ) : filteredMenuItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredMenuItems.map((item) => (
                <Card
                  key={`menu-${item.id}`}
                  className={`border-2 ${isDark ? "border-slate-800 bg-slate-900 hover:bg-slate-800" : "border-blue-200 bg-white"} hover:shadow-md transition-shadow`}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className={`font-bold text-xs truncate ${isDark ? "text-slate-100" : ""}`}>{item.name}</h3>
                        <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"} mt-1`}>{item.category}</p>
                      </div>
                    </div>

                  <div className="flex gap-2 mt-4">
  <Button
    size="sm"
    variant="outline"
    className="flex-[2] bg-transparent"
    onClick={() => openIngredientsDialog(item)}
  >
    <ShoppingCart className="h-4 w-4 mr-1" />
    Ingredients
  </Button>

  <Button
    size="sm"
    variant="default"
    className={`flex-[1] ${
      isDark
        ? "bg-blue-600 hover:bg-blue-700"
        : "bg-blue-500 hover:bg-blue-600"
    }`}
    onClick={() => openViewDialog(item)}
  >
    <Eye className="h-4 w-4 mr-1" />
    View
  </Button>
</div>

                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <ShoppingCart className={`mx-auto h-12 w-12 ${isDark ? "text-slate-600" : "text-gray-400"}`} />
              <h3 className={`mt-2 text-sm font-medium ${isDark ? "text-slate-200" : "text-gray-900"}`}>
                No menu items found
              </h3>
              <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                {searchTerm || selectedCategory !== "all"
                  ? "Try adjusting your search or filter"
                  : "No menu items available. Check if the API is returning data."}
              </p>
              <Button
                onClick={fetchMenuItems}
                className={`mt-4 ${isDark ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-500 hover:bg-blue-600"}`}
              >
                Refresh Menu Items
              </Button>
            </div>
          )}

          {/* Ingredients Management Dialog - CRUD Operations */}
          <Dialog open={isIngredientsDialogOpen} onOpenChange={setIsIngredientsDialogOpen}>
            <DialogContent
              className={`sm:max-w-[800px] max-h-[90vh] overflow-y-auto ${isDark ? "bg-slate-900 border-slate-800" : ""}`}
            >
              <DialogHeader>
                <DialogTitle className={isDark ? "text-slate-100" : ""}>
                  {selectedMenuItem?.name} - Ingredients Management
                </DialogTitle>
                <DialogDescription className={isDark ? "text-slate-400" : ""}>
                  Add, edit, or delete ingredients for this menu item
                </DialogDescription>
              </DialogHeader>

              {selectedMenuItem && (
                <div className="space-y-6">
                  {/* Menu Item Summary */}
                  <Card className={isDark ? "bg-slate-800 border-slate-700" : ""}>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className={`font-bold text-lg ${isDark ? "text-slate-100" : ""}`}>
                            {selectedMenuItem.name}
                          </h4>
                          <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>
                            {selectedMenuItem.category}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${isDark ? "text-slate-100" : ""}`}>₹{selectedMenuItem.price}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Ingredients Table with CRUD */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className={`text-lg font-semibold ${isDark ? "text-slate-100" : ""}`}>Ingredients</h3>
                      <div className="flex items-center space-x-2">
                        <span className={`text-sm ${isDark ? "text-slate-400" : "text-gray-600"}`}>
                          {/* {selectedMenuItemIngredients.filter((i) => i.ingredientName.trim() !== "").length} items */}
                        </span>
                        <Button size="sm" variant="outline" onClick={addIngredientRow} className="h-8 bg-transparent">
                          <Plus className="h-3 w-3 mr-1" />
                          Add Ingredient
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // Clear all search terms when refreshing
                            const clearedSearchTerms: { [key: number]: string } = {}
                            Object.keys(ingredientSearchTerms).forEach((key) => {
                              clearedSearchTerms[Number.parseInt(key)] = ""
                            })
                            setIngredientSearchTerms(clearedSearchTerms)
                            setShowSuggestions({})

                            // Fetch fresh ingredients
                            fetchAvailableIngredients()
                          }}
                          className="h-8"
                          disabled={isLoadingAvailableIngredients}
                        >
                          {isLoadingAvailableIngredients ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            "Refresh Ingredients"
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {selectedMenuItemIngredients.map((ingredient, index) => {
                        const filteredIngredients = getFilteredIngredientsForRow(index)
                        const isSelected = ingredient.ingredientId > 0 && ingredient.ingredientName.trim() !== ""

                        return (
                          <div
                            key={index}
                            className={`grid grid-cols-12 gap-2 items-end p-3 border rounded-lg ${isDark ? "border-slate-700 bg-slate-800" : "border-gray-200"}`}
                          >
                            <div className="col-span-5 relative">
                              <Label className={`text-xs mb-2 block ${isDark ? "text-slate-300" : ""}`}>
                                Ingredient Name *
                              </Label>

                              {/* Search input for this ingredient row */}
                              <div className="relative">
                                <Search
                                  className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${isDark ? "text-slate-500" : "text-gray-400"} h-4 w-4`}
                                />
                                {isSelected ? (
                                  <div
                                    className={`pl-10 pr-8 py-2 ${isDark ? "bg-slate-700 border-slate-600" : "bg-gray-50"} rounded-md border`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <span className={`font-medium ${isDark ? "text-slate-100" : ""}`}>
                                          {ingredient.ingredientName}
                                        </span>
                                        <div className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                                          ID: {ingredient.ingredientId} | Unit: {ingredient.unit}
                                        </div>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => clearIngredientSelection(index)}
                                        className={`h-6 w-6 p-0 ${isDark ? "hover:bg-red-950" : "hover:bg-red-50"}`}
                                      >
                                        <X className="h-3 w-3 text-red-500" />
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <Input
                                      type="text"
                                      placeholder="Type to search ingredients (e.g., oil, flour, sugar)..."
                                      value={ingredientSearchTerms[index] || ""}
                                      onChange={(e) => handleIngredientSearchChange(index, e.target.value)}
                                      onFocus={() =>
                                        setShowSuggestions((prev) => ({
                                          ...prev,
                                          [index]: true,
                                        }))
                                      }
                                      className={`pl-10 pr-8 text-sm border-2 ${isDark ? "border-red-600 bg-slate-700 text-slate-100" : "border-red-600"}`}
                                    />
                                    {ingredientSearchTerms[index] && (
                                      <button
                                        onClick={() => clearIngredientSearch(index)}
                                        className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${isDark ? "text-slate-500 hover:text-slate-300" : "text-gray-400 hover:text-gray-600"}`}
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>

                              {/* Suggestions Dropdown */}
                              {showSuggestions[index] && filteredIngredients.length > 0 && (
                                <div
                                  ref={(el) => {
                                    if (el) suggestionRefs.current[index] = el;
                                  }}
                                  className={`absolute z-10 w-full mt-1 border rounded-md shadow-lg max-h-60 overflow-y-auto ${isDark ? "bg-slate-800 border-slate-700" : "bg-white"}`}
                                >
                                  {filteredIngredients.map((suggestion) => (
                                    <div
                                      key={suggestion.ingredientId}
                                      onClick={() => handleSuggestionClick(index, suggestion)}
                                      className={`px-3 py-2 cursor-pointer border-b last:border-b-0 ${isDark ? "hover:bg-slate-700 border-slate-700" : "hover:bg-gray-100 border-gray-200"}`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <div>
                                          <div className={`font-medium ${isDark ? "text-slate-100" : ""}`}>
                                            {suggestion.name}
                                          </div>
                                          <div className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                                            Stock: {suggestion.currentStock} {suggestion.unit} | ID:{" "}
                                            {suggestion.ingredientId}
                                          </div>
                                        </div>
                                        <Check className="h-4 w-4 text-green-500" />
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* No results message */}
                              {showSuggestions[index] &&
                                ingredientSearchTerms[index] &&
                                filteredIngredients.length === 0 && (
                                  <div
                                    className={`absolute z-10 w-full mt-1 border rounded-md shadow-lg ${isDark ? "bg-slate-800 border-slate-700" : "bg-white"}`}
                                  >
                                    <div className="px-3 py-3 text-center text-sm text-gray-500">
                                      No ingredients found matching "{ingredientSearchTerms[index]}"
                                    </div>
                                  </div>
                                )}
                            </div>

                            <div className="col-span-3">
                              <Label className={`text-xs mb-2 block ${isDark ? "text-slate-300" : ""}`}>Quantity *</Label>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={ingredient.quantity === 0 ? "" : ingredient.quantity}
                                onChange={(e) => {
                                  const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
                                  updateIngredient(index, "quantity", isNaN(value) ? 0 : value);
                                }}
                                placeholder="Enter quantity"
                                className={`mt-1 border-2 ${isDark ? "border-red-600 bg-slate-700 text-slate-100" : "border-red-600"}`}
                                disabled={!isSelected}
                              />
                            </div>

                            <div className="col-span-3">
                              <Label className={`text-xs mb-2 block ${isDark ? "text-slate-300" : ""}`}>Unit *</Label>
                              <Select
                                value={ingredient.unit || "g"}
                                onValueChange={(value) => updateIngredient(index, "unit", value)}
                                disabled={!isSelected}
                              >
                                <SelectTrigger
                                  className={`mt-1 ${isDark ? "bg-slate-800 border-slate-700 text-slate-100" : ""}`}
                                >
                                  <SelectValue placeholder="Select unit" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="g">Grams (g)</SelectItem>
                                  <SelectItem value="kg">Kilograms (kg)</SelectItem>
                                  <SelectItem value="mg">Milligrams (mg)</SelectItem>
                                  <SelectItem value="l">Liters (l)</SelectItem>
                                  <SelectItem value="ml">Milliliters (ml)</SelectItem>
                                  <SelectItem value="unit">Pieces (unit)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="col-span-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className={`h-10 w-10 p-0 text-red-600 ${isDark ? "hover:bg-red-950" : "hover:bg-red-50"}`}
                                onClick={() => removeIngredientRow(index)}
                                disabled={selectedMenuItemIngredients.length <= 1}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

             <DialogFooter className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
  
  {/* LEFT: Cancel */}
  <Button
    variant="outline"
    onClick={() => setIsIngredientsDialogOpen(false)}
    className="w-full sm:w-auto"
  >
    Cancel
  </Button>

  {/* RIGHT: Actions */}
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
    <Button
      variant="outline"
      onClick={() => fetchAvailableIngredients()}
      disabled={isLoadingAvailableIngredients}
      className="w-full sm:w-auto"
    >
      {isLoadingAvailableIngredients && (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      )}
      Refresh Ingredients
    </Button>

    <Button
      className={`w-full sm:w-auto bg-green-500 hover:bg-green-600 ${
        isDark ? "!bg-green-700 hover:!bg-green-800" : ""
      }`}
      onClick={handleSaveIngredients}
      disabled={isSubmitting}
    >
      {isSubmitting ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Ingredients
        </>
      )}
    </Button>
  </div>

</DialogFooter>

            </DialogContent>
          </Dialog>
          {/* View Menu Item Dialog - Shows recipe ingredients */}
          <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
            <DialogContent
              className={`sm:max-w-[600px] max-h-[90vh] overflow-y-auto ${isDark ? "bg-slate-900 border-slate-800" : ""}`}
            >
              <DialogHeader>
                <DialogTitle className={`text-xl flex items-center gap-2 ${isDark ? "text-slate-100" : ""}`}>
                  <Package className="h-5 w-5" />
                  Recipe Ingredients
                </DialogTitle>
                <DialogDescription className={isDark ? "text-slate-400" : ""}>
                  All ingredients for <span className="font-semibold">{selectedMenuItem?.name}</span>
                </DialogDescription>
              </DialogHeader>

              {selectedMenuItem && (
                <div className="space-y-6">
                  {/* Menu Item Summary */}
                  <Card
                    className={
                      isDark
                        ? "bg-slate-800 border-slate-700"
                        : "border-2 border-blue-100 bg-gradient-to-r from-blue-50 to-white"
                    }
                  >
                    {/* apply dark theme to view dialog summary card */}
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className={`font-bold text-xl ${isDark ? "text-slate-100" : "text-gray-800"}`}>
                            {selectedMenuItem.name}
                          </h4>
                          <div className="flex items-center gap-3 mt-2">
                            <Badge variant="secondary" className="text-xs">
                              {selectedMenuItem.category}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={`text-xs ${isDark ? "bg-slate-700 border-slate-600" : "bg-white"}`}
                            >
                              ₹{selectedMenuItem.price}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-2xl font-bold ${isDark ? "text-slate-100" : "text-blue-600"}`}>
                            {viewIngredients.filter((i) => i.quantity > 0).length}
                          </div>
                          <div className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>Ingredients</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Ingredients List */}
                  <div>
                    {viewIngredients.length > 0 ? (
                      <div className="space-y-3">
                        {viewIngredients
                          .filter((ingredient) => ingredient.quantity > 0 && ingredient.ingredientName)
                          .map((ingredient, index) => (
                            <Card
                              key={`${ingredient.ingredientId}-${index}`}
                              className={`border ${isDark ? "border-slate-700 bg-slate-800 hover:border-slate-600" : "border-gray-200 hover:border-blue-300"} transition-colors`}
                            >
                              {/* apply dark theme to ingredient card */}
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between">
                                  {/* Ingredient Name and ID */}
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3">
                                      <div
                                        className={` ${isDark ? "bg-slate-700 p-2 rounded-full" : "bg-blue-100 p-2 rounded-full"}`}
                                      >
                                        <Package className={`h-4 w-4 ${isDark ? "text-slate-300" : "text-blue-600"}`} />
                                      </div>
                                      <div>
                                        <h4
                                          className={`font-semibold text-base ${isDark ? "text-slate-100" : "text-gray-800"}`}
                                        >
                                          {ingredient.ingredientName}
                                        </h4>
                                        {ingredient.ingredientId && ingredient.ingredientId > 0 && (
                                          <p className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"} mt-1`}>
                                            ID: {ingredient.ingredientId}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Quantity with unit only once */}
                                  <div className="text-right min-w-[120px]">
                                    <p className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"} mb-1`}>
                                      Quantity
                                    </p>
                                    <div className="flex items-center justify-end gap-2">
                                      <span
                                        className={`text-lg font-bold ${isDark ? "text-slate-100" : "text-gray-900"}`}
                                      >
                                        {ingredient.quantity}
                                      </span>
                                      <span
                                        className={`text-sm font-medium ${isDark ? "text-slate-300" : "text-gray-600"}`}
                                      >
                                        {ingredient.unit}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Optional and Preparation Notes */}
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {ingredient.isOptional && (
                                    <Badge
                                      variant="outline"
                                      className={`text-xs ${isDark ? "bg-yellow-950 border-yellow-800 text-yellow-300" : "bg-yellow-50 text-yellow-700"}`}
                                    >
                                      Optional
                                    </Badge>
                                  )}
                                  {ingredient.preparationNote && (
                                    <div
                                      className={`text-xs ${isDark ? "text-slate-400 bg-slate-700" : "text-gray-600 bg-gray-50"} px-3 py-1 rounded-full`}
                                    >
                                      {ingredient.preparationNote}
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                      </div>
                    ) : (
                      <Card className={`border-dashed border-2 ${isDark ? "border-slate-700" : "border-gray-200"}`}>
                        {/* apply dark theme to empty ingredient card */}
                        <CardContent className="p-6 text-center">
                          <div
                            className={`inline-flex items-center justify-center w-12 h-12 ${isDark ? "bg-slate-700" : "bg-gray-100"} rounded-full mb-3`}
                          >
                            <Package className={`h-6 w-6 ${isDark ? "text-slate-400" : "text-gray-400"}`} />
                          </div>
                          <h4 className={`text-base font-medium ${isDark ? "text-slate-100" : "text-gray-900"} mb-1`}>
                            No recipe ingredients
                          </h4>
                          <p className={`text-sm ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                            No ingredients defined for this menu item
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              )}

              <DialogFooter
                className={`flex justify-between ${isDark ? "border-slate-700" : "border-gray-200"} border-t pt-4 gap-3`}
              >
                {/* apply dark theme to dialog footer */}
                <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                  Close
                </Button>
                <Button
                  className={`bg-blue-500 hover:bg-blue-600 ${isDark ? "!bg-blue-700 hover:!bg-blue-800" : ""}`}
                  onClick={() => {
                    setIsViewDialogOpen(false)
                    if (selectedMenuItem) {
                      openIngredientsDialog(selectedMenuItem)
                    }
                  }}
                >
                  {/* apply dark theme to manage ingredients button */}
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Manage Ingredients
                </Button>
              </DialogFooter>
            </DialogContent>
        </Dialog>
        </div>
      </div>
    </div>
  )
}

export default RecipeManagement