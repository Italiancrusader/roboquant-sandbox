import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY
  
  // Check if API key exists
  const hasApiKey = !!ANTHROPIC_API_KEY
  const keyPreview = hasApiKey 
    ? `${ANTHROPIC_API_KEY.substring(0, 10)}...${ANTHROPIC_API_KEY.substring(ANTHROPIC_API_KEY.length - 4)}`
    : 'NOT SET'
  
  // Try a simple test request to Claude
  let testResult = 'Not tested'
  let testError = null
  
  if (hasApiKey) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514', // Claude Sonnet 4
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Say "test successful"' }]
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        testResult = 'SUCCESS - API connection working'
        console.log('Claude test response:', data)
      } else {
        const error = await response.text()
        testResult = `FAILED - Status ${response.status}`
        testError = error
        console.error('Claude test failed:', error)
      }
    } catch (error) {
      testResult = 'FAILED - Network or other error'
      testError = error instanceof Error ? error.message : String(error)
      console.error('Claude test error:', error)
    }
  }
  
  return NextResponse.json({
    status: 'Cline API Test',
    environment: process.env.NODE_ENV,
    hasApiKey,
    keyPreview,
    model: 'claude-sonnet-4-20250514', // Claude Sonnet 4
    testResult,
    testError,
    timestamp: new Date().toISOString()
  })
}