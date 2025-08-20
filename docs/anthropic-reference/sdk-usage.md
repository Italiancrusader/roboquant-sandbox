# Anthropic SDK Usage Guide

## Installation

```bash
# npm
npm install @anthropic-ai/sdk

# yarn
yarn add @anthropic-ai/sdk

# pnpm
pnpm add @anthropic-ai/sdk
```

## Basic Setup

```typescript
import Anthropic from "@anthropic-ai/sdk"

// Initialize client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  // Optional configurations
  baseURL: "https://api.anthropic.com", // Default
  timeout: 60000, // 60 seconds
  maxRetries: 2,
  defaultHeaders: {
    "anthropic-version": "2023-06-01"
  }
})
```

## Environment Configuration

### Using .env file
```bash
# .env
ANTHROPIC_API_KEY=sk-ant-api03-...
```

### Auto-detection
```typescript
// SDK will automatically use ANTHROPIC_API_KEY env variable
const anthropic = new Anthropic()
```

## Message Creation

### Basic Message
```typescript
const message = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  max_tokens: 1024,
  messages: [
    { role: "user", content: "Hello, Claude!" }
  ]
})

console.log(message.content[0].text)
```

### With System Prompt
```typescript
const message = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  max_tokens: 1024,
  system: "You are a helpful AI assistant specialized in TypeScript.",
  messages: [
    { role: "user", content: "How do I use generics?" }
  ]
})
```

### With Temperature and Top-P
```typescript
const message = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  max_tokens: 1024,
  temperature: 0.7, // 0-1, higher = more creative
  top_p: 0.95, // Nucleus sampling
  messages: [
    { role: "user", content: "Write a creative story" }
  ]
})
```

## Streaming Responses

### Basic Streaming
```typescript
const stream = await anthropic.messages.stream({
  model: "claude-sonnet-4-20250820",
  max_tokens: 1024,
  messages: [
    { role: "user", content: "Explain quantum computing" }
  ]
})

for await (const event of stream) {
  if (event.type === 'content_block_delta') {
    process.stdout.write(event.delta.text)
  }
}

// Get final message
const message = await stream.finalMessage()
```

### Stream Helper Methods
```typescript
// Text-only streaming
const stream = await anthropic.messages.stream({
  model: "claude-sonnet-4-20250820",
  messages: [{ role: "user", content: "Hello" }],
  max_tokens: 1024
})

// Method 1: Text events
stream.on('text', (text) => {
  console.log(text)
})

// Method 2: Full control
for await (const event of stream) {
  switch(event.type) {
    case 'message_start':
      console.log('Started')
      break
    case 'content_block_delta':
      console.log(event.delta.text)
      break
    case 'message_stop':
      console.log('Completed')
      break
  }
}
```

## Tool Use (Function Calling)

### Define and Use Tools
```typescript
const tools = [
  {
    name: "get_weather",
    description: "Get current weather for a location",
    input_schema: {
      type: "object",
      properties: {
        location: {
          type: "string",
          description: "City and state"
        }
      },
      required: ["location"]
    }
  }
]

const message = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  max_tokens: 1024,
  tools: tools,
  messages: [
    { role: "user", content: "What's the weather in New York?" }
  ]
})

// Process tool calls
for (const content of message.content) {
  if (content.type === 'tool_use') {
    console.log(`Tool: ${content.name}`)
    console.log(`Input: ${JSON.stringify(content.input)}`)
    
    // Execute tool and send result back
    const result = await executeToolexecuteTool(content.name, content.input)
    
    // Continue conversation with tool result
    const followUp = await anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      messages: [
        { role: "user", content: "What's the weather in New York?" },
        { role: "assistant", content: message.content },
        {
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: content.id,
              content: JSON.stringify(result)
            }
          ]
        }
      ]
    })
  }
}
```

## Vision (Image Analysis)

### Analyze Local Image
```typescript
import fs from 'fs'

const imageData = fs.readFileSync('chart.jpg')
const base64Image = imageData.toString('base64')

const message = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  max_tokens: 1024,
  messages: [
    {
      role: "user",
      content: [
        {
          type: "image",
          source: {
            type: "base64",
            media_type: "image/jpeg",
            data: base64Image
          }
        },
        {
          type: "text",
          text: "Analyze this chart"
        }
      ]
    }
  ]
})
```

## Error Handling

### Try-Catch Pattern
```typescript
try {
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250820",
    max_tokens: 1024,
    messages: [{ role: "user", content: "Hello" }]
  })
} catch (error) {
  if (error instanceof Anthropic.APIError) {
    console.error('API Error:', error.status, error.message)
    
    // Specific error types
    if (error instanceof Anthropic.RateLimitError) {
      console.log('Rate limited, retry after:', error.headers['retry-after'])
    } else if (error instanceof Anthropic.AuthenticationError) {
      console.log('Invalid API key')
    }
  } else {
    console.error('Unexpected error:', error)
  }
}
```

### Error Types
```typescript
import { 
  APIError,
  AuthenticationError,
  PermissionDeniedError,
  NotFoundError,
  RateLimitError,
  BadRequestError,
  APIConnectionError,
  InternalServerError
} from "@anthropic-ai/sdk"

// Handle specific errors
function handleError(error: unknown) {
  if (error instanceof RateLimitError) {
    // Wait and retry
  } else if (error instanceof AuthenticationError) {
    // Check API key
  } else if (error instanceof BadRequestError) {
    // Fix request parameters
  }
}
```

## Advanced Configuration

### Custom HTTP Agent
```typescript
import { Agent } from 'http'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  httpAgent: new Agent({
    keepAlive: true,
    keepAliveMsecs: 3000
  })
})
```

### Proxy Configuration
```typescript
import { HttpsProxyAgent } from 'https-proxy-agent'

const proxyAgent = new HttpsProxyAgent('http://proxy.company.com:8080')

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  httpAgent: proxyAgent
})
```

### Custom Timeout
```typescript
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  timeout: 30000, // 30 seconds
  maxRetries: 3
})

// Per-request timeout
const message = await anthropic.messages.create(
  {
    model: "claude-sonnet-4-20250820",
    messages: [{ role: "user", content: "Hello" }],
    max_tokens: 1024
  },
  {
    timeout: 60000 // Override for this request
  }
)
```

## TypeScript Types

### Import Types
```typescript
import type {
  Message,
  MessageParam,
  ContentBlock,
  Tool,
  ToolUseBlock,
  TextBlock,
  ImageBlockParam,
  MessageStreamEvent
} from "@anthropic-ai/sdk/resources"
```

### Type-Safe Implementation
```typescript
import type { MessageParam } from "@anthropic-ai/sdk/resources"

class ClaudeService {
  private anthropic: Anthropic
  
  constructor(apiKey: string) {
    this.anthropic = new Anthropic({ apiKey })
  }
  
  async chat(messages: MessageParam[]): Promise<string> {
    const response = await this.anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      max_tokens: 1024,
      messages
    })
    
    const textContent = response.content.find(
      (block): block is TextBlock => block.type === 'text'
    )
    
    return textContent?.text || ''
  }
}
```

## Utility Functions

### Token Counting (Estimation)
```typescript
class TokenEstimator {
  // Rough estimation: 1 token ≈ 4 characters
  estimate(text: string): number {
    return Math.ceil(text.length / 4)
  }
  
  estimateMessages(messages: MessageParam[]): number {
    const text = JSON.stringify(messages)
    return this.estimate(text)
  }
  
  isWithinLimit(messages: MessageParam[], limit: number = 200000): boolean {
    return this.estimateMessages(messages) < limit
  }
}
```

### Response Parser
```typescript
class ResponseParser {
  static extractText(message: Message): string {
    return message.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n')
  }
  
  static extractToolCalls(message: Message): ToolUseBlock[] {
    return message.content.filter(
      (block): block is ToolUseBlock => block.type === 'tool_use'
    )
  }
  
  static parseJSON<T>(text: string): T | null {
    try {
      // Extract JSON from markdown code blocks
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/)
      const jsonStr = jsonMatch ? jsonMatch[1] : text
      return JSON.parse(jsonStr)
    } catch {
      return null
    }
  }
}
```

### Conversation Manager
```typescript
class ConversationManager {
  private messages: MessageParam[] = []
  
  addUserMessage(content: string) {
    this.messages.push({ role: 'user', content })
  }
  
  addAssistantMessage(content: string) {
    this.messages.push({ role: 'assistant', content })
  }
  
  async sendMessage(content: string): Promise<string> {
    this.addUserMessage(content)
    
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      max_tokens: 1024,
      messages: this.messages
    })
    
    const text = ResponseParser.extractText(response)
    this.addAssistantMessage(text)
    
    return text
  }
  
  clear() {
    this.messages = []
  }
  
  getHistory(): MessageParam[] {
    return [...this.messages]
  }
}
```

## Testing

### Mock Client for Tests
```typescript
import { Anthropic } from "@anthropic-ai/sdk"

jest.mock("@anthropic-ai/sdk")

describe('Claude Service', () => {
  let mockAnthropic: jest.Mocked<Anthropic>
  
  beforeEach(() => {
    mockAnthropic = new Anthropic({ apiKey: 'test' }) as jest.Mocked<Anthropic>
    
    mockAnthropic.messages.create.mockResolvedValue({
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [{ type: 'text', text: 'Hello!' }],
      model: 'claude-sonnet-4-20250820',
      usage: { input_tokens: 10, output_tokens: 20 }
    })
  })
  
  it('should send message', async () => {
    const service = new ClaudeService(mockAnthropic)
    const response = await service.chat('Hello')
    
    expect(response).toBe('Hello!')
    expect(mockAnthropic.messages.create).toHaveBeenCalledWith({
      model: 'claude-sonnet-4-20250820',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 1024
    })
  })
})
```

## Best Practices

1. **Always handle errors** - Use try-catch blocks
2. **Set appropriate timeouts** - Default is 60s
3. **Use streaming for long responses** - Better UX
4. **Implement retry logic** - Handle transient failures
5. **Monitor token usage** - Track costs
6. **Cache responses when appropriate** - Reduce API calls
7. **Use TypeScript types** - Ensure type safety
8. **Set max_tokens appropriately** - Avoid cutoff responses

## Common Patterns

### Retry with Exponential Backoff
```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn()
    } catch (error) {
      if (i === maxRetries - 1) throw error
      
      const delay = Math.pow(2, i) * 1000
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw new Error('Max retries exceeded')
}

// Usage
const message = await withRetry(() => 
  anthropic.messages.create({
    model: "claude-sonnet-4-20250820",
    messages: [{ role: "user", content: "Hello" }],
    max_tokens: 1024
  })
)
```

### Batching Requests
```typescript
class RequestBatcher {
  private queue: Array<{
    request: any
    resolve: (value: any) => void
    reject: (error: any) => void
  }> = []
  
  async add(request: any): Promise<any> {
    return new Promise((resolve, reject) => {
      this.queue.push({ request, resolve, reject })
      
      if (this.queue.length >= 5) {
        this.flush()
      }
    })
  }
  
  async flush() {
    const batch = [...this.queue]
    this.queue = []
    
    const results = await Promise.allSettled(
      batch.map(item => 
        anthropic.messages.create(item.request)
      )
    )
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        batch[index].resolve(result.value)
      } else {
        batch[index].reject(result.reason)
      }
    })
  }
}
```