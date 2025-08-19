/**
 * Claude Provider for Cline Integration
 * Directly uses Claude 3.5 Sonnet with API key from environment
 */

interface ClaudeMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ClaudeResponse {
  content: string
  usage?: {
    input_tokens: number
    output_tokens: number
  }
}

export class ClaudeProvider {
  private apiKey: string
  private model: string = 'claude-sonnet-4-20250514' // Claude Sonnet 4 - CORRECT MODEL

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY not found in environment variables')
    }
    this.apiKey = apiKey
  }

  async sendMessage(
    messages: ClaudeMessage[], 
    systemPrompt?: string
  ): Promise<ClaudeResponse> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 4096,
          temperature: 0.7,
          system: systemPrompt || "You are Cline, an AI coding assistant with full access to the user's sandbox environment. You can read/write files, execute terminal commands, and help with coding tasks. Be concise and helpful.",
          messages: messages
        })
      })

      if (!response.ok) {
        const error = await response.text()
        throw new Error(`Claude API error: ${response.status} - ${error}`)
      }

      const data = await response.json()
      
      // Handle refusal stop reason in Claude 4
      if (data.stop_reason === 'refusal') {
        return {
          content: data.content[0]?.text || "I'm unable to help with that request for safety reasons.",
          usage: data.usage
        }
      }
      
      return {
        content: data.content[0].text,
        usage: data.usage
      }
    } catch (error) {
      console.error('Claude API error:', error)
      throw error
    }
  }

  async streamMessage(
    messages: ClaudeMessage[],
    systemPrompt?: string,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 4096,
          temperature: 0.7,
          system: systemPrompt || "You are Cline, an AI coding assistant with full access to the user's sandbox environment. You can read/write files, execute terminal commands, and help with coding tasks. Be concise and helpful.",
          messages: messages,
          stream: true
        })
      })

      if (!response.ok) {
        const error = await response.text()
        throw new Error(`Claude API error: ${response.status} - ${error}`)
      }

      const reader = response.body?.getReader()
      if (!reader) return

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            if (data === '[DONE]') return
            
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                onChunk(parsed.delta.text)
              }
            } catch (e) {
              // Ignore parsing errors
            }
          }
        }
      }
    } catch (error) {
      console.error('Claude streaming error:', error)
      throw error
    }
  }
}

// Singleton instance
let claudeProvider: ClaudeProvider | null = null

export function getClaudeProvider(): ClaudeProvider {
  if (!claudeProvider) {
    claudeProvider = new ClaudeProvider()
  }
  return claudeProvider
}