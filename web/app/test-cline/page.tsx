"use client"

import { useState, useEffect } from "react"
import ClineIntegration from "@/components/project/cline-integration"
import { TFile } from "@/lib/types"

// Mock data for testing
const mockFiles: TFile[] = [
  {
    id: "1",
    name: "package.json",
    type: "file",
    path: "/package.json",
  },
  {
    id: "2", 
    name: "src",
    type: "folder",
    path: "/src",
    children: [
      {
        id: "3",
        name: "index.js",
        type: "file",
        path: "/src/index.js",
      }
    ]
  }
]

export default function TestClinePage() {
  const [showCline, setShowCline] = useState(true)
  
  // Add keyboard shortcut support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl/Cmd + L
      if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
        e.preventDefault()
        setShowCline(prev => !prev)
        console.log("Cline toggled via keyboard shortcut")
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
  
  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="p-4 border-b">
        <h1 className="text-2xl font-bold mb-2">Cline Integration Test</h1>
        <button
          onClick={() => setShowCline(!showCline)}
          className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
        >
          Toggle Cline (Currently: {showCline ? "Open" : "Closed"})
        </button>
        <p className="mt-2 text-sm text-muted-foreground">
          Press Ctrl/Cmd+L to toggle, or click the button above
        </p>
      </div>
      
      <div className="flex-1 flex">
        <div className="flex-1 p-4">
          <div className="bg-muted rounded p-4">
            <h2 className="text-lg font-semibold mb-2">Main Content Area</h2>
            <p>This simulates the code editor area.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              The Cline panel should appear on the right when toggled.
            </p>
          </div>
        </div>
        
        {showCline && (
          <div className="w-[400px] border-l">
            <ClineIntegration
              projectId="test-project"
              activeFile={undefined}
              activeFileContent=""
              files={mockFiles}
              onClose={() => setShowCline(false)}
              editorRef={undefined}
              projectName="Test Project"
              templateType="react"
            />
          </div>
        )}
      </div>
    </div>
  )
}