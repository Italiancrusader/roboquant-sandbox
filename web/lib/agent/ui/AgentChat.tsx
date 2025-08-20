"use client"

import { useState, useEffect, useRef } from "react"
import { AgentClient } from "../core/agent-client"
import { AgentState, FileChange } from "../types"
import { ThinkingDisplay } from "./ThinkingDisplay"
import { DiffEditor } from "./DiffEditor"
import { ApprovalPanel } from "./ApprovalPanel"
import { MessageList } from "./MessageList"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Loader2, Send, X } from "lucide-react"

interface AgentChatProps {
  projectId: string
  onClose?: () => void
}

export function AgentChat({ projectId, onClose }: AgentChatProps) {
  const [state, setState] = useState<AgentState>({
    conversation: [],
    currentTask: null,
    thinking: [],
    pendingApprovals: [],
    executedTools: [],
    status: "idle"
  })
  
  const [input, setInput] = useState("")
  const [showThinking, setShowThinking] = useState(true)
  const agentRef = useRef<AgentClient | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Initialize agent client
    agentRef.current = new AgentClient(
      projectId,
      {
        model: "claude-sonnet-4-20250820",
        maxIterations: 10,
        autoApprove: false,
        temperature: 0.2
      },
      (newState) => setState(newState)
    )

    return () => {
      // Cleanup if needed
    }
  }, [projectId])

  const handleSend = async () => {
    if (!input.trim() || !agentRef.current) return
    
    const message = input
    setInput("")
    
    try {
      await agentRef.current.processMessage(message)
    } catch (error) {
      console.error("Failed to process message:", error)
    }
  }

  const handleApprove = (approvedPaths: string[]) => {
    agentRef.current?.approveChanges(approvedPaths)
  }

  const handleReject = () => {
    agentRef.current?.rejectChanges()
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  useEffect(() => {
    // Auto-scroll to bottom
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [state.conversation])

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">AI Agent</h2>
          {state.status !== "idle" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{state.status}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowThinking(!showThinking)}
          >
            {showThinking ? "Hide" : "Show"} Thinking
          </Button>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Messages */}
        <div className="flex-1 flex flex-col">
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <MessageList messages={state.conversation} />
            
            {/* Current Task */}
            {state.currentTask && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm font-medium">Current Task:</p>
                <p className="text-sm">{state.currentTask}</p>
              </div>
            )}
          </ScrollArea>

          {/* Input Area */}
          <div className="p-4 border-t">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Describe what you want to build..."
                disabled={state.status !== "idle"}
                className="flex-1"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || state.status !== "idle"}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Side Panels */}
        <div className="w-96 border-l flex flex-col">
          {/* Thinking Process */}
          {showThinking && state.thinking.length > 0 && (
            <div className="flex-1 overflow-hidden border-b">
              <ThinkingDisplay thoughts={state.thinking} />
            </div>
          )}

          {/* Approval Panel */}
          {state.pendingApprovals.length > 0 && (
            <div className="flex-1 overflow-hidden">
              <ApprovalPanel
                changes={state.pendingApprovals}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            </div>
          )}

          {/* Tool Executions */}
          {state.executedTools.length > 0 && (
            <div className="p-4 border-t">
              <h3 className="text-sm font-medium mb-2">Executed Tools</h3>
              <div className="space-y-1">
                {state.executedTools.slice(-5).map((exec, i) => (
                  <div key={i} className="text-xs">
                    <span className="font-mono">{exec.tool}</span>
                    {exec.result.success ? (
                      <span className="text-green-600 ml-2">✓</span>
                    ) : (
                      <span className="text-red-600 ml-2">✗</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}