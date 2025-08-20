# Extended Thinking Documentation

## Overview
Extended thinking gives Claude enhanced reasoning capabilities for complex tasks by allowing it to "think" through problems step-by-step before providing a response. This feature is particularly useful for tasks requiring deep analysis, complex problem-solving, or multi-step reasoning.

## Supported Models
- Claude Opus 4.1
- Claude Opus 4
- Claude Sonnet 4
- Claude Sonnet 3.7

**Note**: Not available for Claude 3.5 Sonnet or Haiku models.

## How It Works
1. Claude generates internal "thinking" tokens
2. Processes these thoughts to reason through the problem
3. Produces a final, refined response
4. Optionally returns the thinking process for transparency

## Implementation

### Basic Setup (TypeScript)
```typescript
import Anthropic from "@anthropic-ai/sdk"

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

const response = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  max_tokens: 8192,
  thinking: {
    type: "enabled",
    budget_tokens: 10000 // Recommended: 10k-20k tokens
  },
  messages: [
    {
      role: "user",
      content: "Solve this complex algorithmic problem..."
    }
  ]
})

// Access thinking content
const thinking = response.content.find(
  block => block.type === "thinking"
)?.text
```

### For Our AI Agent

#### Complex Task Processing
```typescript
class ThinkingAgent {
  async processComplexTask(task: string) {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      max_tokens: 16000,
      thinking: {
        type: "enabled",
        budget_tokens: 20000 // Higher budget for complex tasks
      },
      messages: [
        {
          role: "user",
          content: `
<task>${task}</task>

Think through this step-by-step:
1. Understand the requirements
2. Identify potential challenges
3. Design the solution architecture
4. Plan implementation steps
5. Consider edge cases and error handling
          `
        }
      ]
    })
    
    return this.parseThinkingResponse(response)
  }
  
  parseThinkingResponse(response: any) {
    const thinking = response.content.find(
      (b: any) => b.type === "thinking"
    )
    const answer = response.content.find(
      (b: any) => b.type === "text"
    )
    
    return {
      thinking: thinking?.text,
      answer: answer?.text,
      tokensUsed: response.usage
    }
  }
}
```

#### Architecture Design with Extended Thinking
```typescript
class ArchitectureDesigner {
  async designSystem(requirements: string) {
    const prompt = `
<requirements>
${requirements}
</requirements>

Design a complete system architecture considering:
- Scalability requirements
- Performance constraints
- Security considerations
- Technology stack selection
- Database design
- API design
- Deployment strategy
    `
    
    const response = await anthropic.messages.create({
      model: "claude-opus-4-1-20250805",
      max_tokens: 16000,
      thinking: {
        type: "enabled",
        budget_tokens: 30000 // Very high for complex architecture
      },
      messages: [{ role: "user", content: prompt }]
    })
    
    return response
  }
}
```

## When to Use Extended Thinking

### Good Use Cases ✅
1. **Complex Algorithm Design**
```typescript
// Designing sorting algorithms, graph traversals, dynamic programming
thinking: { type: "enabled", budget_tokens: 15000 }
```

2. **System Architecture**
```typescript
// Designing microservices, database schemas, API structures
thinking: { type: "enabled", budget_tokens: 20000 }
```

3. **Debugging Complex Issues**
```typescript
// Analyzing multi-threaded bugs, memory leaks, race conditions
thinking: { type: "enabled", budget_tokens: 15000 }
```

4. **Code Review & Refactoring**
```typescript
// Deep analysis of code quality, performance optimization
thinking: { type: "enabled", budget_tokens: 12000 }
```

5. **Mathematical Problems**
```typescript
// Complex calculations, proofs, optimization problems
thinking: { type: "enabled", budget_tokens: 25000 }
```

### Poor Use Cases ❌
1. **Simple CRUD Operations** - Overkill for basic tasks
2. **Quick Lookups** - Wasteful for simple information retrieval
3. **Formatting Tasks** - Unnecessary for simple transformations
4. **Real-time Responses** - Too slow for time-sensitive operations

## Budget Token Guidelines

### Recommended Budgets by Task Complexity
```typescript
const thinkingBudgets = {
  simple: 5000,      // Basic reasoning tasks
  moderate: 10000,   // Standard complex problems
  complex: 20000,    // Multi-step architectural decisions
  extreme: 40000     // Very complex mathematical/algorithmic problems
}

function selectBudget(taskComplexity: string): number {
  return thinkingBudgets[taskComplexity] || 10000
}
```

### Dynamic Budget Adjustment
```typescript
class AdaptiveThinking {
  private performanceHistory: Map<string, number> = new Map()
  
  async executeWithAdaptiveBudget(
    taskType: string,
    task: string
  ) {
    // Start with base budget
    let budget = 10000
    
    // Adjust based on previous performance
    const previousBudget = this.performanceHistory.get(taskType)
    if (previousBudget) {
      budget = Math.min(previousBudget * 1.2, 40000)
    }
    
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      thinking: {
        type: "enabled",
        budget_tokens: budget
      },
      messages: [{ role: "user", content: task }]
    })
    
    // Track actual usage for future adjustment
    const actualUsage = response.usage.thinking_tokens || 0
    this.performanceHistory.set(taskType, actualUsage)
    
    return response
  }
}
```

## Streaming with Extended Thinking

### Implementation
```typescript
const stream = await anthropic.messages.create({
  model: "claude-sonnet-4-20250820",
  stream: true,
  thinking: {
    type: "enabled",
    budget_tokens: 15000
  },
  messages: [{ role: "user", content: "Complex problem..." }]
})

for await (const event of stream) {
  if (event.type === "content_block_start") {
    if (event.content_block.type === "thinking") {
      console.log("Claude is thinking...")
    }
  } else if (event.type === "content_block_delta") {
    if (event.delta.type === "thinking_delta") {
      // Optionally show thinking process
      process.stdout.write(event.delta.text)
    } else if (event.delta.type === "text_delta") {
      // Show actual response
      process.stdout.write(event.delta.text)
    }
  }
}
```

## UI Integration

### Showing Thinking Process
```typescript
interface ThinkingUIProps {
  thinking: string
  isThinking: boolean
  showThinking: boolean
}

function ThinkingDisplay({ thinking, isThinking, showThinking }: ThinkingUIProps) {
  if (!showThinking) return null
  
  return (
    <div className="thinking-container">
      <div className="thinking-header">
        {isThinking ? (
          <><Loader /> Claude is thinking...</>
        ) : (
          <>Claude's Thought Process</>
        )}
      </div>
      {thinking && (
        <div className="thinking-content">
          <pre>{thinking}</pre>
        </div>
      )}
    </div>
  )
}
```

### Progress Indication
```typescript
class ThinkingProgress {
  private startTime: number
  private estimatedTokens: number
  
  constructor(budgetTokens: number) {
    this.startTime = Date.now()
    this.estimatedTokens = budgetTokens
  }
  
  getEstimatedTime(): number {
    // Rough estimate: ~100 tokens/second
    return this.estimatedTokens / 100
  }
  
  getElapsedTime(): number {
    return (Date.now() - this.startTime) / 1000
  }
  
  getProgress(): number {
    const elapsed = this.getElapsedTime()
    const estimated = this.getEstimatedTime()
    return Math.min((elapsed / estimated) * 100, 95) // Cap at 95%
  }
}
```

## Best Practices

### 1. Task Classification
```typescript
function shouldUseExtendedThinking(task: TaskInfo): boolean {
  const complexityIndicators = [
    /architect/i,
    /design.*system/i,
    /optimize.*algorithm/i,
    /debug.*complex/i,
    /analyze.*performance/i,
    /refactor.*large/i
  ]
  
  const requiresThinking = complexityIndicators.some(
    pattern => pattern.test(task.description)
  )
  
  const isComplexCode = task.linesOfCode > 500
  const hasMultipleFiles = task.fileCount > 5
  
  return requiresThinking || isComplexCode || hasMultipleFiles
}
```

### 2. Fallback Strategy
```typescript
async function executeWithFallback(task: string) {
  try {
    // Try with extended thinking first
    return await anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      thinking: { type: "enabled", budget_tokens: 15000 },
      messages: [{ role: "user", content: task }]
    })
  } catch (error) {
    // Fallback to regular model without thinking
    console.log("Falling back to standard processing")
    return await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      messages: [{ role: "user", content: task }]
    })
  }
}
```

### 3. Cost Optimization
```typescript
class CostOptimizer {
  evaluateThinkingROI(
    taskValue: number, // Business value in dollars
    thinkingTokens: number,
    regularTokens: number
  ): boolean {
    const thinkingCost = (thinkingTokens / 1_000_000) * 15 // $15/M tokens
    const regularCost = (regularTokens / 1_000_000) * 3   // $3/M tokens
    
    const additionalCost = thinkingCost - regularCost
    const roi = taskValue / additionalCost
    
    return roi > 10 // Use thinking if ROI > 10x
  }
}
```

## Limitations

### Incompatible Features
- ❌ Temperature modifications (must use default)
- ❌ Forced tool use (`tool_choice: {type: "tool"}`)
- ❌ Response prefilling
- ❌ Claude 3.5 Sonnet or Haiku models

### Performance Considerations
- 2-5x longer response times
- Higher token costs
- Not suitable for real-time applications

## Monitoring & Analytics

### Tracking Thinking Performance
```typescript
interface ThinkingMetrics {
  taskType: string
  budgetTokens: number
  actualTokens: number
  responseTime: number
  qualityScore?: number
}

class ThinkingAnalytics {
  private metrics: ThinkingMetrics[] = []
  
  track(metric: ThinkingMetrics) {
    this.metrics.push(metric)
  }
  
  getInsights() {
    const avgByType = new Map<string, number>()
    
    for (const metric of this.metrics) {
      const current = avgByType.get(metric.taskType) || 0
      avgByType.set(
        metric.taskType,
        (current + metric.actualTokens) / 2
      )
    }
    
    return {
      optimalBudgets: Object.fromEntries(avgByType),
      avgResponseTime: this.avgResponseTime(),
      tokenEfficiency: this.tokenEfficiency()
    }
  }
  
  private avgResponseTime(): number {
    const total = this.metrics.reduce(
      (sum, m) => sum + m.responseTime, 0
    )
    return total / this.metrics.length
  }
  
  private tokenEfficiency(): number {
    const actualTotal = this.metrics.reduce(
      (sum, m) => sum + m.actualTokens, 0
    )
    const budgetTotal = this.metrics.reduce(
      (sum, m) => sum + m.budgetTokens, 0
    )
    return actualTotal / budgetTotal
  }
}
```

## Integration Checklist

For our AI Agent:
- [ ] Detect task complexity automatically
- [ ] Select appropriate thinking budget
- [ ] Implement fallback for unsupported models
- [ ] Add thinking display toggle in UI
- [ ] Track thinking metrics for optimization
- [ ] Cache thinking results when appropriate
- [ ] Set up A/B testing for thinking vs non-thinking