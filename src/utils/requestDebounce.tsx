/**
 * Request Debouncing Utility
 * Prevents duplicate simultaneous requests for the same resource
 * Useful for network-constrained environments and preventing server overload
 */

interface PendingRequest {
  promise: Promise<any>
  resolve: (value: any) => void
  reject: (reason?: any) => void
  timestamp: number
}

const pendingRequests = new Map<string, PendingRequest>()
const REQUEST_TIMEOUT = 60000 // 1 minute timeout for cached requests

/**
 * Deduplicate requests for the same resource
 * If a request is already in flight, returns the same promise
 * @param key Unique key for the request (usually URL or endpoint)
 * @param requestFn Function that makes the actual request
 * @returns Promise resolving to the request result
 */
export async function debouncedRequest<T>(key: string, requestFn: () => Promise<T>): Promise<T> {
  // Check if there's already a pending request for this key
  const existing = pendingRequests.get(key)

  if (existing) {
    // Check if the existing request is still fresh (less than REQUEST_TIMEOUT old)
    if (Date.now() - existing.timestamp < REQUEST_TIMEOUT) {
      console.log(`[Debounce] Using cached promise for: ${key}`)
      return existing.promise
    } else {
      // Existing request is stale, remove it
      pendingRequests.delete(key)
      console.log(`[Debounce] Cleared stale request for: ${key}`)
    }
  }

  // Create new promise for this request
  let resolvePromise: (value: any) => void
  let rejectPromise: (reason?: any) => void

  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve
    rejectPromise = reject
  })

  // Store the pending request
  pendingRequests.set(key, {
    promise,
    resolve: resolvePromise!,
    reject: rejectPromise!,
    timestamp: Date.now(),
  })

  console.log(`[Debounce] Starting new request for: ${key}`)

  // Execute the actual request
  try {
    const result = await requestFn()
    resolvePromise!(result)
    return result
  } catch (error) {
    rejectPromise!(error)
    throw error
  } finally {
    // Clean up the pending request after a delay to allow other callers to use the cached result
    setTimeout(() => {
      pendingRequests.delete(key)
      console.log(`[Debounce] Cleared request from cache: ${key}`)
    }, 1000) // Keep in cache for 1 second after completion
  }
}

/**
 * Clear all pending requests
 */
export function clearAllPendingRequests(): void {
  pendingRequests.clear()
  console.log("[Debounce] Cleared all pending requests")
}

/**
 * Clear a specific pending request by key
 */
export function clearPendingRequest(key: string): void {
  pendingRequests.delete(key)
  console.log(`[Debounce] Cleared pending request: ${key}`)
}

/**
 * Get the number of pending requests
 */
export function getPendingRequestCount(): number {
  return pendingRequests.size
}
