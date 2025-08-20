import { ToolResult } from "../types"
import { apiClient } from "@/server/client"

export class ToolExecutor {
  private projectId: string

  constructor(projectId: string) {
    this.projectId = projectId
  }

  async execute(toolName: string, parameters: Record<string, any>): Promise<ToolResult> {
    try {
      switch (toolName) {
        case "read_file":
          return await this.readFile(parameters.path)
        
        case "write_file":
          return await this.writeFile(parameters.path, parameters.content)
        
        case "create_file":
          return await this.createFile(parameters.path, parameters.content)
        
        case "delete_file":
          return await this.deleteFile(parameters.path)
        
        case "list_files":
          return await this.listFiles(parameters.path, parameters.recursive)
        
        case "search_files":
          return await this.searchFiles(
            parameters.pattern,
            parameters.path,
            parameters.filePattern
          )
        
        case "execute_command":
          return await this.executeCommand(
            parameters.command,
            parameters.cwd,
            parameters.timeout
          )
        
        case "run_script":
          return await this.runScript(parameters.script, parameters.cwd)
        
        case "fetch_web_content":
          return await this.fetchWebContent(parameters.url, parameters.selector)
        
        case "analyze_image":
          return await this.analyzeImage(parameters.path, parameters.question)
        
        default:
          return {
            success: false,
            error: `Unknown tool: ${toolName}`
          }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Tool execution failed"
      }
    }
  }

  private async readFile(path: string): Promise<ToolResult> {
    try {
      // Get file ID from path (you'll need to implement path to ID mapping)
      const response = await apiClient.file.$get({
        query: {
          fileId: path, // This needs proper mapping
          projectId: this.projectId
        }
      })
      
      if (!response.ok) {
        throw new Error("Failed to read file")
      }
      
      const data = await response.json()
      
      return {
        success: true,
        data: data.data
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async writeFile(path: string, content: string): Promise<ToolResult> {
    try {
      const response = await apiClient.file.save.$post({
        json: {
          fileId: path, // This needs proper mapping
          content,
          projectId: this.projectId
        }
      })
      
      if (!response.ok) {
        throw new Error("Failed to write file")
      }
      
      return {
        success: true,
        data: "File written successfully"
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async createFile(path: string, content: string): Promise<ToolResult> {
    try {
      const response = await apiClient.file.create.$post({
        json: {
          name: path,
          projectId: this.projectId
        }
      })
      
      if (!response.ok) {
        throw new Error("Failed to create file")
      }
      
      const data = await response.json()
      
      // Now write the content
      if (content) {
        await this.writeFile(data.data.id, content)
      }
      
      return {
        success: true,
        data: data.data
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async deleteFile(path: string): Promise<ToolResult> {
    try {
      const response = await apiClient.file.$delete({
        query: {
          fileId: path, // This needs proper mapping
          projectId: this.projectId
        }
      })
      
      if (!response.ok) {
        throw new Error("Failed to delete file")
      }
      
      return {
        success: true,
        data: "File deleted successfully"
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async listFiles(path: string, recursive: boolean = false): Promise<ToolResult> {
    try {
      const response = await apiClient.file.tree.$get({
        query: {
          projectId: this.projectId
        }
      })
      
      if (!response.ok) {
        throw new Error("Failed to list files")
      }
      
      const data = await response.json()
      
      // Filter by path if provided
      let files = data.data || []
      if (path && path !== ".") {
        files = this.filterFilesByPath(files, path, recursive)
      }
      
      return {
        success: true,
        data: files
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private filterFilesByPath(files: any[], path: string, recursive: boolean): any[] {
    // Implement path filtering logic
    return files.filter((file: any) => {
      if (recursive) {
        return file.path.startsWith(path)
      }
      // Only direct children
      const relativePath = file.path.replace(path, "").replace(/^\//, "")
      return !relativePath.includes("/")
    })
  }

  private async searchFiles(
    pattern: string,
    path: string = ".",
    filePattern: string = "*"
  ): Promise<ToolResult> {
    try {
      // This would need to be implemented with E2B's grep/search functionality
      // For now, return a placeholder
      return {
        success: true,
        data: {
          message: "Search functionality needs E2B integration",
          pattern,
          path,
          filePattern
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async executeCommand(
    command: string,
    cwd: string = ".",
    timeout: number = 30000
  ): Promise<ToolResult> {
    try {
      // This needs to interface with your terminal/E2B sandbox
      // You'll need to use your existing terminal infrastructure
      return {
        success: true,
        data: {
          message: "Command execution needs terminal integration",
          command,
          cwd,
          timeout
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async runScript(script: string, cwd: string = "."): Promise<ToolResult> {
    return this.executeCommand(script, cwd)
  }

  private async fetchWebContent(url: string, selector?: string): Promise<ToolResult> {
    try {
      // Use fetch or a web scraping service
      const response = await fetch(url)
      const html = await response.text()
      
      // Convert to markdown (you'll need a library like turndown)
      return {
        success: true,
        data: {
          url,
          content: html.substring(0, 1000) + "..." // Truncated for now
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  private async analyzeImage(path: string, question?: string): Promise<ToolResult> {
    try {
      // This would need to read the image and send to Claude's vision API
      return {
        success: true,
        data: {
          message: "Image analysis needs vision API integration",
          path,
          question
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      }
    }
  }
}