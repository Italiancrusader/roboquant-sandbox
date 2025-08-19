# CRITICAL: Claude 4 Models Documentation

## AVAILABLE CLAUDE 4 MODELS (STRICTLY SAVED)

### Current Claude 4 Models:
- **`claude-sonnet-4-20250514`** - Claude Sonnet 4
- **`claude-opus-4-1-20250805`** - Claude Opus 4.1 (Most capable)
- **`claude-opus-4`** - Claude Opus 4

### Migration from Claude 3.7:
- From: `claude-3-7-sonnet-20250219`
- To: `claude-sonnet-4-20250514` or `claude-opus-4-1-20250805`

## What's New in Claude 4

### New Refusal Stop Reason
Claude 4 models introduce a new `refusal` stop reason for content that the model declines to generate for safety reasons:

```json
{
  "id":"msg_014XEDjypDjFzgKVWdFUXxZP",
  "type":"message",
  "role":"assistant",
  "model":"claude-sonnet-4-20250514",
  "content":[{"type":"text","text":"I would be happy to assist you. You can "}],
  "stop_reason":"refusal",
  "stop_sequence":null,
  "usage":{"input_tokens":564,"cache_creation_input_tokens":0,"cache_read_input_tokens":0,"output_tokens":22}
}
```

### Summarized Thinking
With extended thinking enabled, the Messages API for Claude 4 models returns a summary of Claude's full thinking process.

### Interleaved Thinking
Claude 4 models support interleaving tool use with extended thinking. Enable with beta header: `interleaved-thinking-2025-05-14`

### Updated Text Editor Tool
For Claude 4:
```python
tools=[
    {
        "type": "text_editor_20250728",
        "name": "str_replace_based_edit_tool"
    }
]
```

### Removed Features
- Token-efficient tool use (`token-efficient-tools-2025-02-19`) - No longer supported
- Extended output (`output-128k-2025-02-19`) - No longer supported

## Performance Considerations

### Claude Sonnet 4
- Improved reasoning and intelligence compared to Claude Sonnet 3.7
- Enhanced tool use accuracy

### Claude Opus 4.1
- Most capable model with superior reasoning and intelligence
- Slower than Sonnet models
- Best for complex tasks requiring deep analysis

### Claude Opus 4
- Previous flagship model with very high reasoning and intelligence
- Slower than Sonnet models
- Excellent for complex tasks requiring deep analysis

## Migration Checklist
- [x] Update model id in API calls
- [x] Handle new `refusal` stop reason
- [x] Update text editor tool if using
- [ ] Remove token-efficient-tools header if applicable
- [ ] Remove output-128k header if applicable
- [ ] Explore tool interleaving with extended thinking

## STRICT RULE
**ALWAYS USE CLAUDE 4 MODELS - NEVER FALLBACK TO OLDER MODELS**