"use client"

import type React from "react"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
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
import { Plus, Edit, Trash2, Utensils, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

interface TableCategory {
  id: string
  name: string
  description: string
  color: string
  icon: string
  createdAt: Date
}

interface Table {
  id: string
  number: string
  capacity: number
  categoryId: string
  status: "available" | "occupied" | "reserved" | "cleaning"
  position?: { x: number; y: number }
}

const TableCategories: React.FC = () => {
  const { toast } = useToast()
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false)
  const [isTableDialogOpen, setIsTableDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<TableCategory | null>(null)
  const [editingTable, setEditingTable] = useState<Table | null>(null)

  const [categories, setCategories] = useState<TableCategory[]>([
    {
      id: "1",
      name: "AC Section",
      description: "Air-conditioned dining area",
      color: "blue",
      icon: "❄️",
      createdAt: new Date("2024-01-01"),
    },
    {
      id: "2",
      name: "Non-AC Section",
      description: "Regular dining area",
      color: "green",
      icon: "🌿",
      createdAt: new Date("2024-01-01"),
    },
    {
      id: "3",
      name: "VIP Section",
      description: "Premium dining experience",
      color: "purple",
      icon: "👑",
      createdAt: new Date("2024-01-01"),
    },
    {
      id: "4",
      name: "Outdoor Section",
      description: "Garden dining area",
      color: "orange",
      icon: "🌳",
      createdAt: new Date("2024-01-01"),
    },
  ])

  const [tables, setTables] = useState<Table[]>([
    { id: "1", number: "AC1", capacity: 2, categoryId: "1", status: "available" },
    { id: "2", number: "AC2", capacity: 4, categoryId: "1", status: "occupied" },
    { id: "3", number: "AC3", capacity: 6, categoryId: "1", status: "available" },
    { id: "4", number: "REG1", capacity: 4, categoryId: "2", status: "available" },
    { id: "5", number: "REG2", capacity: 2, categoryId: "2", status: "reserved" },
    { id: "6", number: "VIP1", capacity: 8, categoryId: "3", status: "available" },
    { id: "7", number: "VIP2", capacity: 6, categoryId: "3", status: "cleaning" },
    { id: "8", number: "OUT1", capacity: 4, categoryId: "4", status: "available" },
  ])

  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
    color: "blue",
    icon: "🍽️",
  })

  const [tableForm, setTableForm] = useState({
    number: "",
    capacity: "",
    categoryId: "",
    status: "available" as Table["status"],
  })

  const colorOptions = [
    { value: "blue", label: "Blue", class: "bg-blue-100 text-blue-800 border-blue-200" },
    { value: "green", label: "Green", class: "bg-green-100 text-green-800 border-green-200" },
    { value: "purple", label: "Purple", class: "bg-purple-100 text-purple-800 border-purple-200" },
    { value: "orange", label: "Orange", class: "bg-orange-100 text-orange-800 border-orange-200" },
    { value: "red", label: "Red", class: "bg-red-100 text-red-800 border-red-200" },
    { value: "yellow", label: "Yellow", class: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  ]

  const iconOptions = ["🍽️", "❄️", "🌿", "👑", "🌳", "🏠", "🎵", "🌟", "🔥", "💎"]

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (editingCategory) {
      setCategories(categories.map((cat) => (cat.id === editingCategory.id ? { ...cat, ...categoryForm } : cat)))
      toast({
        title: "Category updated",
        description: `${categoryForm.name} has been updated successfully`,
      })
    } else {
      const newCategory: TableCategory = {
        id: Date.now().toString(),
        ...categoryForm,
        createdAt: new Date(),
      }
      setCategories([...categories, newCategory])
      toast({
        title: "Category created",
        description: `${categoryForm.name} has been created successfully`,
      })
    }

    setCategoryForm({
      name: "",
      description: "",
      color: "blue",
      icon: "🍽️",
    })
    setIsCategoryDialogOpen(false)
    setEditingCategory(null)
  }

  const handleTableSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (editingTable) {
      setTables(
        tables.map((table) =>
          table.id === editingTable.id
            ? { ...table, ...tableForm, capacity: Number.parseInt(tableForm.capacity) }
            : table,
        ),
      )
      toast({
        title: "Table updated",
        description: `${tableForm.number} has been updated successfully`,
      })
    } else {
      const newTable: Table = {
        id: Date.now().toString(),
        ...tableForm,
        capacity: Number.parseInt(tableForm.capacity),
      }
      setTables([...tables, newTable])
      toast({
        title: "Table created",
        description: `${tableForm.number} has been created successfully`,
      })
    }

    setTableForm({
      number: "",
      capacity: "",
      categoryId: "",
      status: "available",
    })
    setIsTableDialogOpen(false)
    setEditingTable(null)
  }

  const handleEditCategory = (category: TableCategory) => {
    setEditingCategory(category)
    setCategoryForm({
      name: category.name,
      description: category.description,
      color: category.color,
      icon: category.icon,
    })
    setIsCategoryDialogOpen(true)
  }

  const handleEditTable = (table: Table) => {
    setEditingTable(table)
    setTableForm({
      number: table.number,
      capacity: table.capacity.toString(),
      categoryId: table.categoryId,
      status: table.status,
    })
    setIsTableDialogOpen(true)
  }

  const handleDeleteCategory = (categoryId: string) => {
    const tablesInCategory = tables.filter((t) => t.categoryId === categoryId)
    if (tablesInCategory.length > 0) {
      toast({
        title: "Cannot delete category",
        description: "Please remove all tables from this category first",
        variant: "destructive",
      })
      return
    }

    setCategories(categories.filter((cat) => cat.id !== categoryId))
    toast({
      title: "Category deleted",
      description: "Category has been deleted successfully",
    })
  }

  const handleDeleteTable = (tableId: string) => {
    setTables(tables.filter((table) => table.id !== tableId))
    toast({
      title: "Table deleted",
      description: "Table has been deleted successfully",
    })
  }

  const getCategoryColor = (color: string) => {
    return colorOptions.find((opt) => opt.value === color)?.class || "bg-gray-100 text-gray-800 border-gray-200"
  }

  const getStatusColor = (status: Table["status"]) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800 border-green-200"
      case "occupied":
        return "bg-red-100 text-red-800 border-red-200"
      case "reserved":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "cleaning":
        return "bg-blue-100 text-blue-800 border-blue-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getTablesInCategory = (categoryId: string) => {
    return tables.filter((table) => table.categoryId === categoryId)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white">
      {/* Breadcrumb */}
      <div className="p-4 bg-white border-b">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/tables">Table Management</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Table Categories</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Table Categories</h1>
            <p className="text-gray-600">Organize tables by sections and categories</p>
          </div>
          <div className="flex space-x-2">
            <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-500 hover:bg-blue-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>{editingCategory ? "Edit Category" : "Create New Category"}</DialogTitle>
                  <DialogDescription>
                    {editingCategory ? "Update category information" : "Create a new table category"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCategorySubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="catName" className="text-right">
                        Name
                      </Label>
                      <Input
                        id="catName"
                        value={categoryForm.name}
                        onChange={(e) => setCategoryForm((prev) => ({ ...prev, name: e.target.value }))}
                        className="col-span-3 border-blue-200 focus:border-blue-500"
                        placeholder="e.g., AC Section"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="catDescription" className="text-right">
                        Description
                      </Label>
                      <Input
                        id="catDescription"
                        value={categoryForm.description}
                        onChange={(e) => setCategoryForm((prev) => ({ ...prev, description: e.target.value }))}
                        className="col-span-3 border-blue-200 focus:border-blue-500"
                        placeholder="Brief description"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="catColor" className="text-right">
                        Color
                      </Label>
                      <Select
                        value={categoryForm.color}
                        onValueChange={(value) => setCategoryForm((prev) => ({ ...prev, color: value }))}
                      >
                        <SelectTrigger className="col-span-3 border-blue-200 focus:border-blue-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {colorOptions.map((color) => (
                            <SelectItem key={color.value} value={color.value}>
                              <div className="flex items-center space-x-2">
                                <div className={`w-4 h-4 rounded ${color.class}`}></div>
                                <span>{color.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="catIcon" className="text-right">
                        Icon
                      </Label>
                      <Select
                        value={categoryForm.icon}
                        onValueChange={(value) => setCategoryForm((prev) => ({ ...prev, icon: value }))}
                      >
                        <SelectTrigger className="col-span-3 border-blue-200 focus:border-blue-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {iconOptions.map((icon) => (
                            <SelectItem key={icon} value={icon}>
                              <div className="flex items-center space-x-2">
                                <span className="text-lg">{icon}</span>
                                <span>{icon}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="bg-blue-500 hover:bg-blue-600">
                      {editingCategory ? "Update Category" : "Create Category"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={isTableDialogOpen} onOpenChange={setIsTableDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-red-500 hover:bg-red-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Table
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>{editingTable ? "Edit Table" : "Create New Table"}</DialogTitle>
                  <DialogDescription>
                    {editingTable ? "Update table information" : "Add a new table to a category"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleTableSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="tableNumber" className="text-right">
                        Table Number
                      </Label>
                      <Input
                        id="tableNumber"
                        value={tableForm.number}
                        onChange={(e) => setTableForm((prev) => ({ ...prev, number: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        placeholder="e.g., AC1, VIP2"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="tableCapacity" className="text-right">
                        Capacity
                      </Label>
                      <Input
                        id="tableCapacity"
                        type="number"
                        value={tableForm.capacity}
                        onChange={(e) => setTableForm((prev) => ({ ...prev, capacity: e.target.value }))}
                        className="col-span-3 border-red-200 focus:border-red-500"
                        placeholder="Number of seats"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="tableCategory" className="text-right">
                        Category
                      </Label>
                      <Select
                        value={tableForm.categoryId}
                        onValueChange={(value) => setTableForm((prev) => ({ ...prev, categoryId: value }))}
                      >
                        <SelectTrigger className="col-span-3 border-red-200 focus:border-red-500">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              <div className="flex items-center space-x-2">
                                <span>{category.icon}</span>
                                <span>{category.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="tableStatus" className="text-right">
                        Status
                      </Label>
                      <Select
                        value={tableForm.status}
                        onValueChange={(value: Table["status"]) => setTableForm((prev) => ({ ...prev, status: value }))}
                      >
                        <SelectTrigger className="col-span-3 border-red-200 focus:border-red-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="available">Available</SelectItem>
                          <SelectItem value="occupied">Occupied</SelectItem>
                          <SelectItem value="reserved">Reserved</SelectItem>
                          <SelectItem value="cleaning">Cleaning</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="bg-red-500 hover:bg-red-600">
                      {editingTable ? "Update Table" : "Create Table"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Categories Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((category) => {
            const tablesInCategory = getTablesInCategory(category.id)
            const availableTables = tablesInCategory.filter((t) => t.status === "available").length
            const occupiedTables = tablesInCategory.filter((t) => t.status === "occupied").length

            return (
              <Card
                key={category.id}
                className={`border-2 hover:shadow-lg transition-all duration-200 ${getCategoryColor(category.color).replace("bg-", "border-").replace("-100", "-200")}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">{category.icon}</span>
                      <CardTitle className="text-lg">{category.name}</CardTitle>
                    </div>
                    <Badge className={getCategoryColor(category.color)}>{tablesInCategory.length} tables</Badge>
                  </div>
                  <CardDescription>{category.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-center p-2 bg-green-50 rounded">
                      <div className="font-semibold text-green-600">{availableTables}</div>
                      <div className="text-green-600">Available</div>
                    </div>
                    <div className="text-center p-2 bg-red-50 rounded">
                      <div className="font-semibold text-red-600">{occupiedTables}</div>
                      <div className="text-red-600">Occupied</div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditCategory(category)}
                      className="flex-1 border-yellow-300 hover:bg-yellow-50"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteCategory(category.id)}
                      className="text-red-600 hover:text-red-700 border-red-300 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Tables by Category */}
        <div className="space-y-6">
          {categories.map((category) => {
            const tablesInCategory = getTablesInCategory(category.id)

            if (tablesInCategory.length === 0) return null

            return (
              <Card key={category.id} className="border-2 border-gray-200">
                <CardHeader className={`${getCategoryColor(category.color)} border-b`}>
                  <CardTitle className="flex items-center space-x-2">
                    <span className="text-2xl">{category.icon}</span>
                    <span>{category.name}</span>
                    <Badge variant="outline" className="ml-auto">
                      {tablesInCategory.length} tables
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    {tablesInCategory.map((table) => (
                      <Card
                        key={table.id}
                        className={`cursor-pointer transition-all duration-200 hover:shadow-lg border-2 ${
                          table.status === "available"
                            ? "border-green-300 hover:border-green-400 bg-green-50"
                            : table.status === "occupied"
                              ? "border-red-300 hover:border-red-400 bg-red-50"
                              : table.status === "reserved"
                                ? "border-yellow-300 hover:border-yellow-400 bg-yellow-50"
                                : "border-blue-300 hover:border-blue-400 bg-blue-50"
                        }`}
                      >
                        <CardContent className="p-4 text-center">
                          <div className="flex flex-col items-center space-y-2">
                            <div className="flex items-center space-x-1">
                              <Utensils className="h-4 w-4" />
                              <span className="font-semibold text-lg">{table.number}</span>
                            </div>
                            <div className="flex items-center space-x-1 text-sm text-gray-600">
                              <Users className="h-3 w-3" />
                              <span>{table.capacity} seats</span>
                            </div>
                            <Badge className={`${getStatusColor(table.status)} border text-xs`}>{table.status}</Badge>
                            <div className="flex space-x-1 w-full">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditTable(table)}
                                className="flex-1 text-xs border-yellow-300 hover:bg-yellow-50"
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteTable(table.id)}
                                className="flex-1 text-xs text-red-600 border-red-300 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default TableCategories
