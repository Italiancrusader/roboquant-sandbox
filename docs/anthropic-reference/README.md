# Anthropic Claude API Reference Guide

> Complete documentation for implementing Claude AI in our trading IDE agent

## 📚 Documentation Contents

### 1. [Models](./models.md)
- Available Claude models and their capabilities
- Model selection guide
- Pricing and rate limits
- **Best model for our agent: Claude Sonnet 4** ⭐

### 2. [Tool Use (Function Calling)](./tool-use.md)
- How to define and implement tools
- Handling tool responses
- Best practices for file operations
- Security considerations

### 3. [Streaming](./streaming.md)
- Real-time response streaming
- Handling stream events
- Tool use with streaming
- Error recovery strategies

### 4. [Prompt Engineering](./prompt-engineering.md)
- System prompts and instructions
- XML tags for structure
- Chain of thought prompting
- Code generation best practices

### 5. [Prompt Caching](./prompt-caching.md)
- Reduce costs by 90% on repeated contexts
- Cache implementation strategies
- Performance monitoring
- When to use caching

### 6. [Extended Thinking](./extended-thinking.md)
- Enhanced reasoning for complex tasks
- Budget token management
- Use cases and limitations
- Integration with streaming

### 7. [Error Handling](./error-handling.md)
- Common error types and solutions
- Retry strategies with exponential backoff
- Circuit breaker pattern
- User-friendly error messages

### 8. [Rate Limiting](./rate-limiting.md)
- Rate limits by tier
- Request queuing and batching
- Token optimization
- Usage monitoring

### 9. [Vision & Image Analysis](./vision.md)
- Image format support
- Chart and diagram analysis
- Screenshot debugging
- Cost optimization for images

### 10. [SDK Usage](./sdk-usage.md)
- Installation and setup
- TypeScript integration
- Common patterns
- Testing strategies

## 🚀 Quick Start for Our AI Agent

### Basic Implementation
```typescript
import Anthropic from "@anthropic-ai/sdk"

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

// Recommended configuration for our agent
const config = {
  model: "claude-sonnet-4-20250820", // Claude Sonnet 4
  max_tokens: 8192,
  temperature: 0.2, // Lower for consistent code generation
  stream: true,     // Enable streaming for better UX
}
```

### With Tools
```typescript
const response = await anthropic.messages.create({
  ...config,
  messages: [
    { role: "user", content: "Create a React component" }
  ],
  tools: [
    {
      name: "create_file",
      description: "Create a new file",
      input_schema: {
        type: "object",
        properties: {
          path: { type: "string" },
          content: { type: "string" }
        },
        required: ["path", "content"]
      }
    }
  ],
  tool_choice: { type: "auto" }
})
```

### With Caching (Cost Optimization)
```typescript
const systemPromptWithCache = {
  type: "text",
  text: "You are an expert coding assistant...",
  cache_control: { type: "ephemeral" }
}

const response = await anthropic.messages.create({
  ...config,
  system: [systemPromptWithCache],
  messages: messages
})
```

## 💡 Best Practices Checklist

### For Production
- [ ] Use exact model versions (not aliases)
- [ ] Implement exponential backoff for retries
- [ ] Monitor token usage and costs
- [ ] Cache frequently used contexts
- [ ] Stream responses for better UX
- [ ] Validate and sanitize tool inputs
- [ ] Implement approval flow for dangerous operations

### For Our Agent
- [ ] Use Claude Sonnet 4 for code generation
- [ ] Enable streaming for real-time feedback
- [ ] Cache system prompts and tool definitions
- [ ] Implement file operation tools
- [ ] Add thinking display for transparency
- [ ] Monitor and log API usage
- [ ] Handle rate limits gracefully

## 📊 Cost Optimization

### Token Pricing (Claude Sonnet 4)
- Input: $3 per million tokens
- Output: $15 per million tokens
- Cache write: $3.75 per million tokens (25% more)
- Cache read: $0.30 per million tokens (90% less!)

### Optimization Strategies
1. **Use Prompt Caching**: Save 90% on repeated contexts
2. **Optimize Prompts**: Be concise but clear
3. **Batch Operations**: Combine multiple tool calls
4. **Smart Context**: Only include relevant files
5. **Monitor Usage**: Track tokens per operation

## 🔧 Implementation Path

### Phase 1: Basic Integration ✅
- [x] Set up API client
- [x] Implement basic chat
- [x] Add tool definitions
- [x] Create UI components

### Phase 2: Optimization (Current)
- [ ] Add streaming support
- [ ] Implement prompt caching
- [ ] Add metrics tracking
- [ ] Optimize token usage

### Phase 3: Advanced Features
- [ ] Extended thinking for complex tasks
- [ ] Multi-agent orchestration
- [ ] Custom tool creation
- [ ] Advanced error recovery

## 🛠️ Troubleshooting

### Common Issues
1. **Rate Limits**: Implement exponential backoff
2. **Token Limits**: Chunk large contexts
3. **Timeout Errors**: Use streaming for long responses
4. **Cost Overruns**: Enable caching, optimize prompts

### Debug Tools
```typescript
// Log API usage
function logUsage(response: any) {
  console.log({
    model: response.model,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    cacheRead: response.usage.cache_read_input_tokens,
    cacheWrite: response.usage.cache_creation_input_tokens,
    totalCost: calculateCost(response.usage)
  })
}
```

## 📖 Additional Resources

### Official Documentation
- [Anthropic Docs](https://docs.anthropic.com)
- [API Reference](https://docs.anthropic.com/en/api)
- [SDK Documentation](https://github.com/anthropics/anthropic-sdk-typescript)

### Our Implementation
- Agent Core: `/web/lib/agent/core/`
- Tools: `/web/lib/agent/tools/`
- UI Components: `/web/lib/agent/ui/`
- API Routes: `/web/app/api/agent/`

## 🔐 Security Notes

### API Key Management
- Never expose API keys in client code
- Use environment variables
- Implement server-side API routes
- Rotate keys regularly

### Tool Security
```typescript
// Always validate file paths
function validatePath(path: string): boolean {
  if (path.includes("..")) return false
  if (!path.startsWith(PROJECT_ROOT)) return false
  return true
}

// Require approval for dangerous operations
const dangerousTools = ["execute_command", "delete_file"]
```

## 📈 Monitoring

### Key Metrics to Track
- Response time (p50, p95, p99)
- Token usage per operation
- Cache hit rate
- Error rate
- Cost per user action

### Sample Dashboard
```typescript
interface AgentMetrics {
  totalRequests: number
  avgResponseTime: number
  tokenUsage: {
    input: number
    output: number
    cached: number
  }
  costBreakdown: {
    regular: number
    cached: number
    total: number
  }
  errorRate: number
  cacheHitRate: number
}
```

## 🎯 Next Steps

1. **Immediate**: Review and understand each documentation file
2. **Short-term**: Implement streaming and caching
3. **Long-term**: Add extended thinking for complex tasks
4. **Continuous**: Monitor usage and optimize costs

---

*Last Updated: 2024*
*For Claude Code: Always refer to these docs when implementing Claude AI features*