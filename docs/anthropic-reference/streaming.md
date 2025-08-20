# Streaming Responses Documentation

## Overview
Streaming allows Claude to send responses incrementally as they're generated, providing better user experience for long responses and real-time feedback.

## Basic Streaming Implementation

### TypeScript/JavaScript Setup
```typescript
import Anthropic from "@anthropic-ai/sdk"

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

// Basic streaming
const stream = await anthropic.messages.create({
  model: "claude-3-5-sonnet-20241022",
  messages: [{ role: "user", content: "Write a story" }],
  max_tokens: 1024,
  stream: true // Enable streaming
})

// Handle stream events
for await (const event of stream) {
  console.log(event)
}
```

## Stream Event Types

### 1. message_start
```typescript
{
  type: "message_start",
  message: {
    id: "msg_...",
    type: "message",
    role: "assistant",
    content: [],
    model: "claude-3-5-sonnet-20241022",
    usage: { input_tokens: 10, output_tokens: 0 }
  }
}
```

### 2. content_block_start
```typescript
{
  type: "content_block_start",
  index: 0,
  content_block: {
    type: "text",
    text: ""
  }
}
```

### 3. content_block_delta
```typescript
{
  type: "content_block_delta",
  index: 0,
  delta: {
    type: "text_delta",
    text: "Here's the content..."
  }
}
```

### 4. content_block_stop
```typescript
{
  type: "content_block_stop",
  index: 0
}
```

### 5. message_delta
```typescript
{
  type: "message_delta",
  delta: {
    stop_reason: "end_turn",
    stop_sequence: null
  },
  usage: {
    output_tokens: 100
  }
}
```

### 6. message_stop
```typescript
{
  type: "message_stop"
}
```

## Streaming with Tool Use

### Implementation
```typescript
const stream = await anthropic.messages.create({
  model: "claude-3-5-sonnet-20241022",
  messages: messages,
  tools: tools,
  stream: true
})

for await (const event of stream) {
  switch (event.type) {
    case "content_block_start":
      if (event.content_block.type === "tool_use") {
        console.log(`Tool: ${event.content_block.name}`)
      }
      break
      
    case "content_block_delta":
      if (event.delta.type === "input_json_delta") {
        // Tool input being streamed
        process.stdout.write(event.delta.partial_json)
      } else if (event.delta.type === "text_delta") {
        // Regular text
        process.stdout.write(event.delta.text)
      }
      break
  }
}
```

## Advanced Streaming Handler for Our Agent

### Complete Implementation
```typescript
class StreamHandler {
  private textBuffer: string = ""
  private toolBuffer: Map<number, any> = new Map()
  private onText?: (text: string) => void
  private onTool?: (tool: any) => void
  private onThinking?: (thought: string) => void
  
  constructor(callbacks: {
    onText?: (text: string) => void
    onTool?: (tool: any) => void
    onThinking?: (thought: string) => void
  }) {
    this.onText = callbacks.onText
    this.onTool = callbacks.onTool
    this.onThinking = callbacks.onThinking
  }
  
  async handleStream(stream: AsyncIterable<any>) {
    for await (const event of stream) {
      await this.processEvent(event)
    }
  }
  
  private async processEvent(event: any) {
    switch (event.type) {
      case "content_block_start":
        this.handleBlockStart(event)
        break
        
      case "content_block_delta":
        this.handleBlockDelta(event)
        break
        
      case "content_block_stop":
        this.handleBlockStop(event)
        break
        
      case "message_delta":
        this.handleMessageDelta(event)
        break
        
      case "message_stop":
        this.handleMessageStop()
        break
        
      case "ping":
        // Keep-alive signal, ignore
        break
        
      case "error":
        this.handleError(event)
        break
    }
  }
  
  private handleBlockStart(event: any) {
    const block = event.content_block
    
    if (block.type === "text") {
      this.textBuffer = ""
    } else if (block.type === "tool_use") {
      this.toolBuffer.set(event.index, {
        id: block.id,
        name: block.name,
        input: ""
      })
    }
  }
  
  private handleBlockDelta(event: any) {
    const delta = event.delta
    
    if (delta.type === "text_delta") {
      this.textBuffer += delta.text
      
      // Check for thinking tags
      const thinkingMatch = delta.text.match(/<thinking>(.*?)<\/thinking>/s)
      if (thinkingMatch && this.onThinking) {
        this.onThinking(thinkingMatch[1])
      }
      
      // Stream text to UI
      if (this.onText) {
        this.onText(delta.text)
      }
    } else if (delta.type === "input_json_delta") {
      const tool = this.toolBuffer.get(event.index)
      if (tool) {
        tool.input += delta.partial_json
      }
    }
  }
  
  private handleBlockStop(event: any) {
    const tool = this.toolBuffer.get(event.index)
    if (tool && this.onTool) {
      try {
        tool.input = JSON.parse(tool.input)
        this.onTool(tool)
      } catch (e) {
        console.error("Failed to parse tool input:", e)
      }
      this.toolBuffer.delete(event.index)
    }
  }
  
  private handleMessageDelta(event: any) {
    // Handle usage updates
    if (event.usage) {
      console.log(`Tokens used: ${event.usage.output_tokens}`)
    }
  }
  
  private handleMessageStop() {
    // Flush any remaining buffers
    if (this.textBuffer && this.onText) {
      this.onText(this.textBuffer)
    }
    this.textBuffer = ""
  }
  
  private handleError(event: any) {
    console.error("Stream error:", event.error)
    throw new Error(event.error.message || "Stream error")
  }
}
```

## Using Streaming in Our Agent

### Update Agent Client
```typescript
class AgentClient {
  async callClaudeWithStreaming() {
    const stream = await fetch("/api/agent/stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: this.formatMessagesForClaude(),
        tools: this.formatToolsForClaude(),
        stream: true
      })
    })
    
    const reader = stream.body?.getReader()
    const decoder = new TextDecoder()
    
    while (true) {
      const { done, value } = await reader!.read()
      if (done) break
      
      const chunk = decoder.decode(value)
      const lines = chunk.split("\n")
      
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = JSON.parse(line.slice(6))
          await this.handleStreamEvent(data)
        }
      }
    }
  }
  
  private async handleStreamEvent(event: any) {
    switch (event.type) {
      case "content_block_delta":
        if (event.delta.type === "text_delta") {
          // Update UI with streaming text
          this.updateMessage(event.delta.text)
        }
        break
      // ... handle other events
    }
  }
}
```

### API Route for Streaming
```typescript
// app/api/agent/stream/route.ts
import { NextRequest } from "next/server"
import Anthropic from "@anthropic-ai/sdk"

export async function POST(req: NextRequest) {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
  })
  
  const body = await req.json()
  
  const stream = await anthropic.messages.create({
    ...body,
    stream: true
  })
  
  // Create a TransformStream to handle SSE format
  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      for await (const event of stream) {
        const sseMessage = `data: ${JSON.stringify(event)}\n\n`
        controller.enqueue(encoder.encode(sseMessage))
      }
      controller.close()
    }
  })
  
  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive"
    }
  })
}
```

## Best Practices

### 1. Error Recovery
```typescript
async function streamWithRetry(request: any, maxRetries = 3) {
  let lastContent = ""
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const stream = await createStream(request)
      
      for await (const event of stream) {
        if (event.type === "content_block_delta") {
          lastContent += event.delta.text
        }
      }
      
      return lastContent
    } catch (error) {
      console.error(`Stream attempt ${i + 1} failed:`, error)
      
      // Continue from where we left off
      request.messages.push({
        role: "assistant",
        content: lastContent
      })
      request.messages.push({
        role: "user",
        content: "Continue from where you left off"
      })
    }
  }
  
  throw new Error("Max retries exceeded")
}
```

### 2. Progress Indicators
```typescript
class StreamProgress {
  private startTime = Date.now()
  private tokensGenerated = 0
  
  updateTokens(count: number) {
    this.tokensGenerated = count
    const elapsed = (Date.now() - this.startTime) / 1000
    const tokensPerSecond = this.tokensGenerated / elapsed
    
    console.log(`${this.tokensGenerated} tokens @ ${tokensPerSecond.toFixed(1)} tok/s`)
  }
}
```

### 3. Cancellation Support
```typescript
class CancellableStream {
  private abortController = new AbortController()
  
  async stream(request: any) {
    const response = await fetch("/api/agent/stream", {
      method: "POST",
      body: JSON.stringify(request),
      signal: this.abortController.signal
    })
    
    // Process stream...
  }
  
  cancel() {
    this.abortController.abort()
  }
}
```

## Performance Tips

1. **Buffer Management**: Don't update UI on every character
```typescript
let buffer = ""
let lastUpdate = Date.now()

function updateWithThrottle(text: string) {
  buffer += text
  
  if (Date.now() - lastUpdate > 50) { // Update every 50ms
    updateUI(buffer)
    buffer = ""
    lastUpdate = Date.now()
  }
}
```

2. **Chunk Processing**: Process complete words/lines
```typescript
let partial = ""

function processChunk(chunk: string) {
  const combined = partial + chunk
  const lines = combined.split("\n")
  
  // Keep last incomplete line
  partial = lines.pop() || ""
  
  // Process complete lines
  lines.forEach(line => processCompleteLine(line))
}
```

3. **Memory Management**: Clear buffers after use
```typescript
class StreamHandler {
  clear() {
    this.textBuffer = ""
    this.toolBuffer.clear()
  }
}