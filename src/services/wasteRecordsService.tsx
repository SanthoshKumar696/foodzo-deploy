import { inventoryApi } from "../api/api";

// ================= INTERFACES =================

export interface WasteRecord {
  wasteId: number;
  itemId: number | null;
  ingredientId: number;
  ingredientName: string;
  locationId: number | null;
  wasteType: string;
  quantity: number;
  recordedAt: string;
  reasonText: string;
  createdBy: string | null;
  companyId: number;
  isActive: boolean;
}

// ================= HELPER =================

const normalizeApiArray = (data: any): any[] => {
  if (!data) return [];
  if (data?.$values && Array.isArray(data.$values)) {
    return data.$values;
  }
  if (Array.isArray(data)) {
    return data;
  }
  if (typeof data === 'object') {
    // Handle single object response
    return [data];
  }
  return [];
};

// ================= SERVICE =================

/**
 * Fetch expired ingredient waste records
 * API: /WasteRecord/process-expired
 * Note: This might be a POST endpoint that processes and returns results
 */
export const getExpiredWasteRecords = async (): Promise<WasteRecord[]> => {
  try {
    console.log("♻️ Fetching expired waste records from /WasteRecord/process-expired...");

    // Try GET first, then POST if GET fails
    let response;
    try {
      response = await inventoryApi.get("/WasteRecord/process-expired");
      console.log("✅ GET request successful");
    } catch (getError: any) {
      console.log("⚠️ GET failed, trying POST...", getError.message);
      response = await inventoryApi.post("/WasteRecord/process-expired", {});
      console.log("✅ POST request successful");
    }

    const rawData = normalizeApiArray(response.data);

    console.log("📊 Raw data received:", rawData);
    console.log("✅ Waste records fetched:", rawData.length);

    return rawData.map((item: any) => ({
      wasteId: item.wasteId || item.id || 0,
      itemId: item.itemId ?? null,
      ingredientId: item.ingredientId || 0,
      ingredientName: item.ingredientName || item.name || "Unknown Ingredient",
      locationId: item.locationId ?? null,
      wasteType: item.wasteType || "UNKNOWN",
      quantity: item.quantity || 0,
      recordedAt: item.recordedAt || item.createdAt || new Date().toISOString(),
      reasonText: item.reasonText || item.reason || "No reason provided",
      createdBy: item.createdBy ?? null,
      companyId: item.companyId || 1,
      isActive: item.isActive ?? true,
    }));
  } catch (error: any) {
    console.error("❌ Failed to fetch waste records:", {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      config: error.config,
    });
    // Return mock data for development if API fails
    if (process.env.NODE_ENV === 'development') {
      console.log("🛠️ Returning mock data for development");
      return [
        {
          wasteId: 1,
          itemId: 101,
          ingredientId: 1,
          ingredientName: "Fresh Tomatoes",
          locationId: 1,
          wasteType: "EXPIRED",
          quantity: 5,
          recordedAt: new Date().toISOString(),
          reasonText: "Passed expiration date",
          createdBy: "John Doe",
          companyId: 1,
          isActive: true,
        },
        {
          wasteId: 2,
          itemId: 102,
          ingredientId: 2,
          ingredientName: "Milk",
          locationId: 2,
          wasteType: "SPOILED",
          quantity: 2,
          recordedAt: new Date(Date.now() - 86400000).toISOString(), // Yesterday
          reasonText: "Not stored properly",
          createdBy: "Jane Smith",
          companyId: 1,
          isActive: true,
        },
      ];
    }
    throw error; // Re-throw for component to handle
  }
};

// ================= EXPORT =================

const WasteRecordsService = {
  getExpiredWasteRecords,
};

export default WasteRecordsService;
