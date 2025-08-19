/**
 * Cline Integration Component
 * This component embeds the Cline AI assistant into the project workspace
 * Provides full access to sandbox terminal and codebase
 */

import { useEffect, useState } from "react"
import { TFile } from "@/lib/types"
import { ClineBridge } from "./bridge/ClineBridge"
import { FileSystemAdapter } from "./adapters/FileSystemAdapter"
import { TerminalAdapter } from "./adapters/TerminalAdapter"
import { EditorAdapter } from "./adapters/EditorAdapter"
import { useSocket } from "@/context/SocketContext"
import { useTerminal } from "@/context/TerminalContext"
import ClineChat from "@/components/cline-ui/ClineChat"
import * as monaco from "monaco-editor"

interface ClineIntegrationProps {
  projectId: string
  activeFile?: TFile
  activeFileContent?: string
  files: TFile[]
  onClose: () => void
  editorRef: monaco.editor.IStandaloneCodeEditor | undefined
  terminalRef?: any
  projectName: string
  templateType: string
}

export default function ClineIntegration({
  projectId,
  activeFile,
  activeFileContent,
  files,
  onClose,
  editorRef,
  terminalRef,
  projectName,
  templateType,
}: ClineIntegrationProps) {
  const { socket } = useSocket()
  const { createNewTerminal, terminals } = useTerminal()
  const [fileSystemAdapter, setFileSystemAdapter] = useState<FileSystemAdapter | null>(null)
  const [terminalAdapter, setTerminalAdapter] = useState<TerminalAdapter | null>(null)
  const [editorAdapter, setEditorAdapter] = useState<EditorAdapter | null>(null)

  useEffect(() => {
    // Initialize adapters for sandbox environment
    const fsAdapter = new FileSystemAdapter(projectId, files)
    const termAdapter = new TerminalAdapter(terminalRef, socket)
    const edAdapter = new EditorAdapter(editorRef)

    setFileSystemAdapter(fsAdapter)
    setTerminalAdapter(termAdapter)
    setEditorAdapter(edAdapter)

    return () => {
      // Cleanup if needed
    }
  }, [projectId, files, editorRef, terminalRef, socket])

  // Update editor adapter when editor changes
  useEffect(() => {
    if (editorAdapter) {
      editorAdapter.setEditor(editorRef)
    }
  }, [editorRef, editorAdapter])

  // Update file system adapter when files change
  useEffect(() => {
    if (fileSystemAdapter) {
      fileSystemAdapter.updateFiles(files)
    }
  }, [files, fileSystemAdapter])

  // Handler for file operations
  const handleFileRequest = async (path: string): Promise<string> => {
    if (!fileSystemAdapter) return ""
    try {
      return await fileSystemAdapter.readFile(path)
    } catch (error) {
      console.error("Error reading file:", error)
      return ""
    }
  }

  // Handler for terminal commands
  const handleCommandRequest = async (command: string): Promise<string> => {
    if (!terminalAdapter) return ""
    try {
      const result = await terminalAdapter.runCommand(command)
      return result.output
    } catch (error) {
      console.error("Error running command:", error)
      return `Error: ${error}`
    }
  }

  // Handler for sending messages with full sandbox context
  const handleSendMessage = async (message: string, context?: any) => {
    console.log("Cline message:", message, "Context:", context)
    
    // Handle special commands first
    if (message.startsWith("/run ")) {
      const command = message.substring(5)
      const output = await handleCommandRequest(command)
      return output
    } else if (message.startsWith("/read ")) {
      const path = message.substring(6)
      const content = await handleFileRequest(path)
      return content
    }
    
    // Send to Claude API with tools
    try {
      const contextInfo = `
Project: ${projectName}
Template: ${templateType}
Active File: ${activeFile?.name || 'None'}
Available Files: ${files.slice(0, 10).map(f => f.name).join(', ')}${files.length > 10 ? '...' : ''}
      `.trim()

      // Build conversation history
      const messages = context?.history || [{ role: 'user', content: message }]

      const response = await fetch('/api/cline/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: messages,
          systemPrompt: `You are Claude, an AI coding assistant with full access to the user's sandbox environment.

Current Context:
${contextInfo}

IMPORTANT: You have direct access to execute bash commands and read files. When analyzing code or working with the project:
- Use bash commands to explore the file structure (ls, find, cat, etc.)
- Read files directly to understand the codebase
- Execute commands to test and verify changes

Available capabilities:
- Execute any bash command in the sandbox
- Read and write files
- Analyze code structure
- Help with debugging and development

When you need to execute commands or read files, format them as:
<bash>command here</bash>
<read>file_path_here</read>

I will execute these for you and provide the results.`,
          fileSystemAdapter,
          terminalAdapter
        })
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()
      
      // Handle refusal responses
      if (data.refusal) {
        return `⚠️ ${data.content || "I'm unable to help with that request for safety reasons."}`
      }
      
      // Process the response for any commands
      let processedContent = data.content
      
      // Extract and execute bash commands
      const bashRegex = /<bash>(.*?)<\/bash>/gs
      const bashMatches = [...processedContent.matchAll(bashRegex)]
      
      for (const match of bashMatches) {
        const command = match[1].trim()
        try {
          const output = await handleCommandRequest(command)
          processedContent = processedContent.replace(match[0], `\`\`\`bash\n$ ${command}\n${output}\n\`\`\``)
        } catch (error) {
          processedContent = processedContent.replace(match[0], `\`\`\`bash\n$ ${command}\nError: ${error}\n\`\`\``)
        }
      }
      
      // Extract and read files
      const readRegex = /<read>(.*?)<\/read>/gs
      const readMatches = [...processedContent.matchAll(readRegex)]
      
      for (const match of readMatches) {
        const filePath = match[1].trim()
        try {
          const content = await handleFileRequest(filePath)
          processedContent = processedContent.replace(match[0], `\`\`\`\n${content}\n\`\`\``)
        } catch (error) {
          processedContent = processedContent.replace(match[0], `\`\`\`\nError reading ${filePath}: ${error}\n\`\`\``)
        }
      }
      
      return processedContent
    } catch (error) {
      console.error('Claude API error:', error)
      return `Error connecting to Claude: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }

  // Log to verify component is rendering
  useEffect(() => {
    console.log("🚀 ClineIntegration mounted and rendering", { 
      projectId, 
      hasFiles: files?.length > 0,
      hasEditor: !!editorRef,
      hasSocket: !!socket,
      timestamp: new Date().toISOString()
    })
    
    // Also log when component unmounts
    return () => {
      console.log("🔚 ClineIntegration unmounting")
    }
  }, [])

  return (
    <div className="flex flex-col h-full w-full bg-background border-l-2 border-primary/50">
      {/* Header to confirm Cline is loaded - with visible indicator */}
      <div className="px-4 py-3 border-b bg-gradient-to-r from-primary/10 to-primary/5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Cline AI Assistant
            </h3>
            <p className="text-xs text-muted-foreground">Full sandbox access • Ready to help</p>
          </div>
          <button 
            onClick={onClose}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            title="Close (Ctrl/Cmd+L)"
          >
            ✕
          </button>
        </div>
      </div>
      
      {/* Embedded Cline Chat with full sandbox access */}
      <div className="flex-1 overflow-hidden">
        <ClineChat
          onSendMessage={handleSendMessage}
          onFileRequest={handleFileRequest}
          onCommandRequest={handleCommandRequest}
        />
      </div>
    </div>
  )
}