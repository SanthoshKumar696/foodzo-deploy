'use client';

import { useEffect, useState } from "react"
import { useToast } from "./use-toast"

/**
 * Hook to manage storage permissions on mobile devices
 * Requests permissions and provides feedback to user
 */
export const useStoragePermissions = () => {
  const { toast } = useToast()
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  // Detect if device is mobile
  useEffect(() => {
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i
    setIsMobile(mobileRegex.test(userAgent.toLowerCase()))
  }, [])

  // Check storage permissions
  const checkPermissions = async () => {
    if (!isMobile) {
      setHasPermission(true)
      return true
    }

    setIsChecking(true)
    try {
      if (!("permissions" in navigator)) {
        console.log("[v0] Permissions API not available")
        setHasPermission(true) // Assume granted if API not available
        return true
      }

      // Try to query storage permission
      const permission = await navigator.permissions.query({
        name: "storage" as PermissionName,
      } as PermissionDescriptor)

      console.log("[v0] Storage permission state:", permission.state)

      if (permission.state === "denied") {
        setHasPermission(false)
        toast({
          title: "Storage Permission Denied",
          description: "Please enable storage permissions in your device settings to export files",
          variant: "destructive",
        })
        return false
      }

      if (permission.state === "granted") {
        setHasPermission(true)
        return true
      }

      // For 'prompt' state, assume we can proceed
      setHasPermission(true)
      return true
    } catch (error) {
      console.log("[v0] Permission check error:", error)
      // If permission check fails, assume we can proceed anyway
      setHasPermission(true)
      return true
    } finally {
      setIsChecking(false)
    }
  }

  // Request storage permissions
  const requestPermissions = async (): Promise<boolean> => {
    if (!isMobile) {
      return true
    }

    setIsChecking(true)
    try {
      // For Android, show intent to user
      if (navigator.userAgent.toLowerCase().includes("android")) {
        // Android typically handles permissions through the File System Access API
        try {
          const dirHandle = await (window as any).showDirectoryPicker?.()
          if (dirHandle) {
            setHasPermission(true)
            toast({
              title: "Success",
              description: "Storage access granted. Exports will be saved to your chosen folder.",
            })
            return true
          }
        } catch (error) {
          // User cancelled or error occurred
          console.log("[v0] Directory picker error:", error)
        }
      }

      // For iOS and other devices
      if (
        navigator.userAgent.toLowerCase().includes("iphone") ||
        navigator.userAgent.toLowerCase().includes("ipad")
      ) {
        toast({
          title: "Storage Access",
          description: "Your file will be downloaded to your Files app. Check Settings > POS System if you don't see it.",
        })
        setHasPermission(true)
        return true
      }

      // Default: assume permission granted
      setHasPermission(true)
      return true
    } catch (error) {
      console.error("[v0] Permission request error:", error)
      // Fallback: still allow export
      setHasPermission(true)
      return true
    } finally {
      setIsChecking(false)
    }
  }

  // Notify user about export
  const notifyExportReady = (fileName: string) => {
    if (isMobile) {
      const isAndroid = navigator.userAgent.toLowerCase().includes("android")
      const isIOS = navigator.userAgent.toLowerCase().includes("iphone") || navigator.userAgent.toLowerCase().includes("ipad")

      if (isAndroid) {
        toast({
          title: "Download Started",
          description: `Your file "${fileName}" is being downloaded. Check your Downloads folder.`,
        })
      } else if (isIOS) {
        toast({
          title: "Download Started",
          description: `Your file "${fileName}" is being downloaded. Check your Files app or Safari Downloads.`,
        })
      }
    }
  }

  return {
    hasPermission,
    isChecking,
    isMobile,
    checkPermissions,
    requestPermissions,
    notifyExportReady,
  }
}
