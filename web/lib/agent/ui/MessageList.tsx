import { Message } from "../types"
import { User, Bot, Wrench } from "lucide-react"
import ReactMarkdown from "react-markdown"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism"

interface MessageListProps {
  messages: Message[]
}

export function MessageList({ messages }: MessageListProps) {
  return (
    <div className="space-y-4">
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
    </div>
  )
}

function MessageItem({ message }: { message: Message }) {
  const isUser = message.role === "user"
  
  // Don't show tool result messages as they're internal
  if (message.toolCalls && isUser && !message.content) {
    return null
  }

  return (
    <div className={`flex gap-3 ${isUser ? "" : ""}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
        isUser ? "bg-blue-100 dark:bg-blue-900" : "bg-purple-100 dark:bg-purple-900"
      }`}>
        {isUser ? (
          <User className="w-4 h-4" />
        ) : (
          <Bot className="w-4 h-4" />
        )}
      </div>
      
      <div className="flex-1 space-y-2">
        {message.content && (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown
              components={{
                code({ inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "")
                  return !inline && match ? (
                    <SyntaxHighlighter
                      style={oneDark}
                      language={match[1]}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, "")}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  )
                }
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
        
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="space-y-1">
            {message.toolCalls.map((toolCall) => (
              <ToolCallDisplay key={toolCall.id} toolCall={toolCall} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ToolCallDisplay({ toolCall }: { toolCall: any }) {
  return (
    <div className="flex items-center gap-2 text-xs bg-muted/30 rounded px-2 py-1">
      <Wrench className="w-3 h-3" />
      <span className="font-mono">{toolCall.name}</span>
      {toolCall.result && (
        <span className={toolCall.result.success ? "text-green-600" : "text-red-600"}>
          {toolCall.result.success ? "✓" : "✗"}
        </span>
      )}
    </div>
  )
}