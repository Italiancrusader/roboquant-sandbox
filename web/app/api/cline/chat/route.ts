import { NextRequest, NextResponse } from 'next/server'

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY
const MODEL = 'claude-sonnet-4-20250514' // Claude Sonnet 4 - STRICTLY USE CLAUDE 4

export async function POST(req: NextRequest) {
  try {
    if (!ANTHROPIC_API_KEY) {
      console.error('ANTHROPIC_API_KEY not configured in environment')
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY not configured' },
        { status: 500 }
      )
    }

    const { messages, systemPrompt, stream = false } = await req.json()
    
    console.log('Claude API request:', {
      model: MODEL,
      messageCount: messages?.length,
      hasSystemPrompt: !!systemPrompt,
      stream
    })

    if (stream) {
      // Handle streaming response
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 4096,
          temperature: 0.7,
          system: systemPrompt || "You are Cline, an AI coding assistant with full access to the user's sandbox environment. You can read/write files, execute terminal commands, and help with coding tasks. Be concise and helpful.",
          messages: messages,
          stream: true
        })
      })

      if (!response.ok) {
        const error = await response.text()
        console.error('Claude API error:', {
          status: response.status,
          error: error,
          model: MODEL
        })
        return NextResponse.json(
          { error: `Claude API error: ${response.status} - ${error}` },
          { status: response.status }
        )
      }

      // Return the stream directly
      return new Response(response.body, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      })
    } else {
      // Handle regular response
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 4096,
          temperature: 0.7,
          system: systemPrompt || "You are Cline, an AI coding assistant with full access to the user's sandbox environment. You can read/write files, execute terminal commands, and help with coding tasks. Be concise and helpful.",
          messages: messages
        })
      })

      if (!response.ok) {
        const error = await response.text()
        console.error('Claude API error:', {
          status: response.status,
          error: error,
          model: MODEL
        })
        return NextResponse.json(
          { error: `Claude API error: ${response.status} - ${error}` },
          { status: response.status }
        )
      }

      const data = await response.json()
      
      // Handle refusal stop reason for Claude 4
      if (data.stop_reason === 'refusal') {
        return NextResponse.json({
          content: data.content[0]?.text || "I'm unable to help with that request.",
          usage: data.usage,
          refusal: true
        })
      }
      
      return NextResponse.json({
        content: data.content[0].text,
        usage: data.usage,
        refusal: false
      })
    }
  } catch (error) {
    console.error('API route error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}