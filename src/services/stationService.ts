"use client"

import { useCallback, useEffect } from "react"
import { kitchenDashboardApi } from "../api/api"
import { debouncedRequest } from "../utils/requestDebounce"
import type { AxiosResponse } from "axios"

// Types for Kitchen Dashboard/Station Management
export interface MenuItem {
  menuItemId: number
  name: string
  category: string
  price: number
  preparationTime: number
}

export interface KOTItem {
  stationId: number
  kotItemId: number
  orderId: number
  menuItemId: number
  itemName: string
  quantity: number
  specialInstructions: string | null
  status: string
  createdAt: string
  updatedAt: string
}

export interface Station {
  stationId: number
  companyId: number
  stationName: string
  stationType: string
  description?: string
  isActive: boolean
  displayOrder: number
  assignedMenuItems?: MenuItem[]
  pendingKOTItems?: KOTItem[]
  createdAt: string
  updatedAt: string
}

export interface StationCreateRequest {
  stationName: string
  stationType: string
  description?: string
  assignedMenuItemIds?: number[]
}

export interface StationUpdateRequest {
  stationName?: string
  stationType?: string
  description?: string
  assignedMenuItemIds?: number[]
  isActive?: boolean
  displayOrder?: number
}

export interface PendingKOTItem {
  kotItemId: number
  orderId: number
  itemName: string
  quantity: number
  specialInstructions: string | null
  stationId: number // Added stationId field
  status: string
  createdAt: string
}

// Utility function to ensure consistent station data structure
const normalizeStation = (station: any): Station => ({
  stationId: station.stationId || 0,
  companyId: station.companyId || 0,
  stationName: station.stationName || "Unnamed Station",
  stationType: station.stationType || "General",
  description: station.description || "",
  isActive: station.isActive !== undefined ? station.isActive : true,
  displayOrder: station.displayOrder || 0,
  assignedMenuItems: station.assignedMenuItems || [],
  pendingKOTItems: station.pendingKOTItems || [],
  createdAt: station.createdAt || new Date().toISOString(),
  updatedAt: station.updatedAt || new Date().toISOString(),
})

// Cache keys
const CACHE_KEYS = {
  ALL_STATIONS: "cachedStations",
  STATION_DETAILS: (id: number) => `cachedStation_${id}`,
  PENDING_CHANGES: "pendingStationChanges",
}

export const useStationService = () => {
  // Helper function to update station cache
  const updateStationCache = (station: Station) => {
    // Store in station details cache
    localStorage.setItem(CACHE_KEYS.STATION_DETAILS(station.stationId), JSON.stringify(station))

    // Update all stations cache if exists
    const cachedStations = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
    if (cachedStations) {
      const stations = JSON.parse(cachedStations)
      const stationIndex = stations.findIndex((s: Station) => s.stationId === station.stationId)

      if (stationIndex >= 0) {
        stations[stationIndex] = station
      } else {
        stations.push(station)
      }

      localStorage.setItem(CACHE_KEYS.ALL_STATIONS, JSON.stringify(stations))
    }
  }

  // Method to handle KOT item status updates
  const updateKOTItemStatus = useCallback(async (kotItemId: number, newStatus: string): Promise<KOTItem> => {
    try {
      console.log(`🔄 Updating KOT item ${kotItemId} status to ${newStatus}...`)

      // Try different endpoints for KOT status updates
      try {
        // First try: PUT method
        const response: AxiosResponse<KOTItem> = await kitchenDashboardApi.put(
          `/KitchenDashboard/kot-items/${kotItemId}/status`,
          { status: newStatus },
        )

        console.log("✅ KOT item status updated successfully:", response.data)
        return response.data
      } catch (error1) {
        console.log("Primary KOT status endpoint failed, trying alternative...", error1)

        try {
          // Second try: POST method with status in path
          const response: AxiosResponse<KOTItem> = await kitchenDashboardApi.post(
            `/KitchenDashboard/UpdateKOTItemStatus/${kotItemId}`,
            { status: newStatus },
          )

          console.log("✅ KOT item status updated with alternative endpoint:", response.data)
          return response.data
        } catch (error2) {
          console.log("Second KOT status endpoint failed, trying another format...", error2)

          // Third try: POST with different path format
          const response: AxiosResponse<KOTItem> = await kitchenDashboardApi.put(
            `/KitchenDashboard/kot-items/${kotItemId}/update-status`,
            { status: newStatus },
          )

          console.log("✅ KOT item status updated using different endpoint format:", response.data)
          return response.data
        }
      }
    } catch (error) {
      console.error(`❌ Error updating KOT item ${kotItemId} status:`, error)

      // Handle offline case
      if (!navigator.onLine) {
        console.log("Device is offline, storing KOT status update for later...")

        const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
        const changes = JSON.parse(pendingChanges)

        changes.push({
          type: "UPDATE_KOT_STATUS",
          kotItemId,
          newStatus,
          timestamp: new Date().toISOString(),
        })

        localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

        // Update KOT item in any station cache it might be in
        try {
          const allStationsJson = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
          if (allStationsJson) {
            const allStations = JSON.parse(allStationsJson)
            let kotUpdated = false

            // Check each station for the KOT item
            for (const station of allStations) {
              const stationDetailsJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(station.stationId))
              if (stationDetailsJson) {
                const stationDetails = JSON.parse(stationDetailsJson)

                if (stationDetails.pendingKOTItems && Array.isArray(stationDetails.pendingKOTItems)) {
                  const kotIndex = stationDetails.pendingKOTItems.findIndex(
                    (kot: KOTItem) => kot.kotItemId === kotItemId,
                  )

                  if (kotIndex >= 0) {
                    stationDetails.pendingKOTItems[kotIndex].status = newStatus
                    stationDetails.pendingKOTItems[kotIndex].pendingSync = true
                    localStorage.setItem(CACHE_KEYS.STATION_DETAILS(station.stationId), JSON.stringify(stationDetails))
                    kotUpdated = true

                    return {
                      ...stationDetails.pendingKOTItems[kotIndex],
                      pendingSync: true,
                    }
                  }
                }
              }
            }

            if (!kotUpdated) {
              console.warn(`Could not find KOT item ${kotItemId} in any station cache`)
            }
          }
        } catch (cacheError) {
          console.error("Error updating KOT item in cache:", cacheError)
        }
      }

      const errorMessage = error instanceof Error ? error.message : String(error)
      throw new Error(`Failed to update KOT item status: ${errorMessage}`)
    }
  }, [])

  // CORE STATION OPERATIONS

  // Get all stations with improved error handling and caching
  const getAllStations = useCallback(async (retryCount = 0): Promise<Station[]> => {
    return debouncedRequest("getAllStations", async () => {
      try {
        console.log("🔄 Fetching all stations...")
        const response: AxiosResponse<{ $id: string; $values: Station[] }> =
          await kitchenDashboardApi.get("/KitchenDashboard/stations")

        // Handle the special API response format with $values
        const stations = response.data.$values || response.data

        // Normalize the data
        const normalizedStations = Array.isArray(stations) ? stations.map(normalizeStation) : []

        // Cache successful response
        localStorage.setItem(CACHE_KEYS.ALL_STATIONS, JSON.stringify(normalizedStations))

        console.log("✅ Stations fetched successfully:", normalizedStations)
        return normalizedStations
      } catch (error) {
        console.error("❌ Error fetching all stations:", error)

        // Implement retry logic
        if (retryCount < 2) {
          console.log(`Retrying getAllStations (${retryCount + 1}/2)...`)
          await new Promise((resolve) => setTimeout(resolve, 2000 * (retryCount + 1)))
          return getAllStations(retryCount + 1)
        }

        // Fallback to cached data if available
        const cachedStations = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
        if (cachedStations) {
          console.log("Using cached station data due to API error")
          return JSON.parse(cachedStations)
        }

        return []
      }
    })
  }, [])

  // Get station by ID with error handling and caching
  const getStationById = useCallback(
    async (stationId: number, retryCount = 0): Promise<Station> => {
      try {
        console.log(`🔄 Fetching station ${stationId}...`)
        const response: AxiosResponse<Station> = await kitchenDashboardApi.get(
          `/KitchenDashboard/stations/${stationId}`,
        )

        const normalizedStation = normalizeStation(response.data)

        // Cache successful response
        localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(normalizedStation))

        console.log("✅ Station fetched successfully:", normalizedStation)
        return normalizedStation
      } catch (error) {
        console.error(`❌ Error fetching station ${stationId}:`, error)

        // Implement retry logic
        if (retryCount < 2) {
          console.log(`Retrying getStationById (${retryCount + 1}/2)...`)
          await new Promise((resolve) => setTimeout(resolve, 2000 * (retryCount + 1)))
          return getStationById(stationId, retryCount + 1)
        }

        // Try to get the station from getAllStations if individual fetch fails
        try {
          console.log("Attempting to find station in cached list...")
          const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))

          if (cachedStationJson) {
            const cachedStation = JSON.parse(cachedStationJson)
            console.log("Using cached station data due to API error")
            return cachedStation
          }

          const allStations = await getAllStations()
          const foundStation = allStations.find((s) => s.stationId === stationId)

          if (foundStation) {
            console.log("Found station in station list")
            return foundStation
          }
        } catch (fallbackError) {
          console.error("Fallback station fetch also failed:", fallbackError)
        }

        throw new Error(`Station with ID ${stationId} could not be retrieved`)
      }
    },
    [getAllStations],
  )

  // Get menu items for a station with improved error handling
  const getStationMenuItems = useCallback(async (stationId: number, retryCount = 0): Promise<MenuItem[]> => {
    try {
      console.log(`🔄 Fetching menu items for station ${stationId}...`)
      const response: AxiosResponse<MenuItem[]> = await kitchenDashboardApi.get(
        `/KitchenDashboard/stations/${stationId}/menu-items`,
      )

      const menuItems = response.data || []
      console.log("✅ Menu items fetched successfully:", menuItems)

      // Cache menu items with station details
      try {
        const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
        if (cachedStationJson) {
          const cachedStation = JSON.parse(cachedStationJson)
          cachedStation.assignedMenuItems = menuItems
          localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(cachedStation))
        }
      } catch (cacheError) {
        console.error("Error caching menu items:", cacheError)
      }

      return menuItems
    } catch (error) {
      console.error(`❌ Error fetching menu items for station ${stationId}:`, error)

      // Implement retry logic
      if (retryCount < 2) {
        console.log(`Retrying getStationMenuItems (${retryCount + 1}/2)...`)
        await new Promise((resolve) => setTimeout(resolve, 2000 * (retryCount + 1)))
        return getStationMenuItems(stationId, retryCount + 1)
      }

      // Try alternative endpoint if available
      try {
        const response: AxiosResponse<MenuItem[]> = await kitchenDashboardApi.get(
          `/KitchenDashboard/stationById/${stationId}/menu-items`,
        )
        return response.data || []
      } catch (alternativeError) {
        console.log("Alternative endpoint also failed")
      }

      // Check if we have cached menu items for this station
      try {
        const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
        if (cachedStationJson) {
          const cachedStation = JSON.parse(cachedStationJson)
          if (cachedStation.assignedMenuItems && Array.isArray(cachedStation.assignedMenuItems)) {
            console.log("Using cached menu items")
            return cachedStation.assignedMenuItems
          }
        }
      } catch (cacheError) {
        console.error("Error reading cached menu items:", cacheError)
      }

      return [] // Return empty array if all attempts fail
    }
  }, [])

  // Get pending KOT items for a station with improved error handling
  const getStationPendingKOTItems = useCallback(async (stationId: number, retryCount = 0): Promise<KOTItem[]> => {
    try {
      console.log(`🔄 Fetching pending KOT items for station ${stationId}...`)

      // Try primary endpoint
      try {
        const response: AxiosResponse<KOTItem[]> = await kitchenDashboardApi.get(
          `/KitchenDashboard/stations/${stationId}/pending-kot-items`,
        )
        console.log("✅ Pending KOT items fetched successfully:", response.data)
        return response.data || []
      } catch (primaryError) {
        console.log("Primary KOT endpoint failed, trying alternative...")

        // Try alternative endpoint
        const response: AxiosResponse<KOTItem[]> = await kitchenDashboardApi.get(
          `/KitchenDashboard/stationById/${stationId}/pending-kot-items`,
        )
        console.log("✅ Pending KOT items fetched from alternative endpoint:", response.data)
        return response.data || []
      }
    } catch (error) {
      console.error(`❌ Error fetching pending KOT items for station ${stationId}:`, error)

      // Implement retry logic
      if (retryCount < 2) {
        console.log(`Retrying getStationPendingKOTItems (${retryCount + 1}/2)...`)
        await new Promise((resolve) => setTimeout(resolve, 2000 * (retryCount + 1)))
        return getStationPendingKOTItems(stationId, retryCount + 1)
      }

      // Try one more alternative endpoint format if available
      try {
        const response: AxiosResponse<KOTItem[]> = await kitchenDashboardApi.get(
          `/KitchenDashboard/kot-items/station/${stationId}`,
        )
        return response.data || []
      } catch (finalError) {
        console.log("All KOT endpoints failed")
      }

      // Check if we have cached KOT items
      try {
        const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
        if (cachedStationJson) {
          const cachedStation = JSON.parse(cachedStationJson)
          if (cachedStation.pendingKOTItems && Array.isArray(cachedStation.pendingKOTItems)) {
            console.log("Using cached KOT items")
            return cachedStation.pendingKOTItems
          }
        }
      } catch (cacheError) {
        console.error("Error reading cached KOT items:", cacheError)
      }

      return [] // Return empty array if all attempts fail
    }
  }, [])

  // Get station with comprehensive details
  const getStationWithDetails = useCallback(
    async (stationId: number): Promise<Station> => {
      try {
        console.log(`🔄 Fetching detailed station ${stationId}...`)

        // Try optimized endpoint first if available
        try {
          const response: AxiosResponse<Station> = await kitchenDashboardApi.get(
            `/KitchenDashboard/stations/${stationId}/details`,
          )

          const detailedStation = normalizeStation(response.data)
          localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(detailedStation))

          console.log("✅ Detailed station fetched with single request")
          return detailedStation
        } catch (detailsEndpointError) {
          // Fallback to multiple requests if detailed endpoint not available
          console.log("Detailed station endpoint not available, fetching components separately")

          // Get basic station info
          const station = await getStationById(stationId)

          // Use Promise.allSettled to handle partial failures gracefully
          const [menuItems, kotItems] = await Promise.allSettled([
            getStationMenuItems(stationId),
            getStationPendingKOTItems(stationId),
          ])

          const detailedStation: Station = {
            ...station,
            assignedMenuItems: menuItems.status === "fulfilled" ? menuItems.value : [],
            pendingKOTItems: kotItems.status === "fulfilled" ? kotItems.value : [],
          }

          // Cache the combined result
          localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(detailedStation))

          console.log("✅ Detailed station assembled from multiple requests")
          return detailedStation
        }
      } catch (error) {
        console.error(`❌ Error fetching detailed station ${stationId}:`, error)

        // Try cached data as last resort
        const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
        if (cachedStationJson) {
          console.log("Using cached detailed station data due to API error")
          return JSON.parse(cachedStationJson)
        }

        throw error
      }
    },
    [getStationById, getStationMenuItems, getStationPendingKOTItems],
  )

  // Create new station - FIXED METHOD
  const createStation = useCallback(async (stationData: StationCreateRequest): Promise<Station> => {
    try {
      console.log("🔄 Creating station:", stationData)
      console.log("Endpoint being called: /KitchenDashboard/CreateStations")

      // Remove trailing slash if present in base URL to avoid double slash
      const endpoint = "/KitchenDashboard/CreateStations"

      try {
        // First try: Correct endpoint from your API
        const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
          endpoint,
          stationData,
        )

        console.log("✅ Station created successfully:", response.data)
        const createdStation = normalizeStation(response.data)

        // Refresh station cache after creating
        updateStationCache(createdStation)

        return createdStation
      } catch (error1) {
        console.log("Primary create endpoint failed, trying alternative...", error1)

        try {
          // Second try: PUT method if POST doesn't work
          const response: AxiosResponse<Station> = await kitchenDashboardApi.put(
            endpoint,
            stationData,
          )

          console.log("✅ Station created using PUT method:", response.data)
          const createdStation = normalizeStation(response.data)

          // Refresh station cache after creating
          updateStationCache(createdStation)

          return createdStation
        } catch (error2) {
          console.log("PUT method also failed, trying different endpoint structure...", error2)

          // Third try: Different endpoint structure
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            "/KitchenDashboard/stations",
            stationData,
          )

          console.log("✅ Station created using different endpoint:", response.data)
          const createdStation = normalizeStation(response.data)

          // Refresh station cache after creating
          updateStationCache(createdStation)

          return createdStation
        }
      }
    } catch (error: any) {
      console.error("❌ Error creating station:", error)

      // Provide more detailed error information
      if (error.response) {
        console.error("Response status:", error.response.status)
        console.error("Response data:", error.response.data)
        console.error("Response headers:", error.response.headers)
      }

      // Store pending change for later sync if offline
      if (!navigator.onLine) {
        console.log("Device is offline, storing create request for later...")
        const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
        const changes = JSON.parse(pendingChanges)

        changes.push({
          type: "CREATE",
          data: stationData,
          timestamp: new Date().toISOString(),
        })

        localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

        // Return mock response for offline operation
        const mockStation: Station = {
          ...normalizeStation({
            stationName: stationData.stationName,
            stationType: stationData.stationType,
            description: stationData.description || "",
            isActive: true,
            // Use negative ID to indicate this is a local-only record
            stationId: -Date.now(),
          }),
          // Add pending flag for UI
          pendingSync: true,
        } as Station

        return mockStation
      }

      throw new Error(`Failed to create station: ${error.message || "Unknown error"}`)
    }
  }, [])

  // Toggle station active status
  const toggleStationStatus = useCallback(
    async (stationId: number): Promise<Station> => {
      try {
        console.log(`🔄 Toggling station ${stationId} status...`)

        // Use the dedicated toggle endpoint
        const response: AxiosResponse<Station> = await kitchenDashboardApi.put(
          `/KitchenDashboard/${stationId}/toggle`,
          {},
        )

        console.log("✅ Station status toggled successfully:", response.data)
        const updatedStation = normalizeStation(response.data)
        updateStationCache(updatedStation)
        return updatedStation
      } catch (error1) {
        console.log("Primary toggle endpoint failed, trying alternative...", error1)

        try {
          // Alternative toggle endpoint format
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            `/KitchenDashboard/stations/${stationId}/toggle-status`,
            {},
          )

          console.log("✅ Station status toggled using alternative endpoint:", response.data)
          const updatedStation = normalizeStation(response.data)
          updateStationCache(updatedStation)
          return updatedStation
        } catch (error2) {
          console.log("Second toggle endpoint failed, trying with explicit status...", error2)

          // Get current station first to know its status
          try {
            const currentStation = await getStationById(stationId)
            const newStatus = !currentStation.isActive

            console.log(`Changing station status from ${currentStation.isActive} to ${newStatus} using direct update`)

            // Try direct update endpoint
            const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
              `/KitchenDashboard/stations/${stationId}/update-status`,
              { isActive: newStatus },
            )

            console.log("✅ Station status updated directly:", response.data)
            const updatedStation = normalizeStation(response.data)
            updateStationCache(updatedStation)
            return updatedStation
          } catch (error3) {
            console.error(`❌ All toggle endpoint attempts failed:`, error3)

            // Handle offline case
            if (!navigator.onLine) {
              console.log("Device is offline, attempting to toggle status in local cache...")

              try {
                const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
                if (cachedStationJson) {
                  const cachedStation = JSON.parse(cachedStationJson)
                  cachedStation.isActive = !cachedStation.isActive
                  cachedStation.pendingSync = true
                  localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(cachedStation))

                  // Store pending change
                  const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
                  const changes = JSON.parse(pendingChanges)
                  changes.push({
                    type: "TOGGLE_STATUS",
                    stationId,
                    timestamp: new Date().toISOString(),
                  })
                  localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

                  return cachedStation as Station
                }
              } catch (cacheError) {
                console.error("Error updating local cache:", cacheError)
              }
            }

            const errorMessage = error3 instanceof Error ? error3.message : String(error3)
            throw new Error(`Failed to toggle station status: ${errorMessage}`)
          }
        }
      }
    },
    [getStationById],
  )

  // Update station - COMPLETELY REVISED METHOD
  const updateStation = useCallback(
    async (stationId: number, stationData: StationUpdateRequest): Promise<Station> => {
      try {
        console.log(`🔄 Updating station ${stationId}:`, stationData)

        // Based on the pattern from createStations, try UpdateStations (plural)
        try {
          // First try: POST to UpdateStations with stationId in body
          const payload = {
            stationId: stationId,
            ...stationData
          }
          
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            `/KitchenDashboard/UpdateStations`,
            payload,
          )

          console.log("✅ Station updated successfully:", response.data)
          const updatedStation = normalizeStation(response.data)
          updateStationCache(updatedStation)
          return updatedStation
        } catch (error1) {
          console.log("First update endpoint failed, trying alternative...", error1)

          try {
            // Second try: PUT method to stations endpoint
            const response: AxiosResponse<Station> = await kitchenDashboardApi.put(
              `/KitchenDashboard/${stationId}`,
              stationData,
            )

            console.log("✅ Station updated using PUT method:", response.data)
            const updatedStation = normalizeStation(response.data)
            updateStationCache(updatedStation)
            return updatedStation
          } catch (error2) {
            console.log("PUT endpoint failed, trying different pattern...", error2)

            try {
              // Third try: POST to UpdateStation (singular) with ID in path
              const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
                `/KitchenDashboard/UpdateStation/${stationId}`,
                stationData,
              )

              console.log("✅ Station updated using singular endpoint:", response.data)
              const updatedStation = normalizeStation(response.data)
              updateStationCache(updatedStation)
              return updatedStation
            } catch (error3) {
              console.log("Singular endpoint failed, trying direct PUT...", error3)

              // Fourth try: Simple PUT to stations with ID
              const response: AxiosResponse<Station> = await kitchenDashboardApi.put(
                `/KitchenDashboard/stations`,
                { stationId, ...stationData },
              )

              console.log("✅ Station updated using direct PUT:", response.data)
              const updatedStation = normalizeStation(response.data)
              updateStationCache(updatedStation)
              return updatedStation
            }
          }
        }
      } catch (error: any) {
        console.error(`❌ Error updating station ${stationId}:`, error)

        // Handle offline case
        if (!navigator.onLine) {
          console.log("Device is offline, storing update request for later...")
          const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
          const changes = JSON.parse(pendingChanges)

          changes.push({
            type: "UPDATE",
            stationId,
            data: stationData,
            timestamp: new Date().toISOString(),
          })

          localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

          // Update local cache to reflect changes immediately in UI
          try {
            const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
            if (cachedStationJson) {
              const cachedStation = JSON.parse(cachedStationJson)
              const updatedCachedStation = {
                ...cachedStation,
                ...stationData,
                pendingSync: true,
              }
              localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(updatedCachedStation))
              return updatedCachedStation as Station
            }
          } catch (cacheError) {
            console.error("Error updating local cache:", cacheError)
          }
        }

        throw new Error(`Failed to update station: ${error.message || "Unknown error"}`)
      }
    },
    []
  )

  // Explicitly set station status
  const updateStationStatus = useCallback(
    async (stationId: number, isActive: boolean): Promise<Station> => {
      console.log(`🔄 Setting station ${stationId} status to ${isActive}...`)

      try {
        // Try dedicated status update endpoint first
        const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
          `/KitchenDashboard/stations/${stationId}/status`,
          { isActive },
        )

        console.log("✅ Station status updated successfully:", response.data)
        const updatedStation = normalizeStation(response.data)
        updateStationCache(updatedStation)
        return updatedStation
      } catch (error) {
        console.log("Dedicated status endpoint failed, falling back to general update...", error)

        // Fallback to regular update
        return await updateStation(stationId, { isActive })
      }
    },
    [updateStation],
  )

  // Delete station - REVISED METHOD
  const deleteStation = useCallback(async (stationId: number): Promise<void> => {
    try {
      console.log(`🔄 Deleting station ${stationId}...`)

      try {
        // First try: Based on pattern, try DeleteStations (plural)
        const response = await kitchenDashboardApi.post(`/KitchenDashboard/DeleteStations`, { stationId })
        console.log("✅ Station deleted using DeleteStations endpoint:", response.data)
      } catch (error1) {
        console.log("DeleteStations endpoint failed, trying alternative...", error1)

        try {
          // Second try: Standard DELETE endpoint
          await kitchenDashboardApi.delete(`/KitchenDashboard/stations/${stationId}`)
          console.log("✅ Station deleted successfully using DELETE")
        } catch (error2) {
          console.log("Standard DELETE failed, trying POST to delete...", error2)

          try {
            // Third try: POST to delete endpoint
            await kitchenDashboardApi.post(`/KitchenDashboard/stations/${stationId}/delete`, {})
            console.log("✅ Station deleted using POST to delete endpoint")
          } catch (error3) {
            console.log("POST delete failed, trying with explicit delete path...", error3)

            // Fourth try: DELETE with explicit path
            await kitchenDashboardApi.delete(`/KitchenDashboard/DeleteStation/${stationId}`)
            console.log("✅ Station deleted using explicit delete path")
          }
        }
      }

      // Update caches
      localStorage.removeItem(CACHE_KEYS.STATION_DETAILS(stationId))

      const cachedStationsJson = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
      if (cachedStationsJson) {
        const cachedStations = JSON.parse(cachedStationsJson)
        const filteredStations = cachedStations.filter((station: Station) => station.stationId !== stationId)
        localStorage.setItem(CACHE_KEYS.ALL_STATIONS, JSON.stringify(filteredStations))
      }
    } catch (error) {
      console.error(`❌ Error deleting station ${stationId}:`, error)

      // Handle offline case
      if (!navigator.onLine) {
        console.log("Device is offline, marking station for deletion when back online...")

        // Store pending deletion
        const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
        const changes = JSON.parse(pendingChanges)

        changes.push({
          type: "DELETE",
          stationId,
          timestamp: new Date().toISOString(),
        })

        localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

        // Update local cache to reflect deletion
        try {
          // Mark as deleted in all stations cache
          const cachedStationsJson = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
          if (cachedStationsJson) {
            const cachedStations = JSON.parse(cachedStationsJson)
            const updatedStations = cachedStations.map((station: Station) =>
              station.stationId === stationId ? { ...station, isDeleted: true, pendingSync: true } : station,
            )
            localStorage.setItem(CACHE_KEYS.ALL_STATIONS, JSON.stringify(updatedStations))
          }

          // Mark as deleted in station details cache
          const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
          if (cachedStationJson) {
            const cachedStation = JSON.parse(cachedStationJson)
            cachedStation.isDeleted = true
            cachedStation.pendingSync = true
            localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(cachedStation))
          }

          return // Successful offline operation
        } catch (cacheError) {
          console.error("Error updating local cache for deletion:", cacheError)
        }
      }

      throw error
    }
  }, [])

  // Get all pending KOT items across all stations
  const getAllPendingKOTItems = useCallback(
    async (retryCount = 0): Promise<PendingKOTItem[]> => {
      try {
        console.log("🔄 Fetching all pending KOT items...")

        // Try different endpoints based on API structure
        try {
          const response: AxiosResponse<PendingKOTItem[]> = await kitchenDashboardApi.get(
            "/KitchenDashboard/GetAllStation/pending-kot-items",
          )
          console.log("✅ All pending KOT items fetched successfully:", response.data)
          return response.data || []
        } catch (primaryError) {
          console.log("Primary all KOT endpoint failed, trying alternative...")

          const response: AxiosResponse<PendingKOTItem[]> = await kitchenDashboardApi.get(
            "/KitchenDashboard/kot-items/pending",
          )
          console.log("✅ All pending KOT items fetched from alternative endpoint:", response.data)
          return response.data || []
        }
      } catch (error) {
        console.error("❌ Error fetching all pending KOT items:", error)

        // Implement retry logic
        if (retryCount < 2) {
          console.log(`Retrying getAllPendingKOTItems (${retryCount + 1}/2)...`)
          await new Promise((resolve) => setTimeout(resolve, 2000 * (retryCount + 1)))
          return getAllPendingKOTItems(retryCount + 1)
        }

        // If all endpoints fail, try to build a list from individual station KOT items
        try {
          console.log("Attempting to construct KOT items from all stations...")
          const stations = await getAllStations()

          const stationKotPromises = stations.map(
            (station) => getStationPendingKOTItems(station.stationId).catch(() => []), // Ignore errors for individual stations
          )

          const allStationKotItems = await Promise.all(stationKotPromises)
          const combinedKotItems = allStationKotItems.flat()

          // Add stationId to each item before casting
          const kotItemsWithStationId = combinedKotItems.map((item) => ({
            ...item,
            stationId: item.stationId || 1, // Provide default stationId if missing
          }))

          console.log(`Constructed ${kotItemsWithStationId.length} KOT items from station data`)
          return kotItemsWithStationId as PendingKOTItem[]
        } catch (constructionError) {
          console.error("Failed to construct KOT items from stations:", constructionError)
        }

        return [] // Return empty array if endpoint doesn't exist
      }
    },
    [getAllStations, getStationPendingKOTItems],
  )

  // Assign menu items to station - REVISED METHOD
  const assignMenuItems = useCallback(async (stationId: number, menuItemIds: number[]): Promise<Station> => {
    try {
      console.log(`🔄 Assigning menu items to station ${stationId}:`, menuItemIds)

      // Try different endpoints and payload formats
      try {
        // First try: UpdateStations with assignedMenuItemIds
        const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
          `/KitchenDashboard/UpdateStations`,
          {
            stationId,
            assignedMenuItemIds: menuItemIds
          },
        )

        console.log("✅ Menu items assigned successfully via UpdateStations:", response.data)
        const updatedStation = normalizeStation(response.data)
        updateStationCache(updatedStation)
        return updatedStation
      } catch (error1) {
        console.log("UpdateStations endpoint failed, trying dedicated assign endpoint...", error1)

        try {
          // Second try: Dedicated assign endpoint
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            `/KitchenDashboard/stations/${stationId}/assign-menu-items`,
            { menuItemIds },
          )

          console.log("✅ Menu items assigned using dedicated endpoint:", response.data)
          const updatedStation = normalizeStation(response.data)
          updateStationCache(updatedStation)
          return updatedStation
        } catch (error2) {
          console.log("Dedicated endpoint failed, trying different format...", error2)

          // Third try: Different format
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            `/KitchenDashboard/AssignMenuItemsToStation/${stationId}`,
            menuItemIds,
          )

          console.log("✅ Menu items assigned using different endpoint format:", response.data)
          const updatedStation = normalizeStation(response.data)
          updateStationCache(updatedStation)
          return updatedStation
        }
      }
    } catch (error) {
      console.error(`❌ Error assigning menu items to station ${stationId}:`, error)

      // Handle offline case
      if (!navigator.onLine) {
        console.log("Device is offline, storing menu item assignment for later...")

        // Store pending assignment
        const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
        const changes = JSON.parse(pendingChanges)

        changes.push({
          type: "ASSIGN_MENU_ITEMS",
          stationId,
          menuItemIds,
          timestamp: new Date().toISOString(),
        })

        localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

        // Update local cache optimistically
        try {
          const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(stationId))
          if (cachedStationJson) {
            const cachedStation = JSON.parse(cachedStationJson)
            cachedStation.assignedMenuItems = cachedStation.assignedMenuItems || []

            // Update cached assigned menu items (would need full menu item details ideally)
            // For now, just store IDs with placeholder data until sync
            const newMenuItems = menuItemIds.map((id) => ({
              menuItemId: id,
              name: `Pending Item ${id}`,
              category: "Pending",
              price: 0,
              preparationTime: 0,
            }))

            cachedStation.assignedMenuItems = newMenuItems
            cachedStation.pendingSync = true

            localStorage.setItem(CACHE_KEYS.STATION_DETAILS(stationId), JSON.stringify(cachedStation))
            return cachedStation as Station
          }
        } catch (cacheError) {
          console.error("Error updating local cache for menu items:", cacheError)
        }
      }

      throw error
    }
  }, [])

  // Update station display order
  const updateStationOrder = useCallback(
    async (stationId: number, displayOrder: number): Promise<Station> => {
      try {
        console.log(`🔄 Updating station ${stationId} display order to ${displayOrder}...`)

        try {
          // Try UpdateStations endpoint for display order
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            `/KitchenDashboard/UpdateStations`,
            {
              stationId,
              displayOrder
            },
          )

          console.log("✅ Station display order updated successfully:", response.data)
          const updatedStation = normalizeStation(response.data)
          updateStationCache(updatedStation)
          return updatedStation
        } catch (error) {
          console.log("UpdateStations endpoint failed, falling back to regular update...", error)

          // Fall back to regular update method
          return await updateStation(stationId, { displayOrder })
        }
      } catch (error) {
        console.error(`❌ Error updating station ${stationId} display order:`, error)
        throw error
      }
    },
    [updateStation],
  )

  // Batch update station display orders
  const updateStationsOrder = useCallback(
    async (stationOrders: { stationId: number; displayOrder: number }[]): Promise<Station[]> => {
      try {
        console.log(`🔄 Updating multiple station display orders...`, stationOrders)

        // Try different batch endpoint formats
        try {
          // First try: Update multiple stations via batch endpoint
          const updatePromises = stationOrders.map(order => 
            kitchenDashboardApi.post(`/KitchenDashboard/UpdateStations`, {
              stationId: order.stationId,
              displayOrder: order.displayOrder
            })
          )
          
          const responses = await Promise.all(updatePromises)
          const updatedStations = responses.map(response => normalizeStation(response.data))
          
          console.log("✅ Station display orders updated successfully with batch API")
          return updatedStations
        } catch (error1) {
          console.log("Batch update failed, trying individual updates...", error1)

          // Fall back to individual updates
          const results = await Promise.all(
            stationOrders.map((item) => updateStationOrder(item.stationId, item.displayOrder)),
          )

          console.log("✅ Station display orders updated individually")
          return results
        }
      } catch (error) {
        console.error(`❌ Error updating station display orders:`, error)

        // Handle offline case
        if (!navigator.onLine) {
          console.log("Device is offline, storing order updates for later...")

          // Store pending order updates
          const pendingChanges = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES) || "[]"
          const changes = JSON.parse(pendingChanges)

          stationOrders.forEach((orderUpdate) => {
            changes.push({
              type: "UPDATE",
              stationId: orderUpdate.stationId,
              data: { displayOrder: orderUpdate.displayOrder },
              timestamp: new Date().toISOString(),
            })

            // Update local cache
            try {
              const cachedStationJson = localStorage.getItem(CACHE_KEYS.STATION_DETAILS(orderUpdate.stationId))
              if (cachedStationJson) {
                const cachedStation = JSON.parse(cachedStationJson)
                cachedStation.displayOrder = orderUpdate.displayOrder
                cachedStation.pendingSync = true
                localStorage.setItem(CACHE_KEYS.STATION_DETAILS(orderUpdate.stationId), JSON.stringify(cachedStation))
              }
            } catch (cacheError) {
              console.error(`Error updating local cache for station ${orderUpdate.stationId}:`, cacheError)
            }
          })

          localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(changes))

          // Update all stations cache if exists
          try {
            const allStationsJson = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
            if (allStationsJson) {
              const allStations = JSON.parse(allStationsJson)

              const updatedStations = allStations.map((station: Station) => {
                const orderUpdate = stationOrders.find((update) => update.stationId === station.stationId)
                if (orderUpdate) {
                  return {
                    ...station,
                    displayOrder: orderUpdate.displayOrder,
                    pendingSync: true,
                  }
                }
                return station
              })

              localStorage.setItem(CACHE_KEYS.ALL_STATIONS, JSON.stringify(updatedStations))
              return updatedStations.filter((station: Station) =>
                stationOrders.some((update) => update.stationId === station.stationId),
              )
            }
          } catch (cacheError) {
            console.error("Error updating all stations cache:", cacheError)
          }
        }

        throw error
      }
    },
    [updateStationOrder],
  )

  // Get all menu items (not just assigned to stations)
  const getAllMenuItems = useCallback(async (): Promise<MenuItem[]> => {
    try {
      console.log("🔄 Fetching all menu items...")

      try {
        // First try: Standard menu items endpoint
        const response: AxiosResponse<MenuItem[]> = await kitchenDashboardApi.get("/KitchenDashboard/menu-items")
        console.log("✅ All menu items fetched successfully:", response.data)
        return response.data || []
      } catch (error1) {
        console.log("Primary menu items endpoint failed, trying alternative...", error1)

        try {
          // Second try: Alternative endpoint path
          const response: AxiosResponse<MenuItem[]> = await kitchenDashboardApi.get("/Menu/items")
          console.log("✅ All menu items fetched from alternative endpoint:", response.data)
          return response.data || []
        } catch (error2) {
          console.log("Second menu items endpoint failed, trying another path...", error2)

          // Third try: Another alternative path
          const response: AxiosResponse<MenuItem[]> = await kitchenDashboardApi.get("/KitchenDashboard/getAllMenuItems")
          console.log("✅ All menu items fetched from third endpoint:", response.data)
          return response.data || []
        }
      }
    } catch (error) {
      console.error("❌ Error fetching all menu items:", error)
      return [] // Return empty array if all endpoints fail
    }
  }, [])

  // UTILITIES AND ADDITIONAL FEATURES

  // Setup polling for real-time updates
  const setupStationPolling = (interval = 30000) => {
    let pollTimer: number

    const startPolling = () => {
      pollTimer = window.setInterval(() => {
        getAllStations()
          .then((_stations) => {
            console.log("Stations updated via polling")
          })
          .catch((error) => {
            console.error("Polling update failed:", error)
          })
      }, interval)
    }

    const stopPolling = () => {
      window.clearInterval(pollTimer)
    }

    return { startPolling, stopPolling }
  }

  // Sync pending changes when online
  const syncPendingChanges = useCallback(async (): Promise<void> => {
    if (!navigator.onLine) return

    const pendingChangesJson = localStorage.getItem(CACHE_KEYS.PENDING_CHANGES)
    if (!pendingChangesJson) return

    const pendingChanges = JSON.parse(pendingChangesJson)
    if (pendingChanges.length === 0) return

    console.log(`🔄 Syncing ${pendingChanges.length} pending changes...`)

    // Sort by timestamp to maintain operation order
    pendingChanges.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    const failedChanges = []

    for (const change of pendingChanges) {
      try {
        switch (change.type) {
          case "CREATE":
            await createStation(change.data)
            break

          case "UPDATE":
            await updateStation(change.stationId, change.data)
            break

          case "DELETE":
            await deleteStation(change.stationId)
            break

          case "ASSIGN_MENU_ITEMS":
            await assignMenuItems(change.stationId, change.menuItemIds)
            break

          case "UPDATE_KOT_STATUS":
            await updateKOTItemStatus(change.kotItemId, change.newStatus)
            break

          case "TOGGLE_STATUS":
            await toggleStationStatus(change.stationId)
            break

          default:
            console.warn(`Unknown change type: ${change.type}`, change)
            failedChanges.push(change)
        }
      } catch (error) {
        console.error(`Failed to sync change:`, change, error)
        failedChanges.push(change)
      }
    }

    // Update pending changes with only failed ones
    if (failedChanges.length > 0) {
      localStorage.setItem(CACHE_KEYS.PENDING_CHANGES, JSON.stringify(failedChanges))
      console.log(`⚠️ ${failedChanges.length} changes failed to sync and will be retried later`)
    } else {
      localStorage.removeItem(CACHE_KEYS.PENDING_CHANGES)
      console.log(`✅ All pending changes synced successfully`)
    }

    // Refresh all stations data
    await getAllStations()
  }, [
    createStation,
    updateStation,
    deleteStation,
    assignMenuItems,
    updateKOTItemStatus,
    toggleStationStatus,
    getAllStations,
  ])

  // Set up listeners for online/offline events
  useEffect(() => {
    const handleOnline = () => {
      console.log("🌐 Back online, syncing pending changes...")
      syncPendingChanges()
    }

    window.addEventListener("online", handleOnline)

    // Try to sync pending changes when component mounts
    if (navigator.onLine) {
      syncPendingChanges()
    }

    return () => {
      window.removeEventListener("online", handleOnline)
    }
  }, [syncPendingChanges])

  // Helper to refresh all station data
  const refreshAllStationData = useCallback(async (): Promise<void> => {
    console.log("🔄 Refreshing all station data...")

    // Clear caches first
    const allStationsJson = localStorage.getItem(CACHE_KEYS.ALL_STATIONS)
    if (allStationsJson) {
      try {
        const allStations = JSON.parse(allStationsJson)

        // Clear individual station caches
        for (const station of allStations) {
          localStorage.removeItem(CACHE_KEYS.STATION_DETAILS(station.stationId))
        }
      } catch (error) {
        console.error("Error clearing station caches:", error)
      }
    }

    localStorage.removeItem(CACHE_KEYS.ALL_STATIONS)

    // Fetch fresh data
    await getAllStations()
    console.log("✅ All station data refreshed")
  }, [getAllStations])

  // Method to check for API health
  const checkApiHealth = useCallback(async (): Promise<boolean> => {
    try {
      console.log("🔄 Checking API health...")

      // Try to hit a lightweight endpoint
      const response = await kitchenDashboardApi.get("/health", { timeout: 5000 })

      if (response.status >= 200 && response.status < 300) {
        console.log("✅ API is healthy")
        return true
      } else {
        console.warn("⚠️ API returned non-success status:", response.status)
        return false
      }
    } catch (error) {
      console.error("❌ API health check failed:", error)

      // Try an alternative endpoint as fallback
      try {
        const stationsResponse = await kitchenDashboardApi.get("/KitchenDashboard/stations", { timeout: 5000 })
        if (stationsResponse.status >= 200 && stationsResponse.status < 300) {
          console.log("✅ API is responding to stations endpoint")
          return true
        }
      } catch {
        console.error("❌ Secondary API check also failed")
      }

      return false
    }
  }, [])

  // Method to clone a station with its settings
  const cloneStation = useCallback(
    async (stationId: number, newName: string): Promise<Station> => {
      try {
        console.log(`🔄 Cloning station ${stationId} as "${newName}"...`)

        try {
          // First try: Dedicated clone endpoint
          const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
            `/KitchenDashboard/stations/${stationId}/clone`,
            { newStationName: newName },
          )

          console.log("✅ Station cloned successfully with clone API:", response.data)
          return normalizeStation(response.data)
        } catch (cloneApiError) {
          console.log("Clone API not available, trying alternative endpoint...", cloneApiError)

          try {
            // Second try: Alternative clone endpoint
            const response: AxiosResponse<Station> = await kitchenDashboardApi.post(
              `/KitchenDashboard/CloneStation/${stationId}`,
              { stationName: newName },
            )

            console.log("✅ Station cloned with alternative endpoint:", response.data)
            return normalizeStation(response.data)
          } catch (alternativeError) {
            // Fall back to manual cloning
            console.log("Clone APIs not available, performing manual clone...", alternativeError)

            // Get original station details
            const originalStation = await getStationWithDetails(stationId)

            // Extract menu item IDs
            const menuItemIds = originalStation.assignedMenuItems?.map((item) => item.menuItemId) || []

            // Create new station with similar properties
            const newStationData: StationCreateRequest = {
              stationName: newName,
              stationType: originalStation.stationType,
              description: originalStation.description,
              assignedMenuItemIds: menuItemIds,
            }

            const createdStation = await createStation(newStationData)
            console.log("✅ Station cloned manually:", createdStation)

            return createdStation
          }
        }
      } catch (error) {
        console.error(`❌ Error cloning station ${stationId}:`, error)
        throw error
      }
    },
    [getStationWithDetails, createStation],
  )

  // Get station statistics
  const getStationStatistics = useCallback(async (stationId: number): Promise<any> => {
    try {
      console.log(`🔄 Fetching statistics for station ${stationId}...`)
      const response: AxiosResponse<any> = await kitchenDashboardApi.get(
        `/KitchenDashboard/stations/${stationId}/statistics`,
      )
      console.log("✅ Station statistics fetched successfully:", response.data)
      return response.data
    } catch (error) {
      console.error(`❌ Error fetching statistics for station ${stationId}:`, error)

      // Return empty statistics object if endpoint doesn't exist
      return {
        totalOrders: 0,
        averagePreparationTime: 0,
        itemsProcessedToday: 0,
        busyHours: [],
      }
    }
  }, [])

  // Get available station types (for dropdown options)
  const getStationTypes = useCallback(async (): Promise<string[]> => {
    try {
      console.log("🔄 Fetching station types...")

      try {
        const response: AxiosResponse<string[]> = await kitchenDashboardApi.get("/KitchenDashboard/station-types")
        console.log("✅ Station types fetched successfully:", response.data)
        return response.data || []
      } catch (error1) {
        console.log("Primary station types endpoint failed, trying alternative...", error1)

        // Try alternative endpoint
        const response: AxiosResponse<string[]> = await kitchenDashboardApi.get("/KitchenDashboard/GetStationTypes")
        console.log("✅ Station types fetched from alternative endpoint:", response.data)
        return response.data || []
      }
    } catch (error) {
      console.error("❌ Error fetching station types:", error)

      // Extract unique station types from existing stations
      try {
        const stations = await getAllStations()
        const types = [...new Set(stations.map((station) => station.stationType))]
        return types
      } catch (fallbackError) {
        console.error("Fallback station types extraction failed:", fallbackError)
      }

      // Provide default types if nothing else works
      return ["Grill", "Prep", "Fry", "Cold", "Beverage", "Bakery", "Tandoor", "Main Course"]
    }
  }, [getAllStations])

  // Export all service methods
  return {
    // Core CRUD operations
    getAllStations,
    getStationById,
    getStationWithDetails,
    createStation,
    updateStation,
    toggleStationStatus,
    updateStationStatus,
    deleteStation,

    // Menu item operations
    getStationMenuItems,
    assignMenuItems,
    getAllMenuItems,

    // KOT operations
    getStationPendingKOTItems,
    getAllPendingKOTItems,
    updateKOTItemStatus,

    // Display order operations
    updateStationOrder,
    updateStationsOrder,

    // Advanced features
    setupStationPolling,
    syncPendingChanges,
    refreshAllStationData,
    checkApiHealth,
    cloneStation,
    getStationStatistics,
    getStationTypes,
  }
}
