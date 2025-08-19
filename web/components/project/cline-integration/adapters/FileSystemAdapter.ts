/**
 * FileSystemAdapter - Adapts file system operations for Cline
 */

import { TFile } from "@/lib/types"
import { apiClient } from "@/server/client"

export class FileSystemAdapter {
  private projectId: string
  private files: TFile[]

  constructor(projectId: string, files: TFile[]) {
    this.projectId = projectId
    this.files = files
  }

  async readFile(path: string): Promise<string> {
    try {
      // Find the file in the file tree
      const file = this.findFileByPath(path)
      if (!file) {
        throw new Error(`File not found: ${path}`)
      }

      // Fetch file content from API
      const res = await apiClient.file.$get({
        query: {
          fileId: file.id,
          projectId: this.projectId,
        },
      })

      if (!res.ok) {
        throw new Error(`Failed to read file: ${path}`)
      }

      const data = await res.json()
      return data.data || ""
    } catch (error) {
      console.error("Error reading file:", error)
      throw error
    }
  }

  async writeFile(path: string, content: string): Promise<void> {
    try {
      // Find or create the file
      let file = this.findFileByPath(path)
      
      if (!file) {
        // Create new file
        const res = await apiClient.file.create.$post({
          json: {
            projectId: this.projectId,
            name: path,
          },
        })

        if (!res.ok) {
          throw new Error(`Failed to create file: ${path}`)
        }
        
        const newFile = await res.json()
        // Now save the content
        const saveRes = await apiClient.file.save.$post({
          json: {
            fileId: newFile.id,
            projectId: this.projectId,
            content,
          },
        })
        
        if (!saveRes.ok) {
          throw new Error(`Failed to save file content: ${path}`)
        }
      } else {
        // Update existing file
        const res = await apiClient.file.save.$post({
          json: {
            fileId: file.id,
            projectId: this.projectId,
            content,
          },
        })

        if (!res.ok) {
          throw new Error(`Failed to write file: ${path}`)
        }
      }
    } catch (error) {
      console.error("Error writing file:", error)
      throw error
    }
  }

  async listFiles(dirPath?: string): Promise<TFile[]> {
    try {
      if (!dirPath) {
        return this.files
      }

      // Filter files by directory path
      return this.files.filter((file) => {
        const filePath = this.getFilePath(file)
        return filePath.startsWith(dirPath)
      })
    } catch (error) {
      console.error("Error listing files:", error)
      throw error
    }
  }

  async deleteFile(path: string): Promise<void> {
    try {
      const file = this.findFileByPath(path)
      if (!file) {
        throw new Error(`File not found: ${path}`)
      }

      const res = await apiClient.file.$delete({
        query: {
          fileId: file.id,
          projectId: this.projectId,
        },
      })

      if (!res.ok) {
        throw new Error(`Failed to delete file: ${path}`)
      }

      // Remove from local files array
      const index = this.files.findIndex(f => f.id === file.id)
      if (index > -1) {
        this.files.splice(index, 1)
      }
    } catch (error) {
      console.error("Error deleting file:", error)
      throw error
    }
  }

  async createDirectory(path: string): Promise<void> {
    try {
      // Create directory via API
      const res = await apiClient.file.folder.$post({
        json: {
          projectId: this.projectId,
          name: path,
        },
      })

      if (!res.ok) {
        throw new Error(`Failed to create directory: ${path}`)
      }
    } catch (error) {
      console.error("Error creating directory:", error)
      throw error
    }
  }

  async moveFile(oldPath: string, newPath: string): Promise<void> {
    try {
      const file = this.findFileByPath(oldPath)
      if (!file) {
        throw new Error(`File not found: ${oldPath}`)
      }

      // Find target folder for the new path
      const targetFolder = this.findFolderForPath(newPath)
      
      const res = await apiClient.file.move.$post({
        json: {
          fileId: file.id,
          folderId: targetFolder?.id || "", // Empty string for root
          projectId: this.projectId,
        },
      })

      if (!res.ok) {
        throw new Error(`Failed to move file from ${oldPath} to ${newPath}`)
      }
    } catch (error) {
      console.error("Error moving file:", error)
      throw error
    }
  }

  async getFileStats(path: string): Promise<any> {
    try {
      const file = this.findFileByPath(path)
      if (!file) {
        throw new Error(`File not found: ${path}`)
      }

      return {
        size: 0, // You might want to add size to your TFile type
        created: file.createdAt,
        modified: file.updatedAt,
        isDirectory: file.type === "folder",
        isFile: file.type !== "folder",
      }
    } catch (error) {
      console.error("Error getting file stats:", error)
      throw error
    }
  }

  // Helper methods
  private findFileByPath(path: string): TFile | undefined {
    return this.files.find((file) => {
      const filePath = this.getFilePath(file)
      return filePath === path || filePath === `./${path}` || filePath === `/${path}`
    })
  }

  private findFolderForPath(path: string): TFile | undefined {
    // Extract directory path from file path
    const lastSlash = path.lastIndexOf('/')
    if (lastSlash === -1) {
      return undefined // File is in root
    }
    
    const folderPath = path.substring(0, lastSlash)
    return this.files.find((file) => {
      return file.type === "folder" && this.getFilePath(file) === folderPath
    })
  }

  private getFilePath(file: TFile): string {
    // Build the full path from the file tree structure
    // This depends on how your TFile type stores path information
    return file.path || file.name
  }

  updateFiles(files: TFile[]) {
    this.files = files
  }
}