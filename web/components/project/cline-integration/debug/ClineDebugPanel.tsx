/**
 * Cline Debug Panel
 * Visual debugging interface for Cline
 */

"use client"

import { useEffect, useState } from "react"
import { clineDebug, LogLevel, LogEntry } from "@/lib/cline-debug"
import { 
  Bug, 
  X, 
  Download, 
  Trash2, 
  Filter,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Info,
  AlertTriangle,
  XCircle
} from "lucide-react"

interface ClineDebugPanelProps {
  isOpen: boolean
  onClose: () => void
}

export default function ClineDebugPanel({ isOpen, onClose }: ClineDebugPanelProps) {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [filter, setFilter] = useState({
    level: LogLevel.DEBUG,
    category: '',
    search: ''
  })
  const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set())
  const [autoScroll, setAutoScroll] = useState(true)
  const [stats, setStats] = useState({
    debug: 0,
    info: 0,
    warn: 0,
    error: 0
  })

  useEffect(() => {
    // Subscribe to log updates
    const unsubscribe = clineDebug.subscribe((log) => {
      setLogs(prev => [...prev, log].slice(-500)) // Keep last 500 logs
      updateStats(log)
    })

    // Load existing logs
    const existingLogs = clineDebug.getLogs()
    setLogs(existingLogs)
    calculateStats(existingLogs)

    return unsubscribe
  }, [])

  useEffect(() => {
    if (autoScroll) {
      const element = document.getElementById('debug-panel-bottom')
      element?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  const updateStats = (log: LogEntry) => {
    setStats(prev => ({
      ...prev,
      [LogLevel[log.level].toLowerCase()]: prev[LogLevel[log.level].toLowerCase() as keyof typeof prev] + 1
    }))
  }

  const calculateStats = (logs: LogEntry[]) => {
    const newStats = { debug: 0, info: 0, warn: 0, error: 0 }
    logs.forEach(log => {
      const key = LogLevel[log.level].toLowerCase() as keyof typeof newStats
      newStats[key]++
    })
    setStats(newStats)
  }

  const filteredLogs = logs.filter(log => {
    if (log.level < filter.level) return false
    if (filter.category && !log.category.toLowerCase().includes(filter.category.toLowerCase())) return false
    if (filter.search && !log.message.toLowerCase().includes(filter.search.toLowerCase())) return false
    return true
  })

  const toggleLogExpansion = (index: number) => {
    setExpandedLogs(prev => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  const clearLogs = () => {
    clineDebug.clear()
    setLogs([])
    setStats({ debug: 0, info: 0, warn: 0, error: 0 })
  }

  const exportLogs = () => {
    clineDebug.export()
  }

  const getLevelIcon = (level: LogLevel) => {
    switch (level) {
      case LogLevel.DEBUG: return <Bug className="w-3 h-3" />
      case LogLevel.INFO: return <Info className="w-3 h-3" />
      case LogLevel.WARN: return <AlertTriangle className="w-3 h-3" />
      case LogLevel.ERROR: return <XCircle className="w-3 h-3" />
    }
  }

  const getLevelColor = (level: LogLevel) => {
    switch (level) {
      case LogLevel.DEBUG: return 'text-gray-500'
      case LogLevel.INFO: return 'text-blue-500'
      case LogLevel.WARN: return 'text-yellow-500'
      case LogLevel.ERROR: return 'text-red-500'
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 h-96 bg-background border-t-2 border-primary/20 shadow-2xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b">
        <div className="flex items-center gap-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Bug className="w-4 h-4" />
            Cline Debug Console
          </h3>
          
          {/* Stats */}
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-gray-500">
              <Bug className="w-3 h-3" />
              {stats.debug}
            </span>
            <span className="flex items-center gap-1 text-blue-500">
              <Info className="w-3 h-3" />
              {stats.info}
            </span>
            <span className="flex items-center gap-1 text-yellow-500">
              <AlertTriangle className="w-3 h-3" />
              {stats.warn}
            </span>
            <span className="flex items-center gap-1 text-red-500">
              <XCircle className="w-3 h-3" />
              {stats.error}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Filters */}
          <select
            value={filter.level}
            onChange={(e) => setFilter(prev => ({ ...prev, level: parseInt(e.target.value) }))}
            className="px-2 py-1 text-xs bg-background border rounded"
          >
            <option value={LogLevel.DEBUG}>All</option>
            <option value={LogLevel.INFO}>Info+</option>
            <option value={LogLevel.WARN}>Warn+</option>
            <option value={LogLevel.ERROR}>Errors</option>
          </select>

          <input
            type="text"
            placeholder="Filter category..."
            value={filter.category}
            onChange={(e) => setFilter(prev => ({ ...prev, category: e.target.value }))}
            className="px-2 py-1 text-xs bg-background border rounded w-32"
          />

          <input
            type="text"
            placeholder="Search..."
            value={filter.search}
            onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
            className="px-2 py-1 text-xs bg-background border rounded w-32"
          />

          {/* Actions */}
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            Auto-scroll
          </label>

          <button
            onClick={clearLogs}
            className="p-1 hover:bg-muted rounded"
            title="Clear logs"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            onClick={exportLogs}
            className="p-1 hover:bg-muted rounded"
            title="Export logs"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Logs */}
      <div className="flex-1 overflow-y-auto font-mono text-xs">
        {filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            No logs to display
          </div>
        ) : (
          <table className="w-full">
            <tbody>
              {filteredLogs.map((log, index) => (
                <tr
                  key={index}
                  className="border-b border-muted/20 hover:bg-muted/10"
                >
                  <td className="px-2 py-1 w-8">
                    <span className={getLevelColor(log.level)}>
                      {getLevelIcon(log.level)}
                    </span>
                  </td>
                  <td className="px-2 py-1 w-32 text-muted-foreground">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="px-2 py-1 w-24 font-semibold">
                    {log.category}
                  </td>
                  <td className="px-2 py-1">
                    <div>
                      {log.message}
                      {log.data && (
                        <button
                          onClick={() => toggleLogExpansion(index)}
                          className="ml-2 text-primary hover:underline"
                        >
                          {expandedLogs.has(index) ? (
                            <ChevronUp className="w-3 h-3 inline" />
                          ) : (
                            <ChevronDown className="w-3 h-3 inline" />
                          )}
                        </button>
                      )}
                    </div>
                    {expandedLogs.has(index) && log.data && (
                      <pre className="mt-2 p-2 bg-black/20 rounded text-xs overflow-x-auto">
                        {JSON.stringify(log.data, null, 2)}
                      </pre>
                    )}
                    {log.stack && expandedLogs.has(index) && (
                      <pre className="mt-2 p-2 bg-red-900/20 rounded text-xs overflow-x-auto text-red-400">
                        {log.stack}
                      </pre>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div id="debug-panel-bottom" />
      </div>
    </div>
  )
}