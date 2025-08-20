"use client"

import { useState } from "react"
import { AgentChat } from "@/lib/agent/ui/AgentChat"
import AIChat from "./index"
import { Button } from "@/components/ui/button"
import { Bot, MessageSquare } from "lucide-react"
import type { AIChatProps } from "./lib/types"

/**
 * Wrapper component that allows switching between regular AI chat and Agent mode
 */
export default function AgentChatWrapper(props: AIChatProps) {
  const [mode, setMode] = useState<"chat" | "agent">("chat")

  return (
    <div className="h-full flex flex-col">
      {/* Mode Toggle */}
      <div className="flex items-center gap-2 p-2 border-b bg-muted/30">
        <Button
          variant={mode === "chat" ? "default" : "ghost"}
          size="sm"
          onClick={() => setMode("chat")}
          className="gap-2"
        >
          <MessageSquare className="w-4 h-4" />
          Chat Mode
        </Button>
        <Button
          variant={mode === "agent" ? "default" : "ghost"}
          size="sm"
          onClick={() => setMode("agent")}
          className="gap-2"
        >
          <Bot className="w-4 h-4" />
          Agent Mode
        </Button>
        {mode === "agent" && (
          <span className="text-xs text-muted-foreground ml-auto">
            Powered by Claude 3.5 Sonnet
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {mode === "chat" ? (
          <AIChat {...props} />
        ) : (
          <AgentChat
            projectId={props.projectId}
            onClose={props.onClose}
          />
        )}
      </div>
    </div>
  )
}