import { NextRequest, NextResponse } from "next/server"
import { env } from "@/lib/env"
import Anthropic from "@anthropic-ai/sdk"
import { auth } from "@clerk/nextjs/server"

export async function POST(req: NextRequest) {
  try {
    // Authenticate user
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get request body
    const body = await req.json()
    const { messages, tools, model = "claude-sonnet-4-20250820" } = body

    // Initialize Anthropic client
    const anthropic = new Anthropic({
      apiKey: env.ANTHROPIC_API_KEY || "",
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
    return NextResponse.json(
      { error: error.message || "Failed to process request" },
      { status: 500 }
    )
  }
}