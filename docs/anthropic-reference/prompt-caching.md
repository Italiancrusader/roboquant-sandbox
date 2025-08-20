# Prompt Caching Documentation

## Overview
Prompt caching reduces costs and latency by caching frequently used context prefixes. When the same prompt prefix is used multiple times, Claude can resume from the cached point instead of reprocessing everything.

## How It Works
1. Mark parts of your prompt with `cache_control`
2. Claude caches those sections for 5 minutes (default) or 1 hour
3. Subsequent requests using the same prefix use the cache
4. You pay less for cache hits vs processing new tokens

## Pricing Benefits
- **Cache Write**: 25% more than base input tokens (one-time cost)
- **Cache Read**: 90% less than base input tokens (huge savings)
- **Break-even**: After 2-3 uses, caching becomes cost-effective

### Example Savings
For a 10,000 token context used 10 times:
- Without caching: 10,000 × 10 = 100,000 input tokens
- With caching: 12,500 (write) + 1,000 × 9 = 21,500 tokens
- **Savings: 78.5%**

## Implementation

### Basic Setup (TypeScript)
```typescript
import Anthropic from "@anthropic-ai/sdk"

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

// Create a cached system prompt
const response = await anthropic.messages.create({
  model: "claude-3-5-sonnet-20241022",
  max_tokens: 1024,
  system: [
    {
      type: "text",
      text: "You are an expert coding assistant...", // Your long system prompt
      cache_control: { type: "ephemeral" } // Cache for 5 minutes
    }
  ],
  messages: [
    { role: "user", content: "Write a function to..." }
  ]
})
```

### For Our AI Agent

#### Caching System Instructions
```typescript
class AgentWithCaching {
  private systemPromptCache = {
    type: "text",
    text: `You are an expert AI coding assistant with access to a project's file system.

Your capabilities include:
- Reading and writing files
- Executing terminal commands
- Searching through codebases
- Analyzing images and diagrams

Guidelines:
1. Always read existing files before modifying
2. Follow the project's existing code style
3. Write comprehensive error handling
4. Create tests when adding new features
5. Explain your reasoning

[... rest of long system prompt ...]`,
    cache_control: { type: "ephemeral" }
  }
  
  async callClaude(userMessage: string) {
    return await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 8192,
      system: [this.systemPromptCache],
      messages: [
        { role: "user", content: userMessage }
      ],
      tools: this.tools
    })
  }
}
```

#### Caching Project Context
```typescript
interface ProjectContext {
  files: string[]
  dependencies: string
  configuration: string
}

class CachedProjectContext {
  private contextCache: any[] = []
  
  updateContext(context: ProjectContext) {
    this.contextCache = [
      {
        type: "text",
        text: `<project_files>
${context.files.join("\n")}
</project_files>

<dependencies>
${context.dependencies}
</dependencies>

<configuration>
${context.configuration}
</configuration>`,
        cache_control: { type: "ephemeral" }
      }
    ]
  }
  
  async query(question: string) {
    return await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: [
            ...this.contextCache,
            {
              type: "text",
              text: question
            }
          ]
        }
      ]
    })
  }
}
```

#### Caching Tool Definitions
```typescript
class CachedTools {
  private toolsCache = {
    type: "text",
    text: JSON.stringify(allTools),
    cache_control: { type: "ephemeral" }
  }
  
  getToolsWithCache() {
    return [this.toolsCache]
  }
}
```

## Advanced Caching Strategies

### 1. Multi-Level Caching
```typescript
const multiLevelCache = [
  {
    type: "text",
    text: "Stable system instructions...",
    cache_control: { type: "ephemeral" } // Cache point 1
  },
  {
    type: "text",
    text: "Project-specific context...",
    cache_control: { type: "ephemeral" } // Cache point 2
  },
  {
    type: "text",
    text: "Current file content...",
    cache_control: { type: "ephemeral" } // Cache point 3
  },
  {
    type: "text",
    text: "User's specific question"
    // No cache - this changes every time
  }
]
```

### 2. Conversation Caching
```typescript
class ConversationCache {
  private messages: any[] = []
  private cachePoint = 0
  
  addMessage(role: string, content: string) {
    // Cache every 5 messages
    if (this.messages.length % 5 === 0 && this.messages.length > 0) {
      this.messages[this.messages.length - 1].cache_control = {
        type: "ephemeral"
      }
      this.cachePoint = this.messages.length - 1
    }
    
    this.messages.push({ role, content })
  }
  
  getMessages() {
    // Ensure cache point is preserved
    if (this.cachePoint > 0) {
      this.messages[this.cachePoint].cache_control = {
        type: "ephemeral"
      }
    }
    return this.messages
  }
}
```

### 3. Documentation Caching
```typescript
class DocCache {
  private docCache = new Map<string, any>()
  
  async cacheDocumentation(url: string) {
    const content = await fetch(url).then(r => r.text())
    
    this.docCache.set(url, {
      type: "text",
      text: `<documentation source="${url}">
${content}
</documentation>`,
      cache_control: { type: "ephemeral" }
    })
    
    return this.docCache.get(url)
  }
  
  getCachedDocs(urls: string[]) {
    return urls
      .map(url => this.docCache.get(url))
      .filter(Boolean)
  }
}
```

## Best Practices

### 1. Cache Stable Content
```typescript
// Good candidates for caching:
- System prompts
- Tool definitions
- Project documentation
- Code style guides
- Large code contexts
- Previous conversation turns

// Don't cache:
- User's current message
- Frequently changing data
- Small prompts (< 1024 tokens)
```

### 2. Optimize Cache Placement
```typescript
// Place cached content at the beginning
const optimizedPrompt = [
  cachedSystemPrompt,      // Cached
  cachedProjectContext,    // Cached
  cachedTools,            // Cached
  currentFileContent,     // Maybe cached
  userQuestion           // Not cached
]
```

### 3. Monitor Cache Performance
```typescript
interface CacheMetrics {
  cacheCreationTokens: number
  cacheReadTokens: number
  regularTokens: number
  hitRate: number
  costSavings: number
}

class CacheMonitor {
  private metrics: CacheMetrics = {
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    regularTokens: 0,
    hitRate: 0,
    costSavings: 0
  }
  
  updateFromResponse(response: any) {
    const usage = response.usage
    
    this.metrics.cacheCreationTokens += usage.cache_creation_input_tokens || 0
    this.metrics.cacheReadTokens += usage.cache_read_input_tokens || 0
    this.metrics.regularTokens += usage.input_tokens || 0
    
    // Calculate hit rate
    const totalCached = this.metrics.cacheCreationTokens + this.metrics.cacheReadTokens
    if (totalCached > 0) {
      this.metrics.hitRate = this.metrics.cacheReadTokens / totalCached
    }
    
    // Calculate savings (simplified)
    const withoutCache = this.metrics.regularTokens + this.metrics.cacheReadTokens
    const withCache = this.metrics.regularTokens + 
                     (this.metrics.cacheCreationTokens * 1.25) + 
                     (this.metrics.cacheReadTokens * 0.1)
    this.metrics.costSavings = withoutCache - withCache
  }
  
  getReport() {
    return `
Cache Performance:
- Hit Rate: ${(this.metrics.hitRate * 100).toFixed(2)}%
- Tokens Saved: ${this.metrics.costSavings}
- Cache Reads: ${this.metrics.cacheReadTokens}
- Cache Writes: ${this.metrics.cacheCreationTokens}
    `
  }
}
```

### 4. Dynamic Cache Management
```typescript
class DynamicCache {
  private caches = new Map<string, any>()
  private cacheHits = new Map<string, number>()
  
  shouldCache(key: string, content: string): boolean {
    // Only cache if:
    // 1. Content is large enough (>1024 tokens ~4000 chars)
    // 2. Has been requested multiple times
    // 3. Not stale (< 5 minutes old)
    
    const size = content.length
    const hits = this.cacheHits.get(key) || 0
    
    return size > 4000 && hits > 2
  }
  
  get(key: string) {
    const hits = this.cacheHits.get(key) || 0
    this.cacheHits.set(key, hits + 1)
    
    return this.caches.get(key)
  }
  
  set(key: string, content: string) {
    if (this.shouldCache(key, content)) {
      this.caches.set(key, {
        type: "text",
        text: content,
        cache_control: { type: "ephemeral" }
      })
    }
  }
}
```

## Implementation Checklist

### For Our AI Agent
- [ ] Cache system prompt and tool definitions
- [ ] Cache project file structure and dependencies
- [ ] Cache conversation history at checkpoints
- [ ] Implement cache metrics monitoring
- [ ] Add cache warming for common contexts
- [ ] Set up cache invalidation for file changes

### Cache Warmup Script
```typescript
async function warmupCache(projectId: string) {
  const contexts = [
    "system_prompt",
    "tool_definitions",
    "project_structure",
    "common_files"
  ]
  
  for (const context of contexts) {
    await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1,
      messages: [
        {
          role: "user",
          content: [
            getCachedContext(context),
            { type: "text", text: "Cache warming - acknowledge" }
          ]
        }
      ]
    })
  }
  
  console.log("Cache warmed up successfully")
}
```

## Limitations & Considerations

1. **Maximum 4 cache breakpoints** per request
2. **Minimum 1024 tokens** for caching (2048 for Haiku)
3. **Exact prefix matching** required
4. **Organization-specific** caches
5. **5-minute default TTL** (unless using extended 1-hour option)

## Cost-Benefit Analysis

### When to Use Caching
```typescript
function shouldUseCaching(context: {
  contextSize: number
  expectedUses: number
  timeframe: number // minutes
}): boolean {
  const { contextSize, expectedUses, timeframe } = context
  
  // Don't cache small contexts
  if (contextSize < 1024) return false
  
  // Don't cache if used less than twice
  if (expectedUses < 2) return false
  
  // Don't cache if timeframe exceeds TTL
  if (timeframe > 5) return false
  
  // Calculate cost benefit
  const withoutCache = contextSize * expectedUses
  const withCache = (contextSize * 1.25) + (contextSize * 0.1 * (expectedUses - 1))
  
  return withCache < withoutCache
}
```