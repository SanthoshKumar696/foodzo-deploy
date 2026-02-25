// companyService.tsx
import { userApi } from "../api/api";
import { getCompanyId } from "../api/api";

export interface Company {
  logo?: string;
  companyId: number;
  companyName: string;
  companyCode: string;
  domain: string;
  companyPrintingName: string;
  address: string;
  phoneNumber: string;
  gstpercentage: number;
  cgst: number;
  sgst: number;
  serviceTax: number;
  gstnumber: string;
  fssaiNo: string;
  companyLogo: string;
  isActive: boolean;
  subscriptionPlanName: string;
  subscriptionPlanId?: number;
  unlimited?: boolean;
  maxUsers: number;
  maxBranches: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateCompanyDTO {
  CompanyId?: number;
  CompanyName?: string;
  CompanyCode?: string;
  Domain?: string;
  CompanyPrintingName?: string;
  Address?: string;
  PhoneNumber?: string;
  Gstpercentage?: number;
  Cgst?: number;
  Sgst?: number;
  ServiceTax?: number;
  Gstnumber?: string;
  FssaiNo?: string;
  CompanyLogo?: string;
  CompanyLogoFile?: File;
  SubscriptionPlanId?: number;
  Unlimited?: boolean;
}

class CompanyService {
  // Get company by ID
  async getCompanyById(id: string | number): Promise<Company> {
    try {
      const response = await userApi.get(`/Company/Company/by-id/${id}`);
      return response.data;
    } catch (error) {
      console.error("Error fetching company:", error);
      throw error;
    }
  }

  // Get current company (uses companyId from localStorage)
  async getCurrentCompany(): Promise<Company> {
    try {
      const companyId = getCompanyId();
      if (!companyId) {
        throw new Error("Company ID not found in localStorage");
      }
      return await this.getCompanyById(companyId);
    } catch (error) {
      console.error("Error fetching current company:", error);
      throw error;
    }
  }

  // Update company using FormData with correct field names
  // Update company using FormData with correct field names
  // Update company using FormData with correct field names
  async updateCompany(
    id: string | number,
    data: UpdateCompanyDTO,
    logoFile?: File
  ): Promise<Company> {
    try {
      // Create FormData object
      const formData = new FormData();

      // Add CompanyId field (required by API)
      formData.append("CompanyId", id.toString());

      // Add required fields from curl example
      formData.append(
        "SubscriptionPlanId",
        data.SubscriptionPlanId?.toString() || "1"
      );
      formData.append("Unlimited", data.Unlimited?.toString() || "true");

      // Add all data to FormData, handle empty strings for logo
      Object.entries(data).forEach(([key, value]) => {
        // Skip fields already added
        if (key === "SubscriptionPlanId" || key === "Unlimited") {
          return;
        }

        // Handle CompanyLogo specially - always append even if empty
        if (key === "CompanyLogo") {
          if (value === null || value === undefined || value === "") {
            formData.append(key, "");
          } else {
            formData.append(key, value);
          }
          return;
        }

        // For other fields, skip null/undefined
        if (value !== null && value !== undefined) {
          if (value instanceof File) {
            formData.append(key, value);
          } else if (typeof value === "number") {
            formData.append(key, value.toString());
          } else if (typeof value === "boolean") {
            formData.append(key, value.toString());
          } else {
            formData.append(key, value);
          }
        }
      });

      // Add logo file if provided
      if (logoFile) {
        formData.append("CompanyLogoFile", logoFile);
      }

      // Log FormData contents for debugging
      console.log("FormData contents:");
      for (let [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }

      // Send FormData with PUT request
      const response = await userApi.put(`/Company/form-data/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      return response.data;
    } catch (error) {
      console.error("Error updating company:", error);
      throw error;
    }
  }

  // Update current company
  async updateCurrentCompany(
    data: UpdateCompanyDTO,
    logoFile?: File
  ): Promise<Company> {
    try {
      const companyId = getCompanyId();
      if (!companyId) {
        throw new Error("Company ID not found in localStorage");
      }
      return await this.updateCompany(companyId, data, logoFile);
    } catch (error) {
      console.error("Error updating current company:", error);
      throw error;
    }
  }

  // Upload company logo
  async uploadLogo(companyId: string | number, file: File): Promise<string> {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await userApi.post(
        `/Company/Company/${companyId}/upload-logo`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      return response.data.logoUrl;
    } catch (error) {
      console.error("Error uploading logo:", error);
      throw error;
    }
  }

  // Get all companies (admin only)
  async getAllCompanies(
    page: number = 1,
    pageSize: number = 20
  ): Promise<{ companies: Company[]; total: number }> {
    try {
      const response = await userApi.get("/Company/Company", {
        params: { page, pageSize },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching companies:", error);
      throw error;
    }
  }

  // Create new company (admin only)
  async createCompany(data: {
    companyName: string;
    companyCode: string;
    domain: string;
    subscriptionPlanId: number;
    companyPrintingName?: string;
    address?: string;
    phoneNumber?: string;
    gstpercentage?: number;
    cgst?: number;
    sgst?: number;
    serviceTax?: number;
    gstnumber?: string;
    fssaiNo?: string;
  }): Promise<Company> {
    try {
      const response = await userApi.post("/Company/Company", data);
      return response.data;
    } catch (error) {
      console.error("Error creating company:", error);
      throw error;
    }
  }

  // Delete company (admin only)
  async deleteCompany(id: string | number): Promise<void> {
    try {
      await userApi.delete(`/Company/Company/${id}`);
    } catch (error) {
      console.error("Error deleting company:", error);
      throw error;
    }
  }

  // Activate/Deactivate company
  async toggleCompanyStatus(
    id: string | number,
    isActive: boolean
  ): Promise<Company> {
    try {
      const response = await userApi.patch(`/Company/Company/${id}/status`, {
        isActive,
      });
      return response.data;
    } catch (error) {
      console.error("Error toggling company status:", error);
      throw error;
    }
  }
}

export const companyService = new CompanyService();
export default companyService;
