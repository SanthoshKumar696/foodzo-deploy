"use client";

import React from "react"

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  ChefHat,
  Package,
  AlertTriangle,
  Filter,
  Calendar,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Maximize2,
  Power,
} from "lucide-react";
import {
  inventoryService,
  type Ingredient,
  type IngredientCategory,
  type CreateIngredientDto,
  type UpdateIngredientDto,
} from "../../services/inventory.service";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

export const InventoryIngredients: React.FC = () => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [filteredIngredients, setFilteredIngredients] = useState<Ingredient[]>(
    []
  );
  const [categories, setCategories] = useState<IngredientCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryDeleteDialogOpen, setCategoryDeleteDialogOpen] =
    useState(false);
  const [categoryEditDialogOpen, setCategoryEditDialogOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] =
    useState<Ingredient | null>(null);
  const [selectedCategory, setSelectedCategory] =
    useState<IngredientCategory | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] =
    useState<string>("all");
  const [stockFilter, setStockFilter] = useState<string>("all");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const { toast } = useToast();

  // Form states
  const [ingredientForm, setIngredientForm] = useState<CreateIngredientDto>({
    companyId: 1,
    name: "",
    unit: "kg",
    currentStock: 0,
    minimumStock: 0,
    maximumStock: null,
    costPerUnit: 0,
    expiryDate: null,
    supplierId: null,
    subcatId: 1,
  });

  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
    companyId: 1,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ingredientsData, categoriesData] = await Promise.all([
        inventoryService.getIngredients({ search: searchTerm }),
        inventoryService.getCategories(),
      ]);

      setIngredients(ingredientsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    setCurrentPage(1); // Reset to first page when data changes
  }, [searchTerm]);

  // Filter ingredients based on category and stock filters
  useEffect(() => {
    let result = ingredients;

    // Apply category filter
    if (selectedCategoryFilter !== "all") {
      const categoryId = parseInt(selectedCategoryFilter);
      result = result.filter(
        (ingredient) => ingredient.subcatId === categoryId
      );
    }

    // Apply stock filter
    if (stockFilter === "low") {
      result = result.filter(
        (ingredient) => ingredient.currentStock <= ingredient.minimumStock
      );
    } else if (stockFilter === "adequate") {
      result = result.filter(
        (ingredient) =>
          ingredient.currentStock > ingredient.minimumStock &&
          (!ingredient.maximumStock ||
            ingredient.currentStock < ingredient.maximumStock)
      );
    } else if (stockFilter === "overstock") {
      result = result.filter(
        (ingredient) =>
          ingredient.maximumStock &&
          ingredient.currentStock >= ingredient.maximumStock
      );
    }

    setFilteredIngredients(result);
    setCurrentPage(1); // Reset to first page when filters change
  }, [ingredients, selectedCategoryFilter, stockFilter]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredIngredients.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentIngredients = filteredIngredients.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const startItem = indexOfFirstItem + 1;
  const endItem = Math.min(indexOfLastItem, filteredIngredients.length);

  // Capitalize first letter of each word in ingredient name
  const capitalizeName = (name: string): string => {
    return name
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const handleEditIngredient = (ingredient: Ingredient) => {
    setSelectedIngredient(ingredient);
    setIngredientForm({
      companyId: ingredient.companyId,
      name: capitalizeName(ingredient.name),
      unit: ingredient.unit,
      currentStock: ingredient.currentStock,
      minimumStock: ingredient.minimumStock,
      maximumStock: ingredient.maximumStock,
      costPerUnit: ingredient.costPerUnit,
      expiryDate: ingredient.expiryDate,
      supplierId: ingredient.supplierId,
      subcatId: ingredient.subcatId,
    });
    setIsEditing(true);
    setDialogOpen(true);
  };

  const handleCreateIngredient = () => {
    setSelectedIngredient(null);
    setIngredientForm({
      companyId: 1,
      name: "",
      unit: "kg",
      currentStock: 0,
      minimumStock: 0,
      maximumStock: null,
      costPerUnit: 0,
      expiryDate: null,
      supplierId: null,
      subcatId: categories.length > 0 ? categories[0].categoryId : 1,
    });
    setIsEditing(false);
    setDialogOpen(true);
  };

  const handleSubmitIngredient = async () => {
    try {
      setLoading(true);

      const formattedForm = {
        ...ingredientForm,
        name: capitalizeName(ingredientForm.name),

        // ✅ REQUIRED for UPDATE
        ingredientId: selectedIngredient?.ingredientId ?? 0,

        // ✅ Normalize supplierId
        supplierId: ingredientForm.supplierId || null,
      };

      console.log(
        isEditing ? "UPDATE PAYLOAD 👉" : "CREATE PAYLOAD 👉",
        formattedForm
      );

      if (isEditing && selectedIngredient) {
        await inventoryService.updateIngredient(
          selectedIngredient.ingredientId,
          formattedForm as UpdateIngredientDto
        );

        toast({
          title: "Success",
          description: "Ingredient updated successfully",
        });
      } else {
        await inventoryService.createIngredient(
          formattedForm as CreateIngredientDto
        );

        toast({
          title: "Success",
          description: "Ingredient created successfully",
        });
      }

      setDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error("❌ Error submitting ingredient:", error);

      toast({
        title: "Error",
        description:
          error?.response?.data?.message ||
          error?.message ||
          `Failed to ${isEditing ? "update" : "create"} ingredient`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteIngredient = async () => {
    if (!selectedIngredient) return;

    try {
      setLoading(true);
      await inventoryService.deleteIngredient(selectedIngredient.ingredientId);
      toast({
        title: "Success",
        description: "Ingredient deleted successfully",
      });
      fetchData();
    } catch (error: any) {
      console.error("Error deleting ingredient:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete ingredient",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
    }
  };

  const handleCreateCategory = async () => {
    try {
      setLoading(true);
      // Capitalize category name
      const capitalizedName = capitalizeName(categoryForm.name);
      // Generate a simple category code from name
      const categoryCode = capitalizedName
        .toUpperCase()
        .replace(/\s+/g, "_")
        .substring(0, 10);

      await inventoryService.createCategory({
        categoryCode,
        name: capitalizedName,
        description: categoryForm.description,
        companyId: 1,
      });

      toast({
        title: "Success",
        description: "Category created successfully",
      });
      setCategoryDialogOpen(false);
      setCategoryForm({ name: "", description: "", companyId: 1 });
      fetchData();
    } catch (error: any) {
      console.error("Error creating category:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create category",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditCategory = (category: IngredientCategory) => {
    setSelectedCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description,
      companyId: category.companyId,
    });
    setCategoryEditDialogOpen(true);
  };

  const handleUpdateCategory = async () => {
    if (!selectedCategory) return;

    try {
      setLoading(true);
      // Capitalize category name
      const capitalizedName = capitalizeName(categoryForm.name);

      await inventoryService.updateCategory(selectedCategory.categoryId, {
        categoryCode: selectedCategory.categoryCode,
        name: capitalizedName,
        description: categoryForm.description,
        companyId: selectedCategory.companyId,
      });

      toast({
        title: "Success",
        description: "Category updated successfully",
      });
      setCategoryEditDialogOpen(false);
      setSelectedCategory(null);
      fetchData();
    } catch (error: any) {
      console.error("Error updating category:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update category",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!selectedCategory) return;

    try {
      setLoading(true);
      await inventoryService.deleteCategory(selectedCategory.categoryId);
      toast({
        title: "Success",
        description: "Category deleted successfully",
      });
      fetchData();
    } catch (error: any) {
      console.error("Error deleting category:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete category",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setCategoryDeleteDialogOpen(false);
      setSelectedCategory(null);
    }
  };

  const handleToggleCategory = async (category: IngredientCategory) => {
    try {
      setLoading(true);
      await inventoryService.toggleIngredientCategory(category.categoryId);
      toast({
        title: "Success",
        description: "Category status toggled successfully",
      });
      fetchData();
    } catch (error: any) {
      console.error("Error toggling category:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to toggle category status",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getCategoryName = (subcatId: number): string => {
    const category = categories.find((cat) => cat.categoryId === subcatId);
    return category?.name || "Uncategorized";
  };

  const getStockStatus = (ingredient: Ingredient) => {
    return inventoryService.getStockStatus(ingredient);
  };

  const getStockCountByStatus = () => {
    const low = ingredients.filter(
      (i) => i.currentStock <= i.minimumStock
    ).length;
    const adequate = ingredients.filter(
      (i) =>
        i.currentStock > i.minimumStock &&
        (!i.maximumStock || i.currentStock < i.maximumStock)
    ).length;
    const overstock = ingredients.filter(
      (i) => i.maximumStock && i.currentStock >= i.maximumStock
    ).length;

    return { low, adequate, overstock };
  };

  const { low, adequate, overstock } = getStockCountByStatus();

  // Format stock number for display
  const formatStockNumber = (stock: number): string => {
    if (stock >= 1000) {
      return stock.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    return stock.toString();
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(parseInt(value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, start + maxVisiblePages - 1);

      if (end - start + 1 < maxVisiblePages) {
        start = Math.max(1, end - maxVisiblePages + 1);
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }

    return pages;
  };

  return (
    <div className="w-full overflow-x-hidden flex flex-col">

      <div className="space-y-6 p-4 md:p-6 flex-1">
        {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-blue-900 flex items-center gap-3">
            <ChefHat className="h-8 w-8" />
            Ingredient Management
          </h2>
          <p className="text-blue-600 mt-1">
            Manage food ingredients and raw materials
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={fetchData}
            disabled={loading}
            className="border-blue-300 bg-transparent"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setCategoryDialogOpen(true);
            }}
            disabled={loading}
            className="border-blue-300 text-blue-700 hover:bg-blue-50"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Category
          </Button>
          <Button
            className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white shadow-md"
            onClick={handleCreateIngredient}
            disabled={loading}
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Ingredient
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="border-blue-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Items</p>
                <h3 className="text-3xl font-bold text-blue-900">
                  {ingredients.length}
                </h3>
              </div>
              <Package className="h-10 w-10 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  Low Stock Items
                </p>
                <h3 className="text-3xl font-bold text-red-600">{low}</h3>
                <p className="text-xs text-blue-500 mt-1">
                  Needs immediate attention
                </p>
              </div>
              <AlertTriangle className="h-10 w-10 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Categories</p>
                <h3 className="text-3xl font-bold text-blue-900">
                  {categories.length}
                </h3>
              </div>
              <BarChart3 className="h-10 w-10 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter Bar */}
      <Card className="shadow-sm">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-blue-400" />
              <Input
                placeholder="Search ingredients by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-blue-300"
                disabled={loading}
              />
            </div>

            <div>
              <Select
                value={selectedCategoryFilter}
                onValueChange={setSelectedCategoryFilter}
                disabled={loading || categories.length === 0}
              >
                <SelectTrigger className="border-blue-300">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4" />
                    <SelectValue placeholder="Filter by category" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem
                      key={category.categoryId}
                      value={category.categoryId.toString()}
                    >
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select
                value={stockFilter}
                onValueChange={setStockFilter}
                disabled={loading}
              >
                <SelectTrigger className="border-blue-300">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    <SelectValue placeholder="Filter by stock status" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Stock Status</SelectItem>
                  <SelectItem value="low">Low Stock</SelectItem>
                  <SelectItem value="adequate">Adequate Stock</SelectItem>
                  <SelectItem value="overstock">Overstock</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Categories Section */}
      {categories.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-xl">
              Categories ({categories.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <Badge
                  key={category.categoryId}
                  variant="outline"
                  className="px-4 py-2 text-sm border-blue-200 bg-white-50 hover:bg-blue-100 cursor-pointer"
                  onClick={() => {
                    setSelectedCategoryFilter(category.categoryId.toString());
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span>{category.name}</span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 hover:bg-blue-200"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditCategory(category);
                        }}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Switch
                        checked={category.isActive !== false}
                        onCheckedChange={() => handleToggleCategory(category)}
                        disabled={loading}
                      />
                    </div>
                  </div>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ingredients Table */}
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="text-2xl">
              Ingredients ({filteredIngredients.length})
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {/* Pagination controls - Top */}
              {/* <div className="flex items-center gap-2">
                <span className="text-blue-600">Show:</span>
                <Select
                  value={itemsPerPage.toString()}
                  onValueChange={handleItemsPerPageChange}
                  disabled={loading}
                >
                  <SelectTrigger className="w-20 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-blue-600">per page</span>
              </div> */}
              <div className="flex items-center gap-1 text-sm text-blue-500">
                <div className="flex items-center gap-1">
                  <div className="h-3 w-3 rounded-full bg-red-100 border border-red-300"></div>
                  <span>Low: {low}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="h-3 w-3 rounded-full bg-green-100 border border-green-300"></div>
                  <span>Adequate: {adequate}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="h-3 w-3 rounded-full bg-yellow-100 border border-yellow-300"></div>
                  <span>Overstock: {overstock}</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-blue-200 overflow-hidden">
            <Table>
              <TableHeader className="bg-blue-50">
                <TableRow>
                  <TableHead className="font-semibold text-blue-700">
                    Name
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700">
                    Category
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700">
                    Unit
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700 text-center">
                    Current Stock
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700 text-center">
                    Min Stock
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700 text-center">
                    Max Stock
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700">
                    Cost/Unit
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700">
                    Expiry Date
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700">
                    Status
                  </TableHead>
                  <TableHead className="font-semibold text-blue-700 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <RefreshCw className="h-8 w-8 animate-spin text-blue-400" />
                        <span className="text-blue-500 font-medium">
                          Loading ingredients...
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : currentIngredients.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={10}
                      className="text-center py-12 text-blue-500"
                    >
                      <div className="flex flex-col items-center gap-4">
                        <Package className="h-16 w-16 text-blue-300" />
                        <div>
                          <p className="text-lg font-medium">
                            No ingredients found
                          </p>
                          <p className="text-sm mt-1">
                            {searchTerm ||
                            selectedCategoryFilter !== "all" ||
                            stockFilter !== "all"
                              ? "Try adjusting your search or filters"
                              : "Add your first ingredient to get started"}
                          </p>
                        </div>
                        <Button
                          variant="default"
                          size="lg"
                          onClick={handleCreateIngredient}
                          className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 mt-2"
                        >
                          <Plus className="h-5 w-5 mr-2" />
                          Add New Ingredient
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  currentIngredients.map((ingredient) => {
                    const stockStatus = getStockStatus(ingredient);
                    const stockValue = ingredient.currentStock;
                    const minStockValue = ingredient.minimumStock;
                    const maxStockValue = ingredient.maximumStock;

                    // Dynamic width based on number of digits
                    const getWidthClass = (value: number): string => {
                      const digitCount = value.toString().length;
                      if (digitCount <= 2) return "w-16";
                      if (digitCount <= 4) return "w-20";
                      if (digitCount <= 6) return "w-24";
                      return "w-28";
                    };

                    return (
                      <TableRow
                        key={ingredient.ingredientId}
                        className="hover:bg-blue-50"
                      >
                        <TableCell className="font-semibold text-blue-900">
                          {capitalizeName(ingredient.name)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="border-blue-200 bg-blue-50 text-blue-700"
                          >
                            {getCategoryName(ingredient.subcatId)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-blue-700">
                          {ingredient.unit}
                        </TableCell>

                        {/* Current Stock */}
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <div
                              className={`
                              ${getWidthClass(stockValue)}
                              h-10 flex items-center justify-center
                              text-lg font-bold px-2 py-2 border-2 rounded-lg
                              ${
                                stockStatus.status === "Low"
                                  ? "text-red-700 border-red-300 bg-red-50"
                                  : stockStatus.status === "Overstock"
                                  ? "text-yellow-700 border-yellow-300 bg-yellow-50"
                                  : "text-green-700 border-green-300 bg-green-50"
                              }
                            `}
                            >
                              {formatStockNumber(stockValue)}
                            </div>
                          </div>
                        </TableCell>

                        {/* Minimum Stock */}
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <div
                              className={`
                              ${getWidthClass(minStockValue)}
                              h-10 flex items-center justify-center
                              text-lg font-bold px-2 py-2 border-2 rounded-lg
                              border-blue-300 bg-blue-50 text-blue-700
                            `}
                            >
                              {formatStockNumber(minStockValue)}
                            </div>
                          </div>
                        </TableCell>

                        {/* Maximum Stock */}
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <div
                              className={`
                              ${
                                maxStockValue
                                  ? getWidthClass(maxStockValue)
                                  : "w-20"
                              }
                              h-10 flex items-center justify-center
                              text-lg font-bold px-2 py-2 border-2 rounded-lg
                              border-purple-300 bg-purple-50 text-purple-700
                            `}
                            >
                              {maxStockValue ? (
                                <div className="flex items-center gap-1">
                                  <span>
                                    {formatStockNumber(maxStockValue)}
                                  </span>
                                  <Maximize2 className="h-3 w-3" />
                                </div>
                              ) : (
                                <span className="text-blue-400 italic text-sm">
                                  No limit
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="font-medium text-blue-900 text-center">
                          ₹{ingredient.costPerUnit.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {ingredient.expiryDate ? (
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-blue-400" />
                              <span className="text-blue-700">
                                {inventoryService.formatDate(
                                  ingredient.expiryDate
                                )}
                              </span>
                            </div>
                          ) : (
                            <span className="text-blue-400 italic">
                              No expiry
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={`
                              font-semibold px-3 py-1
                              ${
                                stockStatus.status === "Low"
                                  ? "bg-red-100 text-red-800 hover:bg-red-100"
                                  : stockStatus.status === "Overstock"
                                  ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                                  : "bg-green-100 text-green-800 hover:bg-green-100"
                              }
                            `}
                          >
                            {stockStatus.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditIngredient(ingredient)}
                              disabled={loading}
                              className="border-blue-300 text-blue-700 hover:bg-blue-50"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 bg-transparent"
                              onClick={() => {
                                setSelectedIngredient(ingredient);
                                setDeleteDialogOpen(true);
                              }}
                              disabled={loading}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination - Bottom - CENTERED */}
          {filteredIngredients.length > 0 && (
            <div className="flex items-center justify-center gap-6 mt-6 pt-6 border-t">
              {/* Items per page selector */}
              {/* <div className="flex items-center gap-2">
                <span className="text-sm text-blue-600">Rows per page:</span>
                <Select
                  value={itemsPerPage.toString()}
                  onValueChange={handleItemsPerPageChange}
                  disabled={loading}
                >
                  <SelectTrigger className="w-20 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div> */}

              {/* Pagination buttons */}
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(1)}
                  disabled={currentPage === 1 || loading}
                  className="h-8 w-8 p-0"
                >
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1 || loading}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                {/* Page numbers */}
                {getPageNumbers().map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => handlePageChange(page)}
                    disabled={loading}
                    className={`h-8 w-8 p-0 ${
                      currentPage === page
                        ? "bg-gradient-to-r from-red-600 to-orange-500 text-white"
                        : ""
                    }`}
                  >
                    {page}
                  </Button>
                ))}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages || loading}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(totalPages)}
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

      {/* Add/Edit Ingredient Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {isEditing ? "✏️ Edit Ingredient" : "➕ Add New Ingredient"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 py-6">
            <div className="space-y-3">
              <Label htmlFor="name" className="font-semibold">
                Name *
              </Label>
              <Input
                id="name"
                value={ingredientForm.name}
                onChange={(e) =>
                  setIngredientForm({ ...ingredientForm, name: e.target.value })
                }
                placeholder="Enter ingredient name"
                disabled={loading}
                className="border-blue-300"
                onBlur={(e) => {
                  // Auto-capitalize on blur
                  setIngredientForm({
                    ...ingredientForm,
                    name: capitalizeName(e.target.value),
                  });
                }}
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="unit" className="font-semibold">
                Unit *
              </Label>
              <Select
                value={ingredientForm.unit}
                onValueChange={(value) =>
                  setIngredientForm({ ...ingredientForm, unit: value })
                }
                disabled={loading}
              >
                <SelectTrigger className="border-blue-300">
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">Kilogram (kg)</SelectItem>
                  <SelectItem value="g">Gram (g)</SelectItem>
                  <SelectItem value="l">Liter (l)</SelectItem>
                  <SelectItem value="ml">Milliliter (ml)</SelectItem>
                  <SelectItem value="piece">Piece</SelectItem>
                  <SelectItem value="packet">Packet</SelectItem>
                  <SelectItem value="dozen">Dozen</SelectItem>
                  <SelectItem value="bunch">Bunch</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label htmlFor="category" className="font-semibold">
                Category *
              </Label>
              <Select
                value={ingredientForm.subcatId?.toString() || "1"}
                onValueChange={(value) =>
                  setIngredientForm({
                    ...ingredientForm,
                    subcatId: parseInt(value),
                  })
                }
                disabled={loading || categories.length === 0}
              >
                <SelectTrigger className="border-blue-300">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.length > 0 ? (
                    categories.map((category) => (
                      <SelectItem
                        key={category.categoryId}
                        value={category.categoryId.toString()}
                      >
                        {category.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="1" disabled>
                      No categories available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label htmlFor="costPerUnit" className="font-semibold">
                Cost Per Unit (₹) *
              </Label>
              <Input
                id="costPerUnit"
                type="number"
                min="0"
                step="0.01"
                value={ingredientForm.costPerUnit === 0 ? "" : ingredientForm.costPerUnit}
                onChange={(e) => {
                  const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
                  setIngredientForm({
                    ...ingredientForm,
                    costPerUnit: isNaN(value) ? 0 : value,
                  });
                }}
                placeholder="Enter cost"
                disabled={loading}
                className="border-blue-300"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="currentStock" className="font-semibold">
                Current Stock
              </Label>
              <Input
                id="currentStock"
                type="number"
                min="0"
                step="0.01"
                value={ingredientForm.currentStock === 0 ? "" : ingredientForm.currentStock}
                onChange={(e) => {
                  const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
                  setIngredientForm({
                    ...ingredientForm,
                    currentStock: isNaN(value) ? 0 : value,
                  });
                }}
                placeholder="Enter stock"
                disabled={loading}
                className="border-blue-300 text-lg font-semibold"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="minimumStock" className="font-semibold">
                Minimum Stock
              </Label>
              <Input
                id="minimumStock"
                type="number"
                min="0"
                step="0.01"
                value={ingredientForm.minimumStock === 0 ? "" : ingredientForm.minimumStock}
                onChange={(e) => {
                  const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
                  setIngredientForm({
                    ...ingredientForm,
                    minimumStock: isNaN(value) ? 0 : value,
                  });
                }}
                placeholder="Enter minimum"
                disabled={loading}
                className="border-blue-300 text-lg font-semibold"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="maximumStock" className="font-semibold">
                Maximum Stock (Optional)
              </Label>
              <Input
                id="maximumStock"
                type="number"
                min="0"
                step="0.01"
                value={ingredientForm.maximumStock === 0 || ingredientForm.maximumStock === null ? "" : ingredientForm.maximumStock}
                onChange={(e) => {
                  const value = e.target.value === "" ? null : parseFloat(e.target.value);
                  setIngredientForm({
                    ...ingredientForm,
                    maximumStock: isNaN(value as any) ? null : value,
                  });
                }}
                placeholder="Leave empty for no limit"
                disabled={loading}
                className="border-blue-300"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="expiryDate" className="font-semibold">
                Expiry Date (Optional)
              </Label>
              <Input
                id="expiryDate"
                type="date"
                value={ingredientForm.expiryDate || ""}
                onChange={(e) =>
                  setIngredientForm({
                    ...ingredientForm,
                    expiryDate: e.target.value || null,
                  })
                }
                disabled={loading}
                className="border-blue-300"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={loading}
              className="border-blue-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitIngredient}
              disabled={
                loading || !ingredientForm.name.trim() || !ingredientForm.unit
              }
              className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-semibold px-6"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  {isEditing ? "Updating..." : "Creating..."}
                </>
              ) : isEditing ? (
                "Update Ingredient"
              ) : (
                "Create Ingredient"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Category Dialog */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl">➕ Add New Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="categoryName" className="font-semibold">
                Category Name *
              </Label>
              <Input
                id="categoryName"
                value={categoryForm.name}
                onChange={(e) =>
                  setCategoryForm({ ...categoryForm, name: e.target.value })
                }
                placeholder="e.g., Vegetables, Meat, Dairy"
                disabled={loading}
                className="border-blue-300"
                onBlur={(e) => {
                  // Auto-capitalize on blur
                  setCategoryForm({
                    ...categoryForm,
                    name: capitalizeName(e.target.value),
                  });
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description" className="font-semibold">
                Description (Optional)
              </Label>
              <Textarea
                id="description"
                value={categoryForm.description}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    description: e.target.value,
                  })
                }
                placeholder="Enter category description"
                disabled={loading}
                className="border-blue-300"
              />
            </div>
          </div>
        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-3">
  <Button
    variant="outline"
    onClick={() => {
      setCategoryDialogOpen(false);
      setCategoryForm({ name: "", description: "", companyId: 1 });
    }}
    disabled={loading}
    className="border-blue-300"
  >
    Cancel
  </Button>

  <Button
    onClick={handleCreateCategory}
    disabled={loading || !categoryForm.name.trim()}
    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold"
  >
    {loading ? (
      <>
        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
        Creating...
      </>
    ) : (
      "Create Category"
    )}
  </Button>
</DialogFooter>

        </DialogContent>
      </Dialog>

      {/* Edit Category Dialog */}
      <Dialog
        open={categoryEditDialogOpen}
        onOpenChange={setCategoryEditDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl">✏️ Edit Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedCategory && (
              <div className="text-sm text-blue-500">
                <p>
                  Category Code:{" "}
                  <span className="font-mono bg-blue-100 px-2 py-1 rounded">
                    {selectedCategory.categoryCode}
                  </span>
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="editCategoryName" className="font-semibold">
                Category Name *
              </Label>
              <Input
                id="editCategoryName"
                value={categoryForm.name}
                onChange={(e) =>
                  setCategoryForm({ ...categoryForm, name: e.target.value })
                }
                placeholder="Category name"
                disabled={loading}
                className="border-blue-300"
                onBlur={(e) => {
                  // Auto-capitalize on blur
                  setCategoryForm({
                    ...categoryForm,
                    name: capitalizeName(e.target.value),
                  });
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editDescription" className="font-semibold">
                Description
              </Label>
              <Textarea
                id="editDescription"
                value={categoryForm.description}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    description: e.target.value,
                  })
                }
                placeholder="Category description"
                disabled={loading}
                className="border-blue-300"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCategoryEditDialogOpen(false);
                setSelectedCategory(null);
              }}
              disabled={loading}
              className="border-blue-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateCategory}
              disabled={loading || !categoryForm.name.trim()}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  Updating...
                </>
              ) : (
                "Update Category"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Ingredient Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 text-xl">
              ⚠️ Confirm Deletion
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-blue-700 text-lg">
              Are you sure you want to delete{" "}
              <strong className="text-red-700">
                {selectedIngredient?.name}
              </strong>
              ?
            </p>
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700 font-semibold">⚠️ Warning:</p>
              <ul className="text-sm text-red-600 mt-1 space-y-1">
                <li>• This action cannot be undone</li>
                <li>• All stock information will be permanently removed</li>
                <li>• This may affect your inventory reports</li>
              </ul>
            </div>
          </div>
          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={loading}
              className="border-blue-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteIngredient}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Ingredient
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation Dialog */}
      <Dialog
        open={categoryDeleteDialogOpen}
        onOpenChange={setCategoryDeleteDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 text-xl">
              ⚠️ Delete Category
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-blue-700 text-lg">
              Are you sure you want to delete{" "}
              <strong className="text-red-700">{selectedCategory?.name}</strong>{" "}
              category?
            </p>
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700 font-semibold">
                ⚠️ Important:
              </p>
              <ul className="text-sm text-red-600 mt-1 space-y-1">
                <li>• This action cannot be undone</li>
                <li>• Category will be permanently removed</li>
                <li>
                  • Ingredients in this category will become uncategorized
                </li>
                <li>• This may affect your inventory organization</li>
              </ul>
            </div>
          </div>
          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setCategoryDeleteDialogOpen(false);
                setSelectedCategory(null);
              }}
              disabled={loading}
              className="border-blue-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteCategory}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Category
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
};