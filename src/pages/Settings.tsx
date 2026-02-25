"use client";

import type React from "react";
import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Store,
  CreditCard,
  Bell,
  Printer,
  Wifi,
  Loader,
  CheckCircle,
  AlertCircle,
  Settings2,
} from "lucide-react";
import { companyService } from "../services/companyService";
import { getCompanyId } from "../api/api";

const Settings: React.FC = () => {
  const { toast } = useToast();

  // Company state from API
  const [companyData, setCompanyData] = useState({
    companyName: "",
    companyCode: "",
    domain: "",
    companyPrintingName: "",
    address: "",
    phoneNumber: "",
    gstpercentage: "",
    cgst: "",
    sgst: "",
    serviceTax: "",
    gstnumber: "",
    fssaiNo: "",
    companyLogo: "",
  });

  // Restaurant settings (combined with company data)
  const [restaurantSettings, setRestaurantSettings] = useState({
    name: "My Restaurant",
    address: "123 Main Street, City, State 12345",
    phone: "+91 9876543210",
    email: "info@myrestaurant.com",
    website: "www.myrestaurant.com",
    currency: "INR",
    timezone: "Asia/Kolkata",
    taxRate: "18",
    serviceCharge: "10",
  });

  const [availablePrinters, setAvailablePrinters] = useState<string[]>([]);
  const [agentOnline, setAgentOnline] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isSamplePrinting, setIsSamplePrinting] = useState(false);
  const [isSampleKOTPrinting, setIsSampleKOTPrinting] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [isLoadingCompanyData, setIsLoadingCompanyData] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);

  const [printerSettings, setPrinterSettings] = useState({
    // Printer selection
    billPrinterName: localStorage.getItem("billPrinterName") || "",
    billPrinterType: localStorage.getItem("billPrinterType") || "WINDOWS",

    kotPrinterName: localStorage.getItem("kotPrinterName") || "",
    kotPrinterType: localStorage.getItem("kotPrinterType") || "WINDOWS",
    
    // Auto print toggles
    autoPrint: localStorage.getItem("autoPrint") === "true" ? true : false,
    autoPrintKot: localStorage.getItem("autoPrintKot") === "true" ? true : false,
    
    // Paper width settings
    billPaperWidth: localStorage.getItem("billPaperWidth") || "48",
    kotPaperWidth: localStorage.getItem("kotPaperWidth") || "48",
    
    // Copy settings
    
    
    // Print quality
    printQuality: localStorage.getItem("printQuality") || "normal",
    
    // Character encoding
    encoding: localStorage.getItem("encoding") || "utf-8",
    
    // Print speed
    printSpeed: localStorage.getItem("printSpeed") || "normal",
  });

  const [paymentSettings, setPaymentSettings] = useState({
    cashEnabled: true,
    cardEnabled: true,
    upiEnabled: true,
    razorpayKey: "",
    paytmKey: "",
    phonePeKey: "",
  });

  const [notificationSettings, setNotificationSettings] = useState({
    orderNotifications: true,
    lowStockAlerts: true,
    dailyReports: true,
    emailNotifications: true,
    smsNotifications: false,
  });

  // Fetch company data on component mount
  useEffect(() => {
    fetchCompanyData();
  }, []);

  // Update your handleRemoveLogo function
  const handleRemoveLogo = async () => {
    try {
      const companyId = getCompanyId();
      if (!companyId) {
        toast({
          title: "Error",
          description: "Company ID not found. Please login again.",
          variant: "destructive",
        });
        return;
      }

      // First, get current company data
      const currentCompany = await companyService.getCompanyById(companyId);
      
      // Create update payload without logo
      const updateData = {
        CompanyId: parseInt(companyId),
        CompanyName: currentCompany.companyName,
        CompanyCode: currentCompany.companyCode,
        Domain: currentCompany.domain,
        CompanyPrintingName: currentCompany.companyPrintingName,
        Address: currentCompany.address,
        PhoneNumber: currentCompany.phoneNumber,
        Gstpercentage: currentCompany.gstpercentage || 0,
        Cgst: currentCompany.cgst || 0,
        Sgst: currentCompany.sgst || 0,
        ServiceTax: currentCompany.serviceTax || 0,
        Gstnumber: currentCompany.gstnumber || "",
        FssaiNo: currentCompany.fssaiNo || "",
        CompanyLogo: "", // Explicitly set to empty string
        SubscriptionPlanId: 1,
        Unlimited: true,
      };

      console.log("Removing logo with full updateData:", updateData);

      // Try using regular JSON endpoint instead of form-data
      try {
        // First try regular PUT endpoint
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/Company/Company/${companyId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify(updateData),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const updatedCompany = await response.json();
        
        // Update local state
        setCompanyData((prev) => ({
          ...prev,
          companyLogo: "",
        }));

        toast({
          title: "Logo removed",
          description: "Company logo has been removed successfully",
        });
        
        return updatedCompany;
      } catch (jsonError) {
        console.log("JSON endpoint failed, trying form-data endpoint:", jsonError);
        
        // Fallback to form-data endpoint
        const updatedCompany = await companyService.updateCompany(
          companyId,
          updateData
        );

        // Update local state
        setCompanyData((prev) => ({
          ...prev,
          companyLogo: "",
        }));

        toast({
          title: "Logo removed",
          description: "Company logo has been removed successfully",
        });
        
        return updatedCompany;
      }
    } catch (error) {
      console.error("Error removing logo:", error);
      toast({
        title: "Error",
        description: "Failed to remove logo. Please contact support or try again later.",
        variant: "destructive",
      });
    }
  };

  const handleLogoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    // Check file size (limit to 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Image size should be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploadingLogo(true);

    try {
      const companyId = getCompanyId();
      if (!companyId) {
        toast({
          title: "Error",
          description: "Company ID not found. Please login again.",
          variant: "destructive",
        });
        return;
      }

      // Prepare update data with the file
      const updateData = {
        CompanyId: parseInt(companyId),
        CompanyName: companyData.companyName,
        CompanyCode: companyData.companyCode,
        Domain: companyData.domain,
        CompanyPrintingName: companyData.companyPrintingName,
        Address: companyData.address,
        PhoneNumber: companyData.phoneNumber,
        Gstpercentage: parseFloat(companyData.gstpercentage) || 0,
        Cgst: parseFloat(companyData.cgst) || 0,
        Sgst: parseFloat(companyData.sgst) || 0,
        ServiceTax: parseFloat(companyData.serviceTax) || 0,
        Gstnumber: companyData.gstnumber,
        FssaiNo: companyData.fssaiNo,
        CompanyLogo: companyData.companyLogo, // Current logo URL
        SubscriptionPlanId: 1,
        Unlimited: true,
      };

      // Update company with logo file
      const updatedCompany = await companyService.updateCompany(
        companyId,
        updateData,
        file // Pass the file as third parameter
      );

      // Update local state with new logo
      setCompanyData((prev) => ({
        ...prev,
        companyLogo: updatedCompany.companyLogo,
      }));

      toast({
        title: "Logo uploaded",
        description: "Company logo has been updated successfully",
      });
    } catch (error) {
      console.error("Error uploading logo:", error);
      toast({
        title: "Error",
        description: "Failed to upload logo",
        variant: "destructive",
      });
    } finally {
      setIsUploadingLogo(false);
      // Clear the file input
      event.target.value = "";
    }
  };

  // Add this function to trigger file input click
  const handleChangeLogoClick = () => {
    const fileInput = document.getElementById(
      "logo-file-input"
    ) as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  };

  // Check PrintAgent connection on component mount
  useEffect(() => {
    const checkPrintAgentConnection = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8001/", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (response.ok) {
          setAgentOnline(true);

          // Load printers if agent is online
          const printersResponse = await fetch(
            "http://127.0.0.1:8001/printers"
          );
          if (printersResponse.ok) {
            const data = await printersResponse.json();
            setAvailablePrinters(data.printers || []);

            // Set default printer if not set
            if (!printerSettings.billPrinterName && data.printers.length > 0) {
              setPrinterSettings((prev) => ({
                ...prev,
                billPrinterName: data.printers[0],
              }));
            }
          }
        }
      } catch (error) {
        console.log("PrintAgent not connected");
        setAgentOnline(false);
      }
    };

    checkPrintAgentConnection();
  }, []);

  // Fetch company data from API
  const fetchCompanyData = async () => {
    setIsLoadingCompanyData(true);
    try {
      const companyId = getCompanyId();
      if (!companyId) {
        toast({
          title: "Error",
          description: "Company ID not found. Please login again.",
          variant: "destructive",
        });
        return;
      }

      const company = await companyService.getCompanyById(companyId);

      setCompanyData({
        companyName: company.companyName || "",
        companyCode: company.companyCode || "",
        domain: company.domain || "",
        companyPrintingName: company.companyPrintingName || "",
        address: company.address || "",
        phoneNumber: company.phoneNumber || "",
        gstpercentage: company.gstpercentage?.toString() || "",
        cgst: company.cgst?.toString() || "",
        sgst: company.sgst?.toString() || "",
        serviceTax: company.serviceTax?.toString() || "",
        gstnumber: company.gstnumber || "",
        fssaiNo: company.fssaiNo || "",
        companyLogo: company.companyLogo || "",
      });

      // Update restaurant settings with company data
      setRestaurantSettings((prev) => ({
        ...prev,
        name: company.companyPrintingName || company.companyName || prev.name,
        address: company.address || prev.address,
        phone: company.phoneNumber || prev.phone,
        taxRate: company.gstpercentage?.toString() || prev.taxRate,
      }));
    } catch (error) {
      console.error("Error fetching company data:", error);
      toast({
        title: "Error",
        description: "Failed to load company information",
        variant: "destructive",
      });
    } finally {
      setIsLoadingCompanyData(false);
    }
  };

  // In settings.tsx - update the handleSaveRestaurantSettings function
  const handleSaveRestaurantSettings = async () => {
    try {
      const companyId = getCompanyId();
      console.log("Company ID from localStorage:", companyId);

      if (!companyId) {
        toast({
          title: "Error",
          description: "Company ID not found. Please login again.",
          variant: "destructive",
        });
        return;
      }

      // Prepare update data with correct field names (PascalCase)
      const updateData = {
        CompanyId: parseInt(companyId),
        CompanyName: companyData.companyName,
        CompanyCode: companyData.companyCode,
        Domain: companyData.domain,
        CompanyPrintingName: companyData.companyPrintingName,
        Address: companyData.address,
        PhoneNumber: companyData.phoneNumber,
        Gstpercentage: parseFloat(companyData.gstpercentage) || 0,
        Cgst: parseFloat(companyData.cgst) || 0,
        Sgst: parseFloat(companyData.sgst) || 0,
        ServiceTax: parseFloat(companyData.serviceTax) || 0,
        Gstnumber: companyData.gstnumber,
        FssaiNo: companyData.fssaiNo,
        CompanyLogo: companyData.companyLogo, // Don't change to null, keep as is
        SubscriptionPlanId: 1,
        Unlimited: true,
      };

      console.log("Update data being sent:", updateData);

      // Update company data
      const updatedCompany = await companyService.updateCompany(
        companyId,
        updateData
      );

      // Update local state with response
      setCompanyData({
        ...companyData,
        companyName: updatedCompany.companyName,
        companyCode: updatedCompany.companyCode,
        domain: updatedCompany.domain,
        companyPrintingName: updatedCompany.companyPrintingName,
        address: updatedCompany.address,
        phoneNumber: updatedCompany.phoneNumber,
        gstpercentage: updatedCompany.gstpercentage?.toString() || "",
        cgst: updatedCompany.cgst?.toString() || "",
        sgst: updatedCompany.sgst?.toString() || "",
        serviceTax: updatedCompany.serviceTax?.toString() || "",
        gstnumber: updatedCompany.gstnumber,
        fssaiNo: updatedCompany.fssaiNo,
        companyLogo: updatedCompany.companyLogo || "",
      });

      toast({
        title: "Settings saved",
        description: "Company information has been updated successfully",
      });
    } catch (error) {
      console.error("Error saving company data:", error);
      toast({
        title: "Error",
        description: "Failed to save company information",
        variant: "destructive",
      });
    }
  };

  const handleScanPrinters = async () => {
    setIsScanning(true);

    try {
      const response = await fetch("http://127.0.0.1:8001/printers", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (response.ok) {
        const data = await response.json();
        const printers = data.printers || [];

        setAvailablePrinters(printers);
        setAgentOnline(true);

        toast({
          title: "Printers detected",
          description: `Found ${printers.length} printer(s)`,
        });

        // Auto-select first printer if none selected
        if (printers.length > 0 && !printerSettings.billPrinterName) {
          setPrinterSettings((prev) => ({
            ...prev,
            billPrinterName: printers[0],
          }));
        }
      }
    } catch (error) {
      console.error("Error scanning printers:", error);
      setAgentOnline(false);
      toast({
        title: "PrintAgent Offline",
        description: "Please start LocalPrintAgent.exe",
        variant: "destructive",
      });
    }

    setIsScanning(false);
  };

  const handleSavePaymentSettings = () => {
    toast({
      title: "Payment settings saved",
      description: "Payment configuration has been updated successfully",
    });
  };

  const handleSaveNotificationSettings = () => {
    toast({
      title: "Notification settings saved",
      description: "Notification preferences have been updated successfully",
    });
  };

  const handleSavePrinterSettings = () => {
  try {
    // 🔹 Save Bill printer
    localStorage.setItem("billPrinterName", printerSettings.billPrinterName);
    localStorage.setItem("billPrinterType", printerSettings.billPrinterType);

    // 🔹 Save KOT printer
    localStorage.setItem("kotPrinterName", printerSettings.kotPrinterName);
    localStorage.setItem("kotPrinterType", printerSettings.kotPrinterType);

    // 🔹 Save auto print
    localStorage.setItem("autoPrint", printerSettings.autoPrint.toString());
    localStorage.setItem("autoPrintKot", printerSettings.autoPrintKot.toString());

    // 🔹 Save paper width
    localStorage.setItem("billPaperWidth", printerSettings.billPaperWidth);
    localStorage.setItem("kotPaperWidth", printerSettings.kotPaperWidth);

    // 🔹 Save advanced settings
    localStorage.setItem("encoding", printerSettings.encoding);
    localStorage.setItem("printQuality", printerSettings.printQuality);
    localStorage.setItem("printSpeed", printerSettings.printSpeed);

    toast({
      title: "Printer settings saved",
      description: "All printer configuration saved successfully ✅",
    });

    console.log("Saved printer settings:", printerSettings);
  } catch (error) {
    console.error("Save error:", error);
    toast({
      title: "Error",
      description: "Failed to save printer settings",
      variant: "destructive",
    });
  }
};


  const handleSamplePrint = async () => {
    if (!printerSettings.billPrinterName) {
      toast({
        title: "Error",
        description: "Please select a bill printer",
        variant: "destructive",
      });
      return;
    }

    if (!agentOnline) {
      toast({
        title: "PrintAgent Offline",
        description: "Please start LocalPrintAgent.exe",
        variant: "destructive",
      });
      return;
    }

    setIsSamplePrinting(true);

    try {
      const samplePrintData = {
        printerType: printerSettings.billPrinterType,

        printer: printerSettings.billPrinterName,
        paperChars: Number.parseInt(printerSettings.billPaperWidth),
        encoding: printerSettings.encoding,
        
        quality: printerSettings.printQuality,
        order: {
          restaurant:
            companyData.companyPrintingName || companyData.companyName,
          address: companyData.address,
          mobile: companyData.phoneNumber,
          orderId: "TEST-001",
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
          items: [
            { name: "Test Item 1", qty: 1, price: 100 },
            { name: "Test Item 2", qty: 2, price: 50 },
          ],
          subtotal: 200,
          cgst: parseFloat(companyData.cgst) || 0,
          sgst: parseFloat(companyData.sgst) || 0,
          grandTotal: 236,
          payment: "Cash",
          tableNumber: "Test Table",
          customerName: "Test Customer",
        },
      };
      console.log("Sending sample print data:", samplePrintData);

      const response = await fetch("http://127.0.0.1:8001/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(samplePrintData),
      });

      if (response.ok) {
        toast({
          title: "Sample print sent",
          description: `Test page sent to ${printerSettings.billPrinterName}`,
        });
      } else {
        throw new Error("Print failed");
      }
    } catch (error) {
      console.error("Error sending sample print:", error);
      toast({
        title: "Print failed",
        description: "Could not send test page to printer",
        variant: "destructive",
      });
    }

    setIsSamplePrinting(false);
  };

  const handleSampleKOTPrint = async () => {
    const targetPrinter = printerSettings.kotPrinterName === "same-as-bill" 
      ? printerSettings.billPrinterName 
      : printerSettings.kotPrinterName;

    if (!targetPrinter) {
      toast({
        title: "Error",
        description: "Please select a KOT printer",
        variant: "destructive",
      });
      return;
    }

    if (!agentOnline) {
      toast({
        title: "PrintAgent Offline",
        description: "Please start LocalPrintAgent.exe",
        variant: "destructive",
      });
      return;
    }

    setIsSampleKOTPrinting(true);

    try {
      const sampleKOTData = {
        printerType: printerSettings.kotPrinterType,

        printer: targetPrinter,
        paperChars: Number.parseInt(printerSettings.kotPaperWidth),
        encoding: printerSettings.encoding,
        quality: printerSettings.printQuality,
        order: {
          restaurant: companyData.companyPrintingName || companyData.companyName,
          orderId: "KOT-TEST-001",
          date: new Date().toLocaleString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
          items: [
            { name: "Test Item 1", qty: 2, notes: "Extra spicy" },
            { name: "Test Item 2", qty: 1, notes: "No onions" },
          ],
          tableNumber: "Test Table",
          customerName: "Test Customer",
          orderType: "Dine In",
        },
      };

      const response = await fetch("http://127.0.0.1:8001/kot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sampleKOTData),
      });
      console.log("Sending sample KOT data:", sampleKOTData);

      if (response.ok) {
        toast({
          title: "Sample KOT sent",
          description: `Test KOT sent to ${targetPrinter}`,
        });
      } else {
        throw new Error("Print failed");
      }
    } catch (error) {
      console.error("Error sending sample KOT:", error);
      toast({
        title: "Print failed",
        description: "Could not send test KOT to printer",
        variant: "destructive",
      });
    }

    setIsSampleKOTPrinting(false);
  };

  const handleTestConnection = async () => {
    setIsTestingConnection(true);

    try {
      const response = await fetch("http://127.0.0.1:8001/", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (response.ok) {
        setAgentOnline(true);
        toast({
          title: "Connection successful",
          description: "PrintAgent is running and ready",
          variant: "default",
        });
      } else {
        throw new Error("Connection failed");
      }
    } catch (error) {
      setAgentOnline(false);
      toast({
        title: "Connection failed",
        description: "Unable to connect to PrintAgent",
        variant: "destructive",
      });
    }

    setIsTestingConnection(false);
  };

  // Handle company data change
  const handleCompanyDataChange = (
    field: keyof typeof companyData,
    value: string
  ) => {
    setCompanyData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Configure your restaurant POS system</p>
      </div>

      <Tabs defaultValue="restaurant" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="restaurant">Restaurant</TabsTrigger>
          {/* <TabsTrigger value="payments">Payments</TabsTrigger> */}
          {/* <TabsTrigger value="notifications">Notifications</TabsTrigger> */}
          <TabsTrigger value="printers">Printers</TabsTrigger>
          {/* <TabsTrigger value="integrations">Integrations</TabsTrigger> */}
        </TabsList>

        <TabsContent value="restaurant" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Store className="mr-2 h-5 w-5" />
                Restaurant Information
              </CardTitle>
              <CardDescription>
                Basic information about your restaurant
                {isLoadingCompanyData && (
                  <span className="ml-2 text-blue-600">
                    <Loader className="inline h-3 w-3 animate-spin mr-1" />
                    Loading...
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company-name">Company Name *</Label>
                  <Input
                    id="company-name"
                    value={companyData.companyName}
                    onChange={(e) =>
                      handleCompanyDataChange("companyName", e.target.value)
                    }
                    placeholder="Enter company name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="printing-name">Printing Name *</Label>
                  <Input
                    id="printing-name"
                    value={companyData.companyPrintingName}
                    onChange={(e) =>
                      handleCompanyDataChange(
                        "companyPrintingName",
                        e.target.value
                      )
                    }
                    placeholder="Name to appear on receipts"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={companyData.phoneNumber}
                    onChange={(e) =>
                      handleCompanyDataChange("phoneNumber", e.target.value)
                    }
                    placeholder="Enter phone number"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-code">Company Code *</Label>
                  <Input
                    id="company-code"
                    value={companyData.companyCode}
                    onChange={(e) =>
                      handleCompanyDataChange("companyCode", e.target.value)
                    }
                    placeholder="Enter company code"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cgst">CGST (%)</Label>
                  <Input
                    id="cgst"
                    type="number"
                    value={companyData.cgst}
                    onChange={(e) =>
                      handleCompanyDataChange("cgst", e.target.value)
                    }
                    placeholder="Enter CGST"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sgst">SGST (%)</Label>
                  <Input
                    id="sgst"
                    type="number"
                    value={companyData.sgst}
                    onChange={(e) =>
                      handleCompanyDataChange("sgst", e.target.value)
                    }
                    placeholder="Enter SGST"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gst-number">GST Number</Label>
                  <Input
                    id="gst-number"
                    value={companyData.gstnumber}
                    onChange={(e) =>
                      handleCompanyDataChange("gstnumber", e.target.value)
                    }
                    placeholder="Enter GST number"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fssai-no">FSSAI Number</Label>
                  <Input
                    id="fssai-no"
                    value={companyData.fssaiNo}
                    onChange={(e) =>
                      handleCompanyDataChange("fssaiNo", e.target.value)
                    }
                    placeholder="Enter FSSAI number"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="domain">Domain</Label>
                  <Input
                    id="domain"
                    value={companyData.domain}
                    onChange={(e) =>
                      handleCompanyDataChange("domain", e.target.value)
                    }
                    placeholder="Enter domain"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={companyData.address}
                  onChange={(e) =>
                    handleCompanyDataChange("address", e.target.value)
                  }
                  placeholder="Enter company address"
                  rows={3}
                />
              </div>

              {/* Display Company Logo if available */}

              <div className="space-y-2">
                <Label>Company Logo</Label>
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <img
                      src={companyData.companyLogo || "/placeholder-logo.png"}
                      alt="Company Logo"
                      className="h-16 w-16 object-contain border rounded"
                      onError={(e) => {
                        // If image fails to load, show placeholder
                        e.currentTarget.src = "/placeholder-logo.png";
                      }}
                    />
                    {isUploadingLogo && (
                      <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded">
                        <Loader className="h-6 w-6 text-white animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col space-y-2">
                    <input
                      id="logo-file-input"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleChangeLogoClick}
                        disabled={isUploadingLogo}
                      >
                        {isUploadingLogo ? (
                          <>
                            <Loader className="mr-2 h-3 w-3 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          "Change Logo"
                        )}
                      </Button>
                      {companyData.companyLogo && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={handleRemoveLogo}
                          disabled={isUploadingLogo}
                        >
                          Remove Logo
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      Supports: JPG, PNG, GIF
                      <br />
                      Max size: 5MB
                    </p>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSaveRestaurantSettings}
                disabled={isLoadingCompanyData}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isLoadingCompanyData ? (
                  <>
                    <Loader className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Company Settings"
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="mr-2 h-5 w-5" />
                Payment Methods
              </CardTitle>
              <CardDescription>
                Configure accepted payment methods
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="cash-enabled">Cash Payments</Label>
                    <p className="text-sm text-gray-600">
                      Accept cash payments
                    </p>
                  </div>
                  <Switch
                    id="cash-enabled"
                    checked={paymentSettings.cashEnabled}
                    onCheckedChange={(checked) =>
                      setPaymentSettings((prev) => ({
                        ...prev,
                        cashEnabled: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="card-enabled">Card Payments</Label>
                    <p className="text-sm text-gray-600">
                      Accept credit/debit card payments
                    </p>
                  </div>
                  <Switch
                    id="card-enabled"
                    checked={paymentSettings.cardEnabled}
                    onCheckedChange={(checked) =>
                      setPaymentSettings((prev) => ({
                        ...prev,
                        cardEnabled: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="upi-enabled">UPI Payments</Label>
                    <p className="text-sm text-gray-600">Accept UPI payments</p>
                  </div>
                  <Switch
                    id="upi-enabled"
                    checked={paymentSettings.upiEnabled}
                    onCheckedChange={(checked) =>
                      setPaymentSettings((prev) => ({
                        ...prev,
                        upiEnabled: checked,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="font-semibold">Payment Gateway Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="razorpay-key">Razorpay API Key</Label>
                    <Input
                      id="razorpay-key"
                      type="password"
                      value={paymentSettings.razorpayKey}
                      onChange={(e) =>
                        setPaymentSettings((prev) => ({
                          ...prev,
                          razorpayKey: e.target.value,
                        }))
                      }
                      placeholder="Enter Razorpay API key"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="paytm-key">Paytm Merchant Key</Label>
                    <Input
                      id="paytm-key"
                      type="password"
                      value={paymentSettings.paytmKey}
                      onChange={(e) =>
                        setPaymentSettings((prev) => ({
                          ...prev,
                          paytmKey: e.target.value,
                        }))
                      }
                      placeholder="Enter Paytm merchant key"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phonepe-key">PhonePe Merchant ID</Label>
                    <Input
                      id="phonepe-key"
                      type="password"
                      value={paymentSettings.phonePeKey}
                      onChange={(e) =>
                        setPaymentSettings((prev) => ({
                          ...prev,
                          phonePeKey: e.target.value,
                        }))
                      }
                      placeholder="Enter PhonePe merchant ID"
                    />
                  </div>
                </div>
              </div>

              <Button onClick={handleSavePaymentSettings}>
                Save Payment Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="mr-2 h-5 w-5" />
                Notification Preferences
              </CardTitle>
              <CardDescription>
                Configure when and how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="order-notifications">
                      Order Notifications
                    </Label>
                    <p className="text-sm text-gray-600">
                      Get notified when new orders are placed
                    </p>
                  </div>
                  <Switch
                    id="order-notifications"
                    checked={notificationSettings.orderNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        orderNotifications: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="low-stock-alerts">Low Stock Alerts</Label>
                    <p className="text-sm text-gray-600">
                      Get alerted when inventory is running low
                    </p>
                  </div>
                  <Switch
                    id="low-stock-alerts"
                    checked={notificationSettings.lowStockAlerts}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        lowStockAlerts: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="daily-reports">Daily Reports</Label>
                    <p className="text-sm text-gray-600">
                      Receive daily sales and performance reports
                    </p>
                  </div>
                  <Switch
                    id="daily-reports"
                    checked={notificationSettings.dailyReports}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        dailyReports: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="email-notifications">
                      Email Notifications
                    </Label>
                    <p className="text-sm text-gray-600">
                      Receive notifications via email
                    </p>
                  </div>
                  <Switch
                    id="email-notifications"
                    checked={notificationSettings.emailNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        emailNotifications: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="sms-notifications">SMS Notifications</Label>
                    <p className="text-sm text-gray-600">
                      Receive notifications via SMS
                    </p>
                  </div>
                  <Switch
                    id="sms-notifications"
                    checked={notificationSettings.smsNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        smsNotifications: checked,
                      }))
                    }
                  />
                </div>
              </div>

              <Button onClick={handleSaveNotificationSettings}>
                Save Notification Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="printers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Printer className="mr-2 h-5 w-5" />
                Printer Configuration
              </CardTitle>
              <CardDescription>
                Configure receipt printing with PrintAgent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Connection Status */}
              <div
                className={`p-4 rounded-lg border ${
                  agentOnline
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {agentOnline ? (
                      <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
                    )}
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {agentOnline
                          ? "PrintAgent Connected"
                          : "PrintAgent Disconnected"}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {agentOnline
                          ? "Local PrintAgent is running and ready"
                          : "Please start LocalPrintAgent.exe to enable printing"}
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={handleTestConnection}
                    disabled={isTestingConnection}
                    variant={agentOnline ? "outline" : "default"}
                    className={agentOnline ? "" : "bg-red-600 hover:bg-red-700"}
                  >
                    {isTestingConnection ? (
                      <>
                        <Loader className="mr-2 h-4 w-4 animate-spin" />
                        Testing...
                      </>
                    ) : agentOnline ? (
                      "Test Connection"
                    ) : (
                      "Retry Connection"
                    )}
                  </Button>
                </div>
              </div>

              {/* Printer Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900">
                    Printer Settings
                  </h3>

                  {/* Bill Printer Selection */}
                 <div className="space-y-2">
  <Label>Bill Printer Type</Label>
  <Select
    value={printerSettings.billPrinterType}
    onValueChange={(value) =>
      setPrinterSettings((prev) => ({
        ...prev,
        billPrinterType: value,
        billPrinterName: "",
      }))
    }
  >
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="WINDOWS">Windows Printer</SelectItem>
      <SelectItem value="NETWORK">Network Printer</SelectItem>
    </SelectContent>
  </Select>
</div>

{printerSettings.billPrinterType === "WINDOWS" ? (
  <Select
    value={printerSettings.billPrinterName}
    onValueChange={(value) =>
      setPrinterSettings((prev) => ({
        ...prev,
        billPrinterName: value,
      }))
    }
  >
    <SelectTrigger>
      <SelectValue placeholder="Select printer" />
    </SelectTrigger>
    <SelectContent>
      {availablePrinters.map((p) => (
        <SelectItem key={p} value={p}>
          {p}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
) : (
  <Input
    placeholder="Enter printer IP (e.g. 192.168.1.25)"
    value={printerSettings.billPrinterName}
    onChange={(e) =>
      setPrinterSettings((prev) => ({
        ...prev,
        billPrinterName: e.target.value,
      }))
    }
  />
)}


                  {/* KOT Printer Selection */}
                  <div className="space-y-2">
  <Label>KOT Printer Type</Label>
  <Select
    value={printerSettings.kotPrinterType}
    onValueChange={(value) =>
      setPrinterSettings((prev) => ({
        ...prev,
        kotPrinterType: value,
        kotPrinterName: "",
      }))
    }
  >
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="WINDOWS">Windows Printer</SelectItem>
      <SelectItem value="NETWORK">Network Printer</SelectItem>
    </SelectContent>
  </Select>
</div>

{printerSettings.kotPrinterType === "WINDOWS" ? (
  <Select
    value={printerSettings.kotPrinterName}
    onValueChange={(value) =>
      setPrinterSettings((prev) => ({
        ...prev,
        kotPrinterName: value,
      }))
    }
  >
    <SelectTrigger>
      <SelectValue placeholder="Select printer" />
    </SelectTrigger>
    <SelectContent>
      {availablePrinters.map((p) => (
        <SelectItem key={p} value={p}>
          {p}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
) : (
  <Input
    placeholder="Enter KOT printer IP"
    value={printerSettings.kotPrinterName}
    onChange={(e) =>
      setPrinterSettings((prev) => ({
        ...prev,
        kotPrinterName: e.target.value,
      }))
    }
  />
)}


                 
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">
                      Paper Width & Copies
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                      className="text-blue-600"
                    >
                      <Settings2 className="h-4 w-4 mr-1" />
                      {showAdvancedSettings ? "Hide Advanced" : "Advanced"}
                    </Button>
                  </div>

                  {/* Bill Paper Width */}
                  <div className="space-y-2">
                    <Label htmlFor="bill-paper-width">Bill Paper Width (chars)</Label>
                    <Select
                      value={printerSettings.billPaperWidth}
                      onValueChange={(value) =>
                        setPrinterSettings((prev) => ({
                          ...prev,
                          billPaperWidth: value,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="32">32 chars (58 mm) - Thermal</SelectItem>
                        <SelectItem value="48">48 chars (80 mm) - Standard</SelectItem>
                        <SelectItem value="56">56 chars (80 mm) - Wide</SelectItem>
                        {/* <SelectItem value="64">64 chars (3 inch) - Kitchen</SelectItem> */}
                        <SelectItem value="80">80 chars (A4) - Full</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* KOT Paper Width */}
                  <div className="space-y-2">
                    <Label htmlFor="kot-paper-width">KOT Paper Width (chars)</Label>
                    <Select
                      value={printerSettings.kotPaperWidth}
                      onValueChange={(value) =>
                        setPrinterSettings((prev) => ({
                          ...prev,
                          kotPaperWidth: value,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="32">32 chars (58 mm) - Thermal</SelectItem>
                        <SelectItem value="42">42 chars (58 mm) - Wide</SelectItem>
                        <SelectItem value="48">48 chars (80 mm) - Standard</SelectItem>
                        <SelectItem value="56">56 chars (80 mm) - Wide</SelectItem>
                        <SelectItem value="64">64 chars (3 inch) - Kitchen</SelectItem>
                        <SelectItem value="80">80 chars (A4) - Full</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Advanced Settings */}
                  {showAdvancedSettings && (
                    <div className="space-y-4 pt-4 border-t">
                      <h4 className="font-medium">Advanced Print Settings</h4>
                      
                      {/* Print Quality */}
                      <div className="space-y-2">
                        <Label htmlFor="print-quality">Print Quality</Label>
                        <Select
                          value={printerSettings.printQuality}
                          onValueChange={(value) =>
                            setPrinterSettings((prev) => ({
                              ...prev,
                              printQuality: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft (Fast)</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="high">High Quality</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Encoding */}
                      <div className="space-y-2">
                        <Label htmlFor="encoding">Character Encoding</Label>
                        <Select
                          value={printerSettings.encoding}
                          onValueChange={(value) =>
                            setPrinterSettings((prev) => ({
                              ...prev,
                              encoding: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="utf-8">UTF-8</SelectItem>
                            <SelectItem value="ascii">ASCII</SelectItem>
                            <SelectItem value="windows-1252">Windows-1252</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Print Speed */}
                      <div className="space-y-2">
                        <Label htmlFor="print-speed">Print Speed</Label>
                        <Select
                          value={printerSettings.printSpeed}
                          onValueChange={(value) =>
                            setPrinterSettings((prev) => ({
                              ...prev,
                              printSpeed: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="slow">Slow</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="fast">Fast</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </div>
              </div>              

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button
                  onClick={handleSamplePrint}
                  disabled={
                    !agentOnline ||
                    !printerSettings.billPrinterName ||
                    isSamplePrinting
                  }
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {isSamplePrinting ? (
                    <>
                      <Loader className="mr-2 h-4 w-4 animate-spin" />
                      Printing Bill Test...
                    </>
                  ) : (
                    <>
                      <Printer className="mr-2 h-4 w-4" />
                      Test Bill Print
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={handleSampleKOTPrint}
                  disabled={
                    !agentOnline ||
                    !printerSettings.kotPrinterName ||
                    isSampleKOTPrinting
                  }
                  className="flex-1 bg-orange-600 hover:bg-orange-700"
                >
                  {isSampleKOTPrinting ? (
                    <>
                      <Loader className="mr-2 h-4 w-4 animate-spin" />
                      Printing KOT Test...
                    </>
                  ) : (
                    <>
                      <Printer className="mr-2 h-4 w-4" />
                      Test KOT Print
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={handleSavePrinterSettings}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  Save Printer Settings
                </Button>
              </div>

              {/* Instructions */}
              {!agentOnline && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h4 className="font-semibold text-yellow-800 mb-2">
                    Setup Instructions
                  </h4>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>1. Download and run LocalPrintAgent.exe</li>
                    <li>2. Make sure it's running on port 8001</li>
                    <li>3. Click "Retry Connection" above</li>
                    <li>4. Click "Refresh" to scan for printers</li>
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Wifi className="mr-2 h-5 w-5" />
                Third-Party Integrations
              </CardTitle>
              <CardDescription>
                Connect with external services and platforms
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">Delivery Platforms</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span>Zomato</span>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Swiggy</span>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Uber Eats</span>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">Accounting</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span>Tally</span>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>QuickBooks</span>
                      <Button variant="outline" size="sm">
                        Connect
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Settings;