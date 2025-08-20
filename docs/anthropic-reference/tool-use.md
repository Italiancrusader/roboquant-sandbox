# Tool Use (Function Calling) Documentation

## Overview
Claude can interact with external tools and functions you define, extending its capabilities to perform actions like file operations, API calls, and data retrieval.

## Tool Definition Format

### Basic Structure
```typescript
interface Tool {
  name: string
  description: string  // Clear description helps Claude decide when to use
  input_schema: {
    type: "object"
    properties: Record<string, any>
    required?: string[]
  }
}
```

### Example Tool Definition
```typescript
const tool = {
  name: "create_file",
  description: "Create a new file with specified content",
  input_schema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The file path where to create the file"
      },
      content: {
        type: "string",
        description: "The content to write to the file"
      }
    },
    required: ["path", "content"]
  }
}
```

## API Implementation

### Request Format
```typescript
const response = await anthropic.messages.create({
  model: "claude-3-5-sonnet-20241022",
  max_tokens: 8192,
  messages: [
    {
      role: "user",
      content: "Create a React component for a button"
    }
  ],
  tools: [tool],
  tool_choice: { type: "auto" } // or "any", "none", or specific tool
})
```

### Tool Choice Options
- `auto`: Claude decides whether to use tools
- `any`: Force Claude to use at least one tool
- `none`: Prevent tool use
- `{type: "tool", name: "tool_name"}`: Force specific tool

## Handling Tool Responses

### Response Structure
```typescript
// Claude's response with tool use
{
  content: [
    {
      type: "text",
      text: "I'll create a React button component for you."
    },
    {
      type: "tool_use",
      id: "toolu_01...",
      name: "create_file",
      input: {
        path: "Button.tsx",
        content: "export const Button = () => ..."
      }
    }
  ]
}
```

### Processing Tool Calls
```typescript
async function processToolCalls(response: any) {
  const toolCalls = response.content.filter(
    (block: any) => block.type === "tool_use"
  )
  
  const results = []
  for (const toolCall of toolCalls) {
    const result = await executeToexecuteTool(toolCall.name, toolCall.input)
    results.push({
      type: "tool_result",
      tool_use_id: toolCall.id,
      content: JSON.stringify(result)
    })
  }
  
  // Send results back to Claude
  const finalResponse = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    messages: [
      ...previousMessages,
      { role: "assistant", content: response.content },
      { role: "user", content: results }
    ]
  })
}
```

## Best Practices for Our Agent

### 1. Clear Tool Descriptions
```typescript
// Good
description: "Search for files containing specific text patterns using regex"

// Bad
description: "Search files"
```

### 2. Comprehensive Input Schemas
```typescript
properties: {
  pattern: {
    type: "string",
    description: "Regex pattern to search for",
    examples: ["TODO", "function.*test", "import.*React"]
  },
  path: {
    type: "string",
    description: "Directory to search in",
    default: "."
  },
  filePattern: {
    type: "string",
    description: "File pattern to match (e.g., '*.ts', '*.tsx')",
    default: "*"
  }
}
```

### 3. Error Handling
```typescript
async function executeTool(name: string, input: any): Promise<ToolResult> {
  try {
    switch(name) {
      case "create_file":
        return await createFile(input)
      default:
        return {
          success: false,
          error: `Unknown tool: ${name}`
        }
    }
  } catch (error) {
    return {
      success: false,
      error: error.message
    }
  }
}
```

### 4. Multiple Tool Calls
Claude can call multiple tools in one response:
```typescript
// Claude might generate multiple tool uses
[
  { type: "tool_use", name: "read_file", input: {...} },
  { type: "tool_use", name: "analyze_code", input: {...} },
  { type: "tool_use", name: "write_file", input: {...} }
]
```

### 5. Tool Chaining
Enable Claude to use results from one tool in another:
```typescript
// First call: read file
// Claude receives content
// Second call: modify content
// Third call: write file
```

## Common Tools for Coding Agent

### Essential Tools
1. **File Operations**
   - read_file
   - write_file
   - create_file
   - delete_file
   - list_files

2. **Code Analysis**
   - search_files (grep)
   - find_definition
   - get_references

3. **Execution**
   - execute_command
   - run_tests
   - check_syntax

4. **Project Management**
   - git_status
   - git_commit
   - install_dependencies

## Performance Tips

### 1. Batch Operations
```typescript
// Instead of multiple read_file calls
const batchReadTool = {
  name: "read_files",
  description: "Read multiple files at once",
  input_schema: {
    properties: {
      paths: {
        type: "array",
        items: { type: "string" }
      }
    }
  }
}
```

### 2. Caching Results
Cache expensive operations:
```typescript
const cache = new Map()

async function executeWithCache(tool: string, input: any) {
  const key = `${tool}:${JSON.stringify(input)}`
  if (cache.has(key)) {
    return cache.get(key)
  }
  const result = await execute(tool, input)
  cache.set(key, result)
  return result
}
```

### 3. Streaming Tool Results
For long-running operations:
```typescript
async function* streamToolExecution(tool: string, input: any) {
  yield { status: "starting", tool }
  // ... perform operation
  yield { status: "progress", percent: 50 }
  // ... continue
  yield { status: "complete", result }
}
```

## Token Optimization

### Efficient Tool Descriptions
- Keep descriptions concise but clear
- Use examples in the schema, not description
- Avoid redundant information

### Minimal Result Format
```typescript
// Efficient
return { success: true, data: content }

// Inefficient
return {
  success: true,
  message: "File read successfully",
  timestamp: Date.now(),
  data: content,
  metadata: {...}
}
```

## Security Considerations

### Input Validation
```typescript
function validatePath(path: string): boolean {
  // Prevent directory traversal
  if (path.includes("..")) return false
  // Check allowed directories
  if (!path.startsWith(PROJECT_ROOT)) return false
  return true
}
```

### Sandboxing
- Execute commands in sandboxed environment
- Limit file system access
- Set resource limits

### Approval Flow
```typescript
const dangerousTools = ["execute_command", "delete_file"]

if (dangerousTools.includes(toolName)) {
  const approved = await requestUserApproval(toolName, input)
  if (!approved) {
    return { success: false, error: "User rejected operation" }
  }
}