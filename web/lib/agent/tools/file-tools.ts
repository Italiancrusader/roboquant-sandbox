import { Tool, ToolResult } from "../types"

export const readFileTool: Tool = {
  name: "read_file",
  description: "Read the contents of a file",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The path to the file to read"
      }
    },
    required: ["path"]
  }
}

export const writeFileTool: Tool = {
  name: "write_file",
  description: "Write content to a file, creating it if it doesn't exist",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The path to the file to write"
      },
      content: {
        type: "string",
        description: "The content to write to the file"
      }
    },
    required: ["path", "content"]
  }
}

export const createFileTool: Tool = {
  name: "create_file",
  description: "Create a new file with content",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The path where the file should be created"
      },
      content: {
        type: "string",
        description: "The initial content of the file"
      }
    },
    required: ["path", "content"]
  }
}

export const deleteFileTool: Tool = {
  name: "delete_file",
  description: "Delete a file",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The path to the file to delete"
      }
    },
    required: ["path"]
  }
}

export const listFilesTool: Tool = {
  name: "list_files",
  description: "List files in a directory",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The directory path to list files from"
      },
      recursive: {
        type: "boolean",
        description: "Whether to list files recursively",
        default: false
      }
    },
    required: ["path"]
  }
}

export const searchFilesTool: Tool = {
  name: "search_files",
  description: "Search for files containing specific text or matching patterns",
  parameters: {
    type: "object",
    properties: {
      pattern: {
        type: "string",
        description: "The text or regex pattern to search for"
      },
      path: {
        type: "string",
        description: "The directory to search in",
        default: "."
      },
      filePattern: {
        type: "string",
        description: "File pattern to match (e.g., '*.ts')",
        default: "*"
      }
    },
    required: ["pattern"]
  }
}