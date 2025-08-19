/**
 * TerminalAdapter - Adapts terminal operations for Cline
 */

import { Socket } from "socket.io-client"

export interface CommandResult {
  id: string
  output: string
  exitCode?: number
  running: boolean
}

export class TerminalAdapter {
  private terminalRef: any
  private activeCommands: Map<string, AbortController>
  private socket?: Socket

  constructor(terminalRef?: any, socket?: Socket) {
    this.terminalRef = terminalRef
    this.socket = socket
    this.activeCommands = new Map()
  }

  async runCommand(command: string, cwd?: string): Promise<CommandResult> {
    const commandId = Math.random().toString(36).substring(7)
    const abortController = new AbortController()
    this.activeCommands.set(commandId, abortController)

    try {
      if (this.socket) {
        return new Promise((resolve, reject) => {
          let output = ""
          let isRunning = true

          // Send command to terminal via socket
          this.socket?.emit("terminal:command", {
            command,
            cwd,
            id: commandId,
          })

          // Listen for command output
          const outputHandler = (data: any) => {
            if (data.id === commandId) {
              output += data.output
              
              // Send partial output updates
              if (data.partial) {
                // You might want to handle streaming output here
              }
            }
          }

          // Listen for command completion
          const completeHandler = (data: any) => {
            if (data.id === commandId) {
              isRunning = false
              this.activeCommands.delete(commandId)
              
              // Clean up listeners
              this.socket?.off("terminal:output", outputHandler)
              this.socket?.off("terminal:complete", completeHandler)
              this.socket?.off("terminal:error", errorHandler)

              resolve({
                id: commandId,
                output,
                exitCode: data.exitCode || 0,
                running: false,
              })
            }
          }

          // Listen for command errors
          const errorHandler = (data: any) => {
            if (data.id === commandId) {
              isRunning = false
              this.activeCommands.delete(commandId)
              
              // Clean up listeners
              this.socket?.off("terminal:output", outputHandler)
              this.socket?.off("terminal:complete", completeHandler)
              this.socket?.off("terminal:error", errorHandler)

              reject(new Error(data.error || "Command failed"))
            }
          }

          this.socket?.on("terminal:output", outputHandler)
          this.socket?.on("terminal:complete", completeHandler)
          this.socket?.on("terminal:error", errorHandler)

          // Handle abort
          abortController.signal.addEventListener("abort", () => {
            this.socket?.emit("terminal:stop", { id: commandId })
            
            // Clean up listeners
            this.socket?.off("terminal:output", outputHandler)
            this.socket?.off("terminal:complete", completeHandler)
            this.socket?.off("terminal:error", errorHandler)

            resolve({
              id: commandId,
              output: output + "\n[Command aborted]",
              exitCode: -1,
              running: false,
            })
          })
        })
      } else if (this.terminalRef) {
        // Use terminal ref if available
        const result = await this.terminalRef.runCommand(command, cwd)
        return {
          id: commandId,
          output: result.output || "",
          exitCode: result.exitCode || 0,
          running: false,
        }
      } else {
        // Fallback: simulate terminal output
        console.warn("No terminal connection available, simulating output")
        return {
          id: commandId,
          output: `$ ${command}\n[Simulated output - terminal not connected]`,
          exitCode: 0,
          running: false,
        }
      }
    } catch (error) {
      this.activeCommands.delete(commandId)
      throw error
    }
  }

  async stopCommand(commandId: string): Promise<void> {
    const abortController = this.activeCommands.get(commandId)
    if (abortController) {
      abortController.abort()
      this.activeCommands.delete(commandId)
    }

    if (this.socket) {
      this.socket.emit("terminal:stop", { id: commandId })
    }
  }

  async clearTerminal(): Promise<void> {
    if (this.socket) {
      this.socket.emit("terminal:clear")
    } else if (this.terminalRef) {
      this.terminalRef.clear()
    }
  }

  async getWorkingDirectory(): Promise<string> {
    if (this.socket) {
      return new Promise((resolve) => {
        this.socket?.emit("terminal:pwd")
        this.socket?.once("terminal:pwd:response", (data: { cwd: string }) => {
          resolve(data.cwd)
        })
      })
    } else if (this.terminalRef) {
      return this.terminalRef.getWorkingDirectory()
    } else {
      return process.cwd ? process.cwd() : "/"
    }
  }

  async setWorkingDirectory(path: string): Promise<void> {
    if (this.socket) {
      this.socket.emit("terminal:cd", { path })
    } else if (this.terminalRef) {
      this.terminalRef.setWorkingDirectory(path)
    }
  }

  async getEnvironmentVariables(): Promise<Record<string, string>> {
    if (this.socket) {
      return new Promise((resolve) => {
        this.socket?.emit("terminal:env")
        this.socket?.once("terminal:env:response", (data: { env: Record<string, string> }) => {
          resolve(data.env)
        })
      })
    } else if (this.terminalRef) {
      return this.terminalRef.getEnvironmentVariables()
    } else {
      return {}
    }
  }

  async setEnvironmentVariable(key: string, value: string): Promise<void> {
    if (this.socket) {
      this.socket.emit("terminal:setenv", { key, value })
    } else if (this.terminalRef) {
      this.terminalRef.setEnvironmentVariable(key, value)
    }
  }

  isCommandRunning(commandId: string): boolean {
    return this.activeCommands.has(commandId)
  }

  stopAllCommands(): void {
    for (const [commandId, abortController] of this.activeCommands) {
      abortController.abort()
      if (this.socket) {
        this.socket.emit("terminal:stop", { id: commandId })
      }
    }
    this.activeCommands.clear()
  }

  setSocket(socket: Socket) {
    this.socket = socket
  }

  setTerminalRef(terminalRef: any) {
    this.terminalRef = terminalRef
  }
}