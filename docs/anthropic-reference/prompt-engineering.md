# Prompt Engineering Guide for Claude

## Core Principles

### 1. Be Clear and Direct
```typescript
// Good
"Write a TypeScript function that validates email addresses using regex"

// Bad
"Make something for emails"
```

### 2. Use System Prompts Effectively
```typescript
const systemPrompt = `You are an expert TypeScript developer specializing in React and Node.js.
You follow these principles:
- Write clean, readable code with meaningful variable names
- Include error handling and edge cases
- Add TypeScript types for all parameters and return values
- Follow SOLID principles
- Comment complex logic`
```

## Techniques for Code Generation

### 1. XML Tags for Structure
```typescript
const prompt = `
<task>Create a REST API endpoint</task>

<requirements>
- HTTP method: POST
- Path: /api/users
- Validate input data
- Hash passwords
- Return created user
</requirements>

<constraints>
- Use Express.js
- Include TypeScript types
- Add error handling
</constraints>
`
```

### 2. Few-Shot Examples
```typescript
const prompt = `
<examples>
<example>
Input: Create a function to add two numbers
Output:
\`\`\`typescript
function add(a: number, b: number): number {
  return a + b
}
\`\`\`
</example>

<example>
Input: Create a function to multiply two numbers
Output:
\`\`\`typescript
function multiply(a: number, b: number): number {
  return a * b
}
\`\`\`
</example>
</examples>

Now create a function to divide two numbers with error handling.
`
```

### 3. Chain of Thought (CoT)
```typescript
const prompt = `
Think through this step-by-step:
1. First, understand what the user wants to build
2. Identify the required components
3. Plan the file structure
4. Implement each component
5. Add error handling
6. Write tests

Task: Build a todo list application with React
`
```

### 4. Role-Based Prompting
```typescript
const rolePrompts = {
  architect: `You are a senior software architect. Design the system architecture...`,
  
  developer: `You are a full-stack developer. Implement the following feature...`,
  
  reviewer: `You are a code reviewer. Review this code for bugs, security issues...`,
  
  tester: `You are a QA engineer. Write comprehensive tests for...`
}
```

## Prompts for Our AI Agent

### System Prompt for Coding Agent
```typescript
const AGENT_SYSTEM_PROMPT = `You are an expert AI coding assistant with access to a project's file system and development tools.

Your capabilities include:
- Reading and writing files
- Executing terminal commands
- Searching through codebases
- Analyzing images and diagrams
- Fetching web documentation

Guidelines:
1. Always read existing files before modifying them
2. Follow the project's existing code style and conventions
3. Write comprehensive error handling
4. Create tests when adding new features
5. Explain your reasoning when making architectural decisions
6. Ask for clarification when requirements are ambiguous

When writing code:
- Use TypeScript for type safety
- Include meaningful comments for complex logic
- Follow SOLID principles
- Consider performance implications
- Ensure accessibility standards are met

Response format:
- Use <thinking> tags to show your reasoning process
- Break down complex tasks into steps
- Provide clear explanations of what you're doing
- Show progress indicators for long-running tasks`
```

### Task-Specific Prompts

#### File Creation
```typescript
const createFilePrompt = (requirements: string) => `
<task>Create a new file based on these requirements</task>

<requirements>${requirements}</requirements>

<steps>
1. Determine the appropriate file name and location
2. Check if similar files exist to follow conventions
3. Create the file with proper imports
4. Implement the required functionality
5. Add TypeScript types
6. Include error handling
</steps>

<output_format>
- First, explain what you'll create
- Show the file path
- Provide the complete file content
</output_format>
`
```

#### Code Review
```typescript
const reviewPrompt = (code: string) => `
<task>Review this code for improvements</task>

<code>
${code}
</code>

<review_criteria>
1. Bugs and logic errors
2. Performance issues
3. Security vulnerabilities
4. Code style and readability
5. Missing error handling
6. TypeScript type improvements
7. Test coverage
</review_criteria>

Provide specific suggestions with code examples.
`
```

#### Debugging
```typescript
const debugPrompt = (error: string, context: string) => `
<task>Debug this error</task>

<error>
${error}
</error>

<context>
${context}
</context>

<approach>
1. Analyze the error message
2. Identify potential causes
3. Check related files
4. Propose solutions
5. Implement the fix
6. Verify the solution works
</approach>
`
```

## Advanced Techniques

### 1. Prefilling for Consistency
```typescript
const messages = [
  { role: "user", content: "Create a React component" },
  { role: "assistant", content: "I'll create a React component. Let me start by checking the existing component structure...\n\n" }
  // Claude continues from here
]
```

### 2. Context Window Management
```typescript
const prioritizeContext = (files: string[]) => `
<context_priority>
HIGH: ${files.slice(0, 3).join(", ")} // Most relevant files
MEDIUM: ${files.slice(3, 6).join(", ")} // Related files
LOW: ${files.slice(6).join(", ")} // Reference files
</context_priority>

Focus primarily on HIGH priority files, reference others as needed.
`
```

### 3. Iterative Refinement
```typescript
const refinePrompt = (previousAttempt: string, feedback: string) => `
<previous_attempt>
${previousAttempt}
</previous_attempt>

<feedback>
${feedback}
</feedback>

Please improve the previous solution based on the feedback.
Focus on addressing each point raised.
`
```

### 4. Multi-Step Tasks
```typescript
const multiStepPrompt = `
<task>Build a complete authentication system</task>

Let's break this down into phases:

<phase_1>
- Set up database schema
- Create user model
- Implement password hashing
</phase_1>

<phase_2>
- Build registration endpoint
- Build login endpoint
- Generate JWT tokens
</phase_2>

<phase_3>
- Add middleware for route protection
- Implement refresh tokens
- Add logout functionality
</phase_3>

Start with phase 1. After each phase, we'll review before proceeding.
`
```

## Token Optimization

### 1. Concise Instructions
```typescript
// Verbose (more tokens)
"Please create a function that takes two parameters, both numbers, adds them together, and returns the result"

// Concise (fewer tokens)
"Create a function: add(a: number, b: number): number"
```

### 2. Reusable Definitions
```typescript
const basePrompt = "Follow TypeScript best practices"

// Reuse instead of repeating
const prompt1 = `${basePrompt}. Create a user service...`
const prompt2 = `${basePrompt}. Create an auth service...`
```

### 3. Smart Context Selection
```typescript
// Only include relevant code
const relevantContext = files
  .filter(f => f.includes(componentName))
  .map(f => `File: ${f.path}\n${f.content.slice(0, 500)}...`)
  .join("\n\n")
```

## Testing Prompts

### 1. Evaluation Criteria
```typescript
interface PromptEvaluation {
  accuracy: number      // Does it solve the problem?
  completeness: number  // Are all requirements met?
  codeQuality: number   // Is the code clean and maintainable?
  performance: number   // Is it efficient?
  security: number      // Are there vulnerabilities?
}
```

### 2. A/B Testing
```typescript
const promptVariants = [
  "Create a function to...",
  "Write TypeScript code that...",
  "Implement a solution for..."
]

// Test each variant and measure results
```

### 3. Edge Case Testing
```typescript
const edgeCases = [
  "Handle null inputs",
  "Handle empty arrays",
  "Handle very large datasets",
  "Handle concurrent requests",
  "Handle network failures"
]

const prompt = `
Implement this feature and ensure it handles these edge cases:
${edgeCases.join("\n- ")}
`
```

## Common Patterns for Coding Tasks

### 1. CRUD Operations
```typescript
const crudPrompt = `
Create CRUD operations for ${entity}:
- CREATE: POST /${entity}
- READ: GET /${entity}/:id
- UPDATE: PUT /${entity}/:id
- DELETE: DELETE /${entity}/:id

Include validation, error handling, and TypeScript types.
`
```

### 2. Data Transformation
```typescript
const transformPrompt = `
<input_format>
${JSON.stringify(inputSchema, null, 2)}
</input_format>

<output_format>
${JSON.stringify(outputSchema, null, 2)}
</output_format>

Create a function to transform input to output format.
`
```

### 3. Algorithm Implementation
```typescript
const algorithmPrompt = `
Implement ${algorithmName} with:
- Time complexity: ${timeComplexity}
- Space complexity: ${spaceComplexity}
- Handle edge cases
- Include comments explaining the logic
- Add example usage
`
```

## Anti-Patterns to Avoid

### 1. Ambiguous Instructions
```typescript
// Bad
"Make it better"

// Good
"Improve performance by implementing caching and reducing database queries"
```

### 2. Contradictory Requirements
```typescript
// Bad
"Make it simple but handle all possible edge cases with detailed logging"

// Good
"Implement core functionality with basic error handling. We'll add detailed logging in a separate phase."
```

### 3. Information Overload
```typescript
// Bad
[Providing 50 files of context for a simple task]

// Good
[Providing 2-3 most relevant files]
```

## Prompt Templates for Common Tasks

### Component Generation
```typescript
export const componentPrompt = (name: string, props: string[]) => `
Create a React component named ${name} with these props: ${props.join(", ")}

Requirements:
- Use TypeScript
- Include prop validation
- Follow project component structure
- Add JSDoc comments
- Make it accessible
`
```

### API Endpoint
```typescript
export const apiPrompt = (method: string, path: string, purpose: string) => `
Create a ${method} endpoint at ${path} to ${purpose}

Include:
- Request validation
- Error handling
- TypeScript types
- Status codes
- Response formatting
`
```

### Test Generation
```typescript
export const testPrompt = (code: string) => `
Generate comprehensive tests for:

<code>
${code}
</code>

Cover:
- Happy path
- Edge cases
- Error scenarios
- Type checking
`
```