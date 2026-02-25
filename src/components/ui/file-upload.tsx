"use client"

import * as React from "react"
import { Upload, X, File } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface FileUploadProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  accept?: string
  className?: string
}

export const FileUpload = React.forwardRef<HTMLDivElement, FileUploadProps>(
  ({ value, onChange, placeholder = "Upload file", accept = "image/*", className }, ref) => {
    const [isDragOver, setIsDragOver] = React.useState(false)
    const fileInputRef = React.useRef<HTMLInputElement>(null)

    const handleFileSelect = (file: File) => {
      if (file) {
        // In a real app, you would upload the file to a server and get back a URL
        // For demo purposes, we'll create a local URL
        const url = URL.createObjectURL(file)
        onChange?.(url)
      }
    }

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)

      const files = Array.from(e.dataTransfer.files)
      if (files.length > 0) {
        handleFileSelect(files[0])
      }
    }

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
    }

    const handleClick = () => {
      fileInputRef.current?.click()
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        handleFileSelect(file)
      }
    }

    const handleRemove = () => {
      onChange?.("")
    }

    return (
      <div ref={ref} className={cn("w-full", className)}>
        <Input ref={fileInputRef} type="file" accept={accept} onChange={handleFileChange} className="hidden" />

        {value ? (
          <div className="relative">
            {accept.includes("image") ? (
              <div className="relative">
                <img
                  src={value || "/placeholder.svg"}
                  alt="Uploaded"
                  className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 h-6 w-6 p-0"
                  onClick={handleRemove}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between p-3 border-2 border-gray-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <File className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-700">File uploaded</span>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={handleRemove}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div
            className={cn(
              "border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer transition-colors hover:border-gray-400",
              isDragOver && "border-blue-400 bg-blue-50",
              className,
            )}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={handleClick}
          >
            <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
            <p className="text-sm text-gray-600 mb-1">{placeholder}</p>
            <p className="text-xs text-gray-500">Drag and drop or click to select</p>
          </div>
        )}
      </div>
    )
  },
)

FileUpload.displayName = "FileUpload"
