# Rate Limiting & Optimization Documentation

## Rate Limits by Tier

### Claude Sonnet 4 Limits
| Tier | Requests/min | Tokens/min | Tokens/day |
|------|--------------|------------|------------|
| Free | 5 | 10,000 | 300,000 |
| Tier 1 | 50 | 50,000 | 1,000,000 |
| Tier 2 | 100 | 100,000 | 2,500,000 |
| Tier 3 | 200 | 200,000 | 5,000,000 |
| Tier 4 | 400 | 400,000 | 10,000,000 |

## Rate Limit Headers

```typescript
interface RateLimitHeaders {
  'anthropic-ratelimit-requests-limit': string
  'anthropic-ratelimit-requests-remaining': string
  'anthropic-ratelimit-requests-reset': string
  'anthropic-ratelimit-tokens-limit': string
  'anthropic-ratelimit-tokens-remaining': string
  'anthropic-ratelimit-tokens-reset': string
  'retry-after'?: string // Only on 429 errors
}
```

## Rate Limiter Implementation

```typescript
class RateLimiter {
  private requestQueue: Array<() => Promise<any>> = []
  private processing = false
  
  // Tier 2 defaults (adjust based on your tier)
  private maxRequestsPerMinute = 100
  private maxTokensPerMinute = 100000
  
  private requestCount = 0
  private tokenCount = 0
  private windowStart = Date.now()
  
  async execute<T>(
    fn: () => Promise<T>,
    estimatedTokens: number = 1000
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          const result = await this.executeWithLimits(fn, estimatedTokens)
          resolve(result)
        } catch (error) {
          reject(error)
        }
      })
      
      this.processQueue()
    })
  }
  
  private async executeWithLimits<T>(
    fn: () => Promise<T>,
    estimatedTokens: number
  ): Promise<T> {
    await this.waitForCapacity(estimatedTokens)
    
    this.requestCount++
    this.tokenCount += estimatedTokens
    
    try {
      const result = await fn()
      this.updateLimitsFromHeaders(result)
      return result
    } catch (error: any) {
      if (error.status === 429) {
        await this.handleRateLimit(error)
        return this.executeWithLimits(fn, estimatedTokens)
      }
      throw error
    }
  }
  
  private async waitForCapacity(estimatedTokens: number) {
    const now = Date.now()
    const windowElapsed = now - this.windowStart
    
    // Reset window if minute has passed
    if (windowElapsed > 60000) {
      this.requestCount = 0
      this.tokenCount = 0
      this.windowStart = now
      return
    }
    
    // Check if we need to wait
    if (this.requestCount >= this.maxRequestsPerMinute ||
        this.tokenCount + estimatedTokens > this.maxTokensPerMinute) {
      const waitTime = 60000 - windowElapsed
      console.log(`Rate limit approaching, waiting ${waitTime}ms`)
      await this.sleep(waitTime)
      
      // Reset after waiting
      this.requestCount = 0
      this.tokenCount = 0
      this.windowStart = Date.now()
    }
  }
  
  private async handleRateLimit(error: any) {
    const retryAfter = error.headers?.['retry-after']
    const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : 60000
    
    console.log(`Rate limited. Waiting ${waitTime}ms`)
    await this.sleep(waitTime)
  }
  
  private updateLimitsFromHeaders(response: any) {
    const headers = response.headers
    if (!headers) return
    
    // Update limits based on actual API response
    const requestsRemaining = parseInt(
      headers['anthropic-ratelimit-requests-remaining'] || '0'
    )
    const tokensRemaining = parseInt(
      headers['anthropic-ratelimit-tokens-remaining'] || '0'
    )
    
    // Adjust internal counters
    if (requestsRemaining < this.maxRequestsPerMinute / 2) {
      console.log(`Low on requests: ${requestsRemaining} remaining`)
    }
  }
  
  private async processQueue() {
    if (this.processing || this.requestQueue.length === 0) {
      return
    }
    
    this.processing = true
    
    while (this.requestQueue.length > 0) {
      const task = this.requestQueue.shift()
      if (task) {
        await task()
      }
    }
    
    this.processing = false
  }
  
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  getStatus() {
    const windowElapsed = Date.now() - this.windowStart
    const windowRemaining = Math.max(0, 60000 - windowElapsed)
    
    return {
      requestsUsed: this.requestCount,
      requestsLimit: this.maxRequestsPerMinute,
      tokensUsed: this.tokenCount,
      tokensLimit: this.maxTokensPerMinute,
      windowResets: new Date(this.windowStart + 60000).toISOString(),
      queueLength: this.requestQueue.length
    }
  }
}
```

## Request Batching

```typescript
class RequestBatcher {
  private batch: Array<{
    messages: any[]
    resolve: (value: any) => void
    reject: (error: any) => void
  }> = []
  
  private batchTimeout?: NodeJS.Timeout
  private batchSize = 5
  private batchDelay = 100 // ms
  
  async add(messages: any[]): Promise<any> {
    return new Promise((resolve, reject) => {
      this.batch.push({ messages, resolve, reject })
      
      if (this.batch.length >= this.batchSize) {
        this.processBatch()
      } else {
        this.scheduleBatch()
      }
    })
  }
  
  private scheduleBatch() {
    if (this.batchTimeout) return
    
    this.batchTimeout = setTimeout(() => {
      this.processBatch()
    }, this.batchDelay)
  }
  
  private async processBatch() {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout)
      this.batchTimeout = undefined
    }
    
    const currentBatch = [...this.batch]
    this.batch = []
    
    if (currentBatch.length === 0) return
    
    try {
      // Process all requests in parallel with rate limiting
      const results = await Promise.all(
        currentBatch.map(item => 
          this.processRequest(item.messages)
        )
      )
      
      // Resolve all promises
      currentBatch.forEach((item, index) => {
        item.resolve(results[index])
      })
    } catch (error) {
      // Reject all promises on error
      currentBatch.forEach(item => {
        item.reject(error)
      })
    }
  }
  
  private async processRequest(messages: any[]) {
    // Implement with rate limiter
    return await anthropic.messages.create({
      model: "claude-sonnet-4-20250820",
      messages,
      max_tokens: 8192
    })
  }
}
```

## Token Usage Optimization

```typescript
class TokenOptimizer {
  // Rough token estimation
  estimateTokens(text: string): number {
    // Average: 1 token ≈ 4 characters
    // More accurate: use tiktoken library
    return Math.ceil(text.length / 4)
  }
  
  optimizeMessages(messages: any[], maxTokens: number = 180000): any[] {
    let totalTokens = 0
    const optimized: any[] = []
    
    // Always keep system message
    if (messages[0]?.role === 'system') {
      optimized.push(messages[0])
      totalTokens += this.estimateTokens(JSON.stringify(messages[0]))
    }
    
    // Add messages from most recent, staying under limit
    for (let i = messages.length - 1; i >= 1; i--) {
      const messageTokens = this.estimateTokens(
        JSON.stringify(messages[i])
      )
      
      if (totalTokens + messageTokens > maxTokens) {
        break
      }
      
      optimized.unshift(messages[i])
      totalTokens += messageTokens
    }
    
    return optimized
  }
  
  truncateContent(content: string, maxTokens: number = 10000): string {
    const estimatedTokens = this.estimateTokens(content)
    
    if (estimatedTokens <= maxTokens) {
      return content
    }
    
    // Truncate to fit within token limit
    const maxChars = maxTokens * 4
    return content.substring(0, maxChars) + '\n... (truncated)'
  }
}
```

## Adaptive Rate Control

```typescript
class AdaptiveRateController {
  private metrics = {
    successCount: 0,
    rateLimitCount: 0,
    avgResponseTime: 0,
    lastRateLimitTime: 0
  }
  
  private requestDelay = 0 // Start with no delay
  private readonly minDelay = 0
  private readonly maxDelay = 5000
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.requestDelay > 0) {
      await this.sleep(this.requestDelay)
    }
    
    const startTime = Date.now()
    
    try {
      const result = await fn()
      this.onSuccess(Date.now() - startTime)
      return result
    } catch (error: any) {
      if (error.status === 429) {
        this.onRateLimit()
      }
      throw error
    }
  }
  
  private onSuccess(responseTime: number) {
    this.metrics.successCount++
    
    // Update average response time
    this.metrics.avgResponseTime = 
      (this.metrics.avgResponseTime + responseTime) / 2
    
    // Gradually decrease delay on success
    if (this.requestDelay > this.minDelay) {
      this.requestDelay = Math.max(
        this.minDelay,
        this.requestDelay * 0.9
      )
    }
  }
  
  private onRateLimit() {
    this.metrics.rateLimitCount++
    this.metrics.lastRateLimitTime = Date.now()
    
    // Increase delay exponentially on rate limit
    this.requestDelay = Math.min(
      this.maxDelay,
      Math.max(1000, this.requestDelay * 2)
    )
    
    console.log(`Adjusting request delay to ${this.requestDelay}ms`)
  }
  
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  getMetrics() {
    const successRate = this.metrics.successCount > 0
      ? (this.metrics.successCount / 
         (this.metrics.successCount + this.metrics.rateLimitCount)) * 100
      : 0
    
    return {
      ...this.metrics,
      successRate,
      currentDelay: this.requestDelay,
      timeSinceLastRateLimit: this.metrics.lastRateLimitTime
        ? Date.now() - this.metrics.lastRateLimitTime
        : null
    }
  }
}
```

## Priority Queue

```typescript
class PriorityQueue {
  private queues: Map<number, Array<() => Promise<any>>> = new Map([
    [1, []], // High priority
    [2, []], // Medium priority
    [3, []]  // Low priority
  ])
  
  async add<T>(
    fn: () => Promise<T>,
    priority: 1 | 2 | 3 = 2
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const queue = this.queues.get(priority)!
      queue.push(async () => {
        try {
          const result = await fn()
          resolve(result)
        } catch (error) {
          reject(error)
        }
      })
      
      this.process()
    })
  }
  
  private async process() {
    // Process high priority first
    for (const [priority, queue] of this.queues) {
      if (queue.length > 0) {
        const task = queue.shift()
        if (task) {
          await task()
          // Continue processing
          setImmediate(() => this.process())
        }
        break
      }
    }
  }
  
  getStatus() {
    return {
      high: this.queues.get(1)!.length,
      medium: this.queues.get(2)!.length,
      low: this.queues.get(3)!.length,
      total: Array.from(this.queues.values())
        .reduce((sum, q) => sum + q.length, 0)
    }
  }
}
```

## Usage Monitoring

```typescript
class UsageMonitor {
  private usage = {
    requests: [] as number[],
    tokens: [] as number[],
    costs: [] as number[]
  }
  
  private readonly COST_PER_1K_INPUT = 0.003  // $3 per 1M
  private readonly COST_PER_1K_OUTPUT = 0.015 // $15 per 1M
  
  track(response: any) {
    const usage = response.usage
    if (!usage) return
    
    const cost = this.calculateCost(
      usage.input_tokens,
      usage.output_tokens
    )
    
    this.usage.requests.push(Date.now())
    this.usage.tokens.push(usage.input_tokens + usage.output_tokens)
    this.usage.costs.push(cost)
  }
  
  private calculateCost(inputTokens: number, outputTokens: number): number {
    const inputCost = (inputTokens / 1000) * this.COST_PER_1K_INPUT
    const outputCost = (outputTokens / 1000) * this.COST_PER_1K_OUTPUT
    return inputCost + outputCost
  }
  
  getStats(periodMinutes: number = 60) {
    const cutoff = Date.now() - (periodMinutes * 60 * 1000)
    const recentRequests = this.usage.requests.filter(t => t > cutoff)
    
    const recentTokens = this.usage.tokens.slice(-recentRequests.length)
    const recentCosts = this.usage.costs.slice(-recentRequests.length)
    
    return {
      requestsPerMinute: recentRequests.length / periodMinutes,
      totalTokens: recentTokens.reduce((a, b) => a + b, 0),
      totalCost: recentCosts.reduce((a, b) => a + b, 0),
      avgTokensPerRequest: recentTokens.length > 0
        ? recentTokens.reduce((a, b) => a + b, 0) / recentTokens.length
        : 0
    }
  }
}
```

## Best Practices

1. **Always implement rate limiting** - Don't rely on Claude to handle it
2. **Use request batching** - Combine multiple small requests
3. **Implement token optimization** - Remove unnecessary context
4. **Monitor usage patterns** - Track and optimize based on metrics
5. **Use priority queues** - Ensure important requests go first
6. **Cache responses** - Avoid repeated API calls
7. **Implement graceful degradation** - Have fallback strategies

## Implementation Checklist

- [ ] Set up rate limiter with your tier limits
- [ ] Implement request batching for efficiency
- [ ] Add token usage optimization
- [ ] Create adaptive rate controller
- [ ] Set up priority queue for requests
- [ ] Implement usage monitoring
- [ ] Add cost tracking and alerts
- [ ] Test rate limit handling