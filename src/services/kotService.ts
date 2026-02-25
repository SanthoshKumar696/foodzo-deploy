"use client"

import { kotApi } from "../api/api"
import type { AxiosResponse } from "axios"

export interface KotItem {
  [x: string]: any
  kotItemId: number
  kotId: number
  orderId?: number
  orderItemId?: number
  menuItemId: number
  menuItemName: string
  name?: string
  quantity: number
  status:
    | "pending"
    | "preparing"
    | "ready"
    | "served"
    | "completed"
    | "delayed"
    | "cancelled"
  specialInstructions: string | null
  createdAt: string
  stationId: number
  stationName: string
  remark?: string | null
  orderType?: string
  tableNumber?: number
}

// unwrap either { $id, $values } or a raw array
const extractValues = <T>(data: any): T[] => {
  if (data?.$values && Array.isArray(data.$values)) {
    return data.$values as T[]
  }
  return Array.isArray(data) ? (data as T[]) : [data] as T[]
}

// normalize server's Pascal-case status → your lower-case union
const normalize = (raw: any): KotItem => ({
  kotItemId: raw.kotItemId,
  kotId: raw.kotId,
  orderId: raw.orderId,
  orderItemId: raw.orderItemId,
  menuItemId: raw.menuItemId,
  menuItemName: raw.menuItemName ?? raw.name,
  name: raw.name,
  quantity: raw.quantity,
  status: (raw.status as string).toLowerCase() as KotItem["status"],
  specialInstructions: raw.specialInstructions,
  createdAt: raw.createdAt,
  stationId: raw.stationId,
  stationName: raw.stationName,
  remark: raw.remark,
  orderType: raw.orderType,
  tableNumber: raw.tableNumber,
})

export const useKotService = () => {
  // 1) ALL pending
  const getAllPendingKotItems = async (): Promise<KotItem[]> => {
    try {
      const res: AxiosResponse<KotItem[] | { $id: string; $values: KotItem[] }> =
        await kotApi.get("/KitchenDashboard/GetAllStation/pending-kot-items")
      
      console.log("API Response:", res.data);
      
      const raw = extractValues<any>(res.data)
      console.log("Extracted values:", raw);
      
      const normalized = raw.map(normalize);
      return normalized;
    } catch (err: any) {
      console.error("Error fetching ALL pending KOT items:", err)
      throw err
    }
  }

  // 2) BY STATION
  const getPendingKotItemsByStation = async (
    stationId: number
  ): Promise<KotItem[]> => {
    try {
      const res: AxiosResponse<KotItem[] | { $id: string; $values: KotItem[] }> =
        await kotApi.get(
          `/KitchenDashboard/GetStation/${stationId}/pending-kot-items`
        )

      const raw = extractValues<any>(res.data)
      return raw.map(normalize)
    } catch (err: any) {
      console.error(
        `Error fetching pending KOT for station ${stationId}:`,
        err
      )
      throw err
    }
  }

  // 3) STATUS UPDATES with proper logging and error handling
  const setKotItemPreparing = async (kotItemId: number) => {
    try {
      console.log(`Calling API to set item ${kotItemId} to preparing`);
      const response = await kotApi.put(`/KOTItemsManagement/Preparing/${kotItemId}`);
      console.log(`API Response for preparing:`, response);
      return response.status === 200 || response.status === 204;
    } catch (error: any) {
      console.error(`Failed to set item ${kotItemId} to preparing:`, error);
      console.error("Error response:", error.response?.data);
      return false;
    }
  }
  
  const setKotItemReady = async (kotItemId: number) => {
    try {
      const response = await kotApi.put(`/KOTItemsManagement/Ready/${kotItemId}`);
      return response.status === 200 || response.status === 204;
    } catch (error) {
      console.error(`Failed to set item ${kotItemId} to ready:`, error);
      return false;
    }
  }
  
  const setKotItemServed = async (kotItemId: number) => {
    try {
      const response = await kotApi.put(`/KOTItemsManagement/Served/${kotItemId}`);
      return response.status === 200 || response.status === 204;
    } catch (error) {
      console.error(`Failed to set item ${kotItemId} to served:`, error);
      return false;
    }
  }
  
  const setKotItemCompleted = async (kotItemId: number) => {
    try {
      const response = await kotApi.put(`/KOTItemsManagement/Completed/${kotItemId}`);
      return response.status === 200 || response.status === 204;
    } catch (error) {
      console.error(`Failed to set item ${kotItemId} to completed:`, error);
      return false;
    }
  }
  
  const setKotItemDelayed = async (kotItemId: number, reason: string = "") => {
    try {
      // Try with request body first
      const response = await kotApi.put(`/KOTItemsManagement/Delayed/${kotItemId}`, { reason });
      return response.status === 200 || response.status === 204;
    } catch (error) {
      console.error(`Failed to set item ${kotItemId} to delayed:`, error);
      return false;
    }
  }
  
  const setKotItemCancelled = async (kotItemId: number, reason: string = "") => {
    try {
      const response = await kotApi.put(`/KOTItemsManagement/Cancelled/${kotItemId}`, { reason });
      return response.status === 200 || response.status === 204;
    } catch (error) {
      console.error(`Failed to set item ${kotItemId} to cancelled:`, error);
      return false;
    }
  }

  // 4) Helper methods for dealing with potential API issues
  const simulateStatusUpdate = async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  }

  return {
    getAllPendingKotItems,
    getPendingKotItemsByStation,
    setKotItemPreparing,
    setKotItemReady,
    setKotItemServed,
    setKotItemCompleted,
    setKotItemDelayed,
    setKotItemCancelled,
    simulateStatusUpdate,
  }
}
