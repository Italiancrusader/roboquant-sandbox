/**
 * Simplified Cline Chat Component
 * A standalone version of Cline's chat interface without VS Code dependencies
 */

"use client"

import { useState, useRef, useEffect } from "react"
import { Send, StopCircle, Paperclip, Settings, History } from "lucide-react"

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp?: Date
  metadata?: any
}

interface ClineChatProps {
  onSendMessage?: (message: string, context?: any) => Promise<string>
  onFileRequest?: (path: string) => Promise<string>
  onCommandRequest?: (command: string) => Promise<string>
}

export default function ClineChat({
  onSendMessage,
  onFileRequest,
  onCommandRequest,
}: ClineChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "system",
      content: "👋 Hi! I'm Claude, your AI coding assistant with full access to your sandbox environment.\n\nI can:\n• 📁 Read and write files in your project\n• 💻 Execute terminal commands\n• 🔍 Analyze your codebase\n• ✨ Help you write and debug code\n\nJust ask me anything about your code or what you want to build!",
    },
  ])
  const [conversationHistory, setConversationHistory] = useState<Array<{role: string, content: string}>>([])
  const [input, setInput] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [contextFiles, setContextFiles] = useState<string[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Listen for messages from parent window
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const { type, payload } = event.data

      switch (type) {
        case "setActiveFile":
          // Add file to context
          if (payload.file) {
            setContextFiles((prev) => [...prev, payload.file.name])
          }
          break

        case "sendChatMessage":
          // Process incoming chat message
          handleSendMessage(payload.message, payload.context)
          break

        default:
          // Send response back to parent
          window.parent.postMessage(
            {
              type: "response",
              payload: {
                id: payload.id,
                result: "Command not implemented",
              },
            },
            "*"
          )
      }
    }

    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [])

  const handleSendMessage = async (messageText: string, context?: any) => {
    if (!messageText.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      metadata: context,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsGenerating(true)

    try {
      // Check for special commands
      if (messageText.startsWith("/")) {
        // Handle special commands
        if (messageText.startsWith("/run ") && onCommandRequest) {
          const command = messageText.substring(5)
          const output = await onCommandRequest(command)
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: `Terminal output:\n\`\`\`\n${output}\n\`\`\``,
          }
          setMessages((prev) => [...prev, assistantMessage])
        } else if (messageText.startsWith("/read ") && onFileRequest) {
          const path = messageText.substring(6)
          const content = await onFileRequest(path)
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: `File content (${path}):\n\`\`\`\n${content}\n\`\`\``,
          }
          setMessages((prev) => [...prev, assistantMessage])
        } else if (messageText === "/help") {
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: `Available commands:
• /run <command> - Execute a terminal command in the sandbox
• /read <path> - Read a file from the sandbox
• /help - Show this help message

I have full access to your sandbox environment. I can:
- Read and write files in your project
- Execute terminal commands
- Help you write and debug code
- Analyze your codebase

What would you like me to help you with?`,
          }
          setMessages((prev) => [...prev, assistantMessage])
        }
      } else {
        // Regular message - send to Claude with conversation history
        if (onSendMessage) {
          // Add user message to conversation history
          const newHistory = [...conversationHistory, { role: "user", content: messageText }]
          setConversationHistory(newHistory)
          
          // Get response from Claude
          const response = await onSendMessage(messageText, { 
            history: newHistory,
            contextFiles 
          })
          
          if (response) {
            // Add assistant response to history
            setConversationHistory([...newHistory, { role: "assistant", content: response }])
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              role: "assistant",
              content: response,
            }
            setMessages((prev) => [...prev, assistantMessage])
          }
        } else {
          // Fallback response
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: "I'm ready to help! The AI connection is being established.\n\nFor now, you can use:\n- /run <command> to execute terminal commands\n- /read <path> to read files\n- /help for more information",
          }
          setMessages((prev) => [...prev, assistantMessage])
        }
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : String(error)}`,
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSendMessage(input)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as any)
    }
  }

  const stopGeneration = () => {
    setIsGenerating(false)
    // Implement actual generation stopping logic here
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-muted/50">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">AI Assistant</h2>
          {isGenerating && (
            <span className="text-sm text-muted-foreground animate-pulse">
              Thinking...
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            className="p-2 hover:bg-muted rounded-md transition-colors"
            title="History"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            className="p-2 hover:bg-muted rounded-md transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-4 ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : message.role === "system"
                  ? "bg-muted"
                  : "bg-muted/50"
              }`}
            >
              {message.role === "assistant" && (
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-xs">AI</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Assistant
                  </span>
                </div>
              )}
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <pre className="whitespace-pre-wrap font-sans">
                  {message.content}
                </pre>
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Context Files */}
      {contextFiles.length > 0 && (
        <div className="px-4 py-2 border-t bg-muted/30">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Context:</span>
            <div className="flex gap-2 flex-wrap">
              {contextFiles.map((file, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-muted rounded text-xs"
                >
                  {file}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <button
            type="button"
            className="p-2 hover:bg-muted rounded-md transition-colors"
            title="Attach file"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything about your code..."
            className="flex-1 min-h-[60px] max-h-[200px] p-2 bg-muted/50 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            disabled={isGenerating}
          />
          {isGenerating ? (
            <button
              type="button"
              onClick={stopGeneration}
              className="p-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90 transition-colors"
              title="Stop generation"
            >
              <StopCircle className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>
    </div>
  )
}