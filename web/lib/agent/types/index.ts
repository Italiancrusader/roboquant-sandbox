export interface Tool {
  name: string
  description: string
  parameters: {
    type: "object"
    properties: Record<string, any>
    required?: string[]
  }
}

export interface ToolResult {
  success: boolean
  data?: any
  error?: string
}

export interface ToolExecution {
  tool: string
  parameters: Record<string, any>
  result: ToolResult
  timestamp: number
}

export interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  toolCalls?: ToolCall[]
  timestamp: number
  thinking?: string
}

export interface ToolCall {
  id: string
  name: string
  parameters: Record<string, any>
  result?: ToolResult
}

export interface AgentState {
  conversation: Message[]
  currentTask: string | null
  thinking: string[]
  pendingApprovals: FileChange[]
  executedTools: ToolExecution[]
  status: "idle" | "thinking" | "executing" | "awaiting_approval" | "error"
}

export interface FileChange {
  path: string
  type: "create" | "modify" | "delete"
  oldContent?: string
  newContent?: string
  approved?: boolean
}

export interface AgentConfig {
  model: string
  maxIterations: number
  autoApprove: boolean
  temperature: number
}