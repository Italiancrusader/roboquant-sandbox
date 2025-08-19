import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

// Store debug logs on the server
const DEBUG_LOG_FILE = path.join(process.cwd(), 'cline-debug.log')
const MAX_LOG_SIZE = 10 * 1024 * 1024 // 10MB

export async function POST(req: NextRequest) {
  try {
    const logEntry = await req.json()
    
    // Add server metadata
    const enhancedEntry = {
      ...logEntry,
      serverTimestamp: new Date().toISOString(),
      userAgent: req.headers.get('user-agent'),
      ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log('[Cline Debug]', enhancedEntry)
    }

    // Append to log file
    try {
      // Check file size
      if (fs.existsSync(DEBUG_LOG_FILE)) {
        const stats = fs.statSync(DEBUG_LOG_FILE)
        if (stats.size > MAX_LOG_SIZE) {
          // Rotate log file
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
          fs.renameSync(DEBUG_LOG_FILE, `${DEBUG_LOG_FILE}.${timestamp}`)
        }
      }

      // Append log entry
      fs.appendFileSync(
        DEBUG_LOG_FILE,
        JSON.stringify(enhancedEntry) + '\n',
        'utf-8'
      )
    } catch (fileError) {
      console.error('Failed to write debug log to file:', fileError)
    }

    // Store critical errors in database if needed
    if (logEntry.level === 3) { // ERROR level
      // You could store this in your database here
      console.error('Critical Cline error:', logEntry)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Debug API error:', error)
    return NextResponse.json(
      { error: 'Failed to process debug log' },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve logs
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const lines = parseInt(url.searchParams.get('lines') || '100')
    const level = url.searchParams.get('level')
    const search = url.searchParams.get('search')

    if (!fs.existsSync(DEBUG_LOG_FILE)) {
      return NextResponse.json({ logs: [] })
    }

    // Read log file
    const content = fs.readFileSync(DEBUG_LOG_FILE, 'utf-8')
    const logLines = content.split('\n').filter(line => line.trim())

    // Parse and filter logs
    let logs = logLines.map(line => {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    }).filter(Boolean)

    // Apply filters
    if (level) {
      const minLevel = parseInt(level)
      logs = logs.filter(log => log.level >= minLevel)
    }

    if (search) {
      const searchLower = search.toLowerCase()
      logs = logs.filter(log => 
        log.message?.toLowerCase().includes(searchLower) ||
        JSON.stringify(log.data).toLowerCase().includes(searchLower)
      )
    }

    // Return last N logs
    const result = logs.slice(-lines)

    return NextResponse.json({ 
      logs: result,
      total: logs.length,
      fileSize: fs.statSync(DEBUG_LOG_FILE).size
    })
  } catch (error) {
    console.error('Failed to retrieve debug logs:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve logs' },
      { status: 500 }
    )
  }
}

// DELETE endpoint to clear logs
export async function DELETE(req: NextRequest) {
  try {
    if (fs.existsSync(DEBUG_LOG_FILE)) {
      // Archive current log
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      fs.renameSync(DEBUG_LOG_FILE, `${DEBUG_LOG_FILE}.${timestamp}`)
    }

    return NextResponse.json({ success: true, message: 'Logs cleared' })
  } catch (error) {
    console.error('Failed to clear debug logs:', error)
    return NextResponse.json(
      { error: 'Failed to clear logs' },
      { status: 500 }
    )
  }
}