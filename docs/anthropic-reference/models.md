# Claude Models Documentation

## Current Models (as of 2024)

### Claude Sonnet 4 (RECOMMENDED FOR OUR AGENT) ⭐
- **Model ID**: `claude-sonnet-4-20250820`
- **Context Window**: 200K tokens (1M in beta)
- **Max Output**: 8,192 tokens
- **Capabilities**:
  - Exceptional reasoning and intelligence
  - Superior coding abilities
  - Tool use / Function calling
  - Extended thinking support
  - Vision/image analysis
  - Fast response times
- **Pricing**:
  - Input: $3 per million tokens
  - Output: $15 per million tokens
- **Best for**: Complex code generation, AI agents, interactive development

### Claude 3.5 Sonnet (Previous generation)
- **Model ID**: `claude-3-5-sonnet-20241022`
- **Context Window**: 200K tokens
- **Max Output**: 8,192 tokens
- **Capabilities**: 
  - Text and image input
  - Tool use / Function calling
  - Superior coding abilities
  - Fast response times
- **Pricing**:
  - Input: $3 per million tokens
  - Output: $15 per million tokens
- **Best for**: Code generation, complex reasoning, interactive agents

### Claude 3 Opus
- **Model ID**: `claude-3-opus-20240229`
- **Context Window**: 200K tokens
- **Max Output**: 4,096 tokens
- **Capabilities**:
  - Highest intelligence
  - Best for complex analysis
  - Extended thinking (beta)
- **Pricing**:
  - Input: $15 per million tokens
  - Output: $75 per million tokens
- **Best for**: Complex analysis, research tasks

### Claude 3 Haiku
- **Model ID**: `claude-3-haiku-20240307`
- **Context Window**: 200K tokens
- **Max Output**: 4,096 tokens
- **Capabilities**:
  - Fastest response times
  - Lower cost
  - Good for simple tasks
- **Pricing**:
  - Input: $0.25 per million tokens
  - Output: $1.25 per million tokens
- **Best for**: Simple queries, high-volume applications

### Claude Opus 4.1 (Latest)
- **Model ID**: `claude-opus-4-1-20250805`
- **Context Window**: 200K tokens
- **Capabilities**:
  - Most capable model
  - Superior reasoning
  - Extended thinking
- **Pricing**:
  - Input: $15 per million tokens
  - Output: $75 per million tokens

### Claude Sonnet 4 (Latest)
- **Model ID**: `claude-sonnet-4-20250820`
- **Context Window**: 200K tokens (1M in beta)
- **Capabilities**:
  - High performance
  - Exceptional reasoning
  - Extended thinking support
- **Pricing**:
  - Input: $3 per million tokens
  - Output: $15 per million tokens

## Implementation Notes

### For Our AI Agent
```typescript
// Recommended model for our agent - Sonnet 4
const MODEL = "claude-sonnet-4-20250820"

// Model configuration
const config = {
  model: MODEL,
  max_tokens: 8192,
  temperature: 0.2, // Lower for more consistent code generation
  top_p: 0.95
}
```

### Context Window Management
- Always track token usage
- Reserve ~10% of context for system prompts
- Use prompt caching for repeated content
- Consider message pruning for long conversations

### Model Selection Guide
1. **For code generation & AI agents**: Use Claude Sonnet 4
2. **For simple queries**: Use Claude 3 Haiku
3. **For complex reasoning with extended thinking**: Use Claude Opus 4.1
4. **For cost optimization**: Start with Haiku, upgrade as needed
5. **For our trading IDE agent**: Always use Claude Sonnet 4

## Rate Limits
- Tier 1: 50,000 tokens/minute
- Tier 2: 100,000 tokens/minute
- Tier 3: 200,000 tokens/minute
- Enterprise: Custom limits

## Best Practices
1. Always specify exact model version
2. Handle rate limit errors with exponential backoff
3. Monitor token usage for cost control
4. Use streaming for better UX
5. Implement proper error handling