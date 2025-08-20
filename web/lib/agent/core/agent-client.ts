import { 
  AgentState, 
  Tool, 
  ToolResult, 
  Message, 
  ToolCall,
  FileChange,
  AgentConfig 
} from "../types"
import { allTools } from "../tools"
import { ToolExecutor } from "./tool-executor"

/**
 * Client-side agent that uses API endpoint instead of direct Anthropic SDK
 */
export class AgentClient {
  private state: AgentState
  private config: AgentConfig
  private toolExecutor: ToolExecutor
  private onStateChange?: (state: AgentState) => void

  constructor(
    projectId: string,
    config: Partial<AgentConfig> = {},
    onStateChange?: (state: AgentState) => void
  ) {
    this.config = {
      model: "claude-sonnet-4-20250820",
      maxIterations: 10,
      autoApprove: false,
      temperature: 0.2,
      ...config
    }

    this.state = {
      conversation: [],
      currentTask: null,
      thinking: [],
      pendingApprovals: [],
      executedTools: [],
      status: "idle"
    }

    this.toolExecutor = new ToolExecutor(projectId)
    this.onStateChange = onStateChange
  }

  private updateState(updates: Partial<AgentState>) {
    this.state = { ...this.state, ...updates }
    this.onStateChange?.(this.state)
  }

  private addThinking(thought: string) {
    this.updateState({
      thinking: [...this.state.thinking, thought]
    })
  }

  async processMessage(userMessage: string): Promise<void> {
    try {
      // Add user message to conversation
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: userMessage,
        timestamp: Date.now()
      }
      
      this.updateState({
        conversation: [...this.state.conversation, userMsg],
        status: "thinking",
        currentTask: userMessage
      })

      // Process with Claude via API
      await this.runAgentLoop()
    } catch (error) {
      this.updateState({
        status: "error"
      })
      console.error("Agent error:", error)
      throw error
    }
  }

  private async runAgentLoop() {
    let iterations = 0
    
    while (iterations < this.config.maxIterations) {
      iterations++
      
      this.addThinking(`Starting iteration ${iterations}...`)
      
      // Create the message for Claude
      const response = await this.callClaude()
      
      if (!response) break
      
      // Process tool calls if any
      if (response.toolCalls && response.toolCalls.length > 0) {
        await this.processToolCalls(response.toolCalls)
      }
      
      // Check if task is complete
      if (this.isTaskComplete(response)) {
        this.updateState({ status: "idle", currentTask: null })
        break
      }
    }
  }

  private async callClaude(): Promise<Message | null> {
    try {
      const messages = this.formatMessagesForClaude()
      
      // Call our API endpoint instead of Anthropic directly
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          tools: this.formatToolsForClaude(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        // Extract error message from response
        const errorMessage = data.error || response.statusText
        throw new Error(`API error: ${errorMessage}`)
      }

      // Parse response and create Message object
      const assistantMessage = this.parseClaudeResponse(data)
      
      this.updateState({
        conversation: [...this.state.conversation, assistantMessage]
      })
      
      return assistantMessage
    } catch (error) {
      console.error("Claude API error:", error)
      this.addThinking(`Error calling Claude: ${error}`)
      return null
    }
  }

  private formatMessagesForClaude(): any[] {
    return this.state.conversation.map(msg => {
      if (msg.role === "assistant" && msg.toolCalls) {
        return {
          role: "assistant",
          content: [
            { type: "text", text: msg.content || "" },
            ...msg.toolCalls.map(tc => ({
              type: "tool_use",
              id: tc.id,
              name: tc.name,
              input: tc.parameters
            }))
          ]
        }
      }
      
      if (msg.role === "user" && msg.toolCalls) {
        // Tool results from previous execution
        return {
          role: "user",
          content: msg.toolCalls.map(tc => ({
            type: "tool_result",
            tool_use_id: tc.id,
            content: JSON.stringify(tc.result)
          }))
        }
      }
      
      return {
        role: msg.role,
        content: msg.content
      }
    })
  }

  private formatToolsForClaude(): any[] {
    return allTools.map(tool => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.parameters
    }))
  }

  private parseClaudeResponse(response: any): Message {
    const message: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      timestamp: Date.now()
    }

    // Extract text content
    if (response.content) {
      for (const block of response.content) {
        if (block.type === "text") {
          message.content += block.text
          
          // Check for thinking blocks
          const thinkingMatch = block.text.match(/<thinking>(.*?)<\/thinking>/s)
          if (thinkingMatch) {
            message.thinking = thinkingMatch[1]
            this.addThinking(thinkingMatch[1])
          }
        } else if (block.type === "tool_use") {
          if (!message.toolCalls) message.toolCalls = []
          message.toolCalls.push({
            id: block.id,
            name: block.name,
            parameters: block.input
          })
        }
      }
    }

    return message
  }

  private async processToolCalls(toolCalls: ToolCall[]) {
    this.updateState({ status: "executing" })
    
    const results: ToolCall[] = []
    
    for (const toolCall of toolCalls) {
      this.addThinking(`Executing tool: ${toolCall.name}`)
      
      // Check if this needs approval
      if (this.needsApproval(toolCall) && !this.config.autoApprove) {
        await this.requestApproval(toolCall)
      }
      
      // Execute the tool
      const result = await this.toolExecutor.execute(
        toolCall.name, 
        toolCall.parameters
      )
      
      toolCall.result = result
      results.push(toolCall)
      
      // Track execution
      this.state.executedTools.push({
        tool: toolCall.name,
        parameters: toolCall.parameters,
        result,
        timestamp: Date.now()
      })
    }
    
    // Add tool results to conversation
    const toolResultMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: "",
      toolCalls: results,
      timestamp: Date.now()
    }
    
    this.updateState({
      conversation: [...this.state.conversation, toolResultMessage]
    })
  }

  private needsApproval(toolCall: ToolCall): boolean {
    // File modifications need approval
    const approvalTools = ["write_file", "create_file", "delete_file", "execute_command"]
    return approvalTools.includes(toolCall.name)
  }

  private async requestApproval(toolCall: ToolCall): Promise<boolean> {
    // This will be handled by the UI component
    this.updateState({ status: "awaiting_approval" })
    
    // Create a file change for approval
    if (toolCall.name === "write_file" || toolCall.name === "create_file") {
      const change: FileChange = {
        path: toolCall.parameters.path,
        type: toolCall.name === "create_file" ? "create" : "modify",
        newContent: toolCall.parameters.content
      }
      
      this.updateState({
        pendingApprovals: [...this.state.pendingApprovals, change]
      })
    }
    
    // Wait for approval (this will be handled by UI)
    return new Promise((resolve) => {
      // UI will call approveChanges or rejectChanges
      setTimeout(() => resolve(true), 100) // Auto-approve for now
    })
  }

  private isTaskComplete(message: Message): boolean {
    // Check if the assistant indicates task completion
    const completionPhrases = [
      "task is complete",
      "finished",
      "done",
      "completed successfully",
      "all set"
    ]
    
    const lowerContent = message.content.toLowerCase()
    return completionPhrases.some(phrase => lowerContent.includes(phrase))
  }

  approveChanges(approvedPaths: string[]) {
    const updatedApprovals = this.state.pendingApprovals.map(change => {
      if (approvedPaths.includes(change.path)) {
        return { ...change, approved: true }
      }
      return change
    })
    
    this.updateState({
      pendingApprovals: updatedApprovals,
      status: "executing"
    })
  }

  rejectChanges() {
    this.updateState({
      pendingApprovals: [],
      status: "idle"
    })
  }

  getState(): AgentState {
    return this.state
  }

  clearConversation() {
    this.updateState({
      conversation: [],
      thinking: [],
      executedTools: [],
      pendingApprovals: [],
      currentTask: null,
      status: "idle"
    })
  }
}