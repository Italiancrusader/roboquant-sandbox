/**
 * Full Cline Integration Component
 * This integrates the complete Cline autonomous coding agent
 */

"use client"

import { useEffect, useRef, useState } from "react"
import { TFile } from "@/lib/types"
import * as monaco from "monaco-editor"
import { clineDebug } from "@/lib/cline-debug"
import ClineDebugPanel from "../debug/ClineDebugPanel"

interface ClineCoreProps {
  projectId: string
  activeFile?: TFile
  activeFileContent?: string
  files: TFile[]
  onClose: () => void
  editorRef: monaco.editor.IStandaloneCodeEditor | undefined
  terminalRef?: any
  projectName: string
  templateType: string
}

interface ClineTask {
  id: string
  description: string
  status: 'planning' | 'executing' | 'awaiting_approval' | 'completed' | 'failed'
  steps: TaskStep[]
  currentStepIndex: number
}

interface TaskStep {
  id: string
  type: 'read_file' | 'write_file' | 'execute_command' | 'search' | 'think'
  description: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'awaiting_approval'
  input?: any
  output?: any
  diff?: string
}

interface ApprovalRequest {
  step: TaskStep
  message: string
  options: Array<'approve' | 'reject' | 'modify'>
}

export default function ClineCore({
  projectId,
  activeFile,
  activeFileContent,
  files,
  onClose,
  editorRef,
  terminalRef,
  projectName,
  templateType,
}: ClineCoreProps) {
  const [messages, setMessages] = useState<Array<{id: string, role: string, content: string}>>([])
  const [currentTask, setCurrentTask] = useState<ClineTask | null>(null)
  const [approvalRequest, setApprovalRequest] = useState<ApprovalRequest | null>(null)
  const [isThinking, setIsThinking] = useState(false)
  const [input, setInput] = useState("")
  const [showDebug, setShowDebug] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  // Load Cline webview UI in an iframe
  useEffect(() => {
    clineDebug.info('Core', 'Initializing Cline', { projectId, projectName })
    
    if (iframeRef.current) {
      // We'll serve the Cline UI from a dedicated endpoint
      iframeRef.current.src = '/api/cline-ui'
      clineDebug.debug('Core', 'Loading Cline UI iframe', { src: '/api/cline-ui' })
      
      // Set up message passing between iframe and parent
      const handleMessage = (event: MessageEvent) => {
        const { type, payload } = event.data
        clineDebug.debug('Message', `Received: ${type}`, payload)
        
        switch (type) {
          case 'cline:ready':
            clineDebug.info('Core', 'Cline UI ready')
            // Send initial configuration
            const config = {
              projectId,
              projectName,
              files,
              apiKey: process.env.ANTHROPIC_API_KEY
            }
            iframeRef.current?.contentWindow?.postMessage({
              type: 'init',
              payload: config
            }, '*')
            clineDebug.debug('Core', 'Sent init config', config)
            break
            
          case 'cline:task:start':
            setCurrentTask(payload.task)
            setIsThinking(true)
            break
            
          case 'cline:task:step':
            handleTaskStep(payload.step)
            break
            
          case 'cline:approval:request':
            setApprovalRequest(payload)
            break
            
          case 'cline:message':
            setMessages(prev => [...prev, payload.message])
            break
            
          default:
            console.log('Unknown message from Cline:', type, payload)
        }
      }
      
      window.addEventListener('message', handleMessage)
      return () => window.removeEventListener('message', handleMessage)
    }
  }, [projectId, projectName, files])

  const handleTaskStep = async (step: TaskStep) => {
    const timer = clineDebug.startTimer(`TaskStep:${step.type}`)
    clineDebug.task(step.id, `Executing ${step.type}`, step.input)
    
    try {
      switch (step.type) {
        case 'read_file':
          // Read file from sandbox
          const fileContent = await readFile(step.input.path)
          clineDebug.file('read', step.input.path, { success: true, length: fileContent.length })
          iframeRef.current?.contentWindow?.postMessage({
            type: 'step:result',
            payload: { stepId: step.id, output: fileContent }
          }, '*')
          break
        
      case 'write_file':
        // Write file to sandbox
        await writeFile(step.input.path, step.input.content)
        iframeRef.current?.contentWindow?.postMessage({
          type: 'step:result',
          payload: { stepId: step.id, output: 'File written successfully' }
        }, '*')
        break
        
      case 'execute_command':
        // Execute command in terminal
        const output = await executeCommand(step.input.command)
        clineDebug.terminal(step.input.command, output)
        iframeRef.current?.contentWindow?.postMessage({
          type: 'step:result',
          payload: { stepId: step.id, output }
        }, '*')
        break
      }
      timer()
    } catch (error) {
      clineDebug.error('TaskStep', `Failed to execute ${step.type}`, { step, error })
      iframeRef.current?.contentWindow?.postMessage({
        type: 'step:error',
        payload: { stepId: step.id, error: error instanceof Error ? error.message : String(error) }
      }, '*')
    }
  }

  const readFile = async (path: string): Promise<string> => {
    // Implementation to read file from sandbox
    const file = files.find(f => f.path === path || f.name === path)
    if (!file) throw new Error(`File not found: ${path}`)
    
    const response = await fetch(`/api/file?fileId=${file.id}&projectId=${projectId}`)
    const data = await response.json()
    return data.data
  }

  const writeFile = async (path: string, content: string): Promise<void> => {
    // Implementation to write file to sandbox
    const file = files.find(f => f.path === path || f.name === path)
    
    const response = await fetch('/api/file', {
      method: file ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        fileId: file?.id,
        path,
        content
      })
    })
    
    if (!response.ok) throw new Error('Failed to write file')
  }

  const executeCommand = async (command: string): Promise<string> => {
    // Implementation to execute command in terminal
    return new Promise((resolve) => {
      const commandId = Date.now().toString()
      
      const handleResult = (event: MessageEvent) => {
        if (event.data.type === 'terminal:result' && event.data.id === commandId) {
          window.removeEventListener('message', handleResult)
          resolve(event.data.output)
        }
      }
      
      window.addEventListener('message', handleResult)
      
      // Send command to terminal
      window.postMessage({
        type: 'terminal:command',
        id: commandId,
        command
      }, '*')
    })
  }

  const handleApproval = (decision: 'approve' | 'reject' | 'modify') => {
    iframeRef.current?.contentWindow?.postMessage({
      type: 'approval:response',
      payload: { decision }
    }, '*')
    setApprovalRequest(null)
  }

  const sendMessage = (message: string) => {
    iframeRef.current?.contentWindow?.postMessage({
      type: 'user:message',
      payload: { content: message }
    }, '*')
    setInput("")
  }

  return (
    <div className="flex flex-col h-full w-full bg-background">
      {/* Header */}
      <div className="px-4 py-3 border-b bg-gradient-to-r from-primary/10 to-primary/5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Cline Autonomous Agent
            </h3>
            <p className="text-xs text-muted-foreground">
              {currentTask ? `Working on: ${currentTask.description}` : 'Ready to code'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowDebug(!showDebug)}
              className={`text-xs px-2 py-1 rounded transition-colors ${
                showDebug ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Toggle debug panel"
            >
              Debug
            </button>
            <button 
              onClick={onClose}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              title="Close (Ctrl/Cmd+L)"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      {/* Task Progress */}
      {currentTask && (
        <div className="px-4 py-2 border-b bg-muted/30">
          <div className="flex items-center justify-between text-sm">
            <span>Task: {currentTask.description}</span>
            <span className="text-xs">
              Step {currentTask.currentStepIndex + 1} of {currentTask.steps.length}
            </span>
          </div>
          <div className="mt-2 w-full bg-background rounded-full h-2">
            <div 
              className="bg-primary h-full rounded-full transition-all"
              style={{ width: `${((currentTask.currentStepIndex + 1) / currentTask.steps.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Approval Request */}
      {approvalRequest && (
        <div className="px-4 py-3 border-b bg-yellow-500/10">
          <div className="text-sm font-medium mb-2">Approval Required</div>
          <div className="text-sm text-muted-foreground mb-3">
            {approvalRequest.message}
          </div>
          {approvalRequest.step.diff && (
            <pre className="text-xs bg-black/5 p-2 rounded mb-3 overflow-x-auto">
              {approvalRequest.step.diff}
            </pre>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => handleApproval('approve')}
              className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
            >
              Approve
            </button>
            <button
              onClick={() => handleApproval('reject')}
              className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
            >
              Reject
            </button>
            <button
              onClick={() => handleApproval('modify')}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
            >
              Modify
            </button>
          </div>
        </div>
      )}

      {/* Main Cline UI (iframe or custom implementation) */}
      <div className="flex-1 relative">
        {/* Option 1: Use iframe to load Cline UI */}
        <iframe
          ref={iframeRef}
          className="w-full h-full border-0"
          title="Cline UI"
          sandbox="allow-scripts allow-same-origin allow-forms"
        />
        
        {/* Option 2: Custom chat interface (fallback) */}
        {!iframeRef.current && (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`mb-4 ${msg.role === 'user' ? 'text-right' : ''}`}>
                  <div className={`inline-block max-w-[80%] p-3 rounded-lg ${
                    msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isThinking && (
                <div className="text-center text-sm text-muted-foreground animate-pulse">
                  Cline is thinking...
                </div>
              )}
            </div>
            
            {/* Input */}
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
                  placeholder="Tell Cline what to build..."
                  className="flex-1 px-3 py-2 bg-muted/50 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  onClick={() => sendMessage(input)}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Debug Panel */}
      <ClineDebugPanel isOpen={showDebug} onClose={() => setShowDebug(false)} />
    </div>
  )
}