/**
 * Cline Debug System
 * Comprehensive logging for debugging Cline functionality
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

export interface LogEntry {
  timestamp: string
  level: LogLevel
  category: string
  message: string
  data?: any
  stack?: string
}

class ClineDebugger {
  private logs: LogEntry[] = []
  private maxLogs = 1000
  private logLevel: LogLevel = LogLevel.DEBUG
  private isEnabled = true
  private callbacks: ((log: LogEntry) => void)[] = []

  constructor() {
    // Check if debug mode is enabled via localStorage or env
    if (typeof window !== 'undefined') {
      const debugMode = localStorage.getItem('cline-debug') === 'true';
      this.isEnabled = debugMode || process.env.NODE_ENV === 'development';
      
      // Expose to window for console access
      (window as any).clineDebug = this;
    }
  }

  // Enable/disable debugging
  toggle(enabled?: boolean) {
    this.isEnabled = enabled !== undefined ? enabled : !this.isEnabled
    if (typeof window !== 'undefined') {
      localStorage.setItem('cline-debug', this.isEnabled.toString())
    }
    this.info('System', `Debug mode ${this.isEnabled ? 'enabled' : 'disabled'}`)
  }

  // Set log level
  setLevel(level: LogLevel) {
    this.logLevel = level
  }

  // Subscribe to log events
  subscribe(callback: (log: LogEntry) => void) {
    this.callbacks.push(callback)
    return () => {
      this.callbacks = this.callbacks.filter(cb => cb !== callback)
    }
  }

  // Core logging methods
  private log(level: LogLevel, category: string, message: string, data?: any) {
    if (!this.isEnabled || level < this.logLevel) return

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      data: data ? this.sanitizeData(data) : undefined,
      stack: level === LogLevel.ERROR ? new Error().stack : undefined
    }

    // Add to internal log buffer
    this.logs.push(entry)
    if (this.logs.length > this.maxLogs) {
      this.logs.shift()
    }

    // Console output with styling
    const styles = {
      [LogLevel.DEBUG]: 'color: #888; font-style: italic',
      [LogLevel.INFO]: 'color: #4A90E2',
      [LogLevel.WARN]: 'color: #F5A623; font-weight: bold',
      [LogLevel.ERROR]: 'color: #D0021B; font-weight: bold'
    }

    const levelNames = ['DEBUG', 'INFO', 'WARN', 'ERROR']
    const prefix = `[Cline:${category}:${levelNames[level]}]`
    
    console.log(
      `%c${prefix} ${message}`,
      styles[level],
      data || ''
    )

    // Notify subscribers
    this.callbacks.forEach(cb => cb(entry))

    // Send to backend if error
    if (level === LogLevel.ERROR && typeof window !== 'undefined') {
      this.sendToBackend(entry)
    }
  }

  debug(category: string, message: string, data?: any) {
    this.log(LogLevel.DEBUG, category, message, data)
  }

  info(category: string, message: string, data?: any) {
    this.log(LogLevel.INFO, category, message, data)
  }

  warn(category: string, message: string, data?: any) {
    this.log(LogLevel.WARN, category, message, data)
  }

  error(category: string, message: string, data?: any) {
    this.log(LogLevel.ERROR, category, message, data)
  }

  // Track API calls
  api(method: string, endpoint: string, data?: any, response?: any) {
    this.debug('API', `${method} ${endpoint}`, {
      request: data,
      response: response
    })
  }

  // Track task execution
  task(taskId: string, action: string, data?: any) {
    this.info('Task', `[${taskId}] ${action}`, data)
  }

  // Track file operations
  file(operation: string, path: string, result?: any) {
    this.debug('File', `${operation}: ${path}`, result)
  }

  // Track terminal commands
  terminal(command: string, output?: string, error?: string) {
    this.debug('Terminal', command, { output, error })
  }

  // Track Claude interactions
  claude(action: string, data?: any) {
    this.info('Claude', action, data)
  }

  // Get all logs
  getLogs(filter?: { level?: LogLevel; category?: string; search?: string }) {
    let filtered = [...this.logs]

    if (filter?.level !== undefined) {
      filtered = filtered.filter(log => log.level >= filter.level!)
    }

    if (filter?.category) {
      filtered = filtered.filter(log => 
        log.category.toLowerCase().includes(filter.category!.toLowerCase())
      )
    }

    if (filter?.search) {
      filtered = filtered.filter(log => 
        log.message.toLowerCase().includes(filter.search!.toLowerCase()) ||
        JSON.stringify(log.data).toLowerCase().includes(filter.search!.toLowerCase())
      )
    }

    return filtered
  }

  // Clear logs
  clear() {
    this.logs = []
    this.info('System', 'Logs cleared')
  }

  // Export logs
  export() {
    const data = {
      timestamp: new Date().toISOString(),
      logs: this.logs,
      environment: {
        userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'N/A',
        url: typeof window !== 'undefined' ? window.location.href : 'N/A',
        nodeEnv: process.env.NODE_ENV
      }
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cline-debug-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Send error to backend
  private async sendToBackend(entry: LogEntry) {
    try {
      await fetch('/api/cline/debug', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      })
    } catch (error) {
      console.error('Failed to send debug log to backend:', error)
    }
  }

  // Sanitize sensitive data
  private sanitizeData(data: any): any {
    if (!data) return data

    const sensitiveKeys = ['apiKey', 'token', 'password', 'secret', 'authorization']
    
    const sanitize = (obj: any): any => {
      if (typeof obj !== 'object' || obj === null) return obj
      
      if (Array.isArray(obj)) {
        return obj.map(sanitize)
      }

      const sanitized: any = {}
      for (const [key, value] of Object.entries(obj)) {
        if (sensitiveKeys.some(k => key.toLowerCase().includes(k))) {
          sanitized[key] = '[REDACTED]'
        } else if (typeof value === 'object') {
          sanitized[key] = sanitize(value)
        } else {
          sanitized[key] = value
        }
      }
      return sanitized
    }

    return sanitize(data)
  }

  // Performance tracking
  startTimer(label: string): () => void {
    const start = performance.now()
    return () => {
      const duration = performance.now() - start
      this.debug('Performance', `${label}: ${duration.toFixed(2)}ms`)
    }
  }
}

// Create singleton instance
export const clineDebug = new ClineDebugger()

// Convenience exports
export const debug = clineDebug.debug.bind(clineDebug)
export const info = clineDebug.info.bind(clineDebug)
export const warn = clineDebug.warn.bind(clineDebug)
export const error = clineDebug.error.bind(clineDebug)