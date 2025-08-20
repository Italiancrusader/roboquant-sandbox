import { NextRequest, NextResponse } from "next/server"
import { env } from "@/lib/env"
import Anthropic from "@anthropic-ai/sdk"
import { currentUser } from "@clerk/nextjs/server"

export async function POST(req: NextRequest) {
  try {
    // Authenticate user
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if API key is configured
    if (!env.ANTHROPIC_API_KEY) {
      console.error("ANTHROPIC_API_KEY is not configured")
      return NextResponse.json(
        { error: "Anthropic API key is not configured. Please set ANTHROPIC_API_KEY in your environment variables." },
        { status: 500 }
      )
    }

    // Get request body
    const body = await req.json()
    const { messages, tools, model = "claude-sonnet-4-20250820" } = body

    // Initialize Anthropic client
    const anthropic = new Anthropic({
      apiKey: env.ANTHROPIC_API_KEY,
    })

    // Create message with tools
    const response = await anthropic.messages.create({
      model,
      max_tokens: 8192,
      temperature: 0.2,
      messages,
      tools,
      tool_choice: { type: "auto" }
    })

    return NextResponse.json(response)
  } catch (error: any) {
    console.error("Agent API error:", error)
    
    // More specific error handling
    if (error.status === 401) {
      return NextResponse.json(
        { error: "Invalid API key. Please check your ANTHROPIC_API_KEY." },
        { status: 401 }
      )
    }
    
    if (error.status === 404) {
      return NextResponse.json(
        { error: "Model not found. Please check the model name." },
        { status: 404 }
      )
    }
    
    if (error.status === 429) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again later." },
        { status: 429 }
      )
    }
    
    return NextResponse.json(
      { error: error.message || "Failed to process request" },
      { status: 500 }
    )
  }
}