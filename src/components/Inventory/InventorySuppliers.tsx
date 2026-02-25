// src/components/inventory/InventorySuppliers.tsx
"use client";

import React from "react"

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  Phone,
  MapPin,
  Building,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Filter,
  Download,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  IndianRupee,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import {
  supplierService,
  type Supplier,
  type SupplierPaymentSummary,
} from "../../services/supplierService";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";

export const InventorySuppliers: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [displayedSuppliers, setDisplayedSuppliers] = useState<Supplier[]>([]);

  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(
    null
  );

  // Payment states
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [loadingPayments, setLoadingPayments] = useState<Set<number>>(
    new Set()
  );
  const [supplierPaymentData, setSupplierPaymentData] = useState<
    Map<number, SupplierPaymentSummary>
  >(new Map());

  // Payment form state
  const [paymentForm, setPaymentForm] = useState({
    paymentId: 0,
    supplierId: 0,
    supplierName: "",
    paymentDate: new Date().toISOString().split("T")[0],
    amountPaid: 0,
    paymentMethod: "UPI",
    transactionRef: `TXN-${Date.now()}`,
    remarks: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    companyId: 1,
  });

  // Form state
  const [formData, setFormData] = useState({
    supplierId: 0,
    supplierCode: "",
    name: "",
    contactName: "",
    phone: "",
    email: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    termsInDays: 30,
    defaultPayment: "UPI",
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    companyId: 1,
  });

  // Form errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>(
    {}
  );

  // Metrics state
  const [metrics, setMetrics] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    avgTerms: 0,
    totalPending: 0,
  });

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchTerm) params.search = searchTerm;
      if (statusFilter !== "all") {
        params.isActive = statusFilter === "active";
      }

      const data = await supplierService.getSuppliers(params);
      setSuppliers(data);

      // Apply filters immediately
      applyFilters(data, searchTerm, statusFilter);

      // Calculate metrics
      const supplierMetrics = supplierService.calculateSupplierMetrics(data);

      setMetrics({
        total: supplierMetrics.totalSuppliers,
        active: supplierMetrics.activeSuppliers,
        inactive: supplierMetrics.inactiveSuppliers,
        avgTerms: supplierMetrics.avgPaymentTerms,
        totalPending: 0, // Will be calculated when payments are loaded
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to load suppliers",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (data: Supplier[], search: string, status: string) => {
    let filtered = data;

    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(
        (supplier) =>
          supplier.name.toLowerCase().includes(searchLower) ||
          supplier.contactName.toLowerCase().includes(searchLower) ||
          supplier.phone.includes(search) ||
          supplier.email.toLowerCase().includes(searchLower) ||
          supplier.supplierCode.toLowerCase().includes(searchLower)
      );
    }

    // Apply status filter
    if (status === "active") {
      filtered = filtered.filter((supplier) => supplier.isActive);
    } else if (status === "inactive") {
      filtered = filtered.filter((supplier) => !supplier.isActive);
    }

    setFilteredSuppliers(filtered);

    // Calculate total pages
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    setTotalPages(totalPages || 1);

    // Reset to page 1 if current page exceeds total pages
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }

    // Update displayed suppliers
    updateDisplayedSuppliers(filtered, currentPage);
  };

  const updateDisplayedSuppliers = (data: Supplier[], page: number) => {
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedData = data.slice(startIndex, endIndex);
    setDisplayedSuppliers(paginatedData);
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  // Update displayed suppliers when filtered suppliers or current page changes
  useEffect(() => {
    updateDisplayedSuppliers(filteredSuppliers, currentPage);
  }, [filteredSuppliers, currentPage, itemsPerPage]);

  const handleSearch = () => {
    applyFilters(suppliers, searchTerm, statusFilter);
    setCurrentPage(1); // Reset to first page when searching
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    applyFilters(suppliers, searchTerm, value);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleItemsPerPageChange = (value: string) => {
    const newItemsPerPage = parseInt(value);
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page when changing items per page

    // Recalculate total pages
    const totalPages = Math.ceil(filteredSuppliers.length / newItemsPerPage);
    setTotalPages(totalPages || 1);
  };

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      // Show all pages if total pages is less than or equal to max visible
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show ellipsis for large number of pages
      if (currentPage <= 3) {
        // Show first 4 pages and last page
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        // Show first page and last 4 pages
        pages.push(
          1,
          "...",
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages
        );
      } else {
        // Show first page, current page neighbors, and last page
        pages.push(
          1,
          "...",
          currentPage - 1,
          currentPage,
          currentPage + 1,
          "...",
          totalPages
        );
      }
    }

    return pages;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "termsInDays" || name === "companyId"
          ? parseInt(value) || 0
          : value,
    }));

    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handlePaymentInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setPaymentForm((prev) => ({
      ...prev,
      [name]: name === "amountPaid" ? parseFloat(value) || 0 : value,
    }));

    // Clear error for this field
    if (paymentErrors[name]) {
      setPaymentErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: name === "termsInDays" ? parseInt(value) || 0 : value,
    }));
  };

  const handlePaymentSelectChange = (name: string, value: string) => {
    setPaymentForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSwitchChange = (checked: boolean) => {
    setFormData((prev) => ({ ...prev, isActive: checked }));
  };

  const generateSupplierCode = () => {
    if (!formData.name.trim()) return;
    const code = supplierService.generateSupplierCode(formData.name);
    setFormData((prev) => ({ ...prev, supplierCode: code }));
  };

  const validateForm = (): boolean => {
    const validation = supplierService.validateSupplierData(formData);
    setFormErrors(validation.errors);
    return validation.isValid;
  };

  const validatePaymentForm = (): boolean => {
    const validation = supplierService.validatePaymentData(paymentForm);
    setPaymentErrors(validation.errors);
    return validation.isValid;
  };

  const handleEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormData({
      supplierId: supplier.supplierId,
      supplierCode: supplier.supplierCode,
      name: supplier.name,
      contactName: supplier.contactName,
      phone: supplier.phone,
      email: supplier.email,
      addressLine1: supplier.addressLine1,
      addressLine2: supplier.addressLine2,
      city: supplier.city,
      state: supplier.state,
      postalCode: supplier.postalCode,
      country: supplier.country,
      termsInDays: supplier.termsInDays,
      defaultPayment: supplier.defaultPayment,
      isActive: supplier.isActive,
      createdAt: supplier.createdAt,
      updatedAt: new Date().toISOString(),
      companyId: supplier.companyId,
    });
    setIsDialogOpen(true);
  };

  const handleAddPayment = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setPaymentForm({
      paymentId: 0,
      supplierId: supplier.supplierId,
      supplierName: supplier.name,
      paymentDate: new Date().toISOString().split("T")[0],
      amountPaid: 0,
      paymentMethod: "UPI",
      transactionRef: `TXN-${Date.now()}`,
      remarks: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      companyId: supplier.companyId,
    });
    setPaymentErrors({});
    setIsPaymentDialogOpen(true);
  };

  const handleExportPayments = async (supplier: Supplier) => {
    try {
      setLoading(true);
      let paymentData = supplierPaymentData.get(supplier.supplierId);

      // If payment data is not loaded, fetch it first
      if (!paymentData) {
        paymentData = await supplierService.getSupplierPaymentSummary(
          supplier.supplierId
        );
      }

      const allPayments = paymentData.payments.$values || [];

      // Prepare data for Excel
      const exportData = allPayments.map((payment: { paymentDate: string; amountPaid: number; paymentMethod: any; transactionRef: any; paymentStatus: any; remarks: any; }) => ({
        "Payment Date": supplierService.formatDate(payment.paymentDate),
        "Amount Paid": supplierService.formatCurrency(payment.amountPaid),
        "Payment Method": payment.paymentMethod,
        "Transaction Ref": payment.transactionRef,
        "Payment Status": payment.paymentStatus || "Completed",
        Remarks: payment.remarks,
      }));

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Add summary information
      const summaryData = [
        [`Shop Name: ${supplier.name}`],
        [`Vendor Name: ${supplier.contactName}`],
        [
          `Total Orders: ${supplierService.formatCurrency(
            paymentData.totalPurchaseOrderAmount
          )}`,
        ],
        [
          `Total Paid Amount: ${supplierService.formatCurrency(
            paymentData.totalPaidAmount
          )}`,
        ],

        [],
        ["Payment History:"],
      ];

      XLSX.utils.sheet_add_aoa(ws, summaryData, { origin: -1 });

      // Add to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Payment History");

      // Download
      XLSX.writeFile(
        wb,
        `Payment_History_${supplier.name}_${
          new Date().toISOString().split("T")[0]
        }.xlsx`
      );

      toast({
        title: "Success",
        description: "Payment history exported successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to export payment history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingSupplier(null);
    setFormData({
      supplierId: 0,
      supplierCode: "",
      name: "",
      contactName: "",
      phone: "",
      email: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "India",
      termsInDays: 30,
      defaultPayment: "UPI",
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      companyId: 1,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the form",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      if (editingSupplier) {
        // Update existing supplier
        await supplierService.updateSupplier(
          editingSupplier.supplierId,
          formData
        );
        toast({
          title: "Success",
          description: "Supplier updated successfully",
        });
      } else {
        // Create new supplier
        const supplierData = { ...formData };
        if (!supplierData.supplierCode.trim()) {
          supplierData.supplierCode = supplierService.generateSupplierCode(
            supplierData.name
          );
        }

        await supplierService.createSupplier(supplierData);
        toast({
          title: "Success",
          description: "Supplier created successfully",
        });
      }
      setIsDialogOpen(false);
      await fetchSuppliers(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.userMessage ||
          `Failed to ${editingSupplier ? "update" : "create"} supplier`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPayment = async () => {
    if (!validatePaymentForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the payment form",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      await supplierService.createPayment(paymentForm);
      toast({
        title: "Success",
        description: "Payment recorded successfully",
      });
      setIsPaymentDialogOpen(false);

      // Clear form
      setPaymentForm({
        paymentId: 0,
        supplierId: 0,
        supplierName: "",
        paymentDate: new Date().toISOString().split("T")[0],
        amountPaid: 0,
        paymentMethod: "UPI",
        transactionRef: `TXN-${Date.now()}`,
        remarks: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        companyId: 1,
      });

      // Refresh supplier data and payment data
      await fetchSuppliers();

      // Refresh payment data for expanded row if open
      if (selectedSupplier && expandedRows.has(selectedSupplier.supplierId)) {
        await toggleRowExpansion(selectedSupplier.supplierId);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to record payment",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (supplierId: number) => {
    if (
      !confirm(
        "Are you sure you want to delete this supplier? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      await supplierService.deleteSupplier(supplierId);
      toast({
        title: "Success",
        description: "Supplier deleted successfully",
      });
      await fetchSuppliers(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to delete supplier",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (supplierId: number) => {
    try {
      setLoading(true);
      await supplierService.toggleSupplierStatus(supplierId);
      toast({
        title: "Success",
        description: "Supplier status updated",
      });
      await fetchSuppliers(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.userMessage || "Failed to update supplier status",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleRowExpansion = async (supplierId: number) => {
    const newExpandedRows = new Set(expandedRows);

    if (expandedRows.has(supplierId)) {
      // Collapse the row
      newExpandedRows.delete(supplierId);
    } else {
      // Expand the row and load payment data
      newExpandedRows.add(supplierId);
      setLoadingPayments((prev) => new Set(prev).add(supplierId));

      try {
        console.log(`Loading payment summary for supplier ${supplierId}...`);
        const paymentData = await supplierService.getSupplierPaymentSummary(
          supplierId
        );

        // Add this debug log
        console.log("Received payment data:", paymentData);
        console.log("Payments array:", paymentData.payments?.$values);
        console.log("Payments count:", paymentData.payments?.$values?.length);
        setSupplierPaymentData((prev) => {
          const updated = new Map(prev);
          updated.set(supplierId, paymentData);
          return updated;
        });

        // Update total pending in metrics
        setMetrics((prev) => ({
          ...prev,
          totalPending: prev.totalPending + paymentData.pendingAmount,
        }));
      } catch (error: any) {
        console.error("Error loading payment data:", error);
        toast({
          title: "Error",
          description: error.userMessage || "Failed to load payment details",
          variant: "destructive",
        });
        // If error, remove from expanded rows
        newExpandedRows.delete(supplierId);
      } finally {
        setLoadingPayments((prev) => {
          const updated = new Set(prev);
          updated.delete(supplierId);
          return updated;
        });
      }
    }

    setExpandedRows(newExpandedRows);
  };

  const handleExport = () => {
    // Export all filtered suppliers
    const exportData = filteredSuppliers.map((s) => ({
      "Shop Name": s.name,
      "Vendor Name": s.contactName,
      Phone: s.phone.replace(/\D/g, ""),
      Address: `${s.addressLine1}, ${s.city}`,
      Status: s.isActive ? "Active" : "Inactive",
      Terms: `${s.termsInDays} days`,
      "Payment Method": s.defaultPayment,
    }));

    // Create workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);

    // Add to workbook
    XLSX.utils.book_append_sheet(wb, ws, "Suppliers");

    // Download
    XLSX.writeFile(
      wb,
      `Suppliers_${new Date().toISOString().split("T")[0]}.xlsx`
    );

    toast({
      title: "Export Started",
      description: "Supplier data exported successfully",
    });
  };

  const formatPhoneSimple = (phone: string): string => {
    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, "");
    return cleaned || phone;
  };

  return (
   <div className="w-full overflow-x-hidden flex flex-col">

      <div className="space-y-6 flex-1 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Supplier Management
          </h2>
          <p className="text-gray-600">
            Manage vendor and supplier information
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchSuppliers} disabled={loading}>
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleExport} disabled={loading}>
            <Download className="h-4 w-4 mr-2" />
            Export All
          </Button>
          <Button
            className="bg-gradient-to-r from-red-500 to-yellow-500 hover:opacity-90"
            onClick={handleAddNew}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Supplier
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5 ">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Suppliers</p>
                <h3 className="text-2xl font-bold">{metrics.total}</h3>
              </div>
              <Building className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active</p>
                <h3 className="text-2xl font-bold text-green-600">
                  {metrics.active}
                </h3>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Inactive</p>
                <h3 className="text-2xl font-bold text-gray-600">
                  {metrics.inactive}
                </h3>
              </div>
              <XCircle className="h-8 w-8 text-gray-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg Payment Terms</p>
                <h3 className="text-2xl font-bold">{metrics.avgTerms} days</h3>
              </div>
              <Calendar className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by shop name or vendor name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <Select
                  value={statusFilter}
                  onValueChange={handleStatusFilterChange}
                >
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active Only</SelectItem>
                    <SelectItem value="inactive">Inactive Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSearch} disabled={loading}>
                Apply Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Suppliers Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span>Suppliers ({filteredSuppliers.length})</span>
              <Badge variant={loading ? "secondary" : "outline"}>
                {loading
                  ? "Loading..."
                  : `Showing ${displayedSuppliers.length} of ${filteredSuppliers.length}`}
              </Badge>
            </div>
            <div className="flex items-center gap-2 p-3">
              <span className="text-sm text-gray-500">Rows per page:</span>
              <Select
                value={itemsPerPage.toString()}
                onValueChange={handleItemsPerPageChange}
              >
                <SelectTrigger className="w-[80px]">
                  <SelectValue placeholder="10" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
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
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Shop Name</TableHead>
                  <TableHead>Vendor Name & Contact</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Pending Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && !displayedSuppliers.length ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
                        <p className="text-gray-500">Loading suppliers...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : displayedSuppliers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-gray-500"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Building className="h-12 w-12 text-gray-300" />
                        <p>No suppliers found</p>
                        <Button
                          variant="outline"
                          onClick={handleAddNew}
                          size="sm"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add First Supplier
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayedSuppliers.map((supplier) => {
                    const isExpanded = expandedRows.has(supplier.supplierId);
                    const isLoading = loadingPayments.has(supplier.supplierId);
                    const paymentData = supplierPaymentData.get(
                      supplier.supplierId
                    );

                    return (
                      <>
                        <TableRow
                          key={supplier.supplierId}
                          className="hover:bg-gray-50"
                        >
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                toggleRowExpansion(supplier.supplierId)
                              }
                              disabled={isLoading}
                            >
                              {isLoading ? (
                                <RefreshCw className="h-4 w-4 animate-spin" />
                              ) : isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          </TableCell>
                          <TableCell>
                            <div className="font-bold text-lg">
                              {supplier.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-bold text-lg">
                                {supplier.contactName}
                              </div>
                              <div className="flex items-center gap-1 text-gray-600">
                                <Phone className="h-3 w-3" />
                                <span className="text-sm">
                                  {formatPhoneSimple(supplier.phone)}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <MapPin className="h-4 w-4 text-gray-400" />
                                <span className="text-sm">
                                  {supplier.addressLine1}
                                </span>
                              </div>
                              <div className="text-xs text-gray-500 ml-5">
                                {supplier.city}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-red-600">
                                {(supplier.pendingAmount || 0).toLocaleString(
                                  "en-IN"
                                )}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Badge
                                variant={
                                  supplier.isActive ? "default" : "secondary"
                                }
                                className="text-sm px-3 py-1"
                              >
                                {supplier.isActive ? "Active" : "Inactive"}
                              </Badge>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() =>
                                  handleToggleStatus(supplier.supplierId)
                                }
                                disabled={loading}
                                title="Toggle Status"
                                className="h-8 w-8"
                              >
                                {supplier.isActive ? (
                                  <ToggleRight className="h-6 w-6 text-green-600" />
                                ) : (
                                  <ToggleLeft className="h-6 w-6 text-gray-400" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleAddPayment(supplier)}
                                title="Add Payment"
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleExportPayments(supplier)}
                                title="Export Payments"
                              >
                                <FileSpreadsheet className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEdit(supplier)}
                                disabled={loading}
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              {/* <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-600 hover:text-red-700"
                                onClick={() =>
                                  handleDelete(supplier.supplierId)
                                }
                                disabled={loading}
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button> */}
                            </div>
                          </TableCell>
                        </TableRow>

                        {/* Expanded row for payment details */}
                        {isExpanded && paymentData && (
                          <TableRow>
                            <TableCell colSpan={7} className="bg-gray-50 p-0">
                              <div className="p-4 border-t">
                                <div className="mb-4">
                                  <h4 className="font-semibold mb-2">
                                    Payment Summary
                                  </h4>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Card>
                                      <CardContent className="pt-4">
                                        <div className="text-center">
                                          <p className="text-sm text-gray-500">
                                            Total Orders
                                          </p>
                                          <p className="text-2xl font-bold">
                                            {supplierService.formatCurrency(
                                              paymentData.totalPurchaseOrderAmount
                                            )}
                                          </p>
                                        </div>
                                      </CardContent>
                                    </Card>
                                    <Card>
                                      <CardContent className="pt-4">
                                        <div className="text-center">
                                          <p className="text-sm text-gray-500">
                                            Total Paid
                                          </p>
                                          <p className="text-2xl font-bold text-green-600">
                                            {supplierService.formatCurrency(
                                              paymentData.totalPaidAmount
                                            )}
                                          </p>
                                        </div>
                                      </CardContent>
                                    </Card>
                                    {/* <Card>
                                      <CardContent className="pt-4">
                                        <div className="text-center">
                                          <p className="text-sm text-gray-500">
                                            Pending Amount
                                          </p>
                                          <p className="text-2xl font-bold text-red-600">
                                            {supplierService.formatCurrency(
                                              paymentData.pendingAmount
                                            )}
                                          </p>
                                        </div>
                                      </CardContent>
                                    </Card> */}
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <div className="flex items-center justify-between mb-2">
                                    <h4 className="font-semibold">
                                      Recent Payments
                                    </h4>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleAddPayment(supplier)}
                                    >
                                      <Plus className="h-4 w-4 mr-2" />
                                      Add Payment
                                    </Button>
                                  </div>

                                  {/* Updated condition to be more robust */}
                                  {paymentData.payments &&
                                  paymentData.payments.$values &&
                                  paymentData.payments.$values.length > 0 ? (
                                    <div className="border rounded-lg overflow-hidden">
                                      <div className="max-h-60 overflow-y-auto">
                                        <Table>
                                          <TableHeader className="sticky top-0 bg-white">
                                            <TableRow>
                                              <TableHead>Date</TableHead>
                                              <TableHead>Amount</TableHead>
                                              <TableHead>Method</TableHead>
                                              <TableHead>Status</TableHead>
                                              <TableHead>Reference</TableHead>
                                            </TableRow>
                                          </TableHeader>
                                          <TableBody>
                                            {/* Reverse the array to show most recent first */}
                                            {[...paymentData.payments.$values]
                                              .sort(
                                                (a, b) =>
                                                  new Date(
                                                    b.paymentDate
                                                  ).getTime() -
                                                  new Date(
                                                    a.paymentDate
                                                  ).getTime()
                                              )
                                              .slice(0, 10) // Show only last 10 payments
                                              .map((payment: any) => (
                                                <TableRow
                                                  key={payment.paymentId}
                                                >
                                                  <TableCell>
                                                    {supplierService.formatDate(
                                                      payment.paymentDate
                                                    )}
                                                  </TableCell>
                                                  <TableCell className="font-medium">
                                                    {supplierService.formatCurrency(
                                                      payment.amountPaid
                                                    )}
                                                  </TableCell>
                                                  <TableCell>
                                                    <Badge variant="outline">
                                                      {payment.paymentMethod}
                                                    </Badge>
                                                  </TableCell>
                                                  <TableCell>
                                                    <Badge
                                                      className={supplierService.getPaymentStatusColor(
                                                        payment.paymentStatus ||
                                                          "Completed"
                                                      )}
                                                    >
                                                      {payment.paymentStatus ||
                                                        "Completed"}
                                                    </Badge>
                                                  </TableCell>
                                                  <TableCell className="text-sm text-gray-500">
                                                    {payment.transactionRef}
                                                  </TableCell>
                                                </TableRow>
                                              ))}
                                          </TableBody>
                                        </Table>
                                      </div>
                                      <div className="p-2 text-center text-sm text-gray-500 border-t">
                                        Total{" "}
                                        {paymentData.payments.$values.length}{" "}
                                        payments
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-center py-8 text-gray-500">
                                      <p>No payment history available</p>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="mt-2 bg-transparent"
                                        onClick={() =>
                                          handleAddPayment(supplier)
                                        }
                                      >
                                        <Plus className="h-4 w-4 mr-2" />
                                        Add First Payment
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination - Centered */}
          {filteredSuppliers.length > 0 && (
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
                    )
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

      {/* Add/Edit Supplier Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingSupplier ? "Edit Supplier" : "Add New Supplier"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Supplier Code */}
            <div className="space-y-2">
              <Label htmlFor="supplierCode">
                Supplier Code *
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="ml-2 text-xs"
                  onClick={generateSupplierCode}
                  disabled={!formData.name.trim()}
                >
                  Generate Code
                </Button>
              </Label>
              <Input
                id="supplierCode"
                name="supplierCode"
                value={formData.supplierCode}
                onChange={handleInputChange}
                className={formErrors.supplierCode ? "border-red-500" : ""}
                required
              />
              {formErrors.supplierCode && (
                <p className="text-sm text-red-500">
                  {formErrors.supplierCode}
                </p>
              )}
            </div>

            {/* Name - Shop Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Shop Name *</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className={formErrors.name ? "border-red-500" : ""}
                required
              />
              {formErrors.name && (
                <p className="text-sm text-red-500">{formErrors.name}</p>
              )}
            </div>

            {/* Contact Name - Vendor Name */}
            <div className="space-y-2">
              <Label htmlFor="contactName">Vendor Name *</Label>
              <Input
                id="contactName"
                name="contactName"
                value={formData.contactName}
                onChange={handleInputChange}
                className={formErrors.contactName ? "border-red-500" : ""}
                required
              />
              {formErrors.contactName && (
                <p className="text-sm text-red-500">{formErrors.contactName}</p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className={formErrors.phone ? "border-red-500" : ""}
                required
              />
              {formErrors.phone && (
                <p className="text-sm text-red-500">{formErrors.phone}</p>
              )}
            </div>

            {/* Email - Optional */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                className={formErrors.email ? "border-red-500" : ""}
              />
              {formErrors.email && (
                <p className="text-sm text-red-500">{formErrors.email}</p>
              )}
            </div>

            {/* Default Payment */}
            <div className="space-y-2">
              <Label htmlFor="defaultPayment">Default Payment Method</Label>
              <Select
                value={formData.defaultPayment}
                onValueChange={(value) =>
                  handleSelectChange("defaultPayment", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="Credit Card">Credit Card</SelectItem>
                  <SelectItem value="Debit Card">Debit Card</SelectItem>
                  <SelectItem value="Online Payment">Online Payment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Address Line 1 */}
            <div className="space-y-2">
              <Label htmlFor="addressLine1">Address *</Label>
              <Input
                id="addressLine1"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleInputChange}
                className={formErrors.addressLine1 ? "border-red-500" : ""}
                required
              />
              {formErrors.addressLine1 && (
                <p className="text-sm text-red-500">
                  {formErrors.addressLine1}
                </p>
              )}
            </div>

            {/* Address Line 2 - Optional */}
            <div className="space-y-2">
              <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
              <Input
                id="addressLine2"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleInputChange}
              />
            </div>

            {/* City */}
            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                className={formErrors.city ? "border-red-500" : ""}
                required
              />
              {formErrors.city && (
                <p className="text-sm text-red-500">{formErrors.city}</p>
              )}
            </div>

            {/* State */}
            <div className="space-y-2">
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
                className={formErrors.state ? "border-red-500" : ""}
                required
              />
              {formErrors.state && (
                <p className="text-sm text-red-500">{formErrors.state}</p>
              )}
            </div>

            {/* Postal Code */}
            <div className="space-y-2">
              <Label htmlFor="postalCode">Postal Code *</Label>
              <Input
                id="postalCode"
                name="postalCode"
                value={formData.postalCode}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Country */}
            <div className="space-y-2">
              <Label htmlFor="country">Country *</Label>
              <Select
                value={formData.country}
                onValueChange={(value) => handleSelectChange("country", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="India">India</SelectItem>
                  <SelectItem value="USA">United States</SelectItem>
                  <SelectItem value="UK">United Kingdom</SelectItem>
                  <SelectItem value="Canada">Canada</SelectItem>
                  <SelectItem value="Australia">Australia</SelectItem>
                  <SelectItem value="Germany">Germany</SelectItem>
                  <SelectItem value="France">France</SelectItem>
                  <SelectItem value="Japan">Japan</SelectItem>
                  <SelectItem value="China">China</SelectItem>
                </SelectContent>
              </Select>
              {formErrors.country && (
                <p className="text-sm text-red-500">{formErrors.country}</p>
              )}
            </div>

            {/* Terms in Days */}
            <div className="space-y-2">
              <Label htmlFor="termsInDays">Payment Terms (Days) *</Label>
              <Select
                value={formData.termsInDays.toString()}
                onValueChange={(value) =>
                  handleSelectChange("termsInDays", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select terms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Immediate (0 days)</SelectItem>
                  <SelectItem value="7">7 Days</SelectItem>
                  <SelectItem value="15">15 Days</SelectItem>
                  <SelectItem value="30">30 Days</SelectItem>
                  <SelectItem value="45">45 Days</SelectItem>
                  <SelectItem value="60">60 Days</SelectItem>
                  <SelectItem value="90">90 Days</SelectItem>
                </SelectContent>
              </Select>
              {formErrors.termsInDays && (
                <p className="text-sm text-red-500">{formErrors.termsInDays}</p>
              )}
            </div>

            {/* Company ID */}
            <div className="space-y-2">
              <Label htmlFor="companyId">Company ID *</Label>
              <Input
                id="companyId"
                name="companyId"
                type="number"
                min="1"
                value={formData.companyId}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Status */}
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={handleSwitchChange}
              />
              <Label htmlFor="isActive" className="cursor-pointer">
                Active Supplier
              </Label>
            </div>
          </div>

          <DialogFooter className="gap-3">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading}
              className="bg-gradient-to-r from-red-500 to-yellow-500 hover:opacity-90"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : editingSupplier ? (
                "Update Supplier"
              ) : (
                "Create Supplier"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Payment</DialogTitle>
            <p className="text-sm text-gray-500">
              Record payment for {selectedSupplier?.name}
            </p>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="paymentDate">Payment Date *</Label>
                <Input
                  id="paymentDate"
                  name="paymentDate"
                  type="date"
                  value={paymentForm.paymentDate}
                  onChange={handlePaymentInputChange}
                  className={paymentErrors.paymentDate ? "border-red-500" : ""}
                  required
                />
                {paymentErrors.paymentDate && (
                  <p className="text-sm text-red-500">
                    {paymentErrors.paymentDate}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="amountPaid">Amount *</Label>
                <Input
                  id="amountPaid"
                  name="amountPaid"
                  type="number"
                  min="1"
                  step="0.01"
                  value={paymentForm.amountPaid}
                  onChange={handlePaymentInputChange}
                  className={paymentErrors.amountPaid ? "border-red-500" : ""}
                  required
                />
                {paymentErrors.amountPaid && (
                  <p className="text-sm text-red-500">
                    {paymentErrors.amountPaid}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentMethod">Payment Method *</Label>
              <Select
                value={paymentForm.paymentMethod}
                onValueChange={(value) =>
                  handlePaymentSelectChange("paymentMethod", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="Credit Card">Credit Card</SelectItem>
                  <SelectItem value="Debit Card">Debit Card</SelectItem>
                  <SelectItem value="Online Payment">Online Payment</SelectItem>
                </SelectContent>
              </Select>
              {paymentErrors.paymentMethod && (
                <p className="text-sm text-red-500">
                  {paymentErrors.paymentMethod}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="transactionRef">
                Transaction Reference (optional)
              </Label>
              <Input
                id="transactionRef"
                name="transactionRef"
                value={paymentForm.transactionRef}
                onChange={handlePaymentInputChange}
                className={paymentErrors.transactionRef ? "border-red-500" : ""}
              />
              {paymentErrors.transactionRef && (
                <p className="text-sm text-red-500">
                  {paymentErrors.transactionRef}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea
                id="remarks"
                name="remarks"
                value={paymentForm.remarks}
                onChange={handlePaymentInputChange}
                placeholder="Enter payment remarks or notes..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => setIsPaymentDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitPayment}
              disabled={loading}
              className="bg-gradient-to-r from-green-500 to-blue-500 hover:opacity-90"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                "Record Payment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
};
