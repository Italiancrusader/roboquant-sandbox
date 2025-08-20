# Error Handling & Recovery Documentation

## Common Error Types

### 1. Rate Limit Errors (429)
```typescript
interface RateLimitError {
  status: 429
  error: {
    type: "rate_limit_error"
    message: string
  }
}
```

### 2. Token Limit Errors (400)
```typescript
interface TokenLimitError {
  status: 400
  error: {
    type: "invalid_request_error"
    message: "max_tokens_to_sample"
  }
}
```

### 3. API Errors (500, 502, 503)
```typescript
interface APIError {
  status: 500 | 502 | 503
  error: {
    type: "api_error"
    message: string
  }
}
```

### 4. Authentication Errors (401)
```typescript
interface AuthError {
  status: 401
  error: {
    type: "authentication_error"
    message: "Invalid API key"
  }
}
```

## Retry Strategy with Exponential Backoff

```typescript
class RetryHandler {
  private maxRetries = 5
  private baseDelay = 1000 // 1 second
  private maxDelay = 60000 // 60 seconds
  
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    retries = 0
  ): Promise<T> {
    try {
      return await fn()
    } catch (error: any) {
      if (!this.shouldRetry(error) || retries >= this.maxRetries) {
        throw error
      }
      
      const delay = this.calculateDelay(retries, error)
      console.log(`Retrying in ${delay}ms... (attempt ${retries + 1})`)
      
      await this.sleep(delay)
      return this.executeWithRetry(fn, retries + 1)
    }
  }
  
  private shouldRetry(error: any): boolean {
    // Retry on rate limits and server errors
    const retryableCodes = [429, 500, 502, 503, 504]
    return retryableCodes.includes(error.status)
  }
  
  private calculateDelay(retries: number, error: any): number {
    // Check for Retry-After header
    if (error.headers?.['retry-after']) {
      const retryAfter = parseInt(error.headers['retry-after'])
      return retryAfter * 1000
    }
    
    // Exponential backoff with jitter
    const exponentialDelay = Math.min(
      this.baseDelay * Math.pow(2, retries),
      this.maxDelay
    )
    
    // Add jitter to prevent thundering herd
    const jitter = Math.random() * 1000
    return exponentialDelay + jitter
  }
  
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

## Error Handler for Our Agent

```typescript
class AgentErrorHandler {
  private retryHandler = new RetryHandler()
  
  async handleAPICall(apiCall: () => Promise<any>) {
    try {
      return await this.retryHandler.executeWithRetry(apiCall)
    } catch (error: any) {
      return this.handleError(error)
    }
  }
  
  private handleError(error: any) {
    const errorType = error.error?.type || error.type
    
    switch (errorType) {
      case 'rate_limit_error':
        return this.handleRateLimit(error)
      
      case 'invalid_request_error':
        return this.handleInvalidRequest(error)
      
      case 'authentication_error':
        return this.handleAuthError(error)
      
      case 'api_error':
        return this.handleAPIError(error)
      
      default:
        return this.handleUnknownError(error)
    }
  }
  
  private handleRateLimit(error: any) {
    throw new Error(
      "Rate limit exceeded. Please wait a moment before trying again."
    )
  }
  
  private handleInvalidRequest(error: any) {
    if (error.message.includes('max_tokens')) {
      throw new Error(
        "Response too long. Try breaking down your request into smaller parts."
      )
    }
    
    if (error.message.includes('context_length')) {
      throw new Error(
        "Context too long. Try reducing the amount of code or context provided."
      )
    }
    
    throw new Error(`Invalid request: ${error.message}`)
  }
  
  private handleAuthError(error: any) {
    throw new Error(
      "Authentication failed. Please check your API key configuration."
    )
  }
  
  private handleAPIError(error: any) {
    throw new Error(
      "Claude API is temporarily unavailable. Please try again in a moment."
    )
  }
  
  private handleUnknownError(error: any) {
    console.error("Unknown error:", error)
    throw new Error(
      "An unexpected error occurred. Please try again."
    )
  }
}
```

## Context Length Management

```typescript
class ContextManager {
  private maxContextTokens = 200000 // Claude Sonnet 4 limit
  private reservedTokens = 20000 // Reserve for response
  
  async truncateContext(messages: any[]): Promise<any[]> {
    const totalTokens = await this.estimateTokens(messages)
    
    if (totalTokens <= this.maxContextTokens - this.reservedTokens) {
      return messages
    }
    
    // Strategy 1: Remove old messages
    return this.removeOldMessages(messages)
  }
  
  private async estimateTokens(messages: any[]): Promise<number> {
    // Rough estimate: 1 token ≈ 4 characters
    const text = JSON.stringify(messages)
    return Math.ceil(text.length / 4)
  }
  
  private removeOldMessages(messages: any[]): any[] {
    // Keep system message and recent messages
    const systemMessage = messages[0]
    const recentMessages = messages.slice(-10) // Keep last 10 messages
    
    return [systemMessage, ...recentMessages]
  }
}
```

## Graceful Degradation

```typescript
class GracefulDegradation {
  async executeWithFallback(
    primary: () => Promise<any>,
    fallback: () => Promise<any>
  ) {
    try {
      return await primary()
    } catch (error: any) {
      console.warn("Primary method failed, using fallback:", error.message)
      return await fallback()
    }
  }
  
  // Example: Fallback from Sonnet 4 to 3.5
  async callClaudeWithFallback(messages: any[]) {
    return this.executeWithFallback(
      // Primary: Claude Sonnet 4
      async () => {
        return await anthropic.messages.create({
          model: "claude-sonnet-4-20250820",
          messages,
          max_tokens: 8192
        })
      },
      // Fallback: Claude 3.5 Sonnet
      async () => {
        return await anthropic.messages.create({
          model: "claude-3-5-sonnet-20241022",
          messages,
          max_tokens: 8192
        })
      }
    )
  }
}
```

## Circuit Breaker Pattern

```typescript
class CircuitBreaker {
  private failures = 0
  private lastFailureTime = 0
  private state: 'closed' | 'open' | 'half-open' = 'closed'
  
  private readonly threshold = 5
  private readonly timeout = 60000 // 1 minute
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'half-open'
      } else {
        throw new Error('Circuit breaker is open. Service temporarily unavailable.')
      }
    }
    
    try {
      const result = await fn()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }
  
  private onSuccess() {
    this.failures = 0
    this.state = 'closed'
  }
  
  private onFailure() {
    this.failures++
    this.lastFailureTime = Date.now()
    
    if (this.failures >= this.threshold) {
      this.state = 'open'
      console.error(`Circuit breaker opened after ${this.failures} failures`)
    }
  }
  
  getState() {
    return {
      state: this.state,
      failures: this.failures,
      lastFailure: new Date(this.lastFailureTime).toISOString()
    }
  }
}
```

## Error Logging & Monitoring

```typescript
interface ErrorLog {
  timestamp: string
  error: {
    type: string
    message: string
    status?: number
  }
  context: {
    model: string
    tokenCount?: number
    userId?: string
  }
  recovery?: {
    retries: number
    success: boolean
  }
}

class ErrorMonitor {
  private logs: ErrorLog[] = []
  
  logError(error: any, context: any, recovery?: any) {
    const log: ErrorLog = {
      timestamp: new Date().toISOString(),
      error: {
        type: error.type || 'unknown',
        message: error.message,
        status: error.status
      },
      context,
      recovery
    }
    
    this.logs.push(log)
    this.sendToMonitoring(log)
  }
  
  private sendToMonitoring(log: ErrorLog) {
    // Send to your monitoring service
    console.error('Error logged:', log)
    
    // Could integrate with:
    // - Sentry
    // - DataDog
    // - CloudWatch
    // - Custom analytics
  }
  
  getErrorStats() {
    const last24h = Date.now() - 24 * 60 * 60 * 1000
    const recentErrors = this.logs.filter(
      log => new Date(log.timestamp).getTime() > last24h
    )
    
    return {
      total: recentErrors.length,
      byType: this.groupByType(recentErrors),
      successRate: this.calculateSuccessRate(recentErrors)
    }
  }
  
  private groupByType(logs: ErrorLog[]) {
    return logs.reduce((acc, log) => {
      acc[log.error.type] = (acc[log.error.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)
  }
  
  private calculateSuccessRate(logs: ErrorLog[]) {
    const recovered = logs.filter(log => log.recovery?.success).length
    return logs.length > 0 ? (recovered / logs.length) * 100 : 100
  }
}
```

## User-Friendly Error Messages

```typescript
class UserErrorMessages {
  static getUserMessage(error: any): string {
    const errorMap: Record<string, string> = {
      'rate_limit_error': 'I'm receiving too many requests. Please wait a moment.',
      'context_length_exceeded': 'The conversation is too long. Let's start a new one.',
      'invalid_api_key': 'Authentication issue. Please contact support.',
      'model_not_found': 'The AI model is not available. Trying alternative...',
      'timeout': 'The request is taking too long. Let me try again.',
      'network_error': 'Connection issue. Please check your internet.',
      'server_error': 'The service is temporarily down. Please try again later.'
    }
    
    return errorMap[error.type] || 'Something went wrong. Please try again.'
  }
}
```

## Implementation Checklist

- [ ] Implement retry handler with exponential backoff
- [ ] Add circuit breaker for API calls
- [ ] Set up error monitoring and logging
- [ ] Handle context length limits
- [ ] Implement graceful degradation
- [ ] Add user-friendly error messages
- [ ] Monitor error rates and patterns
- [ ] Set up alerts for critical errors