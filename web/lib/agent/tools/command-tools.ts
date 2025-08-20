import { Tool } from "../types"

export const executeCommandTool: Tool = {
  name: "execute_command",
  description: "Execute a shell command in the terminal",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "The command to execute"
      },
      cwd: {
        type: "string",
        description: "The working directory for the command",
        default: "."
      },
      timeout: {
        type: "number",
        description: "Timeout in milliseconds",
        default: 30000
      }
    },
    required: ["command"]
  }
}

export const runScriptTool: Tool = {
  name: "run_script",
  description: "Run a script file (npm, python, etc.)",
  parameters: {
    type: "object",
    properties: {
      script: {
        type: "string",
        description: "The script command to run (e.g., 'npm run dev')"
      },
      cwd: {
        type: "string",
        description: "The working directory",
        default: "."
      }
    },
    required: ["script"]
  }
}