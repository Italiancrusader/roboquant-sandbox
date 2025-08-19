/**
 * ClineBridge - Handles communication between Cline and the host application
 */

import { FileSystemAdapter } from "../adapters/FileSystemAdapter"
import { TerminalAdapter } from "../adapters/TerminalAdapter"
import { EditorAdapter } from "../adapters/EditorAdapter"
import { TFile } from "@/lib/types"

export interface ClineBridgeConfig {
  iframe: HTMLIFrameElement
  fileSystemAdapter: FileSystemAdapter
  terminalAdapter: TerminalAdapter
  editorAdapter: EditorAdapter
  projectInfo: {
    id: string
    name: string
    type: string
  }
}

export interface ClineMessage {
  type: string
  payload: any
}

export class ClineBridge {
  private iframe: HTMLIFrameElement
  private fileSystemAdapter: FileSystemAdapter
  private terminalAdapter: TerminalAdapter
  private editorAdapter: EditorAdapter
  private projectInfo: ClineBridgeConfig["projectInfo"]
  private messageHandlers: Map<string, (payload: any) => Promise<any>>
  private pendingRequests: Map<string, { resolve: Function; reject: Function }>

  constructor(config: ClineBridgeConfig) {
    this.iframe = config.iframe
    this.fileSystemAdapter = config.fileSystemAdapter
    this.terminalAdapter = config.terminalAdapter
    this.editorAdapter = config.editorAdapter
    this.projectInfo = config.projectInfo
    this.messageHandlers = new Map()
    this.pendingRequests = new Map()

    this.setupMessageHandlers()
  }

  private setupMessageHandlers() {
    // File system operations
    this.messageHandlers.set("readFile", async (payload) => {
      return await this.fileSystemAdapter.readFile(payload.path)
    })

    this.messageHandlers.set("writeFile", async (payload) => {
      return await this.fileSystemAdapter.writeFile(payload.path, payload.content)
    })

    this.messageHandlers.set("listFiles", async (payload) => {
      return await this.fileSystemAdapter.listFiles(payload.path)
    })

    this.messageHandlers.set("deleteFile", async (payload) => {
      return await this.fileSystemAdapter.deleteFile(payload.path)
    })

    this.messageHandlers.set("createDirectory", async (payload) => {
      return await this.fileSystemAdapter.createDirectory(payload.path)
    })

    // Terminal operations
    this.messageHandlers.set("runCommand", async (payload) => {
      return await this.terminalAdapter.runCommand(payload.command, payload.cwd)
    })

    this.messageHandlers.set("stopCommand", async (payload) => {
      return await this.terminalAdapter.stopCommand(payload.id)
    })

    // Editor operations
    this.messageHandlers.set("openFile", async (payload) => {
      return await this.editorAdapter.openFile(payload.path)
    })

    this.messageHandlers.set("getSelection", async () => {
      return await this.editorAdapter.getSelection()
    })

    this.messageHandlers.set("replaceSelection", async (payload) => {
      return await this.editorAdapter.replaceSelection(payload.text)
    })

    this.messageHandlers.set("showDiff", async (payload) => {
      return await this.editorAdapter.showDiff(payload.original, payload.modified)
    })

    // Project info
    this.messageHandlers.set("getProjectInfo", async () => {
      return this.projectInfo
    })

    // Git operations (if needed)
    this.messageHandlers.set("gitStatus", async () => {
      // Implement git status using your backend API
      return { status: "not implemented" }
    })

    this.messageHandlers.set("gitCommit", async (payload) => {
      // Implement git commit using your backend API
      return { success: false, message: "not implemented" }
    })
  }

  async initialize(): Promise<void> {
    return new Promise((resolve) => {
      // Listen for messages from Cline iframe
      window.addEventListener("message", this.handleMessage.bind(this))

      // Wait for Cline to be ready
      const checkReady = () => {
        this.sendMessage({
          type: "ping",
          payload: {},
        })

        // Assume ready after a timeout (adjust as needed)
        setTimeout(resolve, 1000)
      }

      if (this.iframe.contentWindow) {
        checkReady()
      } else {
        this.iframe.addEventListener("load", checkReady)
      }
    })
  }

  private async handleMessage(event: MessageEvent) {
    // Validate origin
    if (event.source !== this.iframe.contentWindow) {
      return
    }

    const message = event.data as ClineMessage

    // Handle response to a pending request
    if (message.type === "response") {
      const request = this.pendingRequests.get(message.payload.id)
      if (request) {
        if (message.payload.error) {
          request.reject(new Error(message.payload.error))
        } else {
          request.resolve(message.payload.result)
        }
        this.pendingRequests.delete(message.payload.id)
      }
      return
    }

    // Handle incoming request from Cline
    const handler = this.messageHandlers.get(message.type)
    if (handler) {
      try {
        const result = await handler(message.payload)
        this.sendMessage({
          type: "response",
          payload: {
            id: message.payload.id,
            result,
          },
        })
      } catch (error) {
        this.sendMessage({
          type: "response",
          payload: {
            id: message.payload.id,
            error: error instanceof Error ? error.message : String(error),
          },
        })
      }
    }
  }

  private sendMessage(message: ClineMessage) {
    if (this.iframe.contentWindow) {
      this.iframe.contentWindow.postMessage(message, "*")
    }
  }

  async setActiveFile(file: TFile, content: string) {
    return this.sendRequest("setActiveFile", { file, content })
  }

  async sendChatMessage(message: string, context?: any) {
    return this.sendRequest("sendChatMessage", { message, context })
  }

  private async sendRequest(type: string, payload: any): Promise<any> {
    const requestId = Math.random().toString(36).substring(7)

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(requestId, { resolve, reject })

      this.sendMessage({
        type,
        payload: {
          ...payload,
          id: requestId,
        },
      })

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId)
          reject(new Error("Request timeout"))
        }
      }, 30000)
    })
  }

  destroy() {
    window.removeEventListener("message", this.handleMessage.bind(this))
    this.messageHandlers.clear()
    this.pendingRequests.clear()
  }
}