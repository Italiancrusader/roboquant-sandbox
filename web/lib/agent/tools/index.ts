import { Tool } from "../types"
import {
  readFileTool,
  writeFileTool,
  createFileTool,
  deleteFileTool,
  listFilesTool,
  searchFilesTool
} from "./file-tools"
import { executeCommandTool, runScriptTool } from "./command-tools"
import { fetchWebContentTool, analyzeImageTool } from "./web-tools"

export const allTools: Tool[] = [
  // File operations
  readFileTool,
  writeFileTool,
  createFileTool,
  deleteFileTool,
  listFilesTool,
  searchFilesTool,
  
  // Command execution
  executeCommandTool,
  runScriptTool,
  
  // Web and image
  fetchWebContentTool,
  analyzeImageTool
]

export function getToolByName(name: string): Tool | undefined {
  return allTools.find(tool => tool.name === name)
}

export {
  readFileTool,
  writeFileTool,
  createFileTool,
  deleteFileTool,
  listFilesTool,
  searchFilesTool,
  executeCommandTool,
  runScriptTool,
  fetchWebContentTool,
  analyzeImageTool
}