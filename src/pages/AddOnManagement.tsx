// "use client"

// import type React from "react"
// import { useState } from "react"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Button } from "@/components/ui/button"
// import { Input } from "@/components/ui/input"
// import { Label } from "@/components/ui/label"
// import { Switch } from "@/components/ui/switch"
// import { Badge } from "@/components/ui/badge"
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
// import { usePOS, type AddOnCategory, type AddOnOption } from "@/contexts/POSContext"
// import { useLanguage } from "@/contexts/LanguageContext"
// import { useToast } from "@/hooks/use-toast"
// import { useAuth } from "@/contexts/AuthContext"
// import { Plus, Edit, Trash2, Settings, Tag, List } from "lucide-react"
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogFooter,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
// } from "@/components/ui/dialog"
// import {
//   Breadcrumb,
//   BreadcrumbItem,
//   BreadcrumbLink,
//   BreadcrumbList,
//   BreadcrumbPage,
//   BreadcrumbSeparator,
// } from "@/components/ui/breadcrumb"
// import { Home } from "lucide-react"
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

// const AddOnManagement: React.FC = () => {
//   const {
//     state,
//     addAddOnCategory,
//     updateAddOnCategory,
//     deleteAddOnCategory,
//     addAddOnOption,
//     updateAddOnOption,
//     deleteAddOnOption,
//   } = usePOS()
//   const { toast } = useToast()
//   // const { t } = useLanguage()
//   const { hasPermission } = useAuth()

//   const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false)
//   const [isOptionDialogOpen, setIsOptionDialogOpen] = useState(false)
//   const [isEditCategoryDialogOpen, setIsEditCategoryDialogOpen] = useState(false)
//   const [isEditOptionDialogOpen, setIsEditOptionDialogOpen] = useState(false)
//   const [editingCategory, setEditingCategory] = useState<AddOnCategory | null>(null)
//   const [editingOption, setEditingOption] = useState<{ categoryId: string; option: AddOnOption } | null>(null)
//   const [selectedCategoryForOption, setSelectedCategoryForOption] = useState<string>("")

//   const [categoryFormData, setCategoryFormData] = useState({
//     name: "",
//     type: "single" as "single" | "multiple",
//     isRequired: false,
//     maxSelections: 1,
//   })

//   const [optionFormData, setOptionFormData] = useState({
//     name: "",
//     price: "",
//     isPriceEnabled: true,
//     isDefault: false,
//   })

//   // Check permissions
//   if (!hasPermission("menu_management")) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white flex items-center justify-center">
//         <Card className="w-96">
//           <CardContent className="p-6 text-center">
//             <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
//             <p className="text-gray-600">You don't have permission to manage add-ons.</p>
//           </CardContent>
//         </Card>
//       </div>
//     )
//   }

//   const resetCategoryForm = () => {
//     setCategoryFormData({
//       name: "",
//       type: "single",
//       isRequired: false,
//       maxSelections: 1,
//     })
//   }

//   const resetOptionForm = () => {
//     setOptionFormData({
//       name: "",
//       price: "",
//       isPriceEnabled: true,
//       isDefault: false,
//     })
//   }

//   const handleAddCategory = () => {
//     if (!categoryFormData.name) {
//       toast({
//         title: "Missing fields",
//         description: "Please fill in all required fields",
//         variant: "destructive",
//       })
//       return
//     }

//     const newCategory: AddOnCategory = {
//       id: Date.now().toString(),
//       name: categoryFormData.name,
//       type: categoryFormData.type,
//       isRequired: categoryFormData.isRequired,
//       options: [],
//       maxSelections: categoryFormData.type === "multiple" ? categoryFormData.maxSelections : undefined,
//     }

//     addAddOnCategory(newCategory)
//     toast({
//       title: "Add-on category added",
//       description: `${categoryFormData.name} has been added`,
//     })
//     setIsCategoryDialogOpen(false)
//     resetCategoryForm()
//   }

//   const handleEditCategory = () => {
//     if (!editingCategory || !categoryFormData.name) {
//       toast({
//         title: "Missing fields",
//         description: "Please fill in all required fields",
//         variant: "destructive",
//       })
//       return
//     }

//     const updatedCategory: AddOnCategory = {
//       ...editingCategory,
//       name: categoryFormData.name,
//       type: categoryFormData.type,
//       isRequired: categoryFormData.isRequired,
//       maxSelections: categoryFormData.type === "multiple" ? categoryFormData.maxSelections : undefined,
//     }

//     updateAddOnCategory(updatedCategory)
//     toast({
//       title: "Add-on category updated",
//       description: `${categoryFormData.name} has been updated`,
//     })
//     setIsEditCategoryDialogOpen(false)
//     setEditingCategory(null)
//     resetCategoryForm()
//   }

//   const handleDeleteCategory = (id: string, name: string) => {
//     deleteAddOnCategory(id)
//     toast({
//       title: "Add-on category deleted",
//       description: `${name} has been removed`,
//     })
//   }

//   const handleAddOption = () => {
//     if (!optionFormData.name || !selectedCategoryForOption) {
//       toast({
//         title: "Missing fields",
//         description: "Please fill in all required fields",
//         variant: "destructive",
//       })
//       return
//     }

//     const newOption: AddOnOption = {
//       id: Date.now().toString(),
//       name: optionFormData.name,
//       price: optionFormData.isPriceEnabled ? Number.parseFloat(optionFormData.price) || 0 : 0,
//       isPriceEnabled: optionFormData.isPriceEnabled,
//       isDefault: optionFormData.isDefault,
//     }

//     addAddOnOption(selectedCategoryForOption, newOption)
//     toast({
//       title: "Add-on option added",
//       description: `${optionFormData.name} has been added`,
//     })
//     setIsOptionDialogOpen(false)
//     resetOptionForm()
//     setSelectedCategoryForOption("")
//   }

//   const handleEditOption = () => {
//     if (!editingOption || !optionFormData.name) {
//       toast({
//         title: "Missing fields",
//         description: "Please fill in all required fields",
//         variant: "destructive",
//       })
//       return
//     }

//     const updatedOption: AddOnOption = {
//       ...editingOption.option,
//       name: optionFormData.name,
//       price: optionFormData.isPriceEnabled ? Number.parseFloat(optionFormData.price) || 0 : 0,
//       isPriceEnabled: optionFormData.isPriceEnabled,
//       isDefault: optionFormData.isDefault,
//     }

//     updateAddOnOption(editingOption.categoryId, updatedOption)
//     toast({
//       title: "Add-on option updated",
//       description: `${optionFormData.name} has been updated`,
//     })
//     setIsEditOptionDialogOpen(false)
//     setEditingOption(null)
//     resetOptionForm()
//   }

//   const handleDeleteOption = (categoryId: string, optionId: string, optionName: string) => {
//     deleteAddOnOption(categoryId, optionId)
//     toast({
//       title: "Add-on option deleted",
//       description: `${optionName} has been removed`,
//     })
//   }

//   const openEditCategoryDialog = (category: AddOnCategory) => {
//     setEditingCategory(category)
//     setCategoryFormData({
//       name: category.name,
//       type: category.type,
//       isRequired: category.isRequired,
//       maxSelections: category.maxSelections || 1,
//     })
//     setIsEditCategoryDialogOpen(true)
//   }

//   const openEditOptionDialog = (categoryId: string, option: AddOnOption) => {
//     setEditingOption({ categoryId, option })
//     setOptionFormData({
//       name: option.name,
//       price: option.price.toString(),
//       isPriceEnabled: option.isPriceEnabled,
//       isDefault: option.isDefault || false,
//     })
//     setIsEditOptionDialogOpen(true)
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white">
//       {/* Breadcrumb */}
//       <div className="p-4 bg-white border-b">
//         <Breadcrumb>
//           <BreadcrumbList>
//             <BreadcrumbItem>
//               <BreadcrumbLink href="/" className="flex items-center">
//                 <Home className="h-4 w-4 mr-1" />
//                 Home
//               </BreadcrumbLink>
//             </BreadcrumbItem>
//             <BreadcrumbSeparator />
//             <BreadcrumbItem>
//               <BreadcrumbPage>Add-on Management</BreadcrumbPage>
//             </BreadcrumbItem>
//           </BreadcrumbList>
//         </Breadcrumb>
//       </div>

//       <div className="p-6 space-y-6">
//         {/* Header */}
//         <div className="flex items-center justify-between">
//           <div>
//             <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-yellow-600 bg-clip-text text-transparent">
//               Add-on Management
//             </h1>
//             <p className="text-gray-600">Manage add-on categories and options for menu items</p>
//           </div>
//           <div className="flex space-x-2">
//             <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button className="bg-red-500 hover:bg-red-600" onClick={resetCategoryForm}>
//                   <Plus className="mr-2 h-4 w-4" />
//                   Add Category
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="sm:max-w-[500px]">
//                 <DialogHeader>
//                   <DialogTitle>Add New Add-on Category</DialogTitle>
//                   <DialogDescription>Create a new add-on category with options</DialogDescription>
//                 </DialogHeader>
//                 <div className="grid gap-4 py-4">
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="categoryName" className="text-right">
//                       Name *
//                     </Label>
//                     <Input
//                       id="categoryName"
//                       value={categoryFormData.name}
//                       onChange={(e) => setCategoryFormData((prev) => ({ ...prev, name: e.target.value }))}
//                       className="col-span-3"
//                       placeholder="e.g., Spice Level"
//                     />
//                   </div>
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="categoryType" className="text-right">
//                       Type
//                     </Label>
//                     <Select
//                       value={categoryFormData.type}
//                       onValueChange={(value: "single" | "multiple") =>
//                         setCategoryFormData((prev) => ({ ...prev, type: value }))
//                       }
//                     >
//                       <SelectTrigger className="col-span-3">
//                         <SelectValue />
//                       </SelectTrigger>
//                       <SelectContent>
//                         <SelectItem value="single">Single Selection</SelectItem>
//                         <SelectItem value="multiple">Multiple Selection</SelectItem>
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   {categoryFormData.type === "multiple" && (
//                     <div className="grid grid-cols-4 items-center gap-4">
//                       <Label htmlFor="maxSelections" className="text-right">
//                         Max Selections
//                       </Label>
//                       <Input
//                         id="maxSelections"
//                         type="number"
//                         min="1"
//                         value={categoryFormData.maxSelections}
//                         onChange={(e) =>
//                           setCategoryFormData((prev) => ({
//                             ...prev,
//                             maxSelections: Number.parseInt(e.target.value) || 1,
//                           }))
//                         }
//                         className="col-span-3"
//                       />
//                     </div>
//                   )}
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="isRequired" className="text-right">
//                       Required
//                     </Label>
//                     <Switch
//                       id="isRequired"
//                       checked={categoryFormData.isRequired}
//                       onCheckedChange={(checked) => setCategoryFormData((prev) => ({ ...prev, isRequired: checked }))}
//                     />
//                   </div>
//                 </div>
//                 <DialogFooter>
//                   <Button type="submit" onClick={handleAddCategory} className="bg-red-500 hover:bg-red-600">
//                     Add Category
//                   </Button>
//                 </DialogFooter>
//               </DialogContent>
//             </Dialog>

//             <Dialog open={isOptionDialogOpen} onOpenChange={setIsOptionDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button
//                   variant="outline"
//                   className="border-yellow-500 text-yellow-600 hover:bg-yellow-50 bg-transparent"
//                   onClick={resetOptionForm}
//                 >
//                   <Plus className="mr-2 h-4 w-4" />
//                   Add Option
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="sm:max-w-[500px]">
//                 <DialogHeader>
//                   <DialogTitle>Add New Add-on Option</DialogTitle>
//                   <DialogDescription>Add an option to an existing category</DialogDescription>
//                 </DialogHeader>
//                 <div className="grid gap-4 py-4">
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="selectCategory" className="text-right">
//                       Category *
//                     </Label>
//                     <Select value={selectedCategoryForOption} onValueChange={setSelectedCategoryForOption}>
//                       <SelectTrigger className="col-span-3">
//                         <SelectValue placeholder="Select category" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {state.addOnCategories.map((category) => (
//                           <SelectItem key={category.id} value={category.id}>
//                             {category.name}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="optionName" className="text-right">
//                       Name *
//                     </Label>
//                     <Input
//                       id="optionName"
//                       value={optionFormData.name}
//                       onChange={(e) => setOptionFormData((prev) => ({ ...prev, name: e.target.value }))}
//                       className="col-span-3"
//                       placeholder="e.g., Level 1 (Mild)"
//                     />
//                   </div>
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="isPriceEnabled" className="text-right">
//                       Enable Price
//                     </Label>
//                     <Switch
//                       id="isPriceEnabled"
//                       checked={optionFormData.isPriceEnabled}
//                       onCheckedChange={(checked) => setOptionFormData((prev) => ({ ...prev, isPriceEnabled: checked }))}
//                     />
//                   </div>
//                   {optionFormData.isPriceEnabled && (
//                     <div className="grid grid-cols-4 items-center gap-4">
//                       <Label htmlFor="optionPrice" className="text-right">
//                         Price
//                       </Label>
//                       <Input
//                         id="optionPrice"
//                         type="number"
//                         step="0.01"
//                         value={optionFormData.price}
//                         onChange={(e) => setOptionFormData((prev) => ({ ...prev, price: e.target.value }))}
//                         className="col-span-3"
//                         placeholder="0.00"
//                       />
//                     </div>
//                   )}
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Label htmlFor="isDefault" className="text-right">
//                       Default Option
//                     </Label>
//                     <Switch
//                       id="isDefault"
//                       checked={optionFormData.isDefault}
//                       onCheckedChange={(checked) => setOptionFormData((prev) => ({ ...prev, isDefault: checked }))}
//                     />
//                   </div>
//                 </div>
//                 <DialogFooter>
//                   <Button type="submit" onClick={handleAddOption} className="bg-yellow-500 hover:bg-yellow-600">
//                     Add Option
//                   </Button>
//                 </DialogFooter>
//               </DialogContent>
//             </Dialog>
//           </div>
//         </div>

//         {/* Categories List */}
//         <div className="space-y-4">
//           {state.addOnCategories.length === 0 ? (
//             <Card className="border-2 border-dashed border-gray-300">
//               <CardContent className="p-12 text-center">
//                 <Settings className="mx-auto h-12 w-12 text-gray-400" />
//                 <h3 className="mt-2 text-sm font-medium text-gray-900">No add-on categories</h3>
//                 <p className="mt-1 text-sm text-gray-500">Get started by creating your first add-on category.</p>
//               </CardContent>
//             </Card>
//           ) : (
//             state.addOnCategories.map((category) => (
//               <Card key={category.id} className="border-2 border-red-200 bg-white">
//                 <CardHeader className="bg-gradient-to-r from-red-500 to-yellow-500 text-white">
//                   <CardTitle className="flex items-center justify-between">
//                     <div className="flex items-center space-x-2">
//                       <Tag className="h-5 w-5" />
//                       <span>{category.name}</span>
//                       <Badge variant="secondary" className="bg-white text-red-600">
//                         {category.type === "single" ? "Single" : "Multiple"}
//                       </Badge>
//                       {category.isRequired && (
//                         <Badge variant="secondary" className="bg-yellow-200 text-yellow-800">
//                           Required
//                         </Badge>
//                       )}
//                       {category.maxSelections && (
//                         <Badge variant="secondary" className="bg-blue-200 text-blue-800">
//                           Max: {category.maxSelections}
//                         </Badge>
//                       )}
//                     </div>
//                     <div className="flex space-x-2">
//                       <Button
//                         size="sm"
//                         variant="outline"
//                         onClick={() => openEditCategoryDialog(category)}
//                         className="text-white border-white hover:bg-white hover:text-red-500 bg-transparent h-6"
//                       >
//                         <Edit className="h-3 w-3" />
//                       </Button>
//                       <Button
//                         size="sm"
//                         variant="outline"
//                         onClick={() => handleDeleteCategory(category.id, category.name)}
//                         className="text-white border-white hover:bg-white hover:text-red-500 bg-transparent h-6"
//                       >
//                         <Trash2 className="h-3 w-3" />
//                       </Button>
//                     </div>
//                   </CardTitle>
//                 </CardHeader>
//                 <CardContent className="p-6">
//                   {category.options.length === 0 ? (
//                     <div className="text-center py-8 text-gray-500">
//                       <List className="mx-auto h-8 w-8 mb-2" />
//                       <p>No options added yet</p>
//                     </div>
//                   ) : (
//                     <Table>
//                       <TableHeader>
//                         <TableRow>
//                           <TableHead>Option Name</TableHead>
//                           <TableHead>Price</TableHead>
//                           <TableHead>Status</TableHead>
//                           <TableHead>Actions</TableHead>
//                         </TableRow>
//                       </TableHeader>
//                       <TableBody>
//                         {category.options.map((option) => (
//                           <TableRow key={option.id}>
//                             <TableCell className="font-medium">
//                               {option.name}
//                               {option.isDefault && (
//                                 <Badge variant="secondary" className="ml-2 text-xs">
//                                   Default
//                                 </Badge>
//                               )}
//                             </TableCell>
//                             <TableCell>
//                               {option.isPriceEnabled ? (
//                                 <span className="font-semibold text-green-600">₹{option.price.toFixed(2)}</span>
//                               ) : (
//                                 <Badge variant="secondary" className="text-xs">
//                                   Free
//                                 </Badge>
//                               )}
//                             </TableCell>
//                             <TableCell>
//                               <Badge variant={option.isPriceEnabled ? "default" : "secondary"} className="text-xs">
//                                 {option.isPriceEnabled ? "Paid" : "Free"}
//                               </Badge>
//                             </TableCell>
//                             <TableCell>
//                               <div className="flex space-x-2">
//                                 <Button
//                                   size="sm"
//                                   variant="outline"
//                                   onClick={() => openEditOptionDialog(category.id, option)}
//                                   className="h-6 text-xs border-blue-200 hover:bg-blue-50"
//                                 >
//                                   <Edit className="h-3 w-3" />
//                                 </Button>
//                                 <Button
//                                   size="sm"
//                                   variant="outline"
//                                   onClick={() => handleDeleteOption(category.id, option.id, option.name)}
//                                   className="h-6 text-xs text-red-600 hover:text-red-700 border-red-200"
//                                 >
//                                   <Trash2 className="h-3 w-3" />
//                                 </Button>
//                               </div>
//                             </TableCell>
//                           </TableRow>
//                         ))}
//                       </TableBody>
//                     </Table>
//                   )}
//                 </CardContent>
//               </Card>
//             ))
//           )}
//         </div>
//       </div>

//       {/* Edit Category Dialog */}
//       <Dialog open={isEditCategoryDialogOpen} onOpenChange={setIsEditCategoryDialogOpen}>
//         <DialogContent className="sm:max-w-[500px]">
//           <DialogHeader>
//             <DialogTitle>Edit Add-on Category</DialogTitle>
//             <DialogDescription>Update the add-on category details</DialogDescription>
//           </DialogHeader>
//           <div className="grid gap-4 py-4">
//             <div className="grid grid-cols-4 items-center gap-4">
//               <Label htmlFor="editCategoryName" className="text-right">
//                 Name *
//               </Label>
//               <Input
//                 id="editCategoryName"
//                 value={categoryFormData.name}
//                 onChange={(e) => setCategoryFormData((prev) => ({ ...prev, name: e.target.value }))}
//                 className="col-span-3"
//               />
//             </div>
//             <div className="grid grid-cols-4 items-center gap-4">
//               <Label htmlFor="editCategoryType" className="text-right">
//                 Type
//               </Label>
//               <Select
//                 value={categoryFormData.type}
//                 onValueChange={(value: "single" | "multiple") =>
//                   setCategoryFormData((prev) => ({ ...prev, type: value }))
//                 }
//               >
//                 <SelectTrigger className="col-span-3">
//                   <SelectValue />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="single">Single Selection</SelectItem>
//                   <SelectItem value="multiple">Multiple Selection</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>
//             {categoryFormData.type === "multiple" && (
//               <div className="grid grid-cols-4 items-center gap-4">
//                 <Label htmlFor="editMaxSelections" className="text-right">
//                   Max Selections
//                 </Label>
//                 <Input
//                   id="editMaxSelections"
//                   type="number"
//                   min="1"
//                   value={categoryFormData.maxSelections}
//                   onChange={(e) =>
//                     setCategoryFormData((prev) => ({
//                       ...prev,
//                       maxSelections: Number.parseInt(e.target.value) || 1,
//                     }))
//                   }
//                   className="col-span-3"
//                 />
//               </div>
//             )}
//             <div className="grid grid-cols-4 items-center gap-4">
//               <Label htmlFor="editIsRequired" className="text-right">
//                 Required
//               </Label>
//               <Switch
//                 id="editIsRequired"
//                 checked={categoryFormData.isRequired}
//                 onCheckedChange={(checked) => setCategoryFormData((prev) => ({ ...prev, isRequired: checked }))}
//               />
//             </div>
//           </div>
//           <DialogFooter>
//             <Button type="submit" onClick={handleEditCategory} className="bg-red-500 hover:bg-red-600">
//               Update Category
//             </Button>
//           </DialogFooter>
//         </DialogContent>
//       </Dialog>

//       {/* Edit Option Dialog */}
//       <Dialog open={isEditOptionDialogOpen} onOpenChange={setIsEditOptionDialogOpen}>
//         <DialogContent className="sm:max-w-[500px]">
//           <DialogHeader>
//             <DialogTitle>Edit Add-on Option</DialogTitle>
//             <DialogDescription>Update the add-on option details</DialogDescription>
//           </DialogHeader>
//           <div className="grid gap-4 py-4">
//             <div className="grid grid-cols-4 items-center gap-4">
//               <Label htmlFor="editOptionName" className="text-right">
//                 Name *
//               </Label>
//               <Input
//                 id="editOptionName"
//                 value={optionFormData.name}
//                 onChange={(e) => setOptionFormData((prev) => ({ ...prev, name: e.target.value }))}
//                 className="col-span-3"
//               />
//             </div>
//             <div className="grid grid-cols-4 items-center gap-4">
//               <Label htmlFor="editIsPriceEnabled" className="text-right">
//                 Enable Price
//               </Label>
//               <Switch
//                 id="editIsPriceEnabled"
//                 checked={optionFormData.isPriceEnabled}
//                 onCheckedChange={(checked) => setOptionFormData((prev) => ({ ...prev, isPriceEnabled: checked }))}
//               />
//             </div>
//             {optionFormData.isPriceEnabled && (
//               <div className="grid grid-cols-4 items-center gap-4">
//                 <Label htmlFor="editOptionPrice" className="text-right">
//                   Price
//                 </Label>
//                 <Input
//                   id="editOptionPrice"
//                   type="number"
//                   step="0.01"
//                   value={optionFormData.price}
//                   onChange={(e) => setOptionFormData((prev) => ({ ...prev, price: e.target.value }))}
//                   className="col-span-3"
//                 />
//               </div>
//             )}
//             <div className="grid grid-cols-4 items-center gap-4">
//               <Label htmlFor="editIsDefault" className="text-right">
//                 Default Option
//               </Label>
//               <Switch
//                 id="editIsDefault"
//                 checked={optionFormData.isDefault}
//                 onCheckedChange={(checked) => setOptionFormData((prev) => ({ ...prev, isDefault: checked }))}
//               />
//             </div>
//           </div>
//           <DialogFooter>
//             <Button type="submit" onClick={handleEditOption} className="bg-yellow-500 hover:bg-yellow-600">
//               Update Option
//             </Button>
//           </DialogFooter>
//         </DialogContent>
//       </Dialog>
//     </div>
//   )
// }

// export default AddOnManagement
